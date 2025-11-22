import express from "express";
import fileUpload from "express-fileupload";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { PDFExtract } from "pdf.js-extract";
import rateLimit from "express-rate-limit";
import helmet from "helmet";

dotenv.config();

const app = express();

// Security middleware
app.use(helmet());
app.use(
    cors({
        origin: process.env.FRONTEND_URL || "https://localhost:5173",
        credentials: true,
    })
);

app.use(
    fileUpload({
        limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max file size
        abortOnLimit: true,
    })
);

// Rate limiting - per IP address
const checkLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 mins
    max: 10, // Limit each IP to 10 reqs per windowMs
    message: { error: "Too many requests, please try again later" },
    standardHeaders: true,
    legacyHeaders: false,
});

// Stricter rate limit for API endpoint
const strictLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hr
    max: 50, // 50 reqs per hr per IP
    message: { error: "Hourly limit exceeded, Please try again later" },
});

// In-memory cache for repeated requests
const requestCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Simple authentication middleware (optional but recommended)
const apiKeyAuth = (req, res, next) => {
    const apiKey = req.headers["x-api-key"];

    // If you want to require API keys from your frontend
    if (process.env.REQUIRE_API_KEY === "true") {
        if (!apiKey || apiKey !== process.env.FRONTEND_API_KEY) {
            return res.status(401).json({ error: "Unauthorized" });
        }
    }

    next();
};

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const pdfExtract = new PDFExtract();

// Health check endpoint (no rate limit)
app.get("/health", (req, res) => {
    res.json({ status: "ok" });
});

// Request validation middleware
const validateRequest = (req, res, next) => {
    // Check file size
    if (req.files?.pdf && req.files.pdf.size > 10 * 1024 * 1024) {
        return res.status(400).json({ error: "PDF file too large (max 10MB)" });
    }

    // Validate rules
    if (req.body?.rules) {
        try {
            const rules = JSON.parse(req.body.rules);
            if (!Array.isArray(rules) || rules.length === 0) {
                return res.status(400).json({ 
                    error: "Rules must be a non-empty array" 
                });
            }
            if (rules.length > 20) {
                return res.status(400).json({ 
                    error: "Maximum 20 rules allowed" 
                });
            }
            // Check each rule length
            for (const rule of rules) {
                if (typeof rule !== "string" || rule.length > 500) {
                    return res.status(400).json({ 
                        error: "Each rule must be a string under 500 characters" 
                    });
                }
            }
        } catch (err) {
            return res.status(400).json({ 
                error: "Invalid rules format" 
            });
        }
    }

    next();
};

// Generate cache key
function getCacheKey(textHash, rules) {
    return `${textHash}_${JSON.stringify(rules)}`;
}

// Simple hash function
function simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash;
    }
    return hash.toString();
}

// Clean old cache entries
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of requestCache.entries()) {
        if (now - value.timestamp > CACHE_TTL) {
            requestCache.delete(key);
        }
    }
}, 60000); // Clean every minute

// POST /check — Upload PDF + Check Rules
app.post(
    "/check",
    checkLimiter, // Rate limiting
    strictLimiter, // Stricter hourly limit
    apiKeyAuth, // API key check
    validateRequest, // Validation
    async (req, res) => {
        try {
            // Validate inputs
            if (!req.files?.pdf) {
                return res.status(400).json({ error: "PDF file missing" });
            }

            if (!req.body?.rules) {
                return res.status(400).json({ error: "Rules missing" });
            }

            const rules = JSON.parse(req.body.rules);
            const buffer = req.files.pdf.data;

            // Extract PDF Text via pdf.js-extract
            let extracted;
            try {
                extracted = await pdfExtract.extractBuffer(buffer);
            } catch (err) {
                console.error("PDF Extract Error:", err);
                return res.status(500).json({
                    error: "Failed to extract text from PDF",
                    details: err.toString(),
                });
            }

            // Join all text content from all pages
            const fullText = extracted.pages
                .map((page) => page.content.map((c) => c.str).join(" "))
                .join("\n");

            // Check text size limit (prevent huge documents)
            if (fullText.length > 100000) {
                return res.status(400).json({
                    error: "Document too large. Maximum 100,000 characters allowed",
                });
            }

            // Check cache
            const textHash = simpleHash(fullText);
            const cacheKey = getCacheKey(textHash, rules);
            const cached = requestCache.get(cacheKey);
            if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
                console.log("Returning cached result");
                return res.json(cached.data);
            }

            // Build Gemini Prompt
            const prompt = `
                You are an AI document checker.

                DOCUMENT TEXT:
                """
                ${fullText}
                """

                RULES TO CHECK:
                ${rules.map((r, i) => `${i + 1}. ${r}`).join("\n")}

                For each rule, return a JSON array like:

                [
                {
                    "rule": "string",
                    "status": "pass" or "fail",
                    "evidence": "short sentence from document",
                    "reasoning": "short explanation",
                    "confidence": 0-100
                }
                ]

                Return ONLY valid JSON.
            `;

            // Call Gemini
            let response;
            try {
                const model = genAI.getGenerativeModel({
                    model: "gemini-2.0-flash",
                });

                // Set a timeout for API call
                const timeoutPromise = new Promise((_, reject) => {
                    setTimeout(() => reject(new Error("API timeout")), 30000);
                });

                response = await Promise.race([
                    model.generateContent(prompt),
                    timeoutPromise,
                ]);
            } catch (err) {
                console.error("Gemini API Error:", err);
                return res.status(500).json({ 
                    error: "Gemini request failed",
                    details: err.toString()
                });
            }

            // Extract text from Gemini response
            let text;
            try {
                text = await response.response.text();
            } catch (err) {
                console.error("Gemini text extraction failed:", err);
                return res.status(500).json({
                    error: "Could not read Gemini response",
                    details: err.toString(),
                });
            }

            // Parse JSON Safely
            let jsonOutput = null;
            try {
                const trimmed = text.trim();

                if (trimmed.startsWith("[")) {
                    jsonOutput = JSON.parse(trimmed);
                } else {
                    const first = trimmed.indexOf("[");
                    const last = trimmed.lastIndexOf("]");
                    if (first !== -1 && last !== -1) {
                        jsonOutput = JSON.parse(trimmed.slice(first, last + 1));
                    } else {
                        return res.status(500).json({
                            error: "LLM output is not valid JSON",
                            raw: text,
                        });
                    }
                }
            } catch (err) {
                return res.status(500).json({
                    error: "Failed to parse JSON from Gemini",
                    raw: text,
                    details: err.toString(),
                });
            }

            // Normalize Output
            const normalized = jsonOutput.map((item) => ({
                rule: item.rule ?? "",
                status: item.status?.toLowerCase() === "pass" ? "pass" : "fail",
                evidence: item.evidence ?? "",
                reasoning: item.reasoning ?? "",
                confidence: Number.isFinite(item.confidence)
                    ? Math.max(0, Math.min(100, item.confidence))
                    : 50,
            }));

            requestCache.set(cacheKey, {
                data: normalized,
                timestamp: Date.now()
            })

            return res.json(normalized);
        } catch (err) {
            console.error("Unexpected Server Error:", err);
            res.status(500).json({ 
                error: "Server crashed",
                details: err.toString()
            });
        }
    }
);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Backend running on http://localhost:${PORT}`);
});