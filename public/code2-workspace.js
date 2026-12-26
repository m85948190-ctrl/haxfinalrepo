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
 $(".hb2-nav button").forEach(b=>b.classList.toggle("active",b.dataset.hb2Mode===active));
 const label=active==="build"?"BUILD":active==="explore"?"EXPLORE":"ASK";
 const badge=$("#headMode");if(badge)badge.textContent=label;
 const hint=$("#modeHint");if(hint)hint.textContent=active==="build"?"Create and preview an app":active==="explore"?"Investigate with XPro":"Ask HAxBRO anything";
}
function renderWelcome(panel){
 const welcome=$(".hero-welcome",panel);if(!welcome||welcome.dataset.hb2Welcome==="1")return;
 welcome.dataset.hb2Welcome="1";
 welcome.innerHTML='<div class="hb2-welcome-mark"><img class="hero-logo-image" src="/logo-symbol.svg" alt="HAxBRO AI"></div><div class="hero-kicker">HAxBRO AI · YOUR WORKSPACE</div><h1>What would you like to <span>work on?</span></h1><p>Ask a question, build something real, or explore the web — all from one workspace.</p>';
 const choices=make("div","hb2-workspace-choices");
 [["ask","Ask","Think through ideas, questions and problems."],["build","Build","Create an app and preview it live."],["explore","Explore","Research the web and inspect sources."]].forEach(([mode,label,description])=>{
   const card=make("button","hb2-workspace-choice");card.type="button";card.dataset.mode=mode;
   const icon=make("span","hb2-choice-icon",mode==="ask"?"↗":mode==="build"?"▧":"⌕");
   const title=make("strong","",label);const detail=make("small","",description);const arrow=make("i","","→");
   card.append(icon,title,detail,arrow);card.addEventListener("click",()=>switchMode(mode));choices.append(card);
 });
 welcome.append(choices);
}

function openHTMLPreview(){
 let overlay=$("#hb2-html-preview");if(overlay){overlay.hidden=false;document.body.classList.add("hb2-preview-open");return}
 overlay=make("section","hb2-preview-overlay");overlay.id="hb2-html-preview";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","HTML preview workspace");
 overlay.innerHTML='<div class="hb2-preview-window"><header class="hb2-preview-header"><div class="hb2-preview-brand"><span class="hb2-preview-mark">HX</span><div><strong>HTML Preview</strong><small>LIVE SANDBOX · HAxBRO WORKSPACE</small></div></div><div class="hb2-preview-actions"><button type="button" data-preview="render">▶ Render</button><button type="button" data-preview="close" aria-label="Close preview">×</button></div></header><div class="hb2-preview-workspace"><section class="hb2-preview-editor"><div class="hb2-preview-pane-head"><b>HTML / CSS / JS</b><span>PASTE YOUR CODE</span></div><textarea spellcheck="false" aria-label="HTML source code" placeholder="Paste your complete HTML document here…"></textarea><div class="hb2-preview-editor-foot"><span>Runs in an isolated browser frame</span><button type="button" data-preview="render">Render preview ↗</button></div></section><section class="hb2-preview-stage"><div class="hb2-preview-pane-head"><b>Live preview</b><span class="hb2-preview-live"><i></i> SANDBOX</span></div><div class="hb2-preview-frame-wrap"><iframe title="Rendered HTML preview" sandbox="allow-scripts allow-forms allow-modals allow-popups" referrerpolicy="no-referrer"></iframe></div></section></div><footer class="hb2-preview-footer"><span>HAxBRO HTML RENDERER</span><span>Preview code is isolated from the HAxBRO app.</span></footer></div>';
 document.body.append(overlay);document.body.classList.add("hb2-preview-open");
 const editor=$("textarea",overlay),frame=$("iframe",overlay);
 const render=()=>{const source=editor.value.trim();if(!source){editor.focus();return}frame.srcdoc=source;overlay.dataset.rendered="true"};
 overlay.addEventListener("click",e=>{const action=e.target.closest("[data-preview]")?.dataset.preview;if(action==="close"){overlay.hidden=true;document.body.classList.remove("hb2-preview-open")}if(action==="render")render();if(e.target===overlay){overlay.hidden=true;document.body.classList.remove("hb2-preview-open")}});
 editor.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key==="Enter"){e.preventDefault();render()}});
 document.addEventListener("keydown",function closeOnEscape(e){if(e.key==="Escape"&&!overlay.hidden){overlay.hidden=true;document.body.classList.remove("hb2-preview-open");document.removeEventListener("keydown",closeOnEscape)}});
 editor.focus();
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
 const previewBtn=make("button","hb2-side-action hb2-html-preview-launch","▤  HTML Preview");previewBtn.type="button";previewBtn.addEventListener("click",openHTMLPreview);footer.append(previewBtn);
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
 renderWelcome(panel);
 const messagesRoot=$("#messages");
 if(messagesRoot)new MutationObserver(()=>renderWelcome(panel)).observe(messagesRoot,{childList:true,subtree:true});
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
 function bindModeDock(){
   const dock=$("#haxbroModeDock");if(!dock||dock.dataset.hb2Bound==="1")return;
   dock.dataset.hb2Bound="1";decorateModeDock();
   dock.addEventListener("click",e=>{const b=e.target.closest("button[data-mode]");if(b)syncMode(b.dataset.mode)});
   new MutationObserver(()=>syncMode(dock.dataset.active)).observe(dock,{attributes:true,attributeFilter:["data-active"]});
 }
 bindModeDock();
 new MutationObserver(bindModeDock).observe(document.body,{childList:true,subtree:true});
 window.addEventListener("haxbro:mode-change",e=>syncMode(e.detail?.mode));
 syncMode("ask");
 const mobileNew=$("#mobileNewChatBtn");if(mobileNew&&newChat)mobileNew.addEventListener("click",()=>newChat.click());
 const menu=$("#menuBtn");if(menu)menu.setAttribute("aria-label","Open workspace navigation");
}
if(document.readyState==="loading"||document.readyState==="interactive")document.addEventListener("DOMContentLoaded",()=>requestAnimationFrame(init),{once:true});else init();
})();
