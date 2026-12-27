/* HAxBRO Code 2 workspace shell. It rearranges existing live controls; it does not simulate replies. */
(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
function make(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function normalizeMode(mode){return mode==="search"?"explore":mode||"ask"}
function decorateModeDock(){
 const dock=$("#haxbroModeDock");if(!dock)return;
 const search=dock.querySelector('button[data-mode="search"]');
 const explore=dock.querySelector('button[data-mode="explore"]');
 if(search)search.textContent="Explore";
 if(explore)explore.textContent="Explore";
}
function switchMode(mode){
 const dock=$("#haxbroModeDock");
 const target=mode==="explore"&&dock&&!dock.querySelector('button[data-mode="explore"]')&&dock.querySelector('button[data-mode="search"]')?"search":mode;
 const api=window.HAxBROUnifiedModes;
 if(api?.switchMode)api.switchMode(target);
 else dock?.querySelector('button[data-mode="'+target+'"]')?.click();
 syncMode(mode);
}
function syncMode(mode){
 const active=normalizeMode(mode||window.HAxBROUnifiedModes?.mode?.()||"ask");
 decorateModeDock();
 $$(".hb2-nav button").forEach(b=>b.classList.toggle("active",b.dataset.hb2Mode===active));
 const label=active==="build"?"BUILD":active==="explore"?"EXPLORE":"ASK";
 const badge=$("#headMode");if(badge)badge.textContent=label;
 const hint=$("#modeHint");if(hint)hint.textContent=active==="build"?"Create and preview an app":active==="explore"?"Investigate with XPro":"Ask HAxBRO anything";
}
function renderWelcome(panel){
 let welcome=$(".hero-welcome",panel);
 if(!welcome){
  const messages=$("#messages",panel);
  if(!messages)return;
  welcome=make("div","hero-welcome hb3-welcome-host");
  messages.insertBefore(welcome,messages.firstChild);
 }
 if(welcome.dataset.hb2Welcome==="1")return;
 welcome.dataset.hb2Welcome="1";
 const home=make("section","hb3-home");
 home.setAttribute("aria-label","HAxBRO workspace home");
 const intro=make("div","hb3-intro");
 const eyebrow=make("div","hb3-eyebrow");
 eyebrow.append(make("span","hb3-eyebrow-mark","H"),make("span","","YOUR AI WORKSPACE"));
 const title=make("h1","", "What would you like to work on?");
 const lead=make("p","","One place to think, build, research and create. Choose a workspace or just start chatting below.");
 intro.append(eyebrow,title,lead);
 const modes=make("div","hb3-mode-grid");
 const modeData=[
  ["ask","Ask HAxBRO","Think, write, plan and solve problems.","↗","hb3-ask"],
  ["build","Build an app","Turn an idea into an interactive app with a live preview.","▧","hb3-build"],
  ["explore","Explore the web","Research topics, compare sources and discover information.","⌕","hb3-explore"]
 ];
 modeData.forEach(([mode,label,description,icon,cls])=>{
  const card=make("button","hb3-mode-card "+cls);card.type="button";card.dataset.mode=mode;
  const top=make("span","hb3-card-top");top.append(make("span","hb3-card-icon",icon),make("span","hb3-card-arrow","↗"));
  card.append(top,make("strong","",label),make("small","",description));
  card.addEventListener("click",()=>switchMode(mode));
  modes.append(card);
 });
 const toolsSection=make("section","hb3-tools");
 const toolsHead=make("div","hb3-section-head");
 toolsHead.append(make("h2","","More ways to work"),make("span","","TOOLS & SHORTCUTS"));
 const toolsGrid=make("div","hb3-tool-grid");
 const toolData=[
  ["code","Code Writer","Write and work with code.","⌘",()=>{const a=$(".code-writer-link",document);if(a)a.click();}],
  ["study","Study Mode","Learn a topic step by step.","✳",()=>$("#studyBtn")?.click()],
  ["attach","Add an image","Bring an image into your conversation.","＋",()=>$("#attachBtn")?.click()],
  ["voice","Voice input","Speak instead of typing.","◖",()=>$("#micBtn")?.click()]
 ];
 toolData.forEach(([id,label,description,icon,action])=>{
  const button=make("button","hb3-tool-card");button.type="button";button.dataset.tool=id;
  button.append(make("span","hb3-tool-icon",icon),make("span","hb3-tool-copy"));
  const copy=$(".hb3-tool-copy",button);copy.append(make("strong","",label),make("small","",description));
  button.append(make("span","hb3-tool-arrow","↗"));button.addEventListener("click",action);toolsGrid.append(button);
 });
 toolsSection.append(toolsHead,toolsGrid);
 const foot=make("div","hb3-home-foot");
 foot.append(make("span","","HAxBRO AI"),make("span","","Ask · Build · Explore"),make("span","","Your ideas start here."));
 home.append(intro,modes,toolsSection,foot);
 welcome.replaceChildren(home);
}

function init(){
 if(document.body.dataset.hb2Initialized==="1")return;
 const shell=$(".app-shell"),sidebar=$(".sidebar"),panel=$(".chat-panel");
 if(!shell||!panel)return;
 document.body.dataset.hb2Initialized="1";
 document.body.classList.add("hb2-workspace");
 if(sidebar){
  const history=$(".history",sidebar),profile=$("#customerProfile"),newChat=$("#newChatBtn"),pro=$("#proModeBtn"),install=$("#sidebarInstallAppBtn"),codeWriter=$(".code-writer-link",sidebar);
  const logo=make("div","hb2-side-brand");
  const mark=make("span","hb2-hx-mark","HX");
  const copy=make("div");copy.append(make("strong","","HAxBRO AI"),make("small","","haxbro.pages.dev"));logo.append(mark,copy);
  const newWrap=make("div","hb2-new-chat-wrap");
  if(newChat){newChat.classList.add("hb2-new-chat");newChat.style.removeProperty("display");newWrap.append(newChat)}
  const nav=make("nav","hb2-nav");nav.setAttribute("aria-label","Workspace navigation");
  const navItems=[["ask","⌂","My Stuff"],["explore","⌕","Web & Sources"],["build","▧","Apps & Gems"]];
  navItems.forEach(([mode,icon,label])=>{const b=make("button","", "");b.type="button";b.dataset.hb2Mode=mode;const i=make("span","hb2-nav-icon",icon);const t=make("span","",label);b.append(i,t);b.addEventListener("click",()=>switchMode(mode));nav.append(b)});
  const historyHeading=history?.querySelector(".history-head .section-label");
  if(historyHeading){historyHeading.classList.add("hb2-sidebar-label");historyHeading.textContent="RECENT CHATS";}
  else if(history){const fallbackHeading=make("div","hb2-sidebar-label","RECENT CHATS");history.insertBefore(fallbackHeading,history.firstChild);}
  const footer=make("div","hb2-side-footer");
  if(pro){pro.textContent="✦  Super Charge";pro.classList.add("hb2-side-action");footer.append(pro)}
  if(codeWriter){codeWriter.textContent="⌘  Code Writer";codeWriter.classList.add("hb2-side-action");footer.append(codeWriter)}
  if(install){install.textContent="↓  Install HAxBRO";install.classList.add("hb2-side-action");footer.append(install)}
  sidebar.replaceChildren(logo,newWrap,nav);
  if(history)sidebar.append(history)
  if(profile)sidebar.append(profile);
  sidebar.append(footer);
 }
 const brand=$(".topbar .brand");if(brand){const strong=$("strong",brand);if(strong)strong.innerHTML='HAxBRO <span>AI</span>'}
 const topCenter=$(".topbar .top-center");if(topCenter)topCenter.hidden=true;
 const head=$(".chat-head");if(head){const terminal=$(".terminal",head);if(terminal)terminal.textContent="HAxBRO AI";syncMode("ask")}
 renderWelcome(panel);
 const messagesRoot=$("#messages");
 if(messagesRoot){const syncComposerState=()=>document.body.classList.toggle("hb2-composer-docked",!!messagesRoot.querySelector(".message"));syncComposerState();new MutationObserver(()=>{renderWelcome(panel);syncComposerState()}).observe(messagesRoot,{childList:true})}
 const shortcuts=$("#haxCommandShortcuts");if(shortcuts)shortcuts.hidden=true;
 const input=$("#promptInput");if(input)input.placeholder="Ask HAxBRO anything...";
 const form=$("#chatForm");
 function applyComposer(forcedMode) {
  const composer = document.querySelector("#chatForm");
  if (!composer) return;
  const active = normalizeMode(forcedMode || window.HAxBROUnifiedModes?.mode?.() || "ask");
  const wanted = {
    position: "sticky",
    bottom: "0",
    left: "auto",
    right: "auto",
    width: active === "ask" ? "min(900px, calc(100% - 48px))" : "min(980px, calc(100% - 36px))",
    margin: "0 auto 10px",
    transform: "none"
  };
  for (const [k, v] of Object.entries(wanted)) {
    if (composer.style.getPropertyValue(k) !== v) {
      composer.style.setProperty(k, v, "important");
    }
  }
}
 applyComposer();
 if(form)new MutationObserver(()=>applyComposer()).observe(form,{attributes:true,attributeFilter:["style","class"]});
 function bindModeDock(){
  const dock=$("#haxbroModeDock");if(!dock||dock.dataset.hb2Bound==="1")return;
  dock.dataset.hb2Bound="1";decorateModeDock();
  dock.addEventListener("click",e=>{const b=e.target.closest("button[data-mode]");if(b){syncMode(b.dataset.mode);applyComposer(b.dataset.mode)}});
  new MutationObserver(()=>{syncMode(dock.dataset.active);applyComposer(dock.dataset.active)}).observe(dock,{attributes:true,attributeFilter:["data-active"]});
 }
 bindModeDock();
 if($("#haxbroModeDock")?.dataset.hb2Bound!=="1"){const dockObserver=new MutationObserver(()=>{bindModeDock();if($("#haxbroModeDock")?.dataset.hb2Bound==="1")dockObserver.disconnect()});dockObserver.observe(document.body,{childList:true,subtree:true})}
 window.addEventListener("haxbro:mode-change",e=>{syncMode(e.detail?.mode);applyComposer(e.detail?.mode)});syncMode("ask");applyComposer("ask");
 const mobileNew=$("#mobileNewChatBtn"),newChat=$("#newChatBtn");if(mobileNew&&newChat)mobileNew.addEventListener("click",()=>newChat.click());
 const menu=$("#menuBtn");if(menu&&sidebar){menu.setAttribute("aria-label","Open workspace navigation");let backdrop=$("#hb2MobileBackdrop");if(!backdrop){backdrop=make("button","hb2-mobile-backdrop");backdrop.id="hb2MobileBackdrop";backdrop.type="button";backdrop.setAttribute("aria-label","Close navigation");document.body.append(backdrop)}const closeDrawer=()=>document.body.classList.remove("hb2-mobile-sidebar-open");menu.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();document.body.classList.add("hb2-mobile-sidebar-open")},true);backdrop.addEventListener("click",closeDrawer);newChat?.addEventListener("click",closeDrawer);$(".hb2-nav button").forEach(b=>b.addEventListener("click",closeDrawer));document.addEventListener("keydown",e=>{if(e.key==="Escape")closeDrawer()})}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>requestAnimationFrame(init),{once:true});else requestAnimationFrame(init);
})();
