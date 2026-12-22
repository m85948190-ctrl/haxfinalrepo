(() => {
  const ua = String(navigator.userAgent || "");
  const mobileHint = navigator.userAgentData?.mobile === true;
  const touchMac = /Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1;
  // A narrow laptop window, split-screen browser, or zoomed desktop is still a laptop.
  // Viewport width is a layout signal, never a reliable device-identity signal.
  const handheld = mobileHint || touchMac || /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) || touchMac;
  window.HAxBRO_DEVICE = handheld ? (ios ? "ios" : "android") : "desktop";
  // Qwen is a desktop-only fallback. Phones stay on the guest AI network
  // and never download, initialize, or interrupt chat with a local model.
  window.HAxBRO_DISABLE_LOCAL_QWEN = handheld;
  window.HAxBRODeviceProfile = Object.freeze({
    device: window.HAxBRO_DEVICE,
    isPhone: handheld,
    isDesktop: !handheld,
    localQwenEnabled: !handheld,
    model: "HAxBRO AI",
    downloadLabel: handheld ? "HAxBRO AI · ready" : "HAxBRO AI · preparing in the background"
  });
  document.documentElement.dataset.haxbroDevice = window.HAxBRO_DEVICE;
  document.documentElement.dataset.haxbroLocalModel = handheld ? "disabled" : "enabled";
  if (handheld) {
    const style = document.createElement("style");
    style.id = "haxbro-mobile-local-model";
    style.textContent = ".hint{font-size:11px!important}";
    (document.head || document.documentElement).appendChild(style);
  }
})();