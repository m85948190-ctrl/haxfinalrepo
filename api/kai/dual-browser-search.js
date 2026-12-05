import { browser } from "hatchable";

export const access = "public";
export const methods = ["POST"];

const ENGINES = [
  { id: "algochat", name: "AlgoChat", url: "https://algochat.app/" },
  { id: "rok", name: "ROK", url: "https://rok.rokteam.org/" },
  { id: "duck", name: "Duck.ai", url: "https://duck.ai/" },
  { id: "lorikroo", name: "Lorik Roo", url: "https://www.lorikroo.com/ai-chat" }
];
const clean = (v, max=7000) => String(v ?? "").replace(/\u0000/g,"").replace(/\s+/g," ").trim().slice(0,max);
const delay = ms => new Promise(resolve => setTimeout(resolve,ms));

async function askSite(engine, query) {
  try {
    return await browser.session(async page => {
      await page.setViewport({width:1365,height:900});
      await page.goto(engine.url,{waitUntil:"domcontentloaded"});
      await delay(1800);
      // ROK sometimes opens its settings sheet on a fresh guest session; close it before typing.
      if(engine.id==="rok"){
        // Fresh ROK guest sessions can show both the Prometheus announcement and settings drawer.
        try{await page.click('button[aria-label="Dismiss announcement"]');await delay(500);}catch{}
        try{await page.click('button[aria-label="Close settings"]');await delay(500);}catch{}
      }
      const controls = await page.evaluate(() => {
        const visible = el => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
        return Array.from(document.querySelectorAll('textarea,input:not([type="password"]),[contenteditable="true"],[role="textbox"]'))
          .filter(visible).map((el,index)=>({
            index,tag:el.tagName.toLowerCase(),id:el.id||"",name:el.getAttribute("name")||"",
            placeholder:el.getAttribute("placeholder")||"",aria:el.getAttribute("aria-label")||"",
            role:el.getAttribute("role")||"",type:(el.getAttribute("type")||"").toLowerCase()
          }));
      });
      const target=controls.find(x=>/message input/i.test(x.aria))
        || controls.find(x=>/ask algochat anything/i.test(x.placeholder))
        || controls.find(x=>x.tag==="textarea"&&/message|chat|prompt|question/i.test([x.placeholder,x.aria].join(" ")))
        || controls.find(x=>x.tag==="textarea")
        || controls.find(x=>x.tag==="div")
        || controls.find(x=>x.tag==="input");
      if(!target){
        const pageTitle=await page.title();
        const pageText=await page.evaluate(()=>document.body?.innerText||"");
        const upstreamDown=/cloudflare tunnel error|error 1033|host error/i.test(pageTitle+" "+pageText);
        return {ok:false,engine:engine.name,url:await page.url(),title:pageTitle,error:upstreamDown?"Provider host is returning a Cloudflare Tunnel error (HTTP 530); this is an upstream outage, not a HAxBRO input blocker.":"No visible guest chat input was found.",response:""};
      }
      const selector=target.id?"#"+target.id:
        target.name?target.tag+'[name="'+target.name.replace(/"/g,'\\"')+'"]':
        target.role?target.tag+'[role="'+target.role+'"]':
        target.placeholder?target.tag+'[placeholder="'+target.placeholder.replace(/"/g,'\\"')+'"]':
        target.aria?target.tag+'[aria-label="'+target.aria.replace(/"/g,'\\"')+'"]':
        target.tag;
      const before=await page.evaluate(()=>document.body?.innerText||"");
      await page.click(selector);
      await page.type(selector,query,{delay:18});
      const submit=await page.evaluate(()=>{
        const visible=el=>!!(el&&(el.offsetWidth||el.offsetHeight||el.getClientRects().length));
        const buttons=Array.from(document.querySelectorAll("button")).filter(b=>visible(b)&&!b.disabled);
        const exact=buttons.find(b=>/^(ask|send|submit|search)$/i.test((b.innerText||"").trim()));
        const labelled=buttons.find(b=>/send message|submit|^ask$|^send$|^search$/i.test(b.getAttribute("aria-label")||""));
        const typed=buttons.find(b=>b.getAttribute("type")==="submit");
        const b=labelled||exact||typed;
        if(!b)return false;
        b.click();
        return true;
      });
      if(!submit){
        const enterSent=await page.evaluate(()=>{
          const el=document.activeElement;
          if(!el)return false;
          el.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",code:"Enter",bubbles:true}));
          el.dispatchEvent(new KeyboardEvent("keyup",{key:"Enter",code:"Enter",bubbles:true}));
          return true;
        });
        if(!enterSent)return {ok:false,engine:engine.name,url:await page.url(),title:await page.title(),error:"The guest chat send control was missing or disabled.",response:""};
      }
      await delay(engine.id==="algochat"?9000:12000);
      const snapshot=await page.evaluate((original,site)=>{
        const raw=document.body?.innerText||"";
        const body=raw.replace(/\r/g,"");
        let answer="";
        if(site==="rok"){
          // Read the latest assistant message from ROK's actual message card.
          // Do not slice document.body: settings drawers and navigation text can follow the answer.
          const assistantCards=Array.from(document.querySelectorAll(".rok-msg.rok-msg-bot .rok-msg-content"));
          const latest=assistantCards[assistantCards.length-1];
          if(latest){
            const readable=latest.cloneNode(true);
            readable.querySelectorAll("button,[role=button]").forEach(node=>node.remove());
            const blocks=Array.from(readable.querySelectorAll("p,pre,li,blockquote,h1,h2,h3,h4"));
            answer=(blocks.length?blocks.map(node=>node.innerText||node.textContent||"").join("\n"):(readable.innerText||readable.textContent||"")).trim();
          }
        }else{
          const assistant=Array.from(document.querySelectorAll(
            '[data-slot="message"][data-align="start"],[data-message-author-role="assistant"],[data-testid*="answer"],[data-testid*="response"],[class*="assistant-message"],[class*="message-assistant"]'
          )).map(el=>(el.querySelector('[data-slot="bubble"]')?.innerText||el.innerText||"").trim()).filter(Boolean);
          answer=assistant.slice(-1)[0]||"";
          if(!answer){
            const idx=body.lastIndexOf(original);
            if(idx>=0)answer=body.slice(idx+original.length).split(/\n(?:Scroll to end|Regenerate|Copy|Share|New Chat|Ask anything)/i)[0].trim();
          }
        }
        const links=Array.from(document.querySelectorAll('a[href]')).map(a=>({title:(a.innerText||a.textContent||"").trim().slice(0,160),url:a.href}))
          .filter(x=>x.title&&/^https?:/i.test(x.url)&&!new URL(x.url).hostname.endsWith(location.hostname)).slice(0,8);
        return {body:body.slice(-8500),answer,links};
      },query,engine.id);
      const response=clean(snapshot.answer,6500);
      const blocked=/captcha|access denied|automated requests|sign in to continue|log in to continue|create an account to continue/i.test(snapshot.body.slice(-1400));
      const promptEcho=response.toLowerCase().includes(query.toLowerCase());
      const uiOnly=/^(?:scroll to end|regenerate|copy|share|loading|thinking|search conversations|search computer model|search anything get fast and accurate answers from the most trusted sources.*|new session|what do you want to know\??)$/i.test(response)
        ||/get fast and accurate answers from the most trusted sources|hand off with computer/i.test(response);
      const providerError=/(?:the model returned an empty response|empty message\\s+retry|response could not be generated|temporarily unavailable|unexpected error occurred|something went wrong|please try again|error code [a-z0-9]+)/i.test(response);
      // Short answers such as "4" are valid; reject only empty/UI/echo/error content.
      const rokLanding=/halfway there|build something|write or edit|plan a trip|explain an idea|sign up for web search/i.test(snapshot.body);
      const rokLooksLikeReply=engine.id!=="rok" || (!rokLanding && response.length<=6500);
      const valid=!blocked&&!providerError&&response.length>0&&!promptEcho&&!uiOnly&&rokLooksLikeReply;
      return {ok:valid,engine:engine.name,url:await page.url(),title:await page.title(),response:valid?response:"",links:snapshot.links||[],error:valid?null:(blocked?"The site required sign-in or restricted automated access.":"No distinct assistant reply was visible after submission."),diagnostics:{answerChars:response.length,promptEcho,bodyChars:snapshot.body.length}};
    });
  } catch(error) {
    return {ok:false,engine:engine.name,url:engine.url,response:"",links:[],error:clean(error?.message||error,500)};
  }
}

export default async function(req,res){
  if(req.method!=="POST")return res.status(405).json({ok:false,error:"POST required"});
  const query=clean(req.body?.query,1200);
  if(!query)return res.status(400).json({ok:false,error:"query is required"});
  // Send the user's actual turn verbatim. ROK returns empty replies when extra wrapper labels are prepended.
  // Strip only the orchestration suffix from the test prompt; the providers receive the question itself.
  let browserPrompt=clean(query,6500);
  const routingHints=["Ask both ROK","Ask both AlgoChat","Show each AI's original response","Do not invent or fill in missing responses"];
  const hintPositions=routingHints.map(h=>browserPrompt.toLowerCase().indexOf(h.toLowerCase())).filter(i=>i>0);
  if(hintPositions.length)browserPrompt=browserPrompt.slice(0,Math.min(...hintPositions)).trim();
  // Use the last smoke-tested provider first, then fail over in order. Stop as soon as a real answer is verified;
  // this keeps mobile replies fast while retaining all configured providers as recovery options.
  const results=[];
  for(const engine of ENGINES){
    const result=await askSite(engine,browserPrompt);
    results.push(result);
    if(result.ok&&result.response)break;
  }
  const successful=results.filter(x=>x.ok&&x.response);
  const sources=results.filter(x=>x.ok).flatMap(x=>(x.links||[]).map(link=>({...link,source:x.engine})))
    .filter((x,i,a)=>a.findIndex(y=>y.url===x.url)===i).slice(0,12);
  const answerContext=successful.map(x=>({engine:x.engine,title:x.title,response:x.response,url:x.url,links:x.links||[]}));
  return res.status(200).json({
    ok:successful.length>0,query,providerQuery:browserPrompt,mode:"sequential-guest-failover",
    providerCount:ENGINES.length,attemptedCount:results.length,engines:results,answerContext,sources,
    failures:results.filter(x=>!x.ok).map(x=>({engine:x.engine,error:x.error||"No answer returned"})),
    note:"Guest providers are tried in order. The first verified answer is returned; remaining providers stay available as failover options. HAxBRO never invents a missing provider response."
  });
}