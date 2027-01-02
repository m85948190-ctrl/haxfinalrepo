(()=> {
  "use strict";
  const $=s=>document.querySelector(s);
  const hide=el=>{if(el){el.hidden=true;el.style.setProperty("display","none","important")}};
  function makeConnectLink(className="haxbro-connect-link"){
    const a=document.createElement("a");
    a.href="/connect-chatgpt/";a.className=className;a.setAttribute("aria-label","Connect HAxBRO to ChatGPT");
    a.innerHTML='<span class="haxbro-connect-mark" aria-hidden="true">✦</span><span>Connect ChatGPT</span>';
    return a;
  }
  function buildPrimary(parent, newChatTarget, connect, anchor){
    if(!parent||parent.querySelector(".haxbro-sidebar-primary"))return;
    const nav=document.createElement("nav");nav.className="haxbro-sidebar-primary";nav.setAttribute("aria-label","Workspace actions");
    const fresh=document.createElement("button");fresh.type="button";fresh.className="haxbro-new-conversation";
    fresh.innerHTML='<span class="haxbro-plus" aria-hidden="true">＋</span><span>New conversation</span>';
    fresh.addEventListener("click",()=>newChatTarget?.click());
    nav.append(fresh,connect);
    if(anchor?.parentNode)anchor.insertAdjacentElement("afterend",nav);else parent.prepend(nav);
  }
  function init(){
    const sidebar=$(".sidebar"),avatar=$("#kaiSidebarAvatarMount"),history=sidebar?.querySelector(".history");
    const clear=$("#clearBtn"),chatHead=$(".chat-panel .chat-head");
    if(sidebar&&avatar&&history){
      const oldLink=sidebar.querySelector(".chatgpt-sidebar-link");
      const connect=oldLink||makeConnectLink();
      connect.classList.add("haxbro-connect-link");
      connect.innerHTML='<span class="haxbro-connect-mark" aria-hidden="true">✦</span><span>Connect ChatGPT</span>';
      connect.setAttribute("aria-label","Connect HAxBRO to ChatGPT");
      buildPrimary(sidebar,clear,connect,avatar);
      sidebar.querySelectorAll(".games-sidebar-link,.ai-tools,.credit").forEach(hide);
      sidebar.querySelectorAll(".mode-card").forEach(el=>hide(el.closest("section")||el));
      const title=sidebar.querySelector(".side-title");
      if(title&&title.querySelector("span"))title.querySelector("span").textContent="AI WORKSPACE";
      if(history.querySelector(".section-label"))history.querySelector(".section-label").textContent="RECENT CONVERSATIONS";
      if(clear){clear.textContent="＋";clear.title="New conversation";clear.setAttribute("aria-label","New conversation")}
      const nav=sidebar.querySelector(".haxbro-sidebar-primary");
      if(nav&&history)nav.insertAdjacentElement("afterend",history);
      const profile=$("#customerProfile");if(profile)sidebar.append(profile);
    }
    const mobile=$("#mobileDrawer .mobile-drawer-content");
    if(mobile){
      const mount=$("#kaiSidebarAvatarMobileMount"),newChat=$("#mobileNewChatBtn");
      if(mount&&newChat){
        const connect=makeConnectLink();
        buildPrimary(mobile,newChat,connect,mount);
        mobile.querySelectorAll(".games-sidebar-link,.mode-card").forEach(hide);
        const account=newChat.closest("section");hide(account);
        const nav=mobile.querySelector(".haxbro-sidebar-primary"),history=mobile.querySelector(".history");
        if(history){const label=history.querySelector(".section-label");if(label)label.textContent="RECENT CONVERSATIONS";if(nav)nav.insertAdjacentElement("afterend",history)}
        const settings=mobile.querySelector(".mobile-settings");
        if(settings){const guest=settings.querySelector("#mobileGuestAccessBtn");hide(guest)}
      }
    }
    if(chatHead&&!chatHead.querySelector(".haxbro-chatgpt-cta")){
      const actions=document.createElement("div");actions.className="haxbro-chat-head-actions";
      const link=document.createElement("a");link.href="/connect-chatgpt/";link.className="haxbro-chatgpt-cta";
      link.setAttribute("aria-label","Connect HAxBRO to ChatGPT");link.innerHTML='<span aria-hidden="true">✦</span>Connect ChatGPT <b aria-hidden="true">↗</b>';
      actions.append(link);chatHead.append(actions);
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
  window.addEventListener("load",init,{once:true});
})();