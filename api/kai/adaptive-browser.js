import { browser } from "hatchable";
import { runSearch } from "lib/kai-web-search.js";

export const access = "public";
export const methods = ["POST", "OPTIONS"];

const clean = (value, max = 7000) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function isUsableAnswer(value, query) {
  const text = clean(value, 9000);
  if (text.length < 70) return false;
  // Bing can inject stylesheet text into broad answer containers; never treat it as an AI answer.
  if (/there are no results for this question|please check your spelling|something went wrong|sign in to continue|enable javascript/i.test(text)) return false;
  if (/(?:^|\s)(?:#[\w-]+|\.[\w-]+)(?:\s*,\s*(?:#[\w-]+|\.[\w-]+))*\s*\{[^}]{8,}\}/.test(text) ||
      /(?:color|background(?:-color)?|font-size|display|padding|margin|border)\s*:\s*(?:var\(|#[0-9a-f]{3,8}|[\w.-]+)\s*;/.test(text) ||
      /(?:searches you might like|sign in|all images|videos|shopping|maps)\s*$/i.test(text.slice(-500))) return false;
  const normalized = text.toLowerCase();
  const q = clean(query, 500).toLowerCase();
  if (normalized === q || normalized.startsWith(q + " ")) return false;
  if (/^(?:https?:\/\/|www\.)/i.test(text) || (text.match(/https?:\/\//g) || []).length > 5) return false;
  return normalized.split(/\s+/).filter(Boolean).length >= 10;
}

async function inspectPage(page) {
  return page.evaluate(() => {
    const selectors = [
      "#b_content .b_ans", "#b_content [data-tag*='answer']",
      "#b_content [class*='ai_overview']", "#b_content [class*='AIOverview']",
      "#b_content [class*='copilot']", "#b_content [class*='Copilot']",
      "[data-testid*='answer']", "[class*='response-message']",
      "[class*='ResponseMessage']", "[class*='answer-content']",
      "[class*='AnswerContent']", "[class*='message-content']",
      "[class*='MessageContent']", ".cib-message-group",
      "cib-message-group", "cib-message", "[class*='turn-content']",
      "[data-testid*='message']", "[data-testid*='response']",
      "[class*='ac-textBlock']", "[class*='markdown']"
    ];
    const candidates = [];
    for (const selector of selectors) {
      for (const node of document.querySelectorAll(selector)) {
        const text = (node.innerText || node.textContent || "").replace(/\s+/g, " ").trim();
        if (text.length > 180 && !candidates.some(x => x.text === text)) candidates.push({ text: text.slice(0, 9000), selector });
      }
    }
    const body = (document.body?.innerText || "").slice(0, 14000);
    const results = Array.from(document.querySelectorAll("#b_results li.b_algo, li.b_algo")).slice(0, 8).map(item => {
      const a = item.querySelector("h2 a");
      const title = (a?.innerText || a?.textContent || "").replace(/\s+/g, " ").trim();
      let url = a?.href || "";
      try {
        const parsed = new URL(url);
        const token = parsed.searchParams.get("u") || "";
        if (parsed.hostname.endsWith("bing.com") && token.startsWith("a1")) {
          const raw = atob(token.slice(2).replace(/-/g, "+").replace(/_/g, "/"));
          const decoded = new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0)));
          if (/^https?:/i.test(decoded)) url = decoded;
        }
      } catch {}
      const snippet = (item.querySelector("p")?.innerText || item.innerText || "").replace(/\s+/g, " ").trim();
      return title && /^https?:/i.test(url) ? { title, url, text: snippet.slice(0, 900), source: "Bing Search", readStatus: "search-snippet" } : null;
    }).filter(Boolean);
    const citationLinks = Array.from(document.querySelectorAll("a[href]")).filter(a => {
      try { const host = new URL(a.href).hostname; return /^https?:/i.test(a.href) && !/bing\.com|microsoft\.com/i.test(host); } catch { return false; }
    }).slice(0, 8).map(a => ({ title: (a.innerText || a.getAttribute("aria-label") || "Source").replace(/\s+/g, " ").trim().slice(0, 180), url: a.href }));
    return { title: document.title, url: location.href, body, candidates, results, citationLinks };
  });
}

function chooseAnswer(snapshot, query) {
  const candidates = Array.isArray(snapshot?.candidates) ? snapshot.candidates.slice().sort((a, b) => b.text.length - a.text.length) : [];
  for (const item of candidates) if (isUsableAnswer(item.text, query)) return { text: clean(item.text, 8500), selector: item.selector };
  return null;
}

async function readSearchPage(page, query) {
  await page.goto("https://www.bing.com/search?q=" + encodeURIComponent(query), { waitUntil: "domcontentloaded" });
  let snapshot = null;
  for (let i = 0; i < 7; i++) {
    await wait(1300);
    snapshot = await inspectPage(page);
    const answer = chooseAnswer(snapshot, query);
    if (answer) return { answer, snapshot, stage: "search-ai-overview" };
  }
  return { answer: null, snapshot: snapshot || await inspectPage(page), stage: "search-results" };
}

const FOLLOWUP_CORE = [
  "Explain the original question clearly in simple words.",
  "Give a direct answer to the original question, then explain why.",
  "Define the key concept briefly and accurately.",
  "Please provide a concise explanation, not just search results.",
  "Break the answer into a few clear steps.",
  "Explain this as if teaching a beginner.",
  "Summarize the most important facts in a short answer.",
  "Answer the exact question first, then add useful context.",
  "Try again with a simpler, more direct explanation.",
  "Give the essential definition and one practical example.",
  "Use reliable information and include citations when available.",
  "Please complete the response; do not return only links or snippets."
];
const FOLLOWUP_STYLE = [
  "Keep it brief and factual.",
  "Use plain language and short paragraphs.",
  "Avoid unrelated details.",
  "Include the main reason or mechanism.",
  "Use a numbered list if that makes it clearer.",
  "Make the answer self-contained.",
  "State uncertainty rather than guessing.",
  "Focus on the user's original wording.",
  "Include source citations if Copilot provides them.",
  "Return a finished answer rather than asking me to search."
];
const SAVED_FOLLOWUP_PROMPTS = FOLLOWUP_CORE.flatMap(core => FOLLOWUP_STYLE.map(style => core + " " + style));
async function readAiMode(page, query) {
  const diagnostics = { opened: false, composerFound: false, promptsPrepared: 0, promptsSubmitted: 0, sendMethod: "", answerDetected: false };
  const aiModePrompt = "Generate an AI response to this question. Answer directly in complete, helpful paragraphs. Do not return only search links or say no results if the question is answerable. Question: " + query;
  await page.goto("https://www.bing.com/copilotsearch?q=" + encodeURIComponent(aiModePrompt), { waitUntil: "domcontentloaded" });
  diagnostics.opened = /copilotsearch/i.test(await page.url());
  let snapshot = null;
  for (let i = 0; i < 5; i++) {
    await wait(1400);
    snapshot = await inspectPage(page);
    const answer = chooseAnswer(snapshot, query);
    if (answer) { diagnostics.answerDetected = true; return { answer, snapshot, stage: "ai-mode", diagnostics }; }
  }
  const composerSelectors = ["#b_copilot_composer_2", "textarea[placeholder]", "[contenteditable='true'][role='textbox']", "[contenteditable='true']", ".cib-text-input"];
  let composerSelector = "";
  for (const selector of composerSelectors) {
    try { if (await page.$(selector)) { composerSelector = selector; break; } } catch {}
  }
  diagnostics.composerFound = !!composerSelector;
  if (!composerSelector) return { answer: null, snapshot: snapshot || await inspectPage(page), stage: "ai-mode-composer-missing", diagnostics };
  const seed = query.split("").reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const start = seed % SAVED_FOLLOWUP_PROMPTS.length;
  const chosen = [
    "Please answer the original question directly. " + query + " Explain it clearly.",
    "For the same question, define it briefly in plain language: " + query,
    "Try again. Give a complete, useful answer to: " + query,
    ...Array.from({length: 2}, (_, i) => SAVED_FOLLOWUP_PROMPTS[(start + i * 17) % SAVED_FOLLOWUP_PROMPTS.length] + " Original question: " + query)
  ];
  diagnostics.promptLibrarySize = SAVED_FOLLOWUP_PROMPTS.length;
  for (const prompt of chosen) {
    diagnostics.promptsPrepared++;
    try {
      await page.click(composerSelector);
      try { await page.keyboard.press("Control+A"); } catch {}
      try { await page.keyboard.press("Backspace"); } catch {}
      const reinforcedPrompt = prompt + "\n\n[GENERATE THE AI RESPONSE. Answer the user's original question directly in a complete, self-contained response. Do not return only search results, links, or an error message. If you cannot answer, state the exact reason.]";
      await page.type(composerSelector, reinforcedPrompt, { delay: 8 });
      await wait(250);
      let sent = false;
      for (const selector of [".b_copilot_send:not(.hidden)", "button[aria-label*='Send']", "button[type='submit']"]) {
        try { if (await page.$(selector)) { await page.click(selector); diagnostics.sendMethod = selector; sent = true; break; } } catch {}
      }
      if (!sent) {
        try { await page.keyboard.press("Enter"); diagnostics.sendMethod = "Enter"; sent = true; } catch {}
      }
      if (!sent) continue;
      diagnostics.promptsSubmitted++;
      for (let i = 0; i < 5; i++) {
        await wait(1200);
        snapshot = await inspectPage(page);
        const answer = chooseAnswer(snapshot, query);
        if (answer) {
          diagnostics.answerDetected = true;
          return { answer, snapshot, stage: "ai-mode-followup", diagnostics };
        }
      }
    } catch (error) {
      diagnostics.lastPromptError = clean(error?.message || error, 180);
    }
  }
  const finalSnapshot = snapshot || await inspectPage(page);
  diagnostics.pageTitle = clean(finalSnapshot?.title, 180);
  diagnostics.pageUrl = clean(finalSnapshot?.url, 500);
  diagnostics.bodyPreview = clean(finalSnapshot?.body, 2600);
  diagnostics.candidatePreviews = (finalSnapshot?.candidates || []).slice(0, 8).map(item => ({
    selector: item.selector, length: String(item.text || "").length,
    preview: clean(item.text, 500)
  }));
  diagnostics.resultCount = Array.isArray(finalSnapshot?.results) ? finalSnapshot.results.length : 0;
  return { answer: null, snapshot: finalSnapshot, stage: "ai-mode-unavailable", diagnostics };
}

async function fallbackSearch(query) {
  let rows=[];
  try {
    const result = await Promise.race([runSearch(query, "fast", "web"), wait(4500).then(() => null)]);
    const body = result?.body || {};
    rows = Array.isArray(body.results) ? body.results : Array.isArray(body.sources) ? body.sources : [];
  } catch {}
  if(!rows.length){
    try{
      const response=await fetch("https://www.bing.com/search?format=rss&q="+encodeURIComponent(query),{headers:{accept:"application/rss+xml, application/xml, text/xml","user-agent":"Mozilla/5.0 (compatible; HAxBRO-Explore/1.0)"}});
      if(response.ok){
        const xml=await response.text(),items=xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi)||[];
        const decode=value=>clean(String(value||"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&apos;|&#39;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/<[^>]+>/g," "),1400);
        rows=items.slice(0,8).map(item=>({title:decode((item.match(/<title>([\s\S]*?)<\/title>/i)||[])[1]),url:decode((item.match(/<link>([\s\S]*?)<\/link>/i)||[])[1]),text:decode((item.match(/<description>([\s\S]*?)<\/description>/i)||[])[1]),provider:"Bing Search RSS"}));
      }
    }catch{}
  }
  return rows.slice(0,8).map(row => ({
    title: clean(row.title || "Search result", 220), url: String(row.url || ""),
    text: clean(row.snippet || row.text || "", 1000),
    source: clean(row.provider || row.engine || "Web Search", 80), readStatus: "search-snippet"
  })).filter(row => /^https?:\/\//i.test(row.url));
}

export default async function(req, res) {
  if (req.method === "OPTIONS") return res.status(204).send("");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST required" });
  const query = clean(req.body?.query, 900).trim();
  if (!query) return res.status(400).json({ ok: false, error: "query required" });
  const ua = String(req.headers?.["user-agent"] || "");
  const mobile = req.body?.mobile === true || /Android|iPhone|iPod|Mobile|iPad/i.test(ua);
  try {
    const outcome = await browser.session(async page => {
      const first = await readSearchPage(page, query);
      if (first.answer) return { ...first, mobile, query };
      const second = await readAiMode(page, query);
      if (second.answer) return { ...second, mobile, query };
      return { ...second, snapshot: second.snapshot || first.snapshot, initialResults: first.snapshot?.results || [], mobile, query };
    });
    if (outcome.answer) {
      const sources = (outcome.snapshot?.citationLinks || []).slice(0, 8).map((item, i) => ({
        title: item.title || "Bing citation " + (i + 1), url: item.url, source: "Bing AI citation", readStatus: "citation"
      }));
      return res.json({ ok: true, aiAnswer: outcome.answer.text, answerVerified: true, stage: outcome.stage, provider: "Bing AI", sources, mobile, diagnostics: outcome.diagnostics || null });
    }
    const rendered = (outcome.initialResults?.length ? outcome.initialResults : outcome.snapshot?.results || []).slice(0, 8);
    const searched = await fallbackSearch(query);
    const sources = searched.length ? searched : rendered;
    return res.json({
      ok: true, aiAnswer: null, answerVerified: false, stage: outcome.stage, mobile, sources, diagnostics: outcome.diagnostics || null,
      provider: "Bing Search",
      message: mobile ? "Bing did not return a verified AI answer. Showing search results." : "No verified Bing AI answer was available; desktop KAI may use its local fallback."
    });
  } catch (error) {
    const sources = await fallbackSearch(query);
    return res.json({
      ok: true, aiAnswer: null, answerVerified: false, stage: "search-fallback", mobile, sources,
      provider: "Bing Search",
      message: sources.length ? "The browser-assisted AI answer path was unavailable; standard web search results are ready." : "The browser-assisted search path was unavailable and no standard results were returned. Retry the search.",
      error: clean(error?.message || error, 260)
    });
  }
}