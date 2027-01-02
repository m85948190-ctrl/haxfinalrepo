const mime=path=>({png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",webp:"image/webp",svg:"image/svg+xml",ico:"image/x-icon",avif:"image/avif",woff:"font/woff",woff2:"font/woff2",ttf:"font/ttf",otf:"font/otf",mp4:"video/mp4",webm:"video/webm",mp3:"audio/mpeg"})[String(path).split(".").pop().toLowerCase()]||"application/octet-stream";
function text(file){if(typeof file?.content==="string")return file.content;if(typeof file?.contentBase64==="string"){const raw=atob(file.contentBase64);return new TextDecoder().decode(Uint8Array.from(raw,c=>c.charCodeAt(0)))}return ""}
function data(file){let b=file.contentBase64;if(!b){const bytes=new TextEncoder().encode(file.content||"");let raw="";for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));b=btoa(raw)}return "data:"+mime(file.path)+";base64,"+b}
function storageBootstrap(){
 const source=`(function(){const prefix="HAxBRO_PREVIEW_STORAGE_V1:";let state={};try{const raw=String(window.name||"");if(raw.startsWith(prefix))state=JSON.parse(raw.slice(prefix.length))||{}}catch(e){state={}}function save(){try{window.name=prefix+JSON.stringify(state)}catch(e){}}function makeStore(data,persist){return {get length(){return Object.keys(data).length},key(i){return Object.keys(data)[Number(i)]??null},getItem(k){k=String(k);return Object.prototype.hasOwnProperty.call(data,k)?String(data[k]):null},setItem(k,v){data[String(k)]=String(v);persist()},removeItem(k){delete data[k];persist()},clear(){Object.keys(data).forEach(k=>delete data[k]);persist()}}}try{Object.defineProperty(window,"localStorage",{value:makeStore(state,save),configurable:true})}catch(e){}try{Object.defineProperty(window,"sessionStorage",{value:makeStore({},function(){}),configurable:true})}catch(e){}})();`;
 return "<script>"+source+"</script>";
}
export function renderApp(files){
 const all=Array.isArray(files)?files:[];
 const by=new Map(all.map(f=>[String(f.path||"").replace(/^\/+/, ""),f]));
 const find=ref=>{const s=String(ref||"").split("#")[0].split("?")[0].replace(/^\.\//,"").replace(/^\/+/, "");return by.get(s)||by.get("assets/"+s)||null};
 const main=all.find(f=>/^index\.html?$/i.test(String(f.path||"")));
 let html=text(main);
 if(!html)throw new Error("The saved app has no root index.html.");
 const bootstrap=storageBootstrap();
 if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,head=>head+bootstrap);
 else html=html.replace(/<html\b[^>]*>/i,root=>root+"<head>"+bootstrap+"</head>");
 for(const f of all.filter(x=>/\.css$/i.test(x.path))){
  const css=text(f).replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,(m,q,ref)=>{const asset=find(ref);return asset?"url("+data(asset)+")":m});
  html=html.replace(/<\/head>/i,"<style>"+css.replace(/<\/style/gi,"<\\/style")+"</style></head>");
 }
 for(const f of all.filter(x=>/\.(?:m?js)$/i.test(x.path)))html=html.replace(/<\/body>/i,"<script>"+text(f).replace(/<\/script/gi,"<\\/script")+"</script></body>");
 html=html.replace(/\b(src|poster|href)=["']([^"']+)["']/gi,(m,a,ref)=>{const asset=find(ref);return asset&&!/\.(?:css|m?js|html?)(?:\?|$)/i.test(ref)?a+'="'+data(asset)+'"':m});
 return html;
}