function safeUrl(raw){
 try{const u=new URL(String(raw||""));if(!["http:","https:"].includes(u.protocol)||u.username||u.password)return null;const h=u.hostname.toLowerCase().replace(/^\[|\]$/g,"");if(h==="localhost"||h.endsWith(".localhost")||h==="0.0.0.0"||h==="::1"||/^127\./.test(h)||/^10\./.test(h)||/^192\.168\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h)||h.startsWith("169.254.")||h.endsWith(".local")||h.endsWith(".internal")||h.startsWith("fc")||h.startsWith("fd")||h.startsWith("fe80:")||h.startsWith("::ffff:"))return null;return u.href}catch{return null}
}
export default {
 name:"haxbro_site_audit",
 description:"Run HAxBRO X Pro / DeepX website investigation against a public URL. Returns observed page structure, headings, links, forms, visible controls, technology evidence, resource timings, endpoint candidates and limitations. Read-only; does not log in or modify the site.",
 access:"admin",
 inputSchema:{type:"object",required:["url"],properties:{url:{type:"string",description:"Public HTTP or HTTPS URL to inspect."}}},
 async handler({url}){
  const target=safeUrl(url);if(!target)throw new Error("A valid public HTTP or HTTPS URL is required.");
  const response=await fetch("https://haxbro-ai-tujj.hatchable.site/api/kai/site-investigation",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:target})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.ok)throw new Error(data.error||"HAxBRO X Pro could not inspect that website.");
  return {ok:true,overview:data.overview||{title:data.title,url:data.url,description:data.description},pageStructure:data.pageStructure||null,technologies:data.technologies||[],resources:{loadedCount:data.resources?.loaded?.length||0,scripts:(data.resources?.scripts||[]).slice(0,12),stylesheets:(data.resources?.stylesheets||[]).slice(0,12),slowest:(data.resources?.loaded||[]).slice().sort((a,b)=>(b.durationMs||0)-(a.durationMs||0)).slice(0,12)},endpoints:(data.endpoints||[]).slice(0,40),interactions:data.interactions||null,metadata:data.metadata||null,robots:data.robots||null,sitemap:data.sitemap||null,limitations:data.limitations||[],analysisScope:"Read-only public-page inspection. Source snippets are evidence, not proof of vulnerabilities."};
 }
};