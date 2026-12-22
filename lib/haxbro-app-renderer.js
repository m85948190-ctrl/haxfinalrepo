const mime=path=>({png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",webp:"image/webp",svg:"image/svg+xml",ico:"image/x-icon",avif:"image/avif",woff:"font/woff",woff2:"font/woff2",ttf:"font/ttf",otf:"font/otf",mp4:"video/mp4",webm:"video/webm",mp3:"audio/mpeg"})[String(path).split(".").pop().toLowerCase()]||"application/octet-stream";
function text(file){if(typeof file?.content==="string")return file.content;if(typeof file?.contentBase64==="string"){const raw=atob(file.contentBase64);return new TextDecoder().decode(Uint8Array.from(raw,c=>c.charCodeAt(0)))}return ""}
function data(file){let b=file.contentBase64;if(!b){const bytes=new TextEncoder().encode(file.content||"");let raw="";for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));b=btoa(raw)}return "data:"+mime(file.path)+";base64,"+b}
export function renderApp(files){
 const all=Array.isArray(files)?files:[];
 const by=new Map(all.map(f=>[String(f.path||"").replace(/^\/+/, ""),f]));
 const find=ref=>{const s=String(ref||"").split("#")[0].split("?")[0].replace(/^\.\//,"").replace(/^\/+/, "");return by.get(s)||by.get("assets/"+s)||null};
 const main=all.find(f=>/^index\.html?$/i.test(String(f.path||"")));
 let html=text(main);
 if(!html)throw new Error("The saved app has no root index.html.");
 for(const f of all.filter(x=>/\.css$/i.test(x.path))){
  const css=text(f).replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,(m,q,ref)=>{const asset=find(ref);return asset?"url("+data(asset)+")":m});
  html=html.replace(/<\/head>/i,"<style>"+css.replace(/<\/style/gi,"<\\/style")+"</style></head>");
 }
 for(const f of all.filter(x=>/\.(?:m?js)$/i.test(x.path)))html=html.replace(/<\/body>/i,"<script>"+text(f).replace(/<\/script/gi,"<\\/script")+"</script></body>");
 html=html.replace(/\b(src|poster|href)=["']([^"']+)["']/gi,(m,a,ref)=>{const asset=find(ref);return asset&&!/\.(?:css|m?js|html?)(?:\?|$)/i.test(ref)?a+'="'+data(asset)+'"':m});
 return html;
}