(() => {
  const ua = String(navigator.userAgent || "");
  const mobileHint = navigator.userAgentData?.mobile === true;
  const touchMac = /Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1;
  const smallViewport = !!window.matchMedia?.("(max-width: 760px)")?.matches;
  const handheld = mobileHint || touchMac || smallViewport || /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) || touchMac;
  window.HAxBRO_DEVICE = handheld ? (ios ? "ios" : "android") : "desktop";
  // One local model runs on phones and computers. Mobile prepares lazily on
  // the first message and uses the engine's low-memory WebAssembly settings.
  window.HAxBRO_DISABLE_LOCAL_QWEN = false;
  window.HAxBRODeviceProfile = Object.freeze({
    device: window.HAxBRO_DEVICE,
    isPhone: handheld,
    isDesktop: !handheld,
    localQwenEnabled: true,
    model: "Qwen3-0.6B · Q3_K_M GGUF",
    downloadLabel: handheld ? "local KAI model · loads on first chat" : "desktop local model"
  });
  document.documentElement.dataset.haxbroDevice = window.HAxBRO_DEVICE;
  document.documentElement.dataset.haxbroLocalModel = "enabled";
  if (handheld) {
    const style = document.createElement("style");
    style.id = "haxbro-mobile-local-model";
    style.textContent = ".hint{font-size:11px!important}.hint:after{content:'KAI 51 runs locally · first-use model download · Enter to send'}";
    (document.head || document.documentElement).appendChild(style);
  }
})();