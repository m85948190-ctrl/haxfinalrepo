/* HAxBRO clean workspace controller — reuses existing Ask/Build/Explore runtime. */
(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
let form=null,panel=null,landing=null,homeHost=null,sidebar=null,messages=null,hint=null;
const activeMode=()=>{const m=window.HAxBROUnifiedModes?.mode?.()||"ask";return m==="normal"||m==="chat"?"ask":m==="search"?"explore":m};
function switchMode(mode){
 const api=window.HAxBROUnifiedModes;
 if(api?.switchMode){api.switchMode(mode==="explore"?"search":mode);return}
 const selector=mode==="build"?'[data-mode="build"],#shortcutAppMaker,#appMakerBtn':mode==="explore"?'[data-mode="search"],[data-mode="explore"]':'[data-mode="normal"],[data-mode="ask"]';
 $(selector)?.click();
}
function syncMode(){
 const mode=activeMode();
 $$(".ha-side-nav button").forEach(b=>b.classList.toggle("active",b.dataset.haMode===mode));
 document.body.classList.toggle("ha-mode-active",mode!=="ask");
}
function makeSidebar(){
 sidebar=make("aside","ha-main-sidebar");sidebar.id="haMainSidebar";sidebar.setAttribute("aria-label","HAxBRO navigation");
 const brand=make("div","ha-side-brand");brand.append(make("span","ha-side-mark","HX"),make("strong","","HAxBRO AI"));
 const fresh=make("button","ha-side-new","＋  New chat");fresh.type="button";
 fresh.addEventListener("click",()=>{$("#newChatBtn")?.click();setTimeout(()=>{document.body.classList.remove("ha-has-conversation");placeComposer()},120);closeSidebar()});
 const nav=make("nav","ha-side-nav");nav.setAttribute("aria-label","Main navigation");
 [["ask","⌂","My Stuff"],["explore","⌕","Web Search"],["build","▧","Apps & Gems"]].forEach(([mode,glyph,label])=>{const b=make("button","");b.type="button";b.dataset.haMode=mode;b.append(make("span","ha-side-icon",glyph),make("span","",label));b.addEventListener("click",()=>{switchMode(mode);syncMode();closeSidebar()});nav.append(b)});
 sidebar.append(brand,fresh,nav);document.body.append(sidebar);
}
function makeLanding(){
 let welcome=$("#messages .hero-welcome");
 if(!welcome){welcome=make("div","ha-home-host");messages.insertBefore(welcome,messages.firstChild)}
 welcome.replaceChildren();
 const placeholder=$$("#messages .message.bot-msg").find(m=>/HAxBRO ready\. What are we building today\?/i.test(m.textContent||""));
 if(placeholder)placeholder.classList.add("ha-placeholder-greeting");
 homeHost=welcome;landing=make("section","ha-landing");landing.setAttribute("aria-label","Start a conversation");
 landing.append(make("div","ha-brand-mark","HX"),make("h1","","What’s on your mind?"),make("p","","Ask anything. Build something. Explore what’s possible."));
 welcome.append(landing);form.classList.add("ha-composer");landing.append(form);if(hint)landing.append(hint);
}
function cleanInlineComposer(){
 if(form?.hasAttribute("style"))form.removeAttribute("style");
}
function placeComposer(){
 if(!form||!panel||!landing||!messages)return;
 cleanInlineComposer();
 const hasMessages=$$("#messages .message").some(m=>!m.classList.contains("ha-placeholder-greeting"));
 const home=activeMode()==="ask"&&!hasMessages;
 document.body.classList.toggle("ha-has-conversation",!home&&activeMode()==="ask"&&hasMessages);
 if(home){if(form.parentElement!==landing)landing.append(form);if(hint&&hint.parentElement!==landing)landing.append(hint)}
 else{if(form.parentElement!==panel)panel.append(form);if(hint&&hint.parentElement!==panel)form.after(hint)}
}
function closeSidebar(){document.body.classList.remove("ha-sidebar-open")}
function init(){
 if(document.body.dataset.haCleanWorkspace==="1")return;
 panel=$(".chat-panel");form=$("#chatForm");messages=$("#messages");
 if(!panel||!form||!messages)return;
 document.body.dataset.haCleanWorkspace="1";document.body.classList.add("hb2-workspace");
 const guest=new URLSearchParams(location.search).get("guest")==="1";if(guest)document.body.classList.add("ha-direct-workspace");
 const oldSidebar=$(".app-shell>.sidebar");if(oldSidebar)oldSidebar.setAttribute("aria-hidden","true");
 $("#mobileDrawer")?.setAttribute("aria-hidden","true");
 hint=$(".chat-panel>.hint");if(hint)hint.textContent="HAxBRO AI · Ask, build and explore";
 makeSidebar();makeLanding();
 const input=$("#promptInput");if(input)input.placeholder="Message HAxBRO…";
 cleanInlineComposer();
 new MutationObserver(cleanInlineComposer).observe(form,{attributes:true,attributeFilter:["style"]});
 const menu=$("#menuBtn");if(menu){menu.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();document.body.classList.add("ha-sidebar-open")},true)}
 const backdrop=make("button","ha-sidebar-backdrop");backdrop.type="button";backdrop.setAttribute("aria-label","Close sidebar");document.body.append(backdrop);backdrop.addEventListener("click",closeSidebar);
 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSidebar()});
 const sync=()=>{syncMode();placeComposer()};
 window.addEventListener("haxbro:mode-change",sync);
 const observer=new MutationObserver(sync);observer.observe(messages,{childList:true,subtree:true});
 form.addEventListener("submit",()=>{form.classList.add("ha-sending");setTimeout(()=>form.classList.remove("ha-sending"),850);setTimeout(placeComposer,60)},true);
 $("#newChatBtn")?.addEventListener("click",()=>setTimeout(placeComposer,100));
 sync();placeComposer();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>requestAnimationFrame(init),{once:true});else requestAnimationFrame(init);
})();