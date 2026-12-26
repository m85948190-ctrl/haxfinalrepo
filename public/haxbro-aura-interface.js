/* HAxBRO Aura Interface — existing runtime controls are reused, never simulated. */
(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
let landing=null,form=null,panel=null,sidebar=null;
function modeNow(){const m=window.HAxBROUnifiedModes?.mode?.()||"ask";return m==="normal"||m==="chat"?"ask":m==="search"?"explore":m}
function switchMode(mode){
 const dock=$("#haxbroModeDock");let target=mode;
 if(mode==="explore"&&dock&&!dock.querySelector('button[data-mode="explore"]')&&dock.querySelector('button[data-mode="search"]'))target="search";
 if(window.HAxBROUnifiedModes?.switchMode)window.HAxBROUnifiedModes.switchMode(target);
 else dock?.querySelector('button[data-mode="'+target+'"]')?.click();
 syncMode(mode);
}
function syncMode(mode){
 const active=mode==="search"?"explore":mode||modeNow();
 $$(".hb2-nav button").forEach(b=>b.classList.toggle("active",b.dataset.haMode===active));
 document.body.classList.toggle("ha-mode-active",active!=="ask");
}
function buildSidebar(){
 const shell=$(".app-shell");
 if(!sidebar&&shell){sidebar=make("aside","sidebar");sidebar.setAttribute("aria-label","HAxBRO navigation");shell.insertBefore(sidebar,panel)}
 if(!sidebar)return;
 const profile=$("#customerProfile");
 const brand=make("div","hb2-side-brand");brand.append(make("span","hb2-hx-mark","HX"));
 const brandCopy=make("div");brandCopy.append(make("strong","","HAxBRO AI"));brand.append(brandCopy);
 const wrap=make("div","hb2-new-chat-wrap");
 const newChat=make("button","hb2-new-chat","＋  New chat");newChat.type="button";newChat.id="haNewChatButton";
 newChat.addEventListener("click",()=>{const native=$("#mobileNewChatBtn")||$("#clearBtn")||$("#newChatBtn");if(native)native.click();else{const messages=$("#messages");messages?.replaceChildren();document.body.classList.remove("ha-has-conversation");placeComposer()}});
 wrap.append(newChat);
 const nav=make("nav","hb2-nav");nav.setAttribute("aria-label","Main navigation");
 const items=[["ask","⌂","My Stuff"],["explore","⌕","Web Search"],["build","▧","Apps & Gems"]];
 items.forEach(([mode,icon,label])=>{const b=make("button","");b.type="button";b.dataset.haMode=mode;b.append(make("span","hb2-nav-icon",icon),make("span","",label));b.addEventListener("click",()=>switchMode(mode));nav.append(b)});
 const footer=make("div","hb2-side-footer"),profileSlot=profile;
 sidebar.replaceChildren(brand,wrap,nav,footer);
 if(profileSlot)sidebar.append(profileSlot);
}
function buildLanding(){
 const messages=$("#messages");if(!messages)return;
 let welcome=$(".hero-welcome",messages);
 if(!welcome){welcome=make("div","hero-welcome");messages.insertBefore(welcome,messages.firstChild)}
 const greeting=messages.querySelector(".message.bot-msg");
 if(greeting&&/HAxBRO ready\. What are we building today\?/i.test(greeting.textContent||""))greeting.classList.add("ha-placeholder-greeting");
 if(welcome.dataset.haBuilt==="1")return;
 welcome.dataset.haBuilt="1";
 landing=make("section","ha-landing");landing.setAttribute("aria-label","Start a conversation");
 landing.append(make("div","ha-brand-mark","HX"),make("h1","","What’s on your mind?"),make("p","","Ask anything. Build something. Explore what’s possible."));
 welcome.replaceChildren(landing);
 form=$("#chatForm");
 if(form){form.classList.add("ha-composer");landing.append(form)}
}
function placeComposer(){
 if(!form||!panel||!landing)return;
 const hasMessages=$("#messages .message").some(m=>!m.classList.contains("ha-placeholder-greeting"));
 const active=modeNow();
 if(active!=="ask"){document.body.classList.add("ha-mode-active");if(form.parentElement!==landing)landing.append(form);return}
 document.body.classList.remove("ha-mode-active");
 if(hasMessages){
  document.body.classList.add("ha-has-conversation");
  if(form.parentElement!==panel)panel.append(form);
 }else{
  document.body.classList.remove("ha-has-conversation");
  if(form.parentElement!==landing)landing.append(form);
 }
}
function init(){
 panel=$(".chat-panel");sidebar=$(".sidebar");form=$("#chatForm");
 if(!panel||!form||document.body.dataset.haAuraReady==="1")return;
 document.body.dataset.haAuraReady="1";document.body.classList.add("hb2-workspace");
 buildSidebar();buildLanding();
 const input=$("#promptInput");if(input)input.placeholder="Message HAxBRO…";
 const messages=$("#messages");
 if(messages){new MutationObserver(()=>{placeComposer()}).observe(messages,{childList:true,subtree:true});}
 form.addEventListener("submit",()=>{form.classList.add("ha-sending");setTimeout(()=>form.classList.remove("ha-sending"),900)},true);
 const sync=()=>{syncMode(modeNow());placeComposer()};
 window.addEventListener("haxbro:mode-change",e=>{syncMode(e.detail?.mode);placeComposer()});
 const dock=$("#haxbroModeDock");
 if(dock){dock.addEventListener("click",e=>{const b=e.target.closest("button[data-mode]");if(b){syncMode(b.dataset.mode);setTimeout(placeComposer,40)}});new MutationObserver(sync).observe(dock,{attributes:true,attributeFilter:["data-active"]})}
 $("#newChatBtn")?.addEventListener("click",()=>{setTimeout(placeComposer,100)});
 $("#menuBtn")?.addEventListener("click",e=>{if(sidebar){e.preventDefault();e.stopImmediatePropagation();document.body.classList.add("hb2-mobile-sidebar-open")}},true);
 let backdrop=$("#hb2MobileBackdrop");if(!backdrop){backdrop=make("button","hb2-mobile-backdrop");backdrop.id="hb2MobileBackdrop";backdrop.type="button";backdrop.setAttribute("aria-label","Close navigation");document.body.append(backdrop)}
 backdrop.addEventListener("click",()=>document.body.classList.remove("hb2-mobile-sidebar-open"));
 $$(".hb2-nav button").forEach(b=>b.addEventListener("click",()=>document.body.classList.remove("hb2-mobile-sidebar-open")));
 document.addEventListener("keydown",e=>{if(e.key==="Escape")document.body.classList.remove("hb2-mobile-sidebar-open")});
 sync();placeComposer();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>requestAnimationFrame(init),{once:true});else requestAnimationFrame(init);
})();