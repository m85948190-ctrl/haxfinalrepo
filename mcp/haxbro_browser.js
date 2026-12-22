const clean=(v,n=4000)=>String(v??"").replace(/\u0000/g,"").slice(0,n);
function safeUrl(raw){
  try{const u=new URL(String(raw||""));if(!["http:","https:"].includes(u.protocol)||u.username||u.password)return null;const h=u.hostname.toLowerCase();if(h==="localhost"||h.endsWith(".localhost")||h==="0.0.0.0"||h==="::1"||/^127\./.test(h)||/^10\./.test(h)||/^192\.168\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h)||h.startsWith("169.254.")||h.endsWith(".local")||h.endsWith(".internal")||h.startsWith("fc")||h.startsWith("fd")||h.startsWith("fe80:")||h.startsWith("::ffff:"))return null;return u.href}catch{return null}
}
export default {
  name: "haxbro_browser",
  description: "Inspect and operate HAxBRO's managed anonymous Chromium browser on public websites. Read visible text, links, fields and controls; click visible controls by exact text; or type into a non-password field. Does not bypass logins, CAPTCHAs, paywalls, or site restrictions.",
  access: "admin",
  inputSchema: { type: "object", required: ["url","action"], properties: { url:{type:"string"}, action:{type:"string",enum:["read","click","type"]}, target:{type:"string",description:"Exact visible button/link text for click, or CSS selector for type."}, text:{type:"string",description:"Text to type into the selected field."}, submit:{type:"boolean",default:false} } },
  async handler({url,action,target="",text="",submit=false},ctx) {
    const targetUrl=safeUrl(url);if(!targetUrl)throw new Error("A valid public HTTP or HTTPS URL is required.");
    if(!["read","click","type"].includes(action))throw new Error("Unsupported browser action.");
    if(action!=="read"&&!String(target||"").trim())throw new Error("Provide a target control.");
    if(action==="type"&&!String(text||""))throw new Error("Provide text to type.");
    return await ctx.browser.session(async page=>{
      await page.setViewport({width:1365,height:900});
      await page.goto(targetUrl,{waitUntil:"domcontentloaded"});
      await new Promise(r=>setTimeout(r,900));
      const initial=await page.evaluate(()=>({title:document.title||"",url:location.href,text:(document.body?.innerText||"").trim().slice(0,7000),hasPassword:!!document.querySelector('input[type="password"]'),fields:Array.from(document.querySelectorAll("textarea,input:not([type=hidden]),select,[contenteditable=true]")).filter(e=>e.getClientRects().length).slice(0,30).map(e=>({tag:e.tagName.toLowerCase(),type:e.getAttribute("type")||"",name:e.getAttribute("name")||"",id:e.id||"",placeholder:e.getAttribute("placeholder")||"",aria:e.getAttribute("aria-label")||""})),buttons:Array.from(document.querySelectorAll("a,button,[role=button],input[type=submit]")).filter(e=>e.getClientRects().length).slice(0,40).map(e=>({tag:e.tagName.toLowerCase(),text:(e.innerText||e.textContent||e.value||e.getAttribute("aria-label")||"").trim().slice(0,120),disabled:!!e.disabled}))}));
      if(/verify you are human|captcha|robot check|automated access is not allowed|access denied by bot protection/i.test(initial.text))return {ok:false,blocked:true,...initial,message:"The site declined automated access or presented a CAPTCHA. No bypass was attempted."};if(action==="type"&&initial.hasPassword)return {ok:false,blocked:true,...initial,message:"The page requires sign-in. No credentials were entered."};
      let actionResult="Read page";
      if(action==="click"){
        const clicked=await page.evaluate(wanted=>{const q=wanted.trim().toLowerCase();const nodes=Array.from(document.querySelectorAll("a,button,[role=button],input[type=submit]"));const el=nodes.find(x=>x.getClientRects().length&&!x.disabled&&(x.innerText||x.textContent||x.value||x.getAttribute("aria-label")||"").trim().toLowerCase()===q);if(!el)return {ok:false};const label=(el.innerText||el.textContent||el.value||el.getAttribute("aria-label")||"").trim();if(/\b(pay|purchase|buy now|place order|delete account|remove account|transfer funds|send money|checkout|subscribe|cancel subscription|close account|withdraw)\b/i.test(label))return {ok:false,risky:true};el.click();return {ok:true}},clean(target,200));
        if(!clicked.ok)throw new Error(clicked.risky?"This control appears sensitive or irreversible and was not clicked.":"No visible clickable control matched that exact text.");
        actionResult="Clicked "+clean(target,200);
      }
      if(action==="type"){
        await page.waitForSelector(clean(target,300),{timeout:8000});const field=await page.evaluate(sel=>{const e=document.querySelector(sel);return e?{type:e.getAttribute("type")||"",visible:!!e.getClientRects().length}:null},clean(target,300));if(!field?.visible||field.type==="password")throw new Error("Password or hidden fields are not supported.");await page.click(clean(target,300));await page.type(clean(target,300),clean(text,3000),{delay:12});if(submit)await page.press(clean(target,300),"Enter");actionResult=submit?"Typed text and pressed Enter":"Typed text";
      }
      await new Promise(r=>setTimeout(r,600));
      const result=await page.evaluate(()=>({title:document.title||"",url:location.href,text:(document.body?.innerText||"").trim().slice(-9000),links:Array.from(document.querySelectorAll("a[href]")).filter(a=>a.getClientRects().length).slice(0,20).map(a=>({text:(a.innerText||a.textContent||"").trim().slice(0,120),url:a.href})),fields:Array.from(document.querySelectorAll("textarea,input:not([type=hidden]),select,[contenteditable=true]")).filter(e=>e.getClientRects().length).slice(0,30).map(e=>({tag:e.tagName.toLowerCase(),type:e.getAttribute("type")||"",name:e.getAttribute("name")||"",id:e.id||"",placeholder:e.getAttribute("placeholder")||"",aria:e.getAttribute("aria-label")||""}))}));
      return {ok:true,action:actionResult,...result,note:"This browser session is temporary; site login credentials and cookies are not saved."};
    });
  }
};