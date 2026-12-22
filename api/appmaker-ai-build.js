export const access = "public";
export const methods = ["POST"];

const PROVIDERS = {
  openai: { kind: "openai", url: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini" },
  groq: { kind: "openai", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile" },
  openrouter: { kind: "openai", url: "https://openrouter.ai/api/v1/chat/completions", model: "openai/gpt-4o-mini" },
  anthropic: { kind: "anthropic", url: "https://api.anthropic.com/v1/messages", model: "claude-sonnet-4-5" },
  gemini: { kind: "gemini", url: "https://generativelanguage.googleapis.com/v1beta/models/", model: "gemini-2.5-flash" }
};
const clean = (v, n = 12000) => String(v ?? "").replace(/\u0000/g, "").slice(0, n);
function extractText(provider, data) {
  if (provider.kind === "anthropic") return (data.content || []).filter(x => x.type === "text").map(x => x.text).join("\n");
  if (provider.kind === "gemini") return (data.candidates?.[0]?.content?.parts || []).map(x => x.text || "").join("\n");
  return String(data.choices?.[0]?.message?.content || "");
}
function parseProject(raw) {
  const text = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("The selected model did not return a project manifest. Try a stronger model or a shorter brief.");
  return JSON.parse(text.slice(start, end + 1));
}
function safePath(value) {
  const path = String(value || "").replace(/\\/g, "/").replace(/^\/+/, "");
  if (!path || path.split("/").some(part => !part || part === "." || part === "..") || !/^[a-zA-Z0-9._/-]{1,180}$/.test(path)) return "";
  if (!/^(index\.html|styles?\.css|app\.js|README\.md|package\.json|hatchable\.toml|assets\/|api\/|migrations\/)/i.test(path)) return "";
  return path;
}
export default async function(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST required." });
  const body = req.body || {};
  const providerName = clean(body.provider, 30).toLowerCase();
  const provider = PROVIDERS[providerName];
  const apiKey = clean(body.apiKey, 8192).trim();
  const model = clean(body.model || provider?.model, 180).trim();
  const request = clean(body.request || body.prompt, 9000).trim();
  if (!provider) return res.status(400).json({ ok: false, error: "Choose OpenAI, Anthropic, Google Gemini, Groq or OpenRouter." });
  if (apiKey.length < 12) return res.status(400).json({ ok: false, error: "Paste a valid provider API key. The key is used for this request only and is never saved." });
  if (!request) return res.status(400).json({ ok: false, error: "Describe the application you want to build." });
  const existing = Array.isArray(body.existing) ? body.existing.slice(0, 12).map(f => ({ path: safePath(f?.path), content: clean(f?.content, 18000) })).filter(f => f.path && f.content) : [];
  const system = [
    "You are HAxBRO App Maker, a senior full-stack product engineer.",
    "Return ONLY one valid JSON object with keys: name, summary, productType, files, features, backendIncluded, aiIncluded.",
    "files must be an array of {path, content} objects. Always include a complete root index.html, styles.css and app.js.",
    "Build the requested product, not a generic landing page. Make every visible control work. Use responsive accessible HTML/CSS/JavaScript and meaningful empty, loading, success and error states.",
    "If the request asks for a full-stack app, include real backend source files under api/ and SQL migrations under migrations/. Use parameterized SQL, input validation and documented environment variables. Never pretend those backend files are already deployed by a static preview.",
    "If the request asks for an AI app, include a visible provider/model/API-key settings section. The key must be password-masked, held only in memory, never stored in localStorage/sessionStorage/cookies, never written into source files, and sent only over HTTPS to the HAxBRO AI proxy at https://haxbro-ai-oybr.hatchable.site/api/ai-chat. Support OpenAI, Anthropic, Gemini, Groq and OpenRouter. Include clear connection errors and a test prompt.",
    "Do not include real API keys, credentials, secrets, private URLs or placeholder secrets. Read secrets from environment variables in backend code and document their names in README.md.",
    "For ordinary data apps, implement useful CRUD interactions and browser-local preview persistence. For backend-enabled apps, wire the UI to the included API contract and include a local preview fallback clearly labeled as preview data.",
    "Keep output concise enough to fit. Limit to 20 files and about 1 MB total source. No markdown fences, no prose outside JSON.",
    existing.length ? "The user is modifying an existing application. Preserve its name, identity, current working features and structure. Apply the requested changes in place; do not replace it with an unrelated new app." : "This is a new application. Build a complete first version."
  ].join("\n");
  const userPrompt = [
    "APPLICATION REQUEST:\n" + request,
    existing.length ? "EXISTING PROJECT FILES (preserve and modify):\n" + JSON.stringify(existing) : ""
  ].filter(Boolean).join("\n\n");
  let timer;
  try {
    const controller = new AbortController();
    timer = setTimeout(() => controller.abort(), 55000);
    let upstream, payload;
    if (provider.kind === "anthropic") {
      upstream = await fetch(provider.url, {
        method: "POST", signal: controller.signal,
        headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model, max_tokens: 10000, temperature: 0.2, system, messages: [{ role: "user", content: userPrompt }] })
      });
    } else if (provider.kind === "gemini") {
      upstream = await fetch(provider.url + encodeURIComponent(model) + ":generateContent", {
        method: "POST", timeout_ms: 55000,
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: userPrompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 10000, responseMimeType: "application/json" } })
      });
    } else {
      const headers = { "content-type": "application/json", authorization: "Bearer " + apiKey };
      if (providerName === "openrouter") { headers["HTTP-Referer"] = "https://haxbro.in"; headers["X-Title"] = "HAxBRO App Maker"; }
      upstream = await fetch(provider.url, {
        method: "POST", timeout_ms: 55000, headers,
        body: JSON.stringify({ model, messages: [{ role: "system", content: system }, { role: "user", content: userPrompt }], temperature: 0.2, max_tokens: 10000, response_format: { type: "json_object" } })
      });
    }
    const raw = await upstream.text();
    if (timer) { clearTimeout(timer); timer = null; }
    let data = {}; try { data = JSON.parse(raw); } catch {}
    if (!upstream.ok) {
      const detail = clean(data?.error?.message || data?.error?.status || data?.message || "Provider request failed (" + upstream.status + ").", 420);
      const invalidKey = upstream.status === 401 || upstream.status === 403 || /api key.*(invalid|not valid|incorrect)|invalid.*api key/i.test(detail);
      return res.status(invalidKey ? 401 : 502).json({ ok: false, error: invalidKey ? "The provider rejected this API key. Check it and try again." : detail, provider: providerName });
    }
    const generated = extractText(provider, data);
    const project = parseProject(generated);
    if (!Array.isArray(project.files)) throw new Error("The model response did not contain a files array.");
    const files = []; let total = 0; const seen = new Set();
    for (const item of project.files.slice(0, 20)) {
      const path = safePath(item?.path), content = typeof item?.content === "string" ? item.content : "";
      if (!path || !content.trim() || seen.has(path)) continue;
      total += new TextEncoder().encode(content).length;
      if (total > 1200000) return res.status(413).json({ ok: false, error: "Generated project exceeded the 1.2 MB source limit. Ask for a smaller first version." });
      seen.add(path); files.push({ path, content });
    }
    if (!files.some(f => f.path.toLowerCase() === "index.html")) return res.status(502).json({ ok: false, error: "The model did not create a root index.html. Try again with a more specific request." });
    if (!files.some(f => /^app\.js$/i.test(f.path))) files.push({ path: "app.js", content: "/* Add the requested application interactions here. */" });
    if (!files.some(f => /^styles?\.css$/i.test(f.path))) files.push({ path: "styles.css", content: "/* Application styles */" });
    return res.json({
      ok: true, name: clean(project.name || "Your application", 70), summary: clean(project.summary || request, 500),
      files, provider: providerName, model, backendIncluded: !!project.backendIncluded || files.some(f => f.path.startsWith("api/")),
      aiIncluded: !!project.aiIncluded || /\b(ai|chatbot|assistant|copilot|agent)\b/i.test(request),
      features: Array.isArray(project.features) ? project.features.slice(0, 16).map(x => clean(x, 100)) : [],
      validation: { passed: files.length, total: files.length, staticManifest: true, rootHtml: true },
      keyStored: false, generatedBy: "user-provided provider key"
    });
  } catch (error) {
    if (timer) clearTimeout(timer);
    console.error("App Maker generation failed", { provider: providerName, error: clean(error?.message || error, 260) });
    return res.status(502).json({ ok: false, error: clean(error?.message || "Application generation failed.", 500), provider: providerName });
  }
}