/* Presentation-only controller: observes existing chat messages; never calls or reroutes an AI endpoint. */
(()=>{"use strict";
 const body=document.body,root=document.documentElement;
 const messages=document.getElementById("messages");
 const form=document.getElementById("chatForm");
 const input=document.getElementById("promptInput");
 if(!body||!messages||!form||!input)return;
 function syncConversation(){
   const active=!!messages.querySelector(".message.user-msg:not(.ha-placeholder-greeting),.message.bot-msg:not(.ha-placeholder-greeting)");
   body.classList.toggle("ha-ask-has-conversation",active);
 }
 function syncThemeMeta(){
   const meta=document.querySelector('meta[name="theme-color"]');
   if(meta)meta.content=root.dataset.theme==="dark"?"#09090e":"#ffffff";
 }
 input.placeholder="Message HAxBRO…";
 const observer=new MutationObserver(()=>requestAnimationFrame(syncConversation));
 observer.observe(messages,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
 const themeObserver=new MutationObserver(syncThemeMeta);
 themeObserver.observe(root,{attributes:true,attributeFilter:["data-theme"]});
 form.addEventListener("submit",()=>requestAnimationFrame(()=>requestAnimationFrame(syncConversation)),true);
 window.addEventListener("haxbro:mode-change",syncConversation);
 body.classList.add("ha-ask-ui-ready");
 syncThemeMeta();
 requestAnimationFrame(syncConversation);
})();