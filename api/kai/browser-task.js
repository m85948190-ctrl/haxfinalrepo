import { browser } from "hatchable";

export const access = "public";
export const methods = ["POST", "OPTIONS"];

const clean = (v, n=5000) => String(v ?? "").replace(/\u0000/g, "").trim().slice(0,n);
const wait = ms => new Promise(r => setTimeout(r, ms));

function safeUrl(raw) {
  try {
    const u = new URL(String(raw || ""));
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) return null;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".localhost") || h === "0.0.0.0" || h === "::1" ||
        /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(h) || h.startsWith("169.254.") ||
        h.endsWith(".local") || h.endsWith(".internal") || h.startsWith("fc") || h.startsWith("fd")) return null;
    return u.href;
  } catch { return null; }
}

export default async function(req, res) {
  if (req.method === "OPTIONS") return res.status(204).send("");
  if (req.method !== "POST") return res.status(405).json({ok:false,error:"POST required"});
  const url = safeUrl(req.body?.url);
  const prompt = clean(req.body?.prompt, 3000);
  const action = clean(req.body?.action || "read", 20).toLowerCase();
  if (!url) return res.status(400).json({ok:false,error:"Enter a valid public website URL."});
  if (!prompt && action !== "read") return res.status(400).json({ok:false,error:"Enter a task or message to send."});
  if (!["read","submit","search"].includes(action)) return res.status(400).json({ok:false,error:"Unsupported browser action."});

  try {
    const result = await browser.session(async page => {
      await page.setViewport({width:1365,height:900});
      await page.goto(url, {waitUntil:"domcontentloaded"});
      await wait(1200);
      const initial = await page.evaluate(() => ({
        title: document.title || "",
        url: location.href,
        text: (document.body?.innerText || "").trim().slice(0,7000),
        fields: Array.from(document.querySelectorAll("textarea,input:not([type=hidden]),[contenteditable=true]"))
          .filter(e => e.getClientRects().length)
          .map(e => ({tag:e.tagName,type:e.getAttribute("type")||"",placeholder:e.getAttribute("placeholder")||"",
            aria:e.getAttribute("aria-label")||"",role:e.getAttribute("role")||"",name:e.getAttribute("name")||""})).slice(0,20),
        buttons: Array.from(document.querySelectorAll("button,[role=button],input[type=submit]"))
          .filter(e => e.getClientRects().length)
          .map(e => (e.innerText||e.value||e.getAttribute("aria-label")||"").trim()).filter(Boolean).slice(0,30)
      }));
      if (/automated access is not allowed|automated access.*not allowed/i.test(initial.text)) {
        return {ok:false,blocked:true,url:initial.url,title:initial.title,text:initial.text,
          message:"This site explicitly declined automated access on this page. No attempt was made to bypass that restriction."};
      }
      let submitted = false;
      if (action !== "read") {
        const selector = await page.evaluate(() => {
          const nodes = Array.from(document.querySelectorAll("textarea,input:not([type=hidden]),[contenteditable=true]"))
            .filter(e => e.getClientRects().length && !e.disabled);
          const score = e => {
            const s = [e.getAttribute("placeholder"),e.getAttribute("aria-label"),e.getAttribute("name"),e.getAttribute("data-testid")].join(" ").toLowerCase();
            return (e.tagName==="TEXTAREA"?8:0)+(e.isContentEditable?7:0)+(/message|chat|prompt|ask|search|query|type/i.test(s)?6:0);
          };
          nodes.sort((a,b)=>score(b)-score(a));
          const e=nodes[0]; if(!e) return "";
          if(e.id) return "#"+CSS.escape(e.id);
          if(e.getAttribute("name")) return e.tagName.toLowerCase()+"[name='"+CSS.escape(e.getAttribute("name"))+"']";
          if(e.getAttribute("placeholder")) return e.tagName.toLowerCase()+"[placeholder='"+CSS.escape(e.getAttribute("placeholder"))+"']";
          return e.tagName.toLowerCase()+"[contenteditable='true']";
        });
        if (!selector) return {ok:false,url:await page.url(),title:await page.title(),text:initial.text,
          message:"The page loaded, but I could not identify a visible text or chat input."};
        await page.click(selector);
        await page.type(selector,prompt,{delay:18});
        await wait(350);
        const sendSelector = await page.evaluate(() => {
          const nodes=Array.from(document.querySelectorAll("button,[role=button],input[type=submit]")).filter(e=>e.getClientRects().length&&!e.disabled);
          const e=nodes.find(b=>/send|submit|search|ask|go/i.test((b.innerText||b.value||b.getAttribute("aria-label")||"").trim()));
          if(!e)return "";
          if(e.id)return "#"+CSS.escape(e.id);
          if(e.getAttribute("data-testid"))return "[data-testid='"+CSS.escape(e.getAttribute("data-testid"))+"']";
          return "";
        });
        if(sendSelector){await page.click(sendSelector);submitted=true;}
        else {await page.press(selector,"Enter");submitted=true;}
        await wait(1800);
      }
      const final = await page.evaluate(() => ({
        title:document.title||"",url:location.href,
        text:(document.body?.innerText||"").trim().slice(-11000),
        links:Array.from(document.querySelectorAll("a[href]")).filter(a=>a.getClientRects().length)
          .slice(0,25).map(a=>({text:(a.innerText||a.textContent||"").trim().slice(0,140),url:a.href}))
      }));
      return {ok:true,submitted,url:final.url,title:final.title,text:final.text,links:final.links,
        note:"Browser session completed. The browser session is temporary; no login credentials or cookies are stored."};
    });
    return res.json(result);
  } catch (e) {
    return res.status(502).json({ok:false,error:clean(e?.message||e,1200)});
  }
}