(()=>{"use strict";
const $=s=>document.querySelector(s);
function apply(){
 document.body?.classList.add("hax-modern");
 const top=$(".top-center");
 if(top){const a=top.querySelector(".eyebrow"),b=top.querySelector(".tagline");if(a)a.textContent="KAI · ONLINE";if(b)b.textContent="Ready to help";}
 const status=$(".top-actions .status");if(status){status.lastChild&&status.lastChild.nodeType===3?(status.lastChild.textContent="KAI ONLINE"):status.setAttribute("aria-label","KAI online");}
 document.querySelectorAll(".history-head .section-label").forEach(el=>el.textContent="RECENT CONVERSATIONS");
 const newBtn=$("#clearBtn");if(newBtn){newBtn.textContent="＋ New conversation";newBtn.title="Start a new conversation";newBtn.setAttribute("aria-label","Start a new conversation");}
 const mobileNew=$("#mobileNewChatBtn");if(mobileNew){mobileNew.textContent="＋ New conversation";mobileNew.setAttribute("aria-label","Start a new conversation");}
 const ecosystem=$(".sidebar .chatgpt-sidebar-link")?.closest(".ai-tools");const label=ecosystem?.querySelector(".section-label");if(label)label.textContent="CONNECT";
 const credit=$(".sidebar .credit");if(credit)credit.textContent="HAxBRO AI";
 const hero=$(".hero-welcome");
 if(hero){const kicker=hero.querySelector(".hero-kicker"),heading=hero.querySelector("h1"),copy=hero.querySelector("p");if(kicker)kicker.textContent="KAI · ONLINE · READY TO HELP";if(heading)heading.innerHTML='What can we <span>build today?</span>';if(copy)copy.textContent="Start a conversation in Ask, create an app in Build, or explore the web in Search.";}
 const modeHint=$("#modeHint");if(modeHint)modeHint.textContent="KAI · READY TO HELP";
 const head=$(".chat-head");
 if(head&&!$("#kaiReadyStatus")){const pill=document.createElement("div");pill.id="kaiReadyStatus";pill.innerHTML='<span class="kai-ready-dot" aria-hidden="true"></span><span><strong>KAI</strong><small>ONLINE · READY TO HELP</small></span>';head.appendChild(pill);}
 const mobileSettings=$("#mobileDrawer .mobile-settings");
 if(mobileSettings&&!$("#mobileConnectChatGPT")){
  const link=document.createElement("a");link.id="mobileConnectChatGPT";link.className="maker-link mobile-chatgpt-connect";link.href="/connect-chatgpt/";link.innerHTML='✦ CONNECT CHATGPT <small>USE HAxBRO INSIDE CHATGPT</small>';
  mobileSettings.insertBefore(link,mobileSettings.firstChild);
 }
 const avatar=document.querySelector(".kai-workstation");
 if(avatar){const action=avatar.querySelector(".kai-workstation-action"),detail=avatar.querySelector(".kai-workstation-detail");if(action&&avatar.dataset.state==="idle")action.textContent="READY TO HELP";if(detail&&avatar.dataset.state==="idle")detail.textContent="KAI · ONLINE";}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",apply,{once:true});else apply();
const observer=new MutationObserver(()=>{if(!$("#kaiReadyStatus")||!$("#mobileConnectChatGPT"))apply();});
observer.observe(document.documentElement,{childList:true,subtree:true});
window.HAxBROCommandDashboard=Object.freeze({version:"1.0",refresh:apply});
})();