# PDF Rule Checker

A full‑stack app that lets you upload a PDF and check it against custom compliance rules using Google Gemini. The backend extracts text from PDFs and asks Gemini to evaluate each rule. The frontend provides a simple UI to upload a file, enter rules, and view pass/fail results.

## Features
- **Upload PDF** (max 10MB)
- **Enter multiple rules** (up to 20; each ≤ 500 chars)
- **AI evaluation** via Google Gemini
- **Per‑rule results**: status, evidence, reasoning, confidence
- **Dark/light theme** UI
- **Rate limiting, CORS, Helmet** for basic security
- **In‑memory caching** of recent identical requests for faster rechecks

## Tech Stack
- **Frontend**: React 19, Vite, styled‑components, lucide‑react, @theme‑toggles/react
- **Backend**: Node.js (ESM), Express 5, pdf.js‑extract, @google/generative‑ai, express‑fileupload, express‑rate‑limit, helmet, cors, dotenv

## Project Structure
```
pdf-rule-checker/
  backend/
    index.js
    package.json
    .env               # you create this
  frontend/
    src/
      App.jsx
      components/
        UploadSection.jsx
        RulesSection.jsx
        DarkModeToggle.jsx
      theme.js
    package.json
  README.md
```

## Prerequisites
- Node.js 18+
- A Google Gemini API Key

## Environment Variables (backend/.env)
Create `backend/.env` with at least:
```
GEMINI_API_KEY=your_gemini_key_here
PORT=5000
# Optional, recommended to match your frontend dev URL
FRONTEND_URL=http://localhost:5173

# Optional simple auth between frontend and backend
# Set REQUIRE_API_KEY=true to enforce the header x-api-key from frontend
# and define what key to expect from the frontend
REQUIRE_API_KEY=false
FRONTEND_API_KEY=some-frontend-key
```
Notes:
- If `REQUIRE_API_KEY=true`, the frontend must send `x-api-key: <FRONTEND_API_KEY>` on requests.
- Default CORS origin falls back to `https://localhost:5173` if `FRONTEND_URL` is not set. Set `FRONTEND_URL` to avoid mixed-scheme issues.

## Environment Variables (frontend/.env)
Create `frontend/.env` (not committed) with:
```
VITE_API_URL=http://localhost:5000
```
Notes:
- The frontend reads `VITE_API_URL` at build/dev server start using `import.meta.env.VITE_API_URL`.
- After changing `.env`, restart `npm run dev` in `frontend/` so changes take effect.

## Setup
### 1) Backend
```
cd backend
npm install
# Run
node index.js
# Server: http://localhost:5000
```

### 2) Frontend
```
cd frontend
npm install
echo VITE_API_URL=http://localhost:5000 > .env
npm run dev
# Vite dev server (default): http://localhost:5173
```

## Using the App
1. Start backend (`node index.js`).
2. Start frontend (`npm run dev`).
3. Open the frontend in your browser.
4. Upload a PDF and enter one or more rules (e.g., "Document must include executive summary").
5. Click "Check Document Compliance" to get results.

## API
### POST /check
Evaluate a PDF against rules.

- Rate limits: 10 requests/15min and 50 requests/hour per IP (combined middleware)
- Timeout: ~30s for the LLM call
- File size limit: 10MB
- Rules: array length 1–20; each rule ≤ 500 chars

Request (multipart/form-data):
- `pdf`: the PDF file (required)
- `rules`: JSON stringified array of strings, e.g. `["Rule one", "Rule two"]`

Example curl:
```
curl -X POST http://localhost:5000/check \
  -H "Accept: application/json" \
  -F "pdf=@/path/to/file.pdf" \
  -F 'rules=["Document must include executive summary","Include author name"]'
```
If API key is required:
```
  -H "x-api-key: some-frontend-key"
```

