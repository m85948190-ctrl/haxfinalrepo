(() => {
  const userModelKey = () => {
    const n = String(localStorage.getItem("haxbro_username") || "anonymous-device").trim().toLowerCase().replace(/[^a-z0-9._-]/g,"_").slice(0,64) || "anonymous-device";
    return "haxbro:user:" + n + ":model_choice";
  };
  function lockToDeviceModel() {
    try { localStorage.setItem(userModelKey(),"kai-router"); } catch {}
    window.HAxBROSelectedModel = "kai-router";
    document.documentElement.dataset.haxbroModel = "kai-router";
    const label = document.getElementById("selectedModelLabel");
    const guestOnly = window.HAxBRO_DISABLE_LOCAL_QWEN === true;
    if (label) label.textContent = guestOnly ? "HAxBRO · Guest AI Network" : "KAI · QWEN3 0.6B";
    const picker = document.getElementById("modelPickerBtn");
    if (picker) {
      picker.setAttribute("aria-disabled","true");
      picker.style.cursor = "default";
      picker.style.pointerEvents = "none";
      picker.setAttribute("aria-expanded","false");
      picker.title = guestOnly ? "Mobile normal chat uses the guest AI failover network; local Qwen is disabled in this route." : "Desktop KAI uses the local Qwen3-0.6B Q3_K_M model when it is ready.";
    }
    const menu = document.getElementById("modelPickerMenu");
    if (menu) {
      menu.hidden = true;
      menu.style.display = "none";
      menu.replaceChildren();
    }
    document.querySelectorAll(".model-option").forEach(option => option.remove());
    const hint = document.querySelector(".chat-panel .hint");
    if (hint) hint.textContent = guestOnly ? "Guest AI network · automatic provider failover · Enter to send" : "Qwen3-0.6B · local on-device model · Enter to send";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",lockToDeviceModel,{once:true});
  else lockToDeviceModel();
  window.addEventListener("haxbro:username-changed",lockToDeviceModel);
  window.addEventListener("haxbro:model-selected",lockToDeviceModel);
})();