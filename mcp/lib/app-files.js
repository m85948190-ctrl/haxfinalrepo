export function clean(value,max=12000){return String(value??"").replace(/\u0000/g,"").slice(0,max)}
export function normalizeFiles(input){
  if(!Array.isArray(input))throw new Error("files must be an array.");
  if(input.length>60)throw new Error("A project can contain at most 60 files per operation.");
  const seen=new Set(),files=[];let total=0;
  for(const item of input){
    const path=String(item?.path||"").replace(/\\/g,"/").replace(/^\/+/, "");
    if(!path||path.split("/").some(x=>!x||x==="."||x==="..")||! /^[a-zA-Z0-9._/-]{1,180}$/.test(path))throw new Error("A file has an invalid or unsafe path.");
    if(/^\.env(?:\.|$)/i.test(path)||/(?:^|\/)(?:secrets?|credentials?)(?:\/|\.)/i.test(path))throw new Error("Secret and credential files cannot be added to an app bundle.");
    if(seen.has(path))throw new Error("Duplicate file path: "+path);
    if(typeof item.contentBase64==="string"){
      const encoded=item.contentBase64.replace(/\s/g,"");const raw=atob(encoded);total+=raw.length;files.push({path,contentBase64:encoded});seen.add(path);continue;
    }
    const content=typeof item.content==="string"?item.content:"";
    if(!content)throw new Error("File "+path+" has no content.");
    total+=new TextEncoder().encode(content).length;files.push({path,content});seen.add(path);
  }
  if(total>6*1024*1024)throw new Error("Project exceeds the 6 MB source limit.");
  if(!files.some(f=>/^index\.html?$/i.test(f.path)))throw new Error("A root index.html file is required.");
  return files;
}
export function fileText(file){
  if(typeof file?.content==="string")return file.content;
  if(typeof file?.contentBase64==="string"){const raw=atob(file.contentBase64);const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));return new TextDecoder().decode(bytes)}
  return "";
}
export function validateApp(files,request=""){
  const html=fileText(files.find(f=>/^index\.html?$/i.test(f.path))||{});
  const js=files.filter(f=>/\.(?:m?js)$/i.test(f.path)).map(fileText).join("\n");
  const css=files.filter(f=>/\.css$/i.test(f.path)).map(fileText).join("\n");
  const source=html+"\n"+js+"\n"+css;
  const checks=[
    {name:"Root HTML document",ok:/^\s*<!doctype html>/i.test(html)},
    {name:"Viewport and responsive foundation",ok:/name=["']viewport["']/i.test(html)},
    {name:"Application content",ok:html.length>1200},
    {name:"Styles present",ok:!!(css.trim()||/<style[\s>]/i.test(html))},
    {name:"JavaScript behavior present",ok:!!(js.trim()||/<script[\s>]/i.test(html))},
    {name:"Interactive controls",ok:/<(?:button|input|select|textarea)\b/i.test(source)},
    {name:"Interaction handlers",ok:/(?:addEventListener|onclick\s*=|onsubmit\s*=|onchange\s*=|oninput\s*=)/i.test(source)},
    {name:"No obvious placeholder controls",ok:!/href=["']#["']|onclick=["']\s*["']/i.test(html)}
  ];
  if(/game|playable/i.test(request))checks.push({name:"Game loop or canvas",ok:/canvas|requestAnimationFrame/i.test(source)},{name:"Keyboard, pointer or touch input",ok:/keydown|pointerdown|touchstart|mousedown/i.test(source)});
  if(/calculator/i.test(request))checks.push({name:"Calculation logic",ok:/calculate|evalExpression|operator|\bparseFloat\b/i.test(source)});
  const passed=checks.filter(x=>x.ok).length;
  return {passed,total:checks.length,passRate:Math.round(passed/checks.length*100),checks,files:files.length,bytes:files.reduce((n,f)=>n+new TextEncoder().encode(fileText(f)).length,0)};
}
const mime=path=>({png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",webp:"image/webp",svg:"image/svg+xml",ico:"image/x-icon",avif:"image/avif",woff:"font/woff",woff2:"font/woff2",ttf:"font/ttf",otf:"font/otf",mp4:"video/mp4",webm:"video/webm",mp3:"audio/mpeg",pdf:"application/pdf",json:"application/json",wasm:"application/wasm"})[String(path).split(".").pop().toLowerCase()]||"application/octet-stream";
function dataUrl(file){let raw=file.contentBase64;if(!raw){const bytes=new TextEncoder().encode(file.content||"");let bin="";for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));raw=btoa(bin)}return "data:"+mime(file.path)+";base64,"+raw}
export function makeStandalone(files){
  const byPath=new Map(files.map(f=>[f.path,f]));
  const find=ref=>{const raw=String(ref||"").split("#")[0].split("?")[0];if(!raw||/^(?:data:|https?:|\/\/|mailto:|tel:|javascript:|#)/i.test(raw))return null;const path=raw.replace(/^\.\//,"").replace(/^\/+/, "");return byPath.get(path)||byPath.get("assets/"+path)||null};
  let html=fileText(files.find(f=>/^index\.html?$/i.test(f.path)));
  for(const f of files.filter(x=>/\.css$/i.test(x.path))){const css=fileText(f).replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,(all,q,ref)=>{const asset=find(ref);return asset?"url("+dataUrl(asset)+")":all});html=html.replace(/<\/head>/i,"<style>"+css.replace(/<\/style/gi,"<\\/style")+"</style></head>")}
  for(const f of files.filter(x=>/\.(?:m?js)$/i.test(x.path)))html=html.replace(/<\/body>/i,"<script>"+fileText(f).replace(/<\/script/gi,"<\\/script")+"</script></body>");
  html=html.replace(/\b(src|poster|href)=["']([^"']+)["']/gi,(all,attr,ref)=>{const asset=find(ref);return asset&&!/\.(?:css|m?js|html?)(?:\?|$)/i.test(ref)?attr+'="'+dataUrl(asset)+'"':all});
  return html;
}