Response (200):
```json
[
  {
    "rule": "Document must include executive summary",
    "status": "pass",
    "evidence": "...short excerpt...",
    "reasoning": "...short explanation...",
    "confidence": 82
  }
]
```

Errors (examples):
- 400: `{"error":"PDF file too large (max 10MB)"}`
- 400: `{"error":"Rules must be a non-empty array"}`
- 401: `{"error":"Unauthorized"}` (when API key required)
- 429: `{"error":"Too many requests, please try again later"}`
- 500: `{"error":"Gemini request failed"}`
- 500: `{"error":"LLM output is not valid JSON"}` with `raw` for debugging

### GET /health
Simple health check. Returns `{ "status": "ok" }`.

## Frontend Configuration
- The frontend calls the backend using `import.meta.env.VITE_API_URL` (e.g., `http://localhost:5000`).
- Set this in `frontend/.env` as `VITE_API_URL=...` before running `npm run dev`.
- For deployments, configure the environment at build time with the same `VITE_API_URL` key.

## Caching
- The backend caches responses for identical `(documentTextHash + rules)` for 5 minutes.
- Cached responses return instantly while fresh.

## Security & Limits
- Helmet and CORS are enabled.
- Optional `x-api-key` header enforcement.
- Rate limiting (IP-based) and file size limit.
- Input validation on rules (count and length) and PDFs (presence and size).

## Troubleshooting
- **CORS errors**: Set `FRONTEND_URL` in `backend/.env` to match your dev URL (e.g., `http://localhost:5173`). Restart backend.
- **401 Unauthorized**: If `REQUIRE_API_KEY=true`, ensure frontend sends `x-api-key` header that matches `FRONTEND_API_KEY`.
- **429 Too many requests**: You hit the rate limit. Wait or reduce request frequency.
- **Gemini errors/timeout**: Check `GEMINI_API_KEY`, network connectivity, and that the model `gemini-2.0-flash` is available to your key.
- **LLM JSON parse errors**: The backend attempts to extract and parse JSON; inspect `raw` in the error response to diagnose prompt/model output.
- **Frontend env not applied**: If `VITE_API_URL` changes, stop and re-run `npm run dev` so Vite reloads environment variables.

## Production Notes
- Add proper logging, persistence, and external cache if needed.
- Consider auth, HTTPS, and secret management for deployment.
- Frontend API URL should come from environment at build time.
- Add scripts to backend `package.json` (e.g., `start`), process manager (PM2), and health checks for your platform.

  ## Images
  **Desktop View (Light Mode)**:
  <img width="947" height="449" alt="image" src="https://github.com/user-attachments/assets/f2cec3e7-8d3a-48d7-ae0c-51cacac4417b" />
  <img width="1894" height="894" alt="image" src="https://github.com/user-attachments/assets/55966db7-a5b8-4f02-984c-3519becb9930" />

  **Desktop View (Dark Mode)**:
  <img width="1891" height="897" alt="image" src="https://github.com/user-attachments/assets/4eb558ea-9d09-4f61-9129-1d7bfd5b0963" />
  <img width="1888" height="890" alt="image" src="https://github.com/user-attachments/assets/345c45f0-cace-4a4e-ab75-6e8bfe1fa48e" />

  **Mobile View (Light Mode)**:


  <img width="440" height="790" alt="image" src="https://github.com/user-attachments/assets/bac85feb-cfc0-4bda-a4ce-ce5895b6113c" />
  <img width="436" height="786" alt="image" src="https://github.com/user-attachments/assets/e9f61f2c-2a97-44f9-8e5c-dda3396bb740" />

  **Mobile View (Dark Mode)**:


  <img width="440" height="785" alt="image" src="https://github.com/user-attachments/assets/91cf081f-96bd-4155-b73a-903f62e492da" />
  <img width="437" height="779" alt="image" src="https://github.com/user-attachments/assets/3c22aa59-c520-43c2-8bbd-5dacee9917a0" />


