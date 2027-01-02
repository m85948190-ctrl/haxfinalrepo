const BASE_URL = "https://haxbro-ai-tujj.hatchable.site";

async function jsonRequest(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) throw new Error(data.error || ("HAxBRO media service returned HTTP " + response.status));
  return data;
}

export async function getMediaProviders() {
  return await jsonRequest(BASE_URL + "/api/art-status", { method: "GET", headers: { "cache-control": "no-store" } });
}

export async function generateMedia({ type, provider = null, prompt, aspectRatio = "16:9" }) {
  const status = await getMediaProviders();
  const group = type === "video" ? (status.providers?.video || []) : (status.providers?.image || []);
  const usable = group.filter(item => item.configured && (type === "video" ? item.id === "video1" : ["image2", "image3", "imageGoogle"].includes(item.id)));
  const selected = provider ? group.find(item => item.id === provider) : usable[0];
  if (!selected) throw new Error("No supported " + type + " generation provider is configured in HAxBRO. The AI must not pretend a render was created.");
  if (!selected.configured) throw new Error(selected.name + " is not configured in HAxBRO.");
  if (type === "video" && selected.id !== "video1") throw new Error("That video provider is not supported by the current HAxBRO adapter.");
  if (type === "image" && !["image2", "image3", "imageGoogle"].includes(selected.id)) throw new Error("That image provider is not supported by the current HAxBRO adapter.");
  const data = await jsonRequest(BASE_URL + "/api/art-generate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type, provider: selected.id, prompt, ratio: aspectRatio })
  });
  return { ...data, providerAvailability: "configured" };
}

export async function getMediaJobStatus({ provider, taskId }) {
  const url = BASE_URL + "/api/art-status?provider=" + encodeURIComponent(provider) + "&task=" + encodeURIComponent(taskId);
  return await jsonRequest(url, { method: "GET", headers: { "cache-control": "no-store" } });
}
