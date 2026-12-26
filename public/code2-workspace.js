/* HAxBRO Code 2 workspace shell. It rearranges existing live controls; it does not simulate replies. */
(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
function make(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function switchMode(mode){const api=window.HAxBROUnifiedModes;if(api?.switchMode)api.switchMode(mode);syncMode(mode)}
function syncMode(mode){
 const active=mode||window.HAxBROUnifiedModes?.mode?.()||"ask";
 $$(".hb2-nav button").forEach(b=>b.classList.toggle("active",b.dataset.hb2Mode===active));
 const label=active==="build"?"BUILD":active==="explore"?"EXPLORE":"ASK";
 const badge=$("#headMode");if(badge)badge.textContent=label;
 const hint=$("#modeHint");if(hint)hint.textContent=active==="build"?"Create and preview an app":active==="explore"?"Investigate with XPro":"Ask HAxBRO anything";
}
function init(){
 const shell=$(".app-shell"),sidebar=$(".sidebar"),panel=$(".chat-panel");
 if(!shell||!sidebar||!panel||document.body.classList.contains("hb2-workspace"))return;
 document.body.classList.add("hb2-workspace");
 const history=$(".history",sidebar),profile=$("#customerProfile"),newChat=$("#newChatBtn"),pro=$("#proModeBtn"),install=$("#sidebarInstallAppBtn"),codeWriter=$(".code-writer-link",sidebar);
 const logo=make("div","hb2-side-brand");
 const img=make("img");img.src="/logo-symbol.svg";img.alt="HAxBRO AI";
 const copy=make("div");copy.append(make("strong","","HAxBRO AI"),make("small","","YOUR AI WORKSPACE · HAXBRO.PAGES.DEV"));logo.append(img,copy);
 const newWrap=make("div","hb2-new-chat-wrap");
 if(newChat){newChat.textContent="＋  New chat";newChat.classList.add("hb2-new-chat");newChat.style.removeProperty("display");newWrap.append(newChat)}
 const nav=make("nav","hb2-nav");nav.setAttribute("aria-label","Workspace navigation");
 const navItems=[["ask","⌂","My Stuff"],["explore","⌕","Web & Sources"],["build","▧","Apps & Gems"]];
 navItems.forEach(([mode,icon,label])=>{const b=make("button","", "");b.type="button";b.dataset.hb2Mode=mode;const i=make("span","hb2-nav-icon",icon);const t=make("span","",label);b.append(i,t);b.addEventListener("click",()=>switchMode(mode));nav.append(b)});
 const recentLabel=make("div","hb2-sidebar-label","RECENT CHATS");
 const footer=make("div","hb2-side-footer");
 if(pro){pro.textContent="✦  Super Charge";pro.classList.add("hb2-side-action");footer.append(pro)}
 if(codeWriter){codeWriter.textContent="⌘  Code Writer";codeWriter.classList.add("hb2-side-action");footer.append(codeWriter)}
 if(install){install.textContent="↓  Install HAxBRO";install.classList.add("hb2-side-action");footer.append(install)}
 sidebar.replaceChildren(logo,newWrap,nav,recentLabel);
 if(history){history.querySelector(".history-head .section-label")?.replaceChildren(document.createTextNode("RECENT"));sidebar.append(history)}
 if(profile)sidebar.append(profile);
 sidebar.append(footer);
 const brand=$(".topbar .brand");if(brand){const strong=$("strong",brand);if(strong){strong.innerHTML='HAxBRO <span>AI</span>'}}
 const topCenter=$(".topbar .top-center");if(topCenter)topCenter.hidden=true;
 const head=$(".chat-head");if(head){const terminal=$(".terminal",head);if(terminal)terminal.textContent="HAxBRO AI";syncMode("ask")}
 const welcome=$(".hero-welcome",panel);
 if(welcome){
   welcome.innerHTML='<img class="hero-logo-image" src="/logo-symbol.svg" alt="HAxBRO AI"><div class="hero-kicker">YOUR AI WORKSPACE</div><h1>Hello, <span>Haxbro.</span></h1><p>What would you like to work on today?</p>';
   const suggestions=make("div","hb2-suggestions");
   [["Explain something","Explain a difficult topic in simple terms."],["Build a website","Help me build a modern website."],["Research a topic","Research this topic and show reliable sources."]].forEach(([label,prompt])=>{const b=make("button","",label);b.type="button";b.addEventListener("click",()=>{const input=$("#promptInput");if(input){input.value=prompt;input.dispatchEvent(new Event("input",{bubbles:true}));input.focus()}});suggestions.append(b)});
   welcome.append(suggestions);
 }
 const shortcuts=$("#haxCommandShortcuts");if(shortcuts)shortcuts.hidden=true;
 const input=$("#promptInput");if(input)input.placeholder="Message HAxBRO AI...";
 const form=$("#chatForm");
 const applyComposer=()=>{
   if(!form)return;
   if(window.HAxBROUnifiedModes?.mode?.()!=="ask")return;
   const wanted={position:"sticky",bottom:"0",left:"auto",right:"auto",width:"min(900px, calc(100% - 48px))",margin:"0 auto 8px",transform:"none"};
   for(const [k,v] of Object.entries(wanted))if(form.style.getPropertyValue(k)!==v)form.style.setProperty(k,v,"important");
 };
 applyComposer();
 if(form)new MutationObserver(applyComposer).observe(form,{attributes:true,attributeFilter:["style","class"]});
 const dock=$("#haxbroModeDock");
 if(dock){
   dock.addEventListener("click",e=>{const b=e.target.closest("button[data-mode]");if(b)syncMode(b.dataset.mode)});
   new MutationObserver(()=>syncMode(dock.dataset.active)).observe(dock,{attributes:true,attributeFilter:["data-active"]});
 }
 window.addEventListener("haxbro:mode-change",e=>syncMode(e.detail?.mode));
 syncMode("ask");
 const mobileNew=$("#mobileNewChatBtn");if(mobileNew&&newChat)mobileNew.addEventListener("click",()=>newChat.click());
 const menu=$("#menuBtn");if(menu)menu.setAttribute("aria-label","Open workspace navigation");
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
