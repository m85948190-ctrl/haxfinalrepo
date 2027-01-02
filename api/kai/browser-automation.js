import { browser } from "hatchable";

export const access = "user";
export const methods = ["POST", "OPTIONS"];

const clean=(v,n=5000)=>String(v??"").replace(/\u0000/g,"").trim().slice(0,n);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const blocked=text=>/verify you are human|captcha|robot check|automated requests|automated access is not allowed|access denied by bot protection/i.test(String(text||""));
const risky=text=>/\b(pay|purchase|buy now|place order|delete account|remove account|transfer funds|send money|checkout|subscribe|cancel subscription|close account|withdraw)\b/i.test(String(text||""));
function safeUrl(raw){
 try{const u=new URL(String(raw||""));if(!["http:","https:"].includes(u.protocol)||u.username||u.password)return null;const h=u.hostname.toLowerCase();if(h==="localhost"||h.endsWith(".localhost")||h==="0.0.0.0"||h==="::1"||/^127\./.test(h)||/^10\./.test(h)||/^192\.168\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h)||h.startsWith("169.254.")||h.endsWith(".local")||h.endsWith(".internal")||h.startsWith("fc")||h.startsWith("fd")||h.startsWith("fe80:"))return null;return u.href}catch{return null}
}
function validateSteps(input){
 if(!Array.isArray(input)||!input.length||input.length>20)throw new Error("Provide between 1 and 20 planned browser steps.");
 return input.map((s,i)=>{
  const action=clean(s?.action,30).toLowerCase();
  if(!["navigate","click","click_text","type","select","press","wait_for_selector","wait","read"].includes(action))throw new Error("Unsupported browser action at step "+(i+1)+".");
  if(["click","type","select","press","wait_for_selector"].includes(action)&&!clean(s.selector,300))throw new Error("Step "+(i+1)+" needs a CSS selector.");
  if(action==="navigate"&&!safeUrl(s.url))throw new Error("Step "+(i+1)+" contains an invalid or private destination URL.");
  if(action==="click_text"&&!clean(s.text,240))throw new Error("Step "+(i+1)+" needs exact visible text.");
  if(action==="type"&&!clean(s.text,1200))throw new Error("Step "+(i+1)+" needs text to type.");
  if(action==="select"&&typeof s.value!=="string")throw new Error("Step "+(i+1)+" needs a select value.");
  if(action==="press"&&!clean(s.key,40))throw new Error("Step "+(i+1)+" needs a keyboard key.");
  return {...s,action};
 });
}
export default async function(req,res){
 if(req.method==="OPTIONS")return res.status(204).send("");
 if(req.method!=="POST")return res.status(405).json({ok:false,error:"POST required"});
 const url=safeUrl(req.body?.url);if(!url)return res.status(400).json({ok:false,error:"A public HTTP or HTTPS URL is required."});
 let steps=[];try{steps=validateSteps(req.body?.steps)}catch(e){return res.status(400).json({ok:false,error:clean(e.message,500)})}
 try{
  const result=await browser.session(async page=>{
   await page.setViewport(req.body?.viewport==="mobile"?{width:390,height:844}:{width:1365,height:900});
   await page.goto(url,{waitUntil:"domcontentloaded"});await wait(800);
   const initial=await page.evaluate(()=>({title:document.title||"",url:location.href,text:(document.body?.innerText||"").trim().slice(0,7000),hasPassword:!!document.querySelector('input[type="password"]')}));
   if(blocked(initial.text))return {ok:false,blocked:true,completedSteps:0,totalSteps:steps.length,stopReason:"CAPTCHA or bot protection detected. No bypass was attempted.",final:initial};
   if(initial.hasPassword)return {ok:false,blocked:true,completedSteps:0,totalSteps:steps.length,stopReason:"The site requires sign-in. Anonymous automation stopped at the login boundary.",final:initial};
   const results=[];let stopped=false,stopReason=null;
   for(let i=0;i<steps.length&&!stopped;i++){
    const s=steps[i];
    const before=await page.evaluate(()=>({text:(document.body?.innerText||"").trim().slice(0,5000),hasPassword:!!document.querySelector('input[type="password"]')}));
    if(blocked(before.text)){stopped=true;stopReason="CAPTCHA or bot protection detected. No bypass was attempted.";break;}
    if(before.hasPassword){stopped=true;stopReason="The site requires sign-in. Anonymous automation stopped at the login boundary.";break;}
    try{
     if(s.action==="navigate")await page.goto(safeUrl(s.url),{waitUntil:"domcontentloaded"});
     else if(s.action==="click"){
      const target=await page.evaluate(sel=>{const e=document.querySelector(sel);return e?{text:(e.innerText||e.textContent||e.value||e.getAttribute("aria-label")||"").trim(),visible:!!e.getClientRects().length,disabled:!!e.disabled}:null},clean(s.selector,300));
      if(!target?.visible||target.disabled)throw new Error("The target control is missing, hidden or disabled.");
      if(risky(target.text))throw new Error("This control appears sensitive or irreversible and was not clicked.");
      await page.click(clean(s.selector,300));
     }else if(s.action==="click_text"){
      const clicked=await page.evaluate(wanted=>{const q=wanted.trim().toLowerCase();const nodes=Array.from(document.querySelectorAll("a,button,[role=button],input[type=submit]"));const el=nodes.find(x=>x.getClientRects().length&&!x.disabled&&(x.innerText||x.textContent||x.value||x.getAttribute("aria-label")||"").trim().toLowerCase()===q);if(!el)return {ok:false};const label=(el.innerText||el.textContent||el.value||el.getAttribute("aria-label")||"").trim();if(/\b(pay|purchase|buy now|place order|delete account|remove account|transfer funds|send money|checkout|subscribe|cancel subscription|close account|withdraw)\b/i.test(label))return {ok:false,risky:true};el.click();return {ok:true}},clean(s.text,240));
      if(!clicked.ok)throw new Error(clicked.risky?"This control appears sensitive or irreversible and was not clicked.":"No visible clickable control matched that exact text.");
     }else if(s.action==="type"){
      await page.waitForSelector(clean(s.selector,300),{timeout:Math.min(12000,Math.max(1000,Number(s.timeoutMs)||8000))});
      const field=await page.evaluate(sel=>{const e=document.querySelector(sel);return e?{type:e.getAttribute("type")||"",visible:!!e.getClientRects().length,disabled:!!e.disabled}:null},clean(s.selector,300));
      if(!field?.visible||field.disabled)throw new Error("The input is hidden or disabled.");
      if(field.type==="password")throw new Error("Password fields are not supported.");
      await page.click(clean(s.selector,300));if(s.replace)await page.press(clean(s.selector,300),"Control+A");await page.type(clean(s.selector,300),clean(s.text,1200),{delay:18});
     }else if(s.action==="select")await page.select(clean(s.selector,300),clean(s.value,300));
     else if(s.action==="press")await page.press(clean(s.selector,300),clean(s.key,40));
     else if(s.action==="wait_for_selector")await page.waitForSelector(clean(s.selector,300),{timeout:Math.min(12000,Math.max(1000,Number(s.timeoutMs)||8000))});
     else if(s.action==="wait")await wait(Math.min(4000,Math.max(100,Number(s.timeoutMs)||700)));
     const snap=await page.evaluate(()=>({title:document.title||"",url:location.href,text:(document.body?.innerText||"").trim().slice(-3500),links:Array.from(document.querySelectorAll("a[href]")).filter(a=>a.getClientRects().length).slice(0,8).map(a=>({text:(a.innerText||a.textContent||"").trim().slice(0,100),url:a.href}))}));
     results.push({step:i+1,action:s.action,ok:true,...(s.action==="read"?snap:{title:snap.title,url:snap.url,visibleText:snap.text.slice(-1400),links:snap.links.slice(0,4)})});
     if(blocked(snap.text)){stopped=true;stopReason="CAPTCHA or bot protection detected. No bypass was attempted.";}
    }catch(e){results.push({step:i+1,action:s.action,ok:false,error:clean(e?.message||e,500)});stopped=true;stopReason="Automation stopped after a browser action failed; later steps were not attempted.";}
   }
   const final=await page.evaluate(()=>({title:document.title||"",url:location.href,text:(document.body?.innerText||"").trim().slice(-6500),links:Array.from(document.querySelectorAll("a[href]")).filter(a=>a.getClientRects().length).slice(0,20).map(a=>({text:(a.innerText||a.textContent||"").trim().slice(0,120),url:a.href}))}));
   return {ok:!stopped&&results.every(x=>x.ok),completedSteps:results.filter(x=>x.ok).length,totalSteps:steps.length,stopped,stopReason,results,final,note:"Temporary anonymous browser session. Credentials and cookies are not saved. Payments and irreversible actions are not executed."};
  });
  return res.json(result);
 }catch(e){return res.status(502).json({ok:false,error:clean(e?.message||e,1200)})}
}