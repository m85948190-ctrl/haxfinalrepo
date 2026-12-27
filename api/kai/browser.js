export const access = "public";
export const methods = ["POST"];

const clean = (value, max = 12000) => String(value ?? "").replace(/\u0000/g, "").slice(0, max);
function normalizeUrl(value) {
  try {
    const u = new URL(value);
    if (!/^https?:$/i.test(u.protocol) || u.username || u.password) return "";
    const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (host === "localhost" || host.endsWith(".localhost") || host === "0.0.0.0" || host === "::1") return "";
    if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) return "";
    const m = host.match(/^172\.(\d{1,3})\./);
    if (m && Number(m[1]) >= 16 && Number(m[1]) <= 31) return "";
    if (host.endsWith(".internal") || host.endsWith(".local") || host.startsWith("fc") || host.startsWith("fd")) return "";
    return u.toString();
  } catch { return ""; }
}
function decodeEntities(value) {
  return String(value || "")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function pageText(html) {
  return clean(decodeEntities(String(html || "")
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(?:p|div|section|article|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t\r\f]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")), 9000).trim();
}
function pageTitle(html) {
  const match = String(html || "").match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return clean(decodeEntities(match?.[1] || ""), 240);
}
function pageLinks(html, base) {
  const found = [];
  const seen = new Set();
  const re = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = re.exec(String(html || ""))) && found.length < 30) {
    try {
      const url = new URL(decodeEntities(match[1]), base);
      if (url.origin !== new URL(base).origin || !/^https?:$/.test(url.protocol)) continue;
      if (/\.(?:pdf|zip|png|jpe?g|gif|webp|svg|mp4|mp3|woff2?|css|js)(?:$|\?)/i.test(url.pathname)) continue;
      url.hash = "";
      if (seen.has(url.href)) continue;
      seen.add(url.href);
      const title = clean(decodeEntities(match[2].replace(/<[^>]+>/g, " ")), 120);
      if (title) found.push({ title, url: url.href });
    } catch {}
  }
  return found;
}
async function readPage(rawUrl) {
  const url = normalizeUrl(rawUrl);
  if (!url) throw new Error("A valid public HTTP or HTTPS URL is required.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; HAxBRO-WebReader/1.0)",
        "accept": "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5"
      }
    });
    const finalUrl = normalizeUrl(response.url || url);
    if (!finalUrl) throw new Error("The page redirected to a private or unsupported address.");
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > 3 * 1024 * 1024) throw new Error("The page is larger than the 3 MB reading limit.");
    const html = await response.text();
    if (html.length > 3 * 1024 * 1024) throw new Error("The page is larger than the 3 MB reading limit.");
    return {
      url: finalUrl,
      title: pageTitle(html),
      text: pageText(html),
      links: pageLinks(html, finalUrl),
      statusCode: response.status,
      contentType: response.headers.get("content-type") || ""
    };
  } finally { clearTimeout(timer); }
}
export default async function(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST required" });
  const body = req.body || {};
  if (body.clickText || body.typeSelector) {
    return res.status(501).json({ ok: false, error: "This HAxBRO endpoint is a self-contained read-only page reader. Interactive clicks and form entry are not available in this route." });
  }
  const url = normalizeUrl(body.url);
  if (!url) return res.status(400).json({ ok: false, error: "A valid public HTTP or HTTPS URL is required." });
  const crawl = body.crawl === true;
  const maxPages = crawl ? Math.max(1, Math.min(6, Number(body.maxPages) || 5)) : 1;
  try {
    const first = await readPage(url);
    const pages = [first];
    const origin = new URL(first.url).origin;
    const visited = new Set([first.url]);
    const queue = crawl ? first.links.map(item => item.url) : [];
    while (queue.length && pages.length < maxPages) {
      const next = queue.shift();
      if (!next || visited.has(next)) continue;
      visited.add(next);
      if (new URL(next).origin !== origin) continue;
      try {
        const page = await readPage(next);
        pages.push(page);
        if (crawl) for (const item of page.links) if (!visited.has(item.url) && !queue.includes(item.url)) queue.push(item.url);
      } catch (error) {
        pages.push({ url: next, title: "", text: "", links: [], status: "unreadable", error: clean(error?.message || error, 300) });
      }
    }
    const readable = pages.filter(page => page.text && page.status !== "unreadable");
    return res.status(200).json({
      kai: "HAxBRO · READ-ONLY WEB INTELLIGENCE",
      ok: true,
      url: first.url,
      title: first.title,
      text: first.text,
      links: first.links,
      pages,
      pagesRead: readable.length,
      crawl,
      note: "Public page text was fetched directly by HAxBRO. JavaScript-only content, sign-in pages and interactive controls may not be readable in this route."
    });
  } catch (error) {
    return res.status(502).json({ ok: false, error: clean(error?.message || "Could not read the public webpage.", 700) });
  }
}
