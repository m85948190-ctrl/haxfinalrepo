/* HAxBRO AI — workspace shell controller. Uses existing live controls and routes. */
(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const normalizeMode=m=>m==="search"?"explore":m||"ask";
function applyComposer(forcedMode){
 const form=$("#chatForm");if(!form)return;
 const active=normalizeMode(forcedMode||window.HAxBROUnifiedModes?.mode?.()||"ask");
 const wanted={position:"sticky",bottom:"0",left:"auto",right:"auto",width:active==="ask"?"min(900px, calc(100% - 48px))":"min(980px, calc(100% - 36px))",margin:"0 auto 10px",transform:"none"};
 for(const [k,v] of Object.entries(wanted))if(form.style.getPropertyValue(k)!==v)form.style.setProperty(k,v,"important");
 form.style.setProperty("z-index","20","important");
}
function switchMode(mode){const api=window.HAxBROUnifiedModes;if(api?.switchMode)api.switchMode(normalizeMode(mode));else $("#haxbroModeDock")?.querySelector('button[data-mode="'+normalizeMode(mode)+'"]')?.click();syncMode(mode)}
function syncMode(mode){
 const active=normalizeMode(mode||window.HAxBROUnifiedModes?.mode?.()||"ask");
 $$(".hb2-nav button").forEach(b=>b.classList.toggle("active",b.dataset.hb2Mode===active));
 const badge=$("#headMode");if(badge)badge.textContent=active==="build"?"BUILD":active==="explore"?"EXPLORE":"ASK";
 const hint=$("#modeHint");if(hint)hint.textContent=active==="build"?"Create and preview an app":active==="explore"?"Explore the web and sources":"Ask HAxBRO anything";
 applyComposer(active);
}
function syncConversation(){
 const messages=$("#messages");if(!messages)return;
 const hasConversation=!!messages.querySelector(".message");
 document.body.classList.toggle("hb2-has-conversation",hasConversation);
 document.body.classList.toggle("hb2-composer-docked",hasConversation);
}
function init(){
 if(document.body.dataset.hb2Initialized==="1")return;
 const shell=$(".app-shell"),sidebar=$(".sidebar"),panel=$(".chat-panel");if(!shell||!sidebar||!panel)return;
 document.body.dataset.hb2Initialized="1";document.body.classList.add("hb2-workspace");
 const history=$(".history",sidebar),profile=$("#customerProfile"),newChat=$("#newChatBtn");
 const pro=$("#proModeBtn")||$("#mobileProModeBtn"),install=$("#sidebarInstallAppBtn"),codeWriter=$(".code-writer-link",sidebar);
 const brand=make("div","hb2-side-brand");brand.append(make("span","hb2-hx-mark","HX"));
 const brandCopy=make("div");brandCopy.append(make("strong","","HAxBRO AI"),make("small","","AI WORKSPACE"));brand.append(brandCopy);
 const newWrap=make("div","hb2-new-chat-wrap");
 if(newChat){newChat.classList.add("hb2-new-chat");newChat.style.removeProperty("display");newChat.type="button";newWrap.append(newChat)}
 const nav=make("nav","hb2-nav");nav.setAttribute("aria-label","Workspace navigation");
 [["ask","⌂","My Stuff"],["explore","⌕","Web & Sources"],["build","▧","Apps & Gems"]].forEach(([mode,icon,label])=>{const b=make("button","");b.type="button";b.dataset.hb2Mode=mode;b.append(make("span","hb2-nav-icon",icon),make("span","",label));b.addEventListener("click",()=>switchMode(mode));nav.append(b)});
 const recentTitle="RECENT CHATS";const historyHead=history?.querySelector(".history-head");if(historyHead){const label=historyHead.querySelector(".section-label");if(label){label.classList.add("hb2-sidebar-label");label.textContent=recentTitle}else historyHead.prepend(make("div","hb2-sidebar-label",recentTitle));}else if(history)history.prepend(make("div","hb2-sidebar-label",recentTitle));
 const footer=make("div","hb2-side-footer");
 if(pro){pro.textContent="✦  Super Charge";pro.classList.add("hb2-side-action");footer.append(pro)}
 if(codeWriter){codeWriter.textContent="⌘  Code Writer";codeWriter.classList.add("hb2-side-action");footer.append(codeWriter)}
 if(install){install.textContent="↓  Install HAxBRO";install.classList.add("hb2-side-action");footer.append(install)}
 sidebar.replaceChildren(brand,newWrap,nav);if(history)sidebar.append(history);if(profile)sidebar.append(profile);sidebar.append(footer);
 // Remove only duplicate mode-card UI; all existing feature controls and handlers remain.
 $$(".mode-card",document).forEach(n=>n.remove());
 const topBrand=$(".topbar .brand");if(topBrand){const strong=$("strong",topBrand);if(strong)strong.innerHTML='HAxBRO <span>AI</span>'}
 const menu=$("#menuBtn");let backdrop=$("#hb2MobileBackdrop");
 if(!backdrop){backdrop=make("button","hb2-mobile-backdrop");backdrop.id="hb2MobileBackdrop";backdrop.type="button";backdrop.setAttribute("aria-label","Close workspace navigation");document.body.append(backdrop)}
 const closeDrawer=()=>document.body.classList.remove("hb2-mobile-sidebar-open");
 menu?.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();document.body.classList.toggle("hb2-mobile-sidebar-open")},true);
 backdrop.addEventListener("click",closeDrawer);newChat?.addEventListener("click",closeDrawer);
 nav.querySelectorAll("button").forEach(b=>b.addEventListener("click",closeDrawer));
 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeDrawer()});
 const messages=$("#messages");if(messages){const observer=new MutationObserver(syncConversation);observer.observe(messages,{childList:true});}
 // The mode dock is created by unified-mode-shell.js. Observe only until it binds once.
 const bindDock=()=>{const dock=$("#haxbroModeDock");if(!dock)return false;dock.addEventListener("click",e=>{const b=e.target.closest("button[data-mode]");if(b){syncMode(b.dataset.mode);closeDrawer()}});
  const mode=window.HAxBROUnifiedModes?.mode?.()||"ask";syncMode(mode);return true};
 if(!bindDock()){const dockObserver=new MutationObserver(()=>{if(bindDock())dockObserver.disconnect()});dockObserver.observe(document.body,{childList:true,subtree:true})}
 window.addEventListener("haxbro:mode-change",e=>syncMode(e.detail?.mode));
 syncConversation();applyComposer("ask");
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>requestAnimationFrame(init),{once:true});else requestAnimationFrame(init);
})();
