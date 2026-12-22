(()=>{"use strict";
const provider=document.getElementById("buildProvider"),model=document.getElementById("buildModel"),key=document.getElementById("buildApiKey"),clear=document.getElementById("clearBuildKey");
const defaults={openai:"gpt-4o-mini",anthropic:"claude-sonnet-4-5",gemini:"gemini-2.5-flash",groq:"llama-3.3-70b-versatile",openrouter:"openai/gpt-4o-mini"};
if(provider&&model){provider.addEventListener("change",()=>{model.value=defaults[provider.value]||""});if(!model.value)model.value=defaults[provider.value]||""}
if(clear&&key)clear.addEventListener("click",()=>{key.value="";key.focus();clear.textContent="Cleared";setTimeout(()=>clear.textContent="Clear key",1100)});
window.addEventListener("pagehide",()=>{if(key)key.value=""});
})();