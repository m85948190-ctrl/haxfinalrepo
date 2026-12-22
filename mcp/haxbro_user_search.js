import { runSearch } from "lib/kai-web-search.js";
export default {
 name:"haxbro_user_search",
 description:"Search the live web using HAxBRO's multi-engine search system. Returns ranked results, snippets, URLs, dates where available and partial-result warnings.",
 access:"user",
 inputSchema:{type:"object",required:["query"],properties:{query:{type:"string",minLength:2,maxLength:700},mode:{type:"string",enum:["fast","deep"],default:"fast"},type:{type:"string",enum:["web","news"],default:"web"}}},
 async handler({query,mode="fast",type="web"}){const r=await runSearch(String(query||"").slice(0,700),mode==="deep"?"deep":"fast",type==="news"?"news":"web");if(r.status>=400||!r.body?.ok)throw new Error(r.body?.error||"HAxBRO search returned no results.");return {query:r.body.query,count:r.body.count,results:(r.body.results||[]).slice(0,20),partial:!!r.body.partial,warning:r.body.warning||null}}
};