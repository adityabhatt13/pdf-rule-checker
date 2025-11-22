import React, { useState, useEffect } from "react";
import { ThemeProvider, createGlobalStyle } from "styled-components";
import { lightTheme, darkTheme } from "./theme";
import Header from "./components/Header";
import UploadSection from "./components/UploadSection";
import RulesSection from "./components/RulesSection";
import ResultsTable from "./components/ResultsTable";
import DarkModeToggle from "./components/DarkModeToggle";
import styled from "styled-components";

const GlobalStyle = createGlobalStyle`
  *,*::before,*::after { box-sizing: border-box; }
  html,body,#root { 
    margin:0; 
    padding:0; 
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial; 
  }
  body {
    background: ${({theme}) => theme.bodyBg};
    background-repeat: no-repeat;
    background-size: cover;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    color: ${({theme}) => theme.text};
    transition: background .25s ease, color .25s ease;
  }

  /* nice small reset for tables and buttons */
  table { border-collapse: collapse; width: 100%; }
  button { font-family: inherit; }
`;

const PageWrap = styled.div`
  min-height: 100vh;
  padding: 1rem;
  display: flex;
  justify-content: center;
`;

const Container = styled.div`
  width: 100%;
  max-width: 1200px;
  background: ${({theme}) => theme.containerBg};
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(2,6,23,0.45);
  overflow: hidden;
  backdrop-filter: blur(6px);
`;

const MainPad = styled.div`
  padding: 2rem;
`;

const API_BASE = import.meta.env.VITE_API_URL;

export default function App() {
  // theme
  const [themeName, setThemeName] = useState(() => {
    try {
      return localStorage.getItem("pdf-rule-theme") || "light";
    } catch {
      return "light";
    }
  });
  const theme = themeName === "dark" ? darkTheme : lightTheme;

  useEffect(() => {
    try { 
      localStorage.setItem("pdf-rule-theme", themeName); 
    } catch {
      console.error("Failed to save theme to localStorage");
    }
  }, [themeName]);

  // shared state
  const [pdf, setPdf] = useState(null);
  const [rules, setRules] = useState(["", "", ""]);
  const [results, setResults] = useState([]);
  const [isChecking, setIsChecking] = useState(false);

  // handlers passed down
  const updateRule = (idx, value) => {
    setRules(prev => {
      const copy = [...prev];
      copy[idx] = value;
      return copy;
    });
  };

  const addRule = () => setRules(prev => [...prev, ""]);
  const removeRule = (index) => setRules(prev => prev.filter((_, i) => i !== index));

  // The check function: unchanged logic but returns data to setResults
  const handleCheck = async () => {
    if (!pdf) return alert("Upload a PDF");
    const filledRules = rules.filter(r => r.trim() !== "");
    if (filledRules.length === 0) return alert("Please add at least one rule");

    setIsChecking(true);
    try {
      const formData = new FormData();
      formData.append("pdf", pdf);
      formData.append("rules", JSON.stringify(filledRules));

      const res = await fetch(`${API_BASE}/check`, {
        method: "POST",
        body: formData
      });

      const data = await res.json();
      // Expecting an array of results
      setResults(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error checking document:", err);
      alert("Error checking document. Please try again.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <PageWrap>
        <Container>
          <Header themeName={themeName} setThemeName={setThemeName} />
          <MainPad>
            <UploadSection pdf={pdf} setPdf={setPdf} theme={theme} />

            <RulesSection
              rules={rules}
              updateRule={updateRule}
              addRule={addRule}
              removeRule={removeRule}
            />

            <div style={{ marginTop: 12, width: "100%" }}>
              <button
                onClick={handleCheck}
                disabled={isChecking || !pdf}
                style={{
                  background: isChecking || !pdf ? "#9ca3af" : theme.primaryGradient,
                  width: "100%",
                  color: "white",
                  padding: "1rem 1.5rem",
                  borderRadius: 12,
                  fontWeight: 600,
                  fontSize: "1rem",
                  border: "none",
                  cursor: isChecking || !pdf ? "not-allowed" : "pointer",
                  boxShadow: isChecking || !pdf ? "none" : "0 4px 15px rgba(102, 126, 234, 0.25)",
                  transition: "all .2s"
                }}
              >
                {isChecking ? "Analyzing Document..." : "Check Document Compliance"}
              </button>
            </div>

            <ResultsTable results={results} />
          </MainPad>
        </Container>
      </PageWrap>
    </ThemeProvider>
  );
}
