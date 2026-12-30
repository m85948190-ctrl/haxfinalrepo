/* Presentation-only controller: observes existing chat messages; never calls or reroutes an AI endpoint. */
(()=>{"use strict";
 const body=document.body,root=document.documentElement;
 const messages=document.getElementById("messages");
 const form=document.getElementById("chatForm");
 const input=document.getElementById("promptInput");
 if(!body||!messages||!form||!input)return;
 function syncConversation(){
   const active=!!messages.querySelector(".message.user-msg:not(.ha-placeholder-greeting)");
   body.classList.toggle("ha-ask-has-conversation",active);
   const collapsed=body.classList.contains("ha-sidebar-collapsed");
   const mobile=window.matchMedia("(max-width:760px)").matches;
   const left=mobile?"50%":(collapsed?"calc(72px + (100vw - 72px)/2)":"calc(248px + (100vw - 248px)/2)");
   form.style.setProperty("position","fixed","important");
   form.style.setProperty("left",left,"important");
   form.style.setProperty("right","auto","important");
   form.style.setProperty("top",active?"auto":"calc(50% + 32px)","important");
   form.style.setProperty("bottom",active?"max(22px, env(safe-area-inset-bottom))":"auto","important");
   form.style.setProperty("transform",active?"translateX(-50%)":"translate(-50%,-50%)","important");
   form.style.setProperty("z-index","1200","important");
 }
 function syncTypingAura(){form.classList.toggle("ha-typing-aura",!!input.value.trim())}

 function syncThemeMeta(){
   const meta=document.querySelector('meta[name="theme-color"]');
   if(meta)meta.content=root.dataset.theme==="dark"?"#09090e":"#ffffff";
 }

 const welcome=messages.querySelector(".hero-welcome");
 if(welcome&&!welcome.querySelector("h1")){
   welcome.replaceChildren();
   const kicker=document.createElement("div");
   kicker.className="hero-kicker";
   kicker.textContent="HAxBRO AI · ASK";
   const heading=document.createElement("h1");
   heading.append(document.createTextNode("What can I "));
   const accent=document.createElement("span");
   accent.textContent="help with?";
   heading.append(accent);
   const subtitle=document.createElement("p");
   subtitle.textContent="Ask anything. Think freely.";
   welcome.append(kicker,heading,subtitle);
 }
\n input.placeholder="Message HAxBRO…";
 input.addEventListener("input",syncTypingAura,{passive:true});
 syncTypingAura();
 const sideTitle=document.querySelector(".side-title");
 if(sideTitle&&!document.getElementById("askSidebarToggle")){
   const toggle=document.createElement("button");
   toggle.id="askSidebarToggle";toggle.type="button";toggle.textContent="☰";
   toggle.setAttribute("aria-label","Collapse sidebar");toggle.title="Collapse sidebar";
   sideTitle.appendChild(toggle);
   toggle.addEventListener("click",()=>{
     const collapsed=body.classList.toggle("ha-sidebar-collapsed");
     try{localStorage.setItem("haxbro_ask_sidebar_collapsed",collapsed?"1":"0")}catch{}
     toggle.setAttribute("aria-label",collapsed?"Expand sidebar":"Collapse sidebar");
     toggle.title=collapsed?"Expand sidebar":"Collapse sidebar";
     toggle.textContent=collapsed?"☰":"☰";
   });
 }
 try{
   if(localStorage.getItem("haxbro_ask_sidebar_collapsed")==="1"){
     body.classList.add("ha-sidebar-collapsed");
     const toggle=document.getElementById("askSidebarToggle");
     toggle?.setAttribute("aria-label","Expand sidebar");
     if(toggle)toggle.title="Expand sidebar";
   }
 }catch{}
 const resetComposer=()=>{
   input.value="";
   input.dispatchEvent(new Event("input",{bubbles:true}));
   body.classList.remove("ha-ask-has-conversation");
   messages.scrollTop=0;
   requestAnimationFrame(()=>input.focus());
 };
 ["#clearBtn","#newChatBtn","#mobileNewChatBtn"].forEach(selector=>{
   document.querySelector(selector)?.addEventListener("click",()=>requestAnimationFrame(resetComposer));
 });
 const observer=new MutationObserver(()=>requestAnimationFrame(syncConversation));
 observer.observe(messages,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
 const themeObserver=new MutationObserver(syncThemeMeta);
 themeObserver.observe(root,{attributes:true,attributeFilter:["data-theme"]});
 form.addEventListener("submit",()=>requestAnimationFrame(()=>requestAnimationFrame(syncConversation)),true);
 window.addEventListener("haxbro:mode-change",syncConversation);
 body.classList.add("ha-ask-ui-ready");
 syncThemeMeta();
 requestAnimationFrame(syncConversation);
})();