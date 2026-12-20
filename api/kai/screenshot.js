import { browser, storage } from "hatchable";
export const access = "public";
export const methods = ["POST"];
function safeUrl(raw){
 try{
  const u=new URL(String(raw||""));
  if(!["http:","https:"].includes(u.protocol)||u.username||u.password)return null;
  const h=u.hostname.toLowerCase();
  if(h==="localhost"||h.endsWith(".localhost")||h==="0.0.0.0"||h==="::1"||/^127\./.test(h)||/^10\./.test(h)||/^192\.168\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h)||h.startsWith("169.254.")||h.endsWith(".local")||h.endsWith(".internal"))return null;
  return u.href;
 }catch{return null}
}
export default async function(req,res){
 const url=safeUrl(req.body?.url);
 if(!url)return res.status(400).json({ok:false,error:"A valid public HTTP or HTTPS URL is required."});
 try{
  const shot=await browser.session(async page=>{
   await page.setViewport({width:1440,height:1000});
   await page.goto(url,{waitUntil:"domcontentloaded"});
   const title=await page.title();
   const finalUrl=await page.url();
   const png=await page.screenshot();
   const layout=await page.evaluate(()=>({width:document.documentElement?.scrollWidth||0,height:document.documentElement?.scrollHeight||0,viewportWidth:innerWidth,viewportHeight:innerHeight,headings:Array.from(document.querySelectorAll("h1,h2,h3")).slice(0,18).map(x=>(x.innerText||x.textContent||"").trim().slice(0,120)),images:document.images.length,buttons:document.querySelectorAll("button,[role=button]").length,forms:document.forms.length}));
   return {title,finalUrl,png,layout};
  });
  const name="website-screenshot.png";
  const key="artifacts/"+Date.now()+"-qwen-"+name;
  await storage.put(key,shot.png,"image/png");
  const origin="https://haxbro.hatchable.site";
  return res.json({ok:true,title:shot.title,url:shot.finalUrl,layout:shot.layout,name,downloadUrl:origin+"/api/file-download?key="+encodeURIComponent(key)+"&name="+encodeURIComponent(name),analysisScope:"Screenshot captured. Structural observations are supplied separately; this endpoint does not claim pixel-level visual understanding."});
 }catch(error){return res.status(502).json({ok:false,error:String(error?.message||error).slice(0,800)});}
}