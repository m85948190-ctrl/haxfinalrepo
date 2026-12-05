export const access = "public";
export const methods = ["POST"];

const clean = (value, max = 1600) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const decode = value => String(value || "")
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&apos;|&#39;/gi, "'")
  .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&nbsp;/gi, " ")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
function tag(item, name) {
  const match = String(item || "").match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + name + ">", "i"));
  return clean(decode(match?.[1] || ""), name === "description" ? 1400 : 500);
}
function targetUrl(value) {
  let valueClean = decode(value).trim();
  try {
    const u = new URL(valueClean);
    if (u.hostname.endsWith("bing.com")) {
      const direct = u.searchParams.get("url");
      if (direct) valueClean = direct;
      else {
        const token = u.searchParams.get("u") || "";
        if (token.startsWith("a1")) {
          const raw = atob(token.slice(2).replace(/-/g, "+").replace(/_/g, "/"));
          valueClean = new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0)));
        }
      }
    }
    const finalUrl = new URL(valueClean);
    return ["http:", "https:"].includes(finalUrl.protocol) ? finalUrl.href : "";
  } catch { return ""; }
}
export default async function(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST required" });
  const query = clean(req.body?.query, 700);
  if (!query) return res.status(400).json({ ok: false, error: "query is required", sources: [] });
  const stopWords = new Set(["what","when","where","which","who","whom","whose","why","how","can","could","would","should","does","do","did","is","are","was","were","the","a","an","and","or","for","to","of","in","on","at","by","with","from","about","please","tell","me","i","my","you","your","we","our","they","their","it","this","that","tonight","today"]);
  const coreTerms = [...new Set((query.match(/[A-Za-z0-9][A-Za-z0-9.'+-]*/g) || []).filter(term => !stopWords.has(term.toLowerCase())))];
  const mathMatch = query.replace(/[?!.]+$/g, "").match(/^\s*(?:what(?:'s| is)?\s+)?(-?\d+(?:\.\d+)?)\s*([+*/-])\s*(-?\d+(?:\.\d+)?)\s*$/i);
  const searchTerms = coreTerms.filter(term => term.length >= 3 || /^\d+$/.test(term));
  const mathWords = mathMatch ? ({"+":"plus","-":"minus","*":"times","/":"divided by"}[mathMatch[2]] || mathMatch[2]) : "";
  const searchQuery = mathMatch ? "what is " + mathMatch[1] + " " + mathWords + " " + mathMatch[3] : (coreTerms.length ? coreTerms.join(" ") : query);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const url = "https://www.bing.com/search?format=rss&q=" + encodeURIComponent(searchQuery);
    const response = await fetch(url, { signal: controller.signal, headers: {
      accept: "application/rss+xml, application/xml, text/xml",
      "user-agent": "Mozilla/5.0 (compatible; HAxBRO-BingSearch/1.0)"
    }});
    if (!response.ok) throw new Error("Bing returned HTTP " + response.status);
    const xml = await response.text();
    const items = xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi) || [];
    const seen = new Set();
    const sources = [];
    for (const item of items) {
      const title = tag(item, "title");
      const url = targetUrl(tag(item, "link"));
      const snippet = tag(item, "description");
      if (!title || !url || seen.has(url)) continue;
      // Bing RSS is already relevance-ranked. Do not apply a second keyword gate here:
      // it incorrectly discards useful results when titles/snippets omit query terms.
      seen.add(url);
      sources.push({ title, url, text: snippet, snippet, source: "Bing Search", engine: "Bing Search", readStatus: "search-snippet" });
      if (sources.length >= 8) break;
    }
    return res.status(200).json({ ok: true, query, provider: "Bing Search", count: sources.length, sources });
  } catch (error) {
    return res.status(200).json({ ok: false, query, provider: "Bing Search", count: 0, sources: [], error: clean(error?.message || "Bing search unavailable", 240) });
  } finally {
    clearTimeout(timer);
  }
}