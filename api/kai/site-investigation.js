import { browser } from "hatchable";

export const access = "public";
export const methods = ["POST", "OPTIONS"];

const clean = (value, max = 12000) => String(value ?? "").replace(/\u0000/g, "").trim().slice(0, max);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function safeUrl(raw) {
  try {
    const u = new URL(String(raw || "").trim());
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) return null;
    const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (host === "localhost" || host.endsWith(".localhost") || host === "0.0.0.0" || host === "::1" ||
        /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) || host.startsWith("169.254.") ||
        host.endsWith(".local") || host.endsWith(".internal") || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:") || host.startsWith("::ffff:")) return null;
    return u.href;
  } catch { return null; }
}

export default async function(req, res) {
  if (req.method === "OPTIONS") return res.status(204).send("");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST required" });
  const url = safeUrl(req.body?.url);
  if (!url) return res.status(400).json({ ok: false, error: "Enter a valid public HTTP or HTTPS website URL." });
  try {
    const report = await browser.session(async page => {
      await page.setViewport({ width: 1440, height: 1000 });
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await wait(1600);
      // Trigger lazy-loaded public resources without submitting forms or changing account state.
      await page.evaluate(() => window.scrollTo(0, Math.min(document.body?.scrollHeight || 0, 1800)));
      await wait(500);
      await page.evaluate(() => window.scrollTo(0, 0));
      await wait(250);
      return await page.evaluate(async () => {
        const text = (value, max = 500) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
        const absolute = value => { try { return new URL(value, location.href).href; } catch { return ""; } };
        const visible = node => !!(node && node.getClientRects().length);
        const title = document.title || "";
        const description = document.querySelector('meta[name="description"]')?.content || "";
        const canonical = document.querySelector('link[rel="canonical"]')?.href || "";
        const scripts = Array.from(document.scripts).map(s => ({
          src: s.src || "",
          type: s.type || "classic",
          inline: !s.src,
          preview: !s.src ? text(s.textContent, 420) : ""
        })).slice(0, 80);
        const stylesheets = Array.from(document.querySelectorAll('link[rel~="stylesheet"],style')).map(s => ({
          href: s.href || "",
          inline: s.tagName === "STYLE",
          preview: s.tagName === "STYLE" ? text(s.textContent, 300) : ""
        })).slice(0, 80);
        const links = Array.from(document.querySelectorAll("a[href]")).slice(0, 120).map(a => ({
          text: text(a.innerText || a.textContent, 140),
          url: absolute(a.getAttribute("href"))
        })).filter(x => x.url);
        const forms = Array.from(document.forms).slice(0, 40).map(f => ({
          action: absolute(f.getAttribute("action") || location.href),
          method: (f.method || "GET").toUpperCase(),
          fields: Array.from(f.querySelectorAll("input,textarea,select,button")).slice(0, 30).map(e => ({
            tag: e.tagName.toLowerCase(), type: e.type || "", name: e.name || "",
            label: text(e.getAttribute("aria-label") || e.getAttribute("placeholder") || e.innerText || e.value, 100)
          }))
        }));
        const controls = Array.from(document.querySelectorAll("button,[role=button],input[type=submit],input[type=button]"))
          .filter(visible).slice(0, 80).map(e => ({
            tag: e.tagName.toLowerCase(), type: e.type || "",
            label: text(e.innerText || e.value || e.getAttribute("aria-label"), 120),
            disabled: !!e.disabled
          }));
        const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4")).slice(0, 80)
          .map(h => ({ level: h.tagName.toLowerCase(), text: text(h.innerText || h.textContent, 220) })).filter(x => x.text);
        const resources = performance.getEntriesByType("resource").slice(0, 180).map(e => ({
          url: e.name, type: e.initiatorType || "resource",
          durationMs: Math.round(e.duration || 0), transferBytes: e.transferSize || 0
        }));
        const sourceCandidates = [
          ...scripts.filter(s => s.src).map(s => ({ url: s.src, kind: "javascript" })),
          ...stylesheets.filter(s => s.href).map(s => ({ url: s.href, kind: "css" }))
        ].filter(item => { try { return new URL(item.url).origin === location.origin; } catch { return false; } }).slice(0, 14);
        const sourceFiles = (await Promise.all(sourceCandidates.map(async item => {
          try {
            const response = await fetch(item.url, { credentials: "same-origin" });
            if (!response.ok) return null;
            const source = await response.text();
            return { url: item.url, kind: item.kind, status: response.status, chars: source.length, source: source.slice(0, 7000) };
          } catch { return null; }
        }))).filter(Boolean);
        const html = document.documentElement?.outerHTML || "";
        const bodyText = text(document.body?.innerText, 10000);
        const meta = Array.from(document.querySelectorAll("meta")).slice(0, 60).map(m => ({
          name: m.getAttribute("name") || m.getAttribute("property") || "",
          content: text(m.getAttribute("content"), 260)
        })).filter(m => m.name || m.content);
        let robots = "not checked", sitemap = "not checked";
        try { const r = await fetch("/robots.txt"); robots = r.ok ? text(await r.text(), 1800) : "not available (HTTP " + r.status + ")"; } catch { robots = "not readable from page origin"; }
        try { const r = await fetch("/sitemap.xml"); sitemap = r.ok ? text(await r.text(), 1800) : "not available (HTTP " + r.status + ")"; } catch { sitemap = "not readable from page origin"; }
        const endpointPattern = /(?:^|[\s"'(`])((?:https?:\/\/[^\s"'()`]+)?\/(?:api|graphql|graphiql|rest|v[0-9]+|trpc|rpc|auth|oauth|webhook)(?:\/[A-Za-z0-9_./?=&%-]*)?)/gi;
        const endpointSet = new Set();
        const endpointSources = [html, ...scripts.map(s => s.preview), ...resources.map(r => r.url), ...forms.map(f => f.action)];
        for (const source of endpointSources) {
          let match;
          while ((match = endpointPattern.exec(String(source || ""))) !== null && endpointSet.size < 100) {
            const value = match[1];
            endpointSet.add(absolute(value));
          }
        }
        const technologyEvidence = [];
        const addTech = (name, evidence) => { if (evidence && !technologyEvidence.some(x => x.name === name)) technologyEvidence.push({ name, evidence: text(evidence, 220) }); };
        const allSignals = [html, scripts.map(s => s.src + " " + s.preview).join(" "), resources.map(r => r.url).join(" ")].join("\n");
        if (/__NEXT_DATA__|_next\/static|next\/dist/i.test(allSignals)) addTech("Next.js", "Next.js runtime markers or assets observed");
        if (/react(?:\.production|\.development)?\.js|__REACT_DEVTOOLS_GLOBAL_HOOK__|data-reactroot/i.test(allSignals)) addTech("React", "React runtime markers observed");
        if (/vue(?:\.runtime)?(?:\.global)?\.js|data-v-[a-f0-9]+/i.test(allSignals)) addTech("Vue", "Vue runtime markers observed");
        if (/ng-version|angular(?:\.min)?\.js/i.test(allSignals)) addTech("Angular", "Angular runtime markers observed");
        if (/svelte|__svelte/i.test(allSignals)) addTech("Svelte", "Svelte runtime markers observed");
        if (/nuxt|__NUXT__/i.test(allSignals)) addTech("Nuxt", "Nuxt runtime markers observed");
        if (/gatsby/i.test(allSignals)) addTech("Gatsby", "Gatsby markers observed");
        if (/\/@vite\/client|\/@vite\/|vite\.svg|vite\.config/i.test(allSignals)) addTech("Vite", "Vite asset/runtime markers observed");
        const generator = document.querySelector('meta[name="generator"]')?.content || "";
        if (generator) addTech("Generator", generator);
        const accessBlocked = /captcha|verify you are human|access denied|automated access is not allowed/i.test(bodyText);
        return {
          title, url: location.href, description: text(description, 800), canonical,
          statusText: document.readyState, language: document.documentElement?.lang || "",
          pageStructure: {
            headings, landmarkCounts: {
              main: document.querySelectorAll("main").length,
              nav: document.querySelectorAll("nav").length,
              header: document.querySelectorAll("header").length,
              footer: document.querySelectorAll("footer").length,
              sections: document.querySelectorAll("section").length
            },
            linksCount: links.length, formsCount: forms.length, imagesCount: document.images.length,
            buttonsCount: controls.length, htmlBytes: new TextEncoder().encode(html).length
          },
          technologies: technologyEvidence,
          resources: {
            scripts, stylesheets, loaded: resources, sourceFiles,
            images: Array.from(document.images).slice(0, 80).map(i => ({ src: i.currentSrc || i.src, alt: text(i.alt, 120) }))
          },
          endpoints: Array.from(endpointSet).filter(Boolean).slice(0, 100),
          interactions: { forms, controls, links: links.slice(0, 80) },
          meta, robots, sitemap, bodyPreview: bodyText.slice(0, 7000),
          sourceExcerpt: html.slice(0, 24000),
          accessBlocked
        };
      });
    });
    const limitations = [
      "Only browser-visible page source, public resources and observable runtime requests are reported.",
      "Private server-side source code, internal databases, secret keys and non-public endpoints are not exposed by a public website inspection.",
      "Authentication-protected areas are not accessed. Anti-bot or access-denied responses limit the report.",
      "Endpoint candidates are observations from public page source and loaded resources; they are not proof that every route is callable."
    ];
    const tech = report.technologies || [];
    return res.json({
      ok: true,
      investigation: "deep-browser",
      overview: {
        title: report.title, finalUrl: report.url, description: report.description,
        canonical: report.canonical, language: report.language, readyState: report.statusText,
        accessBlocked: report.accessBlocked
      },
      pageStructure: report.pageStructure,
      technologies: tech,
      resources: report.resources,
      endpoints: report.endpoints,
      interactions: report.interactions,
      metadata: report.meta,
      robots: report.robots,
      sitemap: report.sitemap,
      bodyPreview: report.bodyPreview,
      sourceExcerpt: report.sourceExcerpt,
      limitations,
      inspectedAt: new Date().toISOString()
    });
  } catch (error) {
    return res.status(502).json({ ok: false, error: "Website investigation could not complete: " + clean(error?.message || error, 900) });
  }
}