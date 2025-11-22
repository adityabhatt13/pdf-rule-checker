import React from "react";
import styled from "styled-components";
import { FileText } from "lucide-react";
import DarkModeToggle from "./DarkModeToggle";

const HeaderWrap = styled.div`
  background: ${({theme}) => theme.primaryGradient};
  padding: 2rem;
  color: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

export default function Header({ themeName, setThemeName }){
  return (
    <HeaderWrap>
      <div style={{display:"flex", alignItems:"center", gap:16}}>
        <FileText style={{width:48, height:48}} />
        <div>
          <h1 style={{margin:0, fontSize:20}}>PDF Rule Checker</h1>
          <p style={{margin:0, opacity:0.9}}>AI-powered compliance verification</p>
        </div>
      </div>
      <div>
        <DarkModeToggle themeName={themeName} setThemeName={setThemeName} />
      </div>
    </HeaderWrap>
  );
}
