import React, { useRef, useEffect } from "react";
import styled from "styled-components";
import { CheckCircle, XCircle, AlertCircle } from "lucide-react";

/* Container that will be scrolled into view */
const ResultsWrap = styled.div`
  margin-top: 1.5rem;
  border-top: 1px solid ${({theme}) => theme.border};
  background: ${({theme}) => theme.subtle};
  padding: 1rem;
`;

const Card = styled.div`
  background: ${({theme}) => theme.cardBg};
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  overflow: hidden;
`;

/* horizontal scroller for mid-sized screens */
const TableScroller = styled.div`
  overflow-x: auto;
`;

/* mobile card styles via media query below */
const StyledTable = styled.table`
  width:100%;
  border-collapse: collapse;
  thead tr {
    background: ${({theme}) => theme.subtle};
    border-bottom: 1px solid ${({theme}) => theme.border};
  }

  td, th {
    padding: 1rem 1.5rem;
    text-align: left;
    vertical-align: top;
  }

  td { color: ${({theme}) => theme.text}; }

  .status-pill {
    display:inline-flex;
    align-items:center;
    gap:8px;
    padding: 6px 10px;
    border-radius: 9999px;
    font-weight:600;
    font-size: 12px;
    border: 1px solid ${({theme}) => theme.border};
  }

  /* mobile transform to stacked cards */
  @media (max-width: 640px) {
    thead { display: none; }
    tr { display:block; border: 1px solid ${({theme}) => theme.border}; border-radius:12px; padding: 12px; background: ${({theme}) => theme.cardBg}; }
    td { display:block; padding: 8px 12px !important; }
    td::before { content: attr(data-label); display:block; font-weight:700; color: ${({theme}) => theme.muted}; font-size:12px; margin-bottom:6px; text-transform:uppercase; letter-spacing:0.04em; }
  }
`;

/* confidence wrapper */
const ConfidenceWrapper = styled.div`
  width:100%;
  background: ${({theme}) => theme.border};
  border-radius: 9999px;
  height: 16px;
  overflow: hidden;
  box-sizing: border-box;
`;

const ConfidenceBar = styled.div`
  height: 100%;
  display:flex;
  align-items:center;
  justify-content:center;
  color: white;
  font-size: 12px;
  white-space: nowrap;
  box-sizing: border-box;
  transition: width .6s cubic-bezier(.2,.9,.3,1);
`;

function getStatusIcon(status) {
  switch ((status || "").toLowerCase()) {
    case "pass": return <CheckCircle size={16} color="#16a34a"/>;
    case "fail": return <XCircle size={16} color="#ef4444"/>;
    case "warning": return <AlertCircle size={16} color="#d97706"/>;
    default: return null;
  }
}

export default function ResultsTable({ results = [] }) {
  const ref = useRef(null);

  // reliable auto-scroll after results change and DOM rendered
  useEffect(() => {
    if (results.length > 0 && ref.current) {
      // scroll container into view
      ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [results]);

  if (!results || results.length === 0) return null;

  return (
    <ResultsWrap ref={ref}>
      <h3 style={{ marginTop: 0, marginBottom: "1rem" }}>Compliance Results</h3>

      <Card>
        <TableScroller>
          <StyledTable>
            <thead>
              <tr>
                <th>Rule</th>
                <th>Status</th>
                <th>Evidence</th>
                <th>Reasoning</th>
                <th>Confidence</th>
              </tr>
            </thead>

            <tbody>
              {results.map((r, i) => {
                // Clamp confidence safely 0..100 and parse numbers or strings
                const numeric = Number(r.confidence);
                const safeConfidence = Math.min(Math.max(Number.isFinite(numeric) ? numeric : (parseInt(r.confidence) || 0), 0), 100);

                // color for bar
                const barColor = safeConfidence >= 80 ? "#22c55e" : safeConfidence >= 50 ? "#eab308" : "#ef4444";

                return (
                  <tr key={i}>
                    <td data-label="Rule">{r.rule}</td>

                    <td data-label="Status">
                      <span className="status-pill" style={{
                        background: r.status?.toLowerCase() === "pass" ? "rgba(34,197,94,0.08)" : r.status?.toLowerCase() === "fail" ? "rgba(239,68,68,0.06)" : r.status?.toLowerCase() === "warning" ? "rgba(234,179,8,0.06)" : undefined,
                        color: r.status?.toLowerCase() === "pass" ? "#166534" : r.status?.toLowerCase() === "fail" ? "#991b1b" : r.status?.toLowerCase() === "warning" ? "#854d0e" : undefined,
                        borderColor: "transparent"
                      }}>
                        {getStatusIcon(r.status)} {r.status}
                      </span>
                    </td>

                    <td data-label="Evidence" style={{whiteSpace:"pre-wrap"}}>{r.evidence}</td>
                    <td data-label="Reasoning" style={{whiteSpace:"pre-wrap", color: "inherit", opacity:0.85}}>{r.reasoning}</td>

                    <td data-label="Confidence">
                      <ConfidenceWrapper>
                        <ConfidenceBar style={{
                          width: `${safeConfidence}%`,
                          background: barColor,
                          borderRadius: 9999,
                        }}>
                          {safeConfidence}%
                        </ConfidenceBar>
                      </ConfidenceWrapper>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </StyledTable>
        </TableScroller>
      </Card>
    </ResultsWrap>
  );
}
