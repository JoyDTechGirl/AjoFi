"use client";

import { useState } from "react";

const answers: Record<string, Record<string,string>> = {
  English: {
    "What is Ajo?": "Ajo is a community savings system where members contribute regularly and take turns receiving the pooled money.",
    "Is my money safe?": "Contributions are recorded through Solana transactions and smart contract rules control the savings process. Review group rules before joining. This hackathon MVP has not undergone a security audit.",
    "How do I join?": "Connect your wallet, explore available groups, review the amount and rules, then complete the required contribution."
  },
  Hausa: {
    "What is Ajo?": "Ajo tsarin tanadin kudi ne na hadin gwiwa inda mambobi ke bayar da gudummawa kuma su karbi kudin a bi da bi.",
    "Is my money safe?": "Ana yin rubutun gudummawa ta hanyar hada-hadar Solana. Dokokin kwangila mai hikima suna kula da tsarin tanadi.",
    "How do I join?": "Haɗa wallet, bincika ƙungiyoyi, duba ƙa'idodin, sannan ka ba da gudummawa."
  },
  Igbo: {
    "What is Ajo?": "Ajo bụ usoro nchekwa ego ọnụ ebe ndị otu na-enye ego ma na-anata ego ahụ n'usoro.",
    "Is my money safe?": "A na-edekọ onyinye site na azụmahịa Solana. Iwu kontrakt siri ike na-achịkwa usoro nchekwa ego.",
    "How do I join?": "Jikọọ obere akpa ego gị, lee otu dị, nyochaa iwu ya, wee nye onyinye achọrọ."
  },
  Yoruba: {
    "What is Ajo?": "Ajo jẹ́ ètò ìfowópamọ́ àpapọ̀ tí àwọn ọmọ ẹgbẹ́ máa ń kó owó jọ, tí wọ́n sì máa ń gba a ní ìtẹ̀síwájú.",
    "Is my money safe?": "Àwọn àfikún wọ́n kọ sílẹ̀ nípasẹ̀ ìdúnà Solana; àwọn òfin adehun ọlọgbọn máa ń ṣakoso ìfowópamọ́.",
    "How do I join?": "So apo owo rẹ, wo awọn ẹgbẹ to wa, yan ọkan, ki o san àfikún tó yẹ."
  },
  Pidgin: {
    "What is Ajo?": "Ajo na community savings where members dey contribute regularly and everybody dey receive the pooled money by turn.",
    "Is my money safe?": "Dem record contribution for Solana and smart contract dey control the savings process. Check group rules before you join.",
    "How do I join?": "Connect your wallet, check available groups, review the rules and amount, then complete your contribution."
  }
};

export function AjoAgent() {
  const [open,setOpen] = useState(false);
  const [language,setLanguage] = useState("English");
  const [message,setMessage] = useState(answers.English["What is Ajo?"]);

  const ask = (question:string) => {
    setMessage(answers[language][question]);
  };

  const speak = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(message));
  };

  return <div className="assistant">
    {open && <div className="assistant-panel">
      <div className="assistant-head"><strong>AjoFi Guide</strong><div style={{fontSize:12,marginTop:4}}>Ask in a supported language</div></div>
      <div className="assistant-body">{message}</div>
      <div className="assistant-actions">
        {["English","Hausa","Igbo","Yoruba","Pidgin"].map(name=> <button key={name} onClick={()=>{setLanguage(name);setMessage(name==="English"?answers.English["What is Ajo?"]:`${name} selected. Choose a question below.`)}}>{name}</button>)}
      </div>
      <div className="assistant-actions">
        {["What is Ajo?","Is my money safe?","How do I join?"].map(q=> <button key={q} onClick={()=>ask(q)}>{q}</button>)}
        <button onClick={speak}>Voice</button>
      </div>
    </div>}
    <button className="assistant-toggle" aria-label="Open AjoFi guide" onClick={()=>setOpen(v=>!v)}>Ajo</button>
  </div>;
}
