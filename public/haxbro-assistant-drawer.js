/* HAxBRO professional application shell v3: distinct app surface + independent Ask AI utility. */
(() => {
  const init = () => {
    const shell=document.querySelector(".app-shell");
    const sidebar=shell?.querySelector(".sidebar");
    const chat=shell?.querySelector(".chat-panel");
    if(!shell||!sidebar||!chat||document.getElementById("haxApplicationStage"))return;

    const style=document.createElement("style");
    style.id="haxProfessionalRuntimeOverrides";
    style.textContent=`
      body.hax-modern .app-shell{display:grid!important;grid-template-columns:248px minmax(0,1fr)!important}
      body.hax-modern .sidebar{display:flex!important}
      body.hax-modern .hax-assistant-drawer{position:fixed!important}
      body.hax-modern .hax-assistant-drawer .chat-panel{position:absolute!important}
      @media(max-width:900px){body.hax-modern .app-shell{display:block!important}body.hax-modern .sidebar{display:none!important}body.hax-modern .hax-assistant-drawer{position:fixed!important}}
    `;
    document.head.appendChild(style);

    const stage=document.createElement("section");
    stage.id="haxApplicationStage";
    stage.className="hax-application-stage";
    stage.setAttribute("aria-label","HAxBRO application");
    stage.innerHTML=`
      <header class="hax-application-topbar">
        <div class="hax-application-context"><img src="/logo-symbol.svg" alt="HAxBRO" class="hax-app-brandmark"><strong>HAxBRO</strong><span class="crumb">/</span><span>Overview</span></div>
        <button class="hax-ask-ai-trigger" id="haxAskAIButton" type="button" aria-expanded="false"><span class="spark">✦</span> Ask AI <span aria-hidden="true">↗</span></button>
      </header>
      <main class="hax-application-canvas" id="haxApplicationCanvas">
        <div class="hax-dashboard">
          <div class="hax-dashboard-heading">
            <div><div class="hax-dashboard-eyebrow">HAxBRO APPLICATION</div><h1>Overview</h1><p>Your tools, projects and connected AI capabilities in one place.</p></div>
            <div class="hax-dashboard-status"><i></i> Workspace ready</div>
          </div>
          <div class="hax-dashboard-primary">
            <section class="hax-dashboard-feature">
              <div><div class="hax-dashboard-feature-label">YOUR WORKSPACE</div><h2>What would you like to work on?</h2><p>Start a project, explore information, write code or connect the AI tools you already use.</p></div>
              <div class="hax-dashboard-feature-actions"><button type="button" id="haxDashboardBuild">Create a project <span aria-hidden="true">↗</span></button><button type="button" class="secondary" id="haxDashboardAsk">Ask AI</button></div>
            </section>
            <section class="hax-dashboard-side"><div><small>HAxBRO AI</small><strong>Available when you need it</strong><p>Open the separate Ask AI panel without leaving your current application screen.</p></div><div class="hax-dashboard-feature-label">INDEPENDENT ASSISTANT PANEL · ON DEMAND</div></section>
          </div>
          <div class="hax-dashboard-section-head"><h2>Work with HAxBRO</h2><span>TOOLS & WORKFLOWS</span></div>
          <nav class="hax-tool-list" aria-label="HAxBRO tools">
            <a class="hax-tool-row" href="/app-maker-original/"><span class="hax-tool-icon">✳</span><span class="hax-tool-copy"><strong>Build & Create</strong><small>Turn ideas into apps and working projects</small></span><span class="hax-tool-tag">APP MAKER</span><span class="hax-tool-arrow">↗</span></a>
            <button class="hax-tool-row" id="haxDashboardSearch" type="button"><span class="hax-tool-icon">⌕</span><span class="hax-tool-copy"><strong>Search & Explore</strong><small>Research topics and explore the live web</small></span><span class="hax-tool-tag">RESEARCH</span><span class="hax-tool-arrow">↗</span></button>
            <a class="hax-tool-row" href="/code-writer/index.html"><span class="hax-tool-icon">⌘</span><span class="hax-tool-copy"><strong>Code Writer</strong><small>Write, inspect and work with code</small></span><span class="hax-tool-tag">DEVELOPMENT</span><span class="hax-tool-arrow">↗</span></a>
            <a class="hax-tool-row" href="/games/"><span class="hax-tool-icon">◇</span><span class="hax-tool-copy"><strong>Games & Game Lab</strong><small>Explore interactive experiences</small></span><span class="hax-tool-tag">PLAY</span><span class="hax-tool-arrow">↗</span></a>
            <a class="hax-tool-row" href="/connect-ais/"><span class="hax-tool-icon">⌘</span><span class="hax-tool-copy"><strong>Connect your AIs</strong><small>Bring your AI assistants into the HAxBRO ecosystem</small></span><span class="hax-tool-tag">ECOSYSTEM</span><span class="hax-tool-arrow">↗</span></a>
          </nav>
        </div>
      </main>`;

    const scrim=document.createElement("button");
    scrim.type="button";scrim.id="haxAssistantScrim";scrim.className="hax-assistant-scrim";
    scrim.setAttribute("aria-label","Close Ask AI panel");
    const drawer=document.createElement("aside");
    drawer.id="haxAssistantDrawer";drawer.className="hax-assistant-drawer";
    drawer.setAttribute("aria-label","Separate HAxBRO AI assistant panel");
    drawer.setAttribute("aria-hidden","true");

    shell.insertBefore(stage,shell.querySelector("#ultimaxLiveRail")||chat);
    const topActions=document.querySelector(".topbar .top-actions");
    if(topActions)stage.querySelector(".hax-application-topbar")?.appendChild(topActions);
    document.body.appendChild(scrim);
    document.body.appendChild(drawer);
    drawer.appendChild(chat);

    const head=chat.querySelector(".chat-head");
    if(head){
      const left=head.firstElementChild;
      if(left)left.innerHTML='<span class="hax-assistant-title"><i>✦</i><span>HAxBRO AI</span><small style="margin-left:4px;color:#778397;font-size:9px;font-weight:500">ASSISTANT</small></span>';
      const closeButton=document.createElement("button");
      closeButton.type="button";closeButton.className="hax-assistant-close";closeButton.id="haxAssistantClose";
      closeButton.setAttribute("aria-label","Close Ask AI panel");closeButton.textContent="×";head.appendChild(closeButton);
    }

    const open=()=>{
      document.body.classList.add("hax-assistant-open");
      drawer.setAttribute("aria-hidden","false");
      document.getElementById("haxAskAIButton")?.setAttribute("aria-expanded","true");
      window.setTimeout(()=>document.getElementById("promptInput")?.focus({preventScroll:true}),240);
    };
    const close=()=>{
      document.body.classList.remove("hax-assistant-open");
      drawer.setAttribute("aria-hidden","true");
      document.getElementById("haxAskAIButton")?.setAttribute("aria-expanded","false");
    };
    document.getElementById("haxAskAIButton")?.addEventListener("click",open);
    document.getElementById("haxDashboardAsk")?.addEventListener("click",open);
    document.getElementById("haxDashboardSearch")?.addEventListener("click",open);
    document.getElementById("haxAssistantClose")?.addEventListener("click",close);
    scrim.addEventListener("click",close);
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("hax-assistant-open"))close();});

    [ "chatHistory","mobileChatHistory" ].forEach(id=>document.getElementById(id)?.addEventListener("click",e=>{
      if(e.target.closest(".history-item"))window.setTimeout(open,0);
    }));
    ["clearBtn","mobileNewChatBtn"].forEach(id=>document.getElementById(id)?.addEventListener("click",()=>window.setTimeout(open,0)));

    const build=()=>{const target=document.getElementById("shortcutAppMaker");if(target)target.click();else location.href="/app-maker-original/";};
    document.getElementById("haxDashboardBuild")?.addEventListener("click",build);
    document.getElementById("haxNavOverview")?.addEventListener("click",close);
    document.getElementById("haxNavBuild")?.addEventListener("click",build);
    document.getElementById("haxNavSearch")?.addEventListener("click",open);
    document.getElementById("haxMobileNavOverview")?.addEventListener("click",()=>{close();document.getElementById("closeMenuBtn")?.click();});
    document.getElementById("haxMobileNavBuild")?.addEventListener("click",()=>{document.getElementById("closeMenuBtn")?.click();build();});
    document.getElementById("haxMobileNavSearch")?.addEventListener("click",()=>{document.getElementById("closeMenuBtn")?.click();open();});
    sidebar.setAttribute("aria-label","HAxBRO application navigation");
    window.HAxBROAssistantDrawer={open,close};
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();