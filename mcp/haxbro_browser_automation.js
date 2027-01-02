const clean=(v,n=5000)=>String(v??"").replace(/\u0000/g,"").slice(0,n);
function safeUrl(raw){
 try{
  const u=new URL(String(raw||""));
  if(!["http:","https:"].includes(u.protocol)||u.username||u.password)return null;
  const h=u.hostname.toLowerCase();
  if(h==="localhost"||h.endsWith(".localhost")||h==="0.0.0.0"||h==="::1"||h.startsWith("fc")||h.startsWith("fd")||h.startsWith("fe80:")||/^127\./.test(h)||/^10\./.test(h)||/^192\.168\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h)||h.startsWith("169.254.")||h.endsWith(".local")||h.endsWith(".internal"))return null;
  return u.href;
 }catch{return null}
}
function blocked(text){return /verify you are human|captcha|robot check|automated requests|automated access is not allowed|access denied by bot protection/i.test(String(text||""))}
export default {
 name:"haxbro_browser_automation",
 description:"Run a planned multi-step automation in an isolated anonymous Chromium session on a public website. Supports navigation, clicking, typing, selecting, keyboard actions, waits and page inspection. First inspect the site, then send a deliberate sequence of steps. Does not bypass logins, CAPTCHAs, bot protection, paywalls or website restrictions; never submit payments or irreversible account actions.",
 access:"admin",
 inputSchema:{
  type:"object",
  required:["url","steps"],
  properties:{
   url:{type:"string",description:"Starting public HTTP or HTTPS URL."},
   steps:{type:"array",minItems:1,maxItems:20,items:{type:"object",required:["action"],properties:{
    action:{type:"string",enum:["navigate","click","click_text","type","select","press","wait_for_selector","wait","read"]},
    url:{type:"string"},
    selector:{type:"string"},
    text:{type:"string"},
    value:{type:"string"},
    key:{type:"string"},
    replace:{type:"boolean",default:false},
    timeoutMs:{type:"integer",default:8000}
   }}},
   viewport:{type:"string",enum:["desktop","mobile"],default:"desktop"}
  }
 },
 async handler({url,steps,viewport="desktop"},ctx){
  const start=safeUrl(url);
  if(!start)throw new Error("A public HTTP or HTTPS starting URL is required.");
  if(!Array.isArray(steps)||!steps.length||steps.length>20)throw new Error("Provide between 1 and 20 planned browser steps.");
  const normalized=steps.map((s,i)=>{
   const action=String(s?.action||"");
   if(!["navigate","click","click_text","type","select","press","wait_for_selector","wait","read"].includes(action))throw new Error("Unsupported action at step "+(i+1)+".");
   if(["click","type","select","press","wait_for_selector"].includes(action)&&!String(s.selector||"").trim())throw new Error("Step "+(i+1)+" requires a CSS selector.");
   if(action==="navigate"&&!safeUrl(s.url))throw new Error("Step "+(i+1)+" contains an invalid or private destination URL.");
   if(action==="click_text"&&!String(s.text||"").trim())throw new Error("Step "+(i+1)+" requires exact visible text.");
   if(action==="type"&&!String(s.text||""))throw new Error("Step "+(i+1)+" requires text to type.");
   if(action==="select"&&typeof s.value!=="string")throw new Error("Step "+(i+1)+" requires a select value.");
   if(action==="press"&&!String(s.key||"").trim())throw new Error("Step "+(i+1)+" requires a keyboard key.");
   return {...s,action};
  });
  return await ctx.browser.session(async page=>{
   await page.setViewport(viewport==="mobile"?{width:390,height:844}:{width:1365,height:900});
   await page.goto(start,{waitUntil:"domcontentloaded"});
   await new Promise(r=>setTimeout(r,700));
   const results=[];
   let stopped=false,stopReason=null;
   for(let i=0;i<normalized.length;i++){
    const s=normalized[i];
    const before=await page.evaluate(()=>({title:document.title||"",url:location.href,text:(document.body?.innerText||"").trim().slice(0,7000),hasPassword:!!document.querySelector('input[type="password"]')}));
    if(blocked(before.text)){stopped=true;stopReason="The website presented bot protection or a CAPTCHA. Automation stopped without attempting a bypass.";break;}
    if(before.hasPassword){stopped=true;stopReason="The website requires account sign-in. This anonymous automation stopped at the login boundary.";break;}
    try{
     if(s.action==="navigate")await page.goto(safeUrl(s.url),{waitUntil:"domcontentloaded"});
     else if(s.action==="click")await page.click(clean(s.selector,300));
     else if(s.action==="click_text"){
      const ok=await page.evaluate(wanted=>{const q=wanted.trim().toLowerCase();const nodes=Array.from(document.querySelectorAll("a,button,[role=button],input[type=submit]"));const el=nodes.find(x=>x.getClientRects().length&&!x.disabled&&(x.innerText||x.textContent||x.value||x.getAttribute("aria-label")||"").trim().toLowerCase()===q);if(!el)return false;el.click();return true},clean(s.text,240));
      if(!ok)throw new Error("No visible clickable control matched that exact text.");
     }else if(s.action==="type"){
      await page.waitForSelector(clean(s.selector,300),{timeout:Math.min(15000,Math.max(1000,Number(s.timeoutMs)||8000))});
      await page.click(clean(s.selector,300));
      if(s.replace)await page.press(clean(s.selector,300),"Control+A");
      await page.type(clean(s.selector,300),clean(s.text,3000),{delay:18});
     }else if(s.action==="select")await page.select(clean(s.selector,300),clean(s.value,500));
     else if(s.action==="press")await page.press(clean(s.selector,300),clean(s.key,40));
     else if(s.action==="wait_for_selector")await page.waitForSelector(clean(s.selector,300),{timeout:Math.min(15000,Math.max(1000,Number(s.timeoutMs)||8000))});
     else if(s.action==="wait")await new Promise(r=>setTimeout(r,Math.min(5000,Math.max(100,Number(s.timeoutMs)||800))));
     await new Promise(r=>setTimeout(r,350));
     const snap=await page.evaluate(()=>({title:document.title||"",url:location.href,text:(document.body?.innerText||"").trim().slice(0,4500),links:Array.from(document.querySelectorAll("a[href]")).filter(a=>a.getClientRects().length).slice(0,12).map(a=>({text:(a.innerText||a.textContent||"").trim().slice(0,100),url:a.href}))}));
     results.push({step:i+1,action:s.action,ok:true,...(s.action==="read"?snap:{title:snap.title,url:snap.url,visibleText:snap.text.slice(-1800),links:snap.links.slice(0,6)})});
     if(blocked(snap.text)){stopped=true;stopReason="The website presented bot protection or a CAPTCHA. Automation stopped without attempting a bypass.";break;}
    }catch(error){
     results.push({step:i+1,action:s.action,ok:false,error:clean(error?.message||error,500)});
     stopped=true;stopReason="Automation stopped after a browser action failed; later steps were not attempted.";
     break;
    }
   }
   const final=await page.evaluate(()=>({title:document.title||"",url:location.href,text:(document.body?.innerText||"").trim().slice(-7000),links:Array.from(document.querySelectorAll("a[href]")).filter(a=>a.getClientRects().length).slice(0,20).map(a=>({text:(a.innerText||a.textContent||"").trim().slice(0,120),url:a.href}))}));
   return {ok:!stopped&&results.every(x=>x.ok),completedSteps:results.filter(x=>x.ok).length,totalSteps:normalized.length,stopped,stopReason,results,final,note:"Anonymous temporary browser session. Cookies and credentials are not saved. Review the final page before treating a form or workflow as completed."};
  });
 }
};