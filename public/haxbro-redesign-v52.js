/* HAxBRO v52 unified app. Legacy DOM remains mounted for existing feature engines; only presentation is replaced. */
(()=> {
 const boot=()=>{
  if(document.getElementById("haxAppRoot"))return;
  const legacyShell=document.querySelector(".app-shell");
  const legacySidebar=legacyShell?.querySelector(".sidebar");
  const chat=legacyShell?.querySelector(".chat-panel");
  const history=document.getElementById("chatHistory");
  if(!legacyShell||!legacySidebar||!chat)return;
  const root=document.createElement("div");root.id="haxAppRoot";
  root.innerHTML=`
   <aside class="hx-sidebar" aria-label="HAxBRO navigation">
    <div class="hx-brand"><img src="/logo-symbol.svg" alt="HAxBRO"><div class="hx-brand-copy"><strong>HAxBRO</strong><span>INTELLIGENCE WORKSPACE</span></div></div>
    <div class="hx-nav-label">WORKSPACE</div>
    <nav class="hx-nav">
     <button type="button" data-hx-nav="overview" aria-current="page"><span class="hx-nav-icon">⌂</span>Overview</button>
     <button type="button" data-hx-nav="build"><span class="hx-nav-icon">✳</span>Build & Create</button>
     <button type="button" data-hx-nav="search"><span class="hx-nav-icon">⌕</span>Search & Explore</button>
     <a href="/code-writer/index.html"><span class="hx-nav-icon">⌘</span>Code Writer</a>
     <a href="/games/"><span class="hx-nav-icon">◇</span>Games & Game Lab</a>
     <a href="/connect-ais/"><span class="hx-nav-icon">⟡</span>Connect your AIs</a>
    </nav>
    <div class="hx-sidebar-divider"></div>
    <section class="hx-history"><div class="hx-history-head"><span>RECENT CHATS</span><button class="hx-new-chat" id="hxNewChat" type="button" aria-label="New conversation">＋</button></div><div class="hx-history-list" id="hxHistoryMount"></div></section>
    <div class="hx-sidebar-foot"><span>HAxBRO AI</span><button id="hxInstall" type="button">Install app ↗</button></div>
   </aside>
   <main class="hx-main">
    <header class="hx-topbar"><div class="hx-breadcrumb"><button class="hx-mobile-menu" id="hxMobileMenu" aria-label="Open navigation">☰</button><span>HAxBRO</span><span>/</span><strong id="hxPageName">Overview</strong></div><div class="hx-top-actions"><div id="hxOriginalTopActions"></div><button class="hx-ask-trigger" id="hxAskOpen" type="button"><span>✦</span>Ask AI <span>↗</span></button></div></header>
    <section class="hx-content" id="hxContent">
     <div class="hx-content-inner">
      <div class="hx-page-intro"><div><div class="hx-eyebrow">YOUR HAXBRO WORKSPACE</div><h1>Overview</h1><p>A clear place to create, explore and manage your work.</p></div><button class="hx-primary-action" id="hxCreateProject" type="button">＋ &nbsp;Create a project <span>↗</span></button></div>
      <div class="hx-workbench">
       <section class="hx-welcome-panel"><div><div class="hx-welcome-kicker">WORKSPACE · READY</div><h2>What are we working on today?</h2><p>Start building something new, explore information, or bring your connected AI tools into one workflow.</p></div><div class="hx-welcome-actions"><button id="hxStartBuild" type="button">Start building ↗</button><button class="secondary" id="hxStartAsk" type="button">Ask HAxBRO AI</button></div></section>
       <section class="hx-side-panel"><div><div class="hx-eyebrow">YOUR AI, SUPERCHARGED</div><h3>Bring your AI tools together.</h3><p>Connect your assistants and give your workflows access to HAxBRO tools, creation and execution capabilities.</p></div><div class="hx-panel-foot">CONNECTED AI ECOSYSTEM <span aria-hidden="true">↗</span></div></section>
      </div>
      <section class="hx-tools-section"><div class="hx-section-title"><strong>Explore your workspace</strong><span>TOOLS & CAPABILITIES</span></div><div class="hx-tool-table">
       <button class="hx-tool-link" id="hxToolBuild" type="button"><span class="hx-tool-symbol">✳</span><span class="hx-tool-name"><strong>Build & Create</strong><small>Create applications, prototypes and working projects.</small></span><span class="hx-tool-meta">APP MAKER</span><span class="hx-tool-arrow">↗</span></button>
       <button class="hx-tool-link" id="hxToolSearch" type="button"><span class="hx-tool-symbol">⌕</span><span class="hx-tool-name"><strong>Search & Explore</strong><small>Research topics and explore the live web.</small></span><span class="hx-tool-meta">RESEARCH</span><span class="hx-tool-arrow">↗</span></button>
       <a class="hx-tool-link" href="/code-writer/index.html"><span class="hx-tool-symbol">⌘</span><span class="hx-tool-name"><strong>Code Writer</strong><small>Write, inspect and work with code.</small></span><span class="hx-tool-meta">DEVELOPMENT</span><span class="hx-tool-arrow">↗</span></a>
       <a class="hx-tool-link" href="/games/"><span class="hx-tool-symbol">◇</span><span class="hx-tool-name"><strong>Games & Game Lab</strong><small>Explore interactive experiences.</small></span><span class="hx-tool-meta">GAMES</span><span class="hx-tool-arrow">↗</span></a>
       <a class="hx-tool-link" href="/connect-ais/"><span class="hx-tool-symbol">⟡</span><span class="hx-tool-name"><strong>Connect your AIs</strong><small>Use HAxBRO capabilities with your AI assistants.</small></span><span class="hx-tool-meta">ECOSYSTEM</span><span class="hx-tool-arrow">↗</span></a>
      </div></section>
      <div class="hx-empty-projects"><span class="hx-empty-mark">▧</span><div><strong>Your projects will live here</strong><small>Projects and recent work will appear here as you create them.</small></div></div>
     </div>
    </section>
   </main>
  </div>`;
  document.body.appendChild(root);
  const historyMount=root.querySelector("#hxHistoryMount");
  if(history)historyMount.appendChild(history);
  const topActions=document.querySelector(".topbar .top-actions");
  if(topActions)root.querySelector("#hxOriginalTopActions").appendChild(topActions);
  const scrim=document.createElement("div");scrim.className="hx-scrim";scrim.id="hxAskScrim";
  const panel=document.createElement("aside");panel.className="hx-assistant-panel";panel.id="hxAssistantPanel";panel.setAttribute("aria-label","Separate Ask AI panel");
  const mobileScrim=document.createElement("div");mobileScrim.className="hx-mobile-scrim";mobileScrim.id="hxMobileScrim";
  document.body.append(scrim,panel,mobileScrim);
  panel.appendChild(chat);
  const close=document.createElement("button");close.type="button";close.className="hx-panel-close";close.id="hxPanelClose";close.textContent="×";close.setAttribute("aria-label","Close Ask AI");
  chat.querySelector(".chat-head")?.appendChild(close);
  const title=chat.querySelector(".chat-head .terminal");if(title)title.textContent="HAxBRO AI";
  const mode=chat.querySelector(".chat-head #headMode");if(mode)mode.style.display="none";
  const hint=chat.querySelector(".chat-head #modeHint");if(hint)hint.style.display="none";
  const openAsk=()=>{document.body.classList.add("hx-ask-open");document.getElementById("hxAskOpen")?.setAttribute("aria-expanded","true");setTimeout(()=>document.getElementById("promptInput")?.focus({preventScroll:true}),220)};
  const closeAsk=()=>{document.body.classList.remove("hx-ask-open");document.getElementById("hxAskOpen")?.setAttribute("aria-expanded","false")};
  const build=()=>{const b=document.getElementById("shortcutAppMaker");if(b)b.click();else location.href="/app-maker-original/"};
  const openSearch=()=>{openAsk();setTimeout(()=>{const dock=document.getElementById("haxbroModeDock")||document.getElementById("haxbroModeDock");const btn=[...(dock?.querySelectorAll("button")||[])].find(x=>/search|explore/i.test(x.textContent));btn?.click()},100)};
  root.querySelector("#hxAskOpen").addEventListener("click",openAsk);
  root.querySelector("#hxStartAsk").addEventListener("click",openAsk);
  root.querySelector("#hxPanelClose").addEventListener("click",closeAsk);
  scrim.addEventListener("click",closeAsk);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeAsk();document.body.classList.remove("hx-nav-open")}});
  root.querySelector("#hxStartBuild").addEventListener("click",build);
  root.querySelector("#hxCreateProject").addEventListener("click",build);
  root.querySelector("#hxToolBuild").addEventListener("click",build);
  root.querySelector("#hxToolSearch").addEventListener("click",openSearch);
  root.querySelectorAll('[data-hx-nav="build"]').forEach(b=>b.addEventListener("click",build));
  root.querySelectorAll('[data-hx-nav="search"]').forEach(b=>b.addEventListener("click",openSearch));
  root.querySelector('[data-hx-nav="overview"]').addEventListener("click",()=>{closeAsk();document.body.classList.remove("hx-nav-open")});
  root.querySelector("#hxNewChat").addEventListener("click",()=>{const b=document.getElementById("clearBtn");b?.click();openAsk()});
  root.querySelector("#hxInstall").addEventListener("click",()=>document.getElementById("sidebarInstallAppBtn")?.click());
  root.querySelector("#hxMobileMenu").addEventListener("click",()=>document.body.classList.toggle("hx-nav-open"));
  mobileScrim.addEventListener("click",()=>document.body.classList.remove("hx-nav-open"));
  history?.addEventListener("click",e=>{if(e.target.closest(".history-item"))openAsk()});
  root.querySelector("#hxContent").addEventListener("click",e=>{const a=e.target.closest("a");if(a)document.body.classList.remove("hx-nav-open")});
  const legacyModes=document.getElementById("haxbroModeDock");
  if(legacyModes){legacyModes.style.display="flex";}
  window.HAxBROApp={openAsk,closeAsk,build,openSearch};
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();