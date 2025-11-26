import React from "react";
import styled from "styled-components";
import { Upload } from "lucide-react";

const Wrap = styled.div`
  margin-bottom: 1.25rem;
`;

const UploadBox = styled.label`
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: center;
  border: 2px dashed ${({ $hasFile, theme }) =>
    $hasFile ? theme.active : theme.dashed};
  border-radius: 12px;
  padding: 2rem;
  cursor: pointer;
  background: ${({ $hasFile, theme }) =>
    $hasFile ? theme.activeCard : theme.cardBg};
  transition: all 0.18s ease;
  text-align: center;
`;

export default function UploadSection({ pdf, setPdf }) {
  return (
    <Wrap>
      <label style={{display:"block", fontSize:14, fontWeight:600, marginBottom:8}}>Upload Document</label>

      <div style={{position:"relative"}}>
        <input
          id="pdf-upload"
          type="file"
          accept="application/pdf"
          style={{display:"none"}}
          onChange={(e) => setPdf(e.target.files?.[0] || null)}
        />
        <UploadBox htmlFor="pdf-upload" $hasFile={!!pdf}>
          <Upload style={{width:20, height:20, color:"#9ca3af"}} />
          <div>
            <p style={{margin:0, fontWeight:500}}>{pdf ? pdf.name : "Click to upload PDF"}</p>
            <p style={{margin: "6px 0 0", fontSize:13, color:"#6b7280"}}>{pdf ? "File selected" : "or drag and drop"}</p>
          </div>
        </UploadBox>
      </div>
    </Wrap>
  );
}
