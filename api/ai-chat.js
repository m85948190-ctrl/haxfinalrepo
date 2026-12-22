export const access="public";
export const methods=["POST","OPTIONS"];

const PROVIDERS={
  openai:{kind:"openai",url:"https://api.openai.com/v1/chat/completions",model:"gpt-4o-mini"},
  groq:{kind:"openai",url:"https://api.groq.com/openai/v1/chat/completions",model:"llama-3.3-70b-versatile"},
  openrouter:{kind:"openai",url:"https://openrouter.ai/api/v1/chat/completions",model:"openai/gpt-4o-mini"},
  anthropic:{kind:"anthropic",url:"https://api.anthropic.com/v1/messages",model:"claude-sonnet-4-5"},
  gemini:{kind:"gemini",url:"https://generativelanguage.googleapis.com/v1beta/models/",model:"gemini-2.5-flash"}
};
const clean=(v,n=6000)=>String(v??"").replace(/\u0000/g,"").slice(0,n);
function answerText(kind,data){
  if(kind==="anthropic")return (data.content||[]).filter(x=>x.type==="text").map(x=>x.text).join("\n").trim();
  if(kind==="gemini")return (data.candidates?.[0]?.content?.parts||[]).map(x=>x.text||"").join("\n").trim();
  return String(data?.choices?.[0]?.message?.content||"").trim();
}
export default async function(req,res){
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Access-Control-Allow-Origin","*");
  res.setHeader("Access-Control-Allow-Methods","POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers","Content-Type");
  if(req.method==="OPTIONS")return res.status(204).send("");
  if(req.method!=="POST")return res.status(405).json({ok:false,error:"POST required"});
  const body=req.body||{};
  const provider=String(body.provider||"").toLowerCase();
  const config=PROVIDERS[provider];
  const key=clean(body.apiKey,8192).trim();
  const model=clean(body.model||config?.model,180).trim();
  const message=clean(body.message,12000).trim();
  if(!config)return res.status(400).json({ok:false,error:"Choose OpenAI, Anthropic, Google Gemini, Groq or OpenRouter."});
  if(key.length<12)return res.status(400).json({ok:false,error:"Paste a valid provider API key."});
  if(!message)return res.status(400).json({ok:false,error:"Enter a message."});
  const history=Array.isArray(body.history)?body.history.slice(-12):[];
  const safeHistory=history.map(x=>({role:x?.role==="assistant"?"assistant":"user",content:clean(x?.content,5000)})).filter(x=>x.content);
  const baseSystem=clean(body.systemPrompt||"You are a helpful AI assistant. Answer clearly and accurately.",5000);
  const workspaceContext="HAxBRO WORKSPACE CAPABILITY MAP: The customer-facing workspace has Ask, Build and Search modes. App Maker lives inside Build mode; there is no separate Code Writer workspace. HAxBRO capabilities include live web search, public-page reading, X Pro / DeepX public website analysis, downloadable File Creator outputs (text/source, PDF, PowerPoint and ZIP), Decoder / Encoder transformations, App Maker project creation and modification, source-level testing, preview and user-approved publishing. A managed anonymous browser can perform supported multi-step actions on public websites; it must stop at login walls, CAPTCHA, bot protection, payments and irreversible actions. The connected ChatGPT MCP app has a separate owner-authorized tool surface for workspace inventory, saved app management, browser automation, file creation, site audit, data transformation and confirmed owner operations. This model call does not automatically have direct access to every MCP tool; only claim execution when the HAxBRO client has actually invoked and returned a tool result. The same capability map is shared, but execution depends on the active model adapter and permissions.";
  const system=(baseSystem+"\n\n"+workspaceContext).slice(0,7000);
  let timer;
  try{
    const controller=new AbortController();
    timer=setTimeout(()=>controller.abort(),30000);
    let upstream;
    if(config.kind==="anthropic"){
      const messages=[...safeHistory.map(x=>({role:x.role,content:x.content})),{role:"user",content:message}];
      upstream=await fetch(config.url,{method:"POST",signal:controller.signal,headers:{"content-type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01"},body:JSON.stringify({model,max_tokens:1600,system,messages})});
    }else if(config.kind==="gemini"){
      const contents=[...safeHistory.map(x=>({role:x.role==="assistant"?"model":"user",parts:[{text:x.content}]})),{role:"user",parts:[{text:message}]}];
      upstream=await fetch(config.url+encodeURIComponent(model)+":generateContent",{method:"POST",timeout_ms:30000,headers:{"content-type":"application/json","x-goog-api-key":key},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents,generationConfig:{temperature:0.5,maxOutputTokens:1600}})});
    }else{
      const headers={"content-type":"application/json","authorization":"Bearer "+key};
      if(provider==="openrouter"){headers["HTTP-Referer"]="https://haxbro.in";headers["X-Title"]="HAxBRO AI App";}
      const messages=[{role:"system",content:system},...safeHistory,{role:"user",content:message}];
      upstream=await fetch(config.url,{method:"POST",timeout_ms:30000,headers,body:JSON.stringify({model,messages,temperature:0.5,max_tokens:1600})});
    }
    const raw=await upstream.text();
    if(timer){clearTimeout(timer);timer=null;}
    let data={};try{data=JSON.parse(raw)}catch{}
    if(!upstream.ok){
      const detail=clean(data?.error?.message||data?.error?.status||data?.message||"Provider request failed ("+upstream.status+")",500);
      const invalidKey=upstream.status===401||upstream.status===403||/api key.*(invalid|not valid|incorrect)|invalid.*api key/i.test(detail);
      return res.status(invalidKey?401:502).json({ok:false,error:invalidKey?"The provider rejected this API key. Check it and try again.":detail,provider});
    }
    const response=answerText(config.kind,data);
    if(!response)return res.status(502).json({ok:false,error:"The provider returned an empty answer.",provider});
    return res.json({ok:true,response,provider,model});
  }catch(error){
    if(timer)clearTimeout(timer);
    const timedOut=error?.name==="AbortError"||/timeout|timed out/i.test(String(error?.message||""));
    return res.status(timedOut?504:502).json({ok:false,code:timedOut?"provider-timeout":"provider-error",error:timedOut?"The selected AI provider did not respond within 30 seconds. Please retry.":clean(error?.message||"AI provider connection failed.",500),provider});
  }
}