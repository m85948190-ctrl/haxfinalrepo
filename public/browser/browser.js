const $=id=>document.getElementById(id);const form=$("taskForm"),run=$("run"),status=$("status"),statusText=$("statusText"),result=$("result");
const browserApi="https://haxbro-browser.m85948190.workers.dev";
const guestTokenKey="haxbro.browser.guest.token.v1";
let currentBrowserSession=null;
async function browserToken(){
  let token=localStorage.getItem(guestTokenKey)||"";
  if(token)return token;
  const r=await fetch(browserApi+"/api/browser/guest",{method:"POST",headers:{"content-type":"application/json"},body:"{}"});
  const d=await r.json().catch(()=>({}));
  if(!r.ok||!d.token)throw new Error(d.error||"Could not initialize HAxBRO guest browser access.");
  localStorage.setItem(guestTokenKey,d.token);return d.token;
}
async function browserRequest(path,method="GET",body){
  const token=await browserToken(),headers={"authorization":"Bearer "+token};
  if(body!==undefined)headers["content-type"]="application/json";
  const r=await fetch(browserApi+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok||d.ok===false)throw new Error(d.error||("Browser request failed · HTTP "+r.status));
  return d;
}
function sessionStatus(message,active=false){
  const state=$("sessionState"),line=$("sessionMessage");
  if(state){state.textContent=active?"Session active":"Not connected";state.classList.toggle("active",active)}
  if(line)line.textContent=message||"";
}
function renderBrowserSession(session){
  currentBrowserSession=session||null;
  const view=$("sessionView"),frame=$("sessionFrame"),link=$("sessionLiveView");
  const active=!!session;
  $("navigateSession").disabled=!active;$("refreshSession").disabled=!active;$("closeSession").disabled=!active;
  if(!active){view.hidden=true;frame.removeAttribute("src");link.removeAttribute("href");$("sessionTitle").textContent="Browser session";return}
  $("sessionUrl").value=session.url||$("sessionUrl").value;
  $("sessionTitle").textContent=session.title||session.url||"HAxBRO browser";
  view.hidden=false;
  if(session.liveViewUrl){frame.src=session.liveViewUrl;link.href=session.liveViewUrl;link.hidden=false}
  else{link.hidden=true}
  sessionStatus("HAxBRO browser session is active. The live-view link is short-lived; refresh it if it expires.",true);
}
async function refreshBrowserLiveView(){
  if(!currentBrowserSession?.id)return;
  const d=await browserRequest("/api/browser/sessions/"+encodeURIComponent(currentBrowserSession.id)+"/live-view","GET");
  renderBrowserSession({...currentBrowserSession,...d.session});
}
$("openSession")?.addEventListener("click",async()=>{
  const url=$("sessionUrl").value.trim();if(!url)return;
  const button=$("openSession");button.disabled=true;button.textContent="Opening…";sessionStatus("Starting a new HAxBRO-owned Cloudflare browser session…");
  try{
    if(currentBrowserSession?.id){try{await browserRequest("/api/browser/sessions/"+encodeURIComponent(currentBrowserSession.id),"DELETE")}catch{}}
    const d=await browserRequest("/api/browser/sessions","POST",{url});
    renderBrowserSession(d.session);
  }catch(e){sessionStatus(e.message);$("sessionState").textContent="Connection failed"}
  finally{button.disabled=false;button.textContent="Open browser"}
});
$("navigateSession")?.addEventListener("click",async()=>{
  if(!currentBrowserSession?.id)return;
  const url=$("sessionUrl").value.trim();if(!url)return;
  const button=$("navigateSession");button.disabled=true;button.textContent="Navigating…";
  try{const d=await browserRequest("/api/browser/sessions/"+encodeURIComponent(currentBrowserSession.id)+"/navigate","POST",{url});renderBrowserSession({...currentBrowserSession,...d.session})}
  catch(e){sessionStatus(e.message,true)}
  finally{button.disabled=false;button.textContent="Go to URL"}
});
$("refreshSession")?.addEventListener("click",async()=>{
  const button=$("refreshSession");button.disabled=true;button.textContent="Refreshing…";
  try{await refreshBrowserLiveView()}catch(e){sessionStatus(e.message,!!currentBrowserSession)}
  finally{button.disabled=false;button.textContent="Refresh live view"}
});
$("closeSession")?.addEventListener("click",async()=>{
  if(!currentBrowserSession?.id)return;
  const button=$("closeSession");button.disabled=true;button.textContent="Closing…";
  try{await browserRequest("/api/browser/sessions/"+encodeURIComponent(currentBrowserSession.id),"DELETE");renderBrowserSession(null);sessionStatus("HAxBRO browser session closed.")}
  catch(e){sessionStatus(e.message,true)}
  finally{button.disabled=false;button.textContent="Close session"}
});
(async()=>{
  try{const d=await browserRequest("/api/browser/sessions");const session=d.sessions?.[0];if(session){const detail=await browserRequest("/api/browser/sessions/"+encodeURIComponent(session.id));renderBrowserSession(detail.session)}else sessionStatus("Ready. Open a browser to start your first HAxBRO-owned session.")}
  catch(e){sessionStatus("Browser setup: "+e.message)}
})();

form.addEventListener("submit",async e=>{e.preventDefault();const url=$("url").value.trim(),prompt=$("prompt").value.trim(),action=$("action").value;if(!url||(!prompt&&action!=="read"))return;
run.disabled=true;run.textContent="Running browser…";status.classList.add("busy");statusText.textContent="Opening website in Chromium and inspecting its visible interface…";result.hidden=true;
try{const r=await fetch("/api/kai/browser-task",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({url,prompt,action})});const d=await r.json();result.hidden=false;$("resultTitle").textContent=d.blocked?"Website declined automation":d.ok?"Browser task completed":"Browser task could not complete";$("resultUrl").href=d.url||url;$("resultUrl").textContent=d.url||url;$("resultText").textContent=d.text||d.error||d.message||"No page text was returned.";$("resultNote").textContent=d.message||d.note||d.error||"";statusText.textContent=d.blocked?"The site returned an explicit automated-access restriction.":d.ok?(d.submitted?"Prompt submitted. Page content returned below.":"Page opened and read."):(d.error||d.message||"Task failed.");}catch(err){statusText.textContent=String(err.message||err);result.hidden=false;$("resultText").textContent=String(err.message||err)}finally{run.disabled=false;run.innerHTML='Run browser task <span>↗</span>';status.classList.remove("busy")}});