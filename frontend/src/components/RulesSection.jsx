import React from "react";
import styled from "styled-components";
import { Trash2 } from "lucide-react";

const Wrap = styled.div`
  margin-bottom: 1.25rem;
`;

const Row = styled.div`
  display:flex;
  gap:8px;
  align-items:center;
  justify-content:space-between;

  @media (max-width: 640px){
    /* stack input and button side-by-side but keep compact */
    align-items:flex-start;
  }
`;

const Input = styled.input`
  flex:1;
  border: 1px solid ${({theme}) => theme.dashed};
  border-radius: 8px;
  padding: 12px 16px;
  font-size: 1rem;
  outline: none;
  transition: all .12s;
  background: ${({theme}) => theme.cardBg};
  color: ${({theme}) => theme.text};

  &:focus {
    box-shadow: 0 0 0 4px rgba(102,126,234,0.07);
    border-color: #667eea;
  }
`;

const RemoveContainer = styled.div`
  display:flex;
  gap:8px;
  align-items:center;

  .remove-btn-desktop{ display:inline-flex; }
  .remove-btn-mobile { display:none; }

  @media (max-width: 640px){
    .remove-btn-desktop { display:none !important; }
    .remove-btn-mobile { display:inline-flex !important; }
  }
`;

const SimpleButton = styled.button`
  padding:12px;
  color: #ef4444;
  background: ${({theme}) => theme.cardBg};
  border: 1px solid ${({theme}) => theme.border};
  border-radius: 8px;
  cursor:pointer;
  display:inline-flex;
  gap:8px;
  align-items:center;
  transition: all 0.3s;
  &:hover {
    border: 1px solid #ef444487;
  }
`;

export default function RulesSection({ rules, updateRule, addRule, removeRule }) {
  return (
    <Wrap>
      <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8}}>
        <label style={{fontSize:14, fontWeight:600}}>Compliance Rules</label>
        <button
          onClick={addRule}
          style={{ background:"none", border:"none", color:"#667eea", cursor:"pointer", fontWeight:500 }}
        >
          + Add Rule
        </button>
      </div>

      <div style={{display:"flex", flexDirection:"column", gap:12}}>
        {rules.map((rule, i) => (
          <Row key={i} style={{width:"100%"}}>
            <Input
              value={rule}
              placeholder="e.g., Document must include executive summary"
              onChange={(e) => updateRule(i, e.target.value)}
            />

            {rules.length > 1 && (
              <RemoveContainer>
                <SimpleButton className="remove-btn-desktop" onClick={() => removeRule(i)}>
                  <Trash2 size={16} color="#ef4444" /> Remove
                </SimpleButton>

                <SimpleButton className="remove-btn-mobile" onClick={() => removeRule(i)} style={{padding:10}}>
                  <Trash2 size={16} color="#ef4444" />
                </SimpleButton>
              </RemoveContainer>
            )}
          </Row>
        ))}
      </div>
    </Wrap>
  );
}
