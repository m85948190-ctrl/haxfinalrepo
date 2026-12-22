import { runSearch } from "lib/kai-web-search.js";
export default {
  name: "haxbro_search",
  description: "Search the live web using HAxBRO's existing multi-engine search pipeline. Returns ranked pages, snippets, URLs, dates where available, and provider diagnostics.",
  access: "admin",
  inputSchema: { type: "object", required: ["query"], properties: { query: { type: "string", minLength: 2, maxLength: 700 }, mode: { type: "string", enum: ["fast","deep"], default: "fast" }, type: { type: "string", enum: ["web","news"], default: "web" } } },
  async handler({query,mode="fast",type="web"}) {
    const result=await runSearch(String(query||"").slice(0,700),mode==="deep"?"deep":"fast",type==="news"?"news":"web");
    if(result.status>=400||!result.body?.ok)throw new Error(result.body?.error||"HAxBRO search returned no usable results.");
    return {query:result.body.query,count:result.body.count,results:(result.body.results||[]).slice(0,20),partial:!!result.body.partial,warning:result.body.warning||null};
  }
};