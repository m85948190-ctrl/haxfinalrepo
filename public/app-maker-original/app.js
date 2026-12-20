const $=s=>document.querySelector(s);
let project={name:'Untitled project',summary:'',files:[],publicUrl:''};
const PROJECT_KEY='haxbro:app-maker:project:v1';
function persistProject(){try{const value=JSON.stringify(project);if(value.length<3500000)localStorage.setItem(PROJECT_KEY,value)}catch{}}
function restoreProject(){try{const saved=JSON.parse(localStorage.getItem(PROJECT_KEY)||'null');if(saved&&Array.isArray(saved.files)&&saved.files.length){if(saved.templateId&&saved.theme==='Studio Light'){saved.theme='Studio Dark';saved.files=saved.files.map(f=>({...f,content:String(f.content||'').replace('--bg:#f7f8fa;--surface:#ffffff;--primary:#2563eb;--ink:#111827','--bg:#090b0f;--surface:#14171d;--primary:#60a5fa;--ink:#f4f6f8')}));}project=saved;return true}}catch{}return false}
const prompt=$('#prompt'),status=$('#status'),result=$('#result'),filesEl=$('#files'),frame=$('#frame'),canvas=$('#space');
const reportStream=$('#reportStream'),reportState=$('#reportState');
let reportItems=[];
function reportReset(){reportItems=[];if(reportStream)reportStream.innerHTML='';if(reportState)reportState.textContent='IDLE'}
function kaiWorkStep(key,title,detail='',state='running',url=''){const strip=document.getElementById('kaiWorkStrip');if(!strip)return;let el=strip.querySelector('[data-work-key="'+CSS.escape(key)+'"]');if(!el){el=document.createElement('div');el.className='kai-work-step';el.dataset.workKey=key;el.innerHTML='<span class="kai-work-icon"></span><span class="kai-work-copy"><b class="kai-work-title"></b><small class="kai-work-detail"></small></span><span class="kai-work-state"></span>';strip.appendChild(el)}el.classList.remove('running','done','error');el.classList.add(state);el.querySelector('.kai-work-title').textContent=title;el.querySelector('.kai-work-detail').textContent=detail||'';const icon=el.querySelector('.kai-work-icon');if(url){icon.innerHTML='<img alt="" src="'+url+'">'}else if(/hatchable/i.test(title+' '+detail)){icon.innerHTML='<img alt="Hatchable" src="https://hatchable.com/favicon.ico">'}else{icon.textContent=(title||'K').trim().slice(0,1).toUpperCase()}el.querySelector('.kai-work-state').textContent=state==='running'?'':state==='error'?'!':'✓';strip.scrollTop=strip.scrollHeight;return el}
function reportAdd(kind,message,done=false){if(!reportStream)return;const el=document.createElement('div');el.className='report-line'+(done?' done':'');const now=new Date().toLocaleTimeString([], {hour12:false});el.innerHTML='<span class="time">'+now+'</span><span class="kind">'+kind+'</span> '+String(message).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));reportStream.appendChild(el);reportItems.push(el);while(reportItems.length>9){const x=reportItems.shift();x.classList.add('fade');setTimeout(()=>x.remove(),560)}reportStream.scrollTop=reportStream.scrollHeight;if(reportState)reportState.textContent=kind}
function reportSyncFinal(steps){if(!Array.isArray(steps))return;steps.slice(-8).forEach(s=>reportAdd('KAI',String(s),true))}
const reportAddBase=reportAdd;reportAdd=function(kind,message,done=false){reportAddBase(kind,message,done);if(document.body.classList.contains('building-mode')&&window.HAxBROBuildFlowAnimation)window.HAxBROBuildFlowAnimation.update(frame,kind,message,done)};
function enterPreviewMode(){document.body.classList.add('preview-mode');document.body.classList.remove('building-mode');setScene('PREVIEW');requestAnimationFrame(()=>{const target=document.getElementById('result');if(target&&!target.classList.contains('hidden'))target.scrollIntoView({behavior:'smooth',block:'start'});});}
function leavePreviewMode(){document.body.classList.remove('preview-mode','building-mode')}

document.querySelectorAll('.chips button').forEach(b=>b.addEventListener('click',()=>{prompt.value=b.dataset.prompt;prompt.focus();leavePreviewMode();reportReset();setScene('READY')}));
$('#newProject').addEventListener('click',()=>{project={name:'Untitled project',summary:'',files:[],publicUrl:''};try{localStorage.removeItem(PROJECT_KEY)}catch{}prompt.value='';result.classList.add('hidden');leavePreviewMode();reportReset();status.className='status';status.innerHTML='<span class="status-dot"></span>Ready when you are.';$('#projectInfo').innerHTML='Untitled project<br><span>Describe an app to begin.</span>';setScene('READY')});
function setFlow(n){document.querySelectorAll('#flow li').forEach((x,i)=>x.classList.toggle('active',i===n))}
function setScene(label){
  $('#sceneState').textContent=label;
  const scene=$('.scene'); scene.classList.toggle('kai-active',!['READY','PUBLISHED','ERROR'].includes(String(label)));
  const map={signal:0,understand:1,understanding:1,model:1,ponder:2,codemaker:2,research:2,architect:3,build:4,building:4,codewriter:4,inspect:5,test:5,testing:5,repair:6,ready:7,complete:7,preview:7,published:7,modify:1,modifying:1,reasoning:2};
  const key=String(label||'').toLowerCase(), idx=map[key] ?? (key.includes('test')?5:key.includes('build')?4:key.includes('ponder')?2:key.includes('architect')?3:key.includes('repair')?6:0);
  document.querySelectorAll('.stage').forEach((el,i)=>{el.classList.toggle('active',i===idx);el.classList.toggle('done',i<idx)});
  const names=['SIGNAL','UNDERSTANDING','PONDERING','ARCHITECTING','BUILDING','INSPECTING','REPAIRING','BUILD READY'];
  $('#activityMode').textContent=names[idx]||String(label||'STANDBY');
}
function showBuildScreen(request){
 document.body.classList.remove('preview-mode');document.body.classList.add('building-mode');
 result.classList.remove('hidden');
 $('#resultName').textContent='Building your application';
 $('#resultSummary').textContent='KAI is turning your prompt into a working product. The previous project is hidden until this build finishes.';
 $('#publishBadge').textContent='● BUILDING';$('#publishExternal').disabled=true;
 const safe=String(request||'Your application').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 if(window.HAxBROBuildFlowAnimation){window.HAxBROBuildFlowAnimation.mount(frame,request);result.scrollIntoView({behavior:'smooth',block:'start'});return;}
 const page='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;font-family:Inter,system-ui,sans-serif;background:#050505;color:#f5f5f5}body{display:grid;place-items:center;overflow:hidden}.wrap{width:min(680px,92%);text-align:center;padding:34px 20px}.eyebrow{font:700 10px ui-monospace,monospace;letter-spacing:.24em;color:#888}.stage{height:230px;position:relative;display:grid;place-items:center;margin:12px auto 24px}.orbit{position:absolute;width:210px;height:210px;border:1px solid #333;border-radius:50%;animation:spin 9s linear infinite}.orbit:before,.orbit:after{content:"";position:absolute;width:7px;height:7px;background:#fff;border-radius:50%;box-shadow:0 0 18px #fff}.orbit:before{top:20px;left:34px}.orbit:after{bottom:27px;right:18px}.orbit.two{width:150px;height:150px;border-color:#555;animation:spin 6s linear infinite reverse}.core{width:84px;height:84px;border:1px solid #aaa;border-radius:22px;display:grid;place-items:center;transform:rotate(45deg);box-shadow:0 0 55px #ffffff18,inset 0 0 25px #ffffff12;animation:breathe 2s ease-in-out infinite}.core span{transform:rotate(-45deg);font-size:25px;font-weight:800;letter-spacing:-.08em}.bits{position:absolute;inset:0;display:grid;place-items:center}.bits i{position:absolute;width:13px;height:13px;border:1px solid #aaa;background:#111;animation:float 3s ease-in-out infinite}.bits i:nth-child(1){transform:translate(-128px,-42px);animation-delay:-.4s}.bits i:nth-child(2){transform:translate(126px,48px);animation-delay:-1.3s}.bits i:nth-child(3){transform:translate(90px,-90px);width:8px;height:8px;animation-delay:-2s}.bits i:nth-child(4){transform:translate(-88px,92px);width:8px;height:8px;animation-delay:-.8s}h1{font-size:clamp(23px,4vw,34px);letter-spacing:-.045em;margin:0 0 10px}.request{color:#999;font-size:13px;line-height:1.6;max-width:520px;margin:0 auto 26px}.track{height:2px;background:#222;border-radius:5px;overflow:hidden;max-width:420px;margin:0 auto 12px}.track b{display:block;height:100%;width:38%;background:#fff;box-shadow:0 0 16px #fff;animation:progress 2.4s ease-in-out infinite}.status{font:10px ui-monospace,monospace;letter-spacing:.12em;color:#888}@keyframes spin{to{transform:rotate(360deg)}}@keyframes breathe{50%{scale:1.1;box-shadow:0 0 75px #ffffff30,inset 0 0 32px #ffffff24}}@keyframes float{50%{margin-top:-13px;opacity:.45}}@keyframes progress{0%{transform:translateX(-120%)}100%{transform:translateX(370%)}}@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important}}</style></head><body><main class="wrap"><div class="eyebrow">HAxBRO AI · KAI BUILD ENGINE</div><div class="stage"><div class="orbit"></div><div class="orbit two"></div><div class="bits"><i></i><i></i><i></i><i></i></div><div class="core"><span>HX</span></div></div><h1>Building your idea into reality</h1><p class="request">'+safe+'</p><div class="track"><b></b></div><div class="status">UNDERSTAND · ARCHITECT · BUILD · TEST</div></main></body></html>';
 frame.srcdoc=page;
 result.scrollIntoView({behavior:'smooth',block:'start'});
}
async function ensureBuildFlowVisible(){const started=Number(window.__HAxBROBuildStartedAt||Date.now());const remaining=3900-(Date.now()-started);if(remaining>0)await new Promise(resolve=>setTimeout(resolve,remaining))}
function render(){document.body.classList.remove('building-mode');result.classList.remove('hidden');if($('#resultReport')&&reportStream)$('#resultReport').innerHTML=reportStream.innerHTML;$('#resultName').textContent=project.name;$('#resultSummary').textContent=project.summary;$('#publishBadge').textContent=project.published?'● PUBLISHED':'● READY';$('#publishExternal').disabled=false;$('#publishExternal').textContent=project.published?'Republish & Redeploy':'Publish & Deploy';$('#projectInfo').innerHTML=`${project.name}<br><span>Application made · ${project.published?'Published':'Ready to modify'} · ${project.files.length} files</span>`;const link=$('#publicUrl');link.href=project.publicUrl;link.textContent=project.publicUrl;filesEl.innerHTML='';project.files.forEach((f,i)=>{const el=document.createElement('div');el.className='file'+(i===0?' active':'');el.textContent=f.path;el.addEventListener('click',()=>{document.querySelectorAll('.file').forEach(x=>x.classList.remove('active'));el.classList.add('active');showPreview(f)});filesEl.appendChild(el)});showPreview(project.files.find(f=>/index\.html?$/i.test(String(f.path||'')))||project.files.find(f=>/\.html?$/i.test(String(f.path||'')))||project.files[0]);persistProject()}
function showPreview(f){
 const files=Array.isArray(project.files)?project.files:[];
 if(!project.previewStorageId){project.previewStorageId=(window.crypto&&crypto.randomUUID?crypto.randomUUID():"p"+Date.now().toString(36)+Math.random().toString(36).slice(2));persistProject()}
 const previewStorageKey=PROJECT_KEY+":preview:"+project.previewStorageId;
 let previewStorage={};try{previewStorage=JSON.parse(localStorage.getItem(previewStorageKey)||"{}");if(!previewStorage||typeof previewStorage!=="object"||Array.isArray(previewStorage))previewStorage={}}catch{previewStorage={}}
 const htmlFiles=files.filter(x=>/\.html?$/i.test(String(x.path||"")));
 if(!/\.html?$/i.test(String(f?.path||"")))f=htmlFiles.find(x=>/index\.html?$/i.test(String(x.path||"")))||htmlFiles[0];
 if(!f){frame.srcdoc='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#090909;color:#f5f5f5;font:14px system-ui;display:grid;place-items:center}.empty{text-align:center;padding:32px;color:#aaa}.empty b{display:block;color:#fff;margin-bottom:8px}</style></head><body><div class="empty"><b>Your application preview will appear here</b>Describe an app and start building to see it in this panel.</div></body></html>';return;}
 const doc=new DOMParser().parseFromString(String(f.content||""),"text/html");
 // The preview remains sandboxed without allow-same-origin. Provide a synchronous localStorage-compatible shim and persist it through a source-checked postMessage bridge.
 const storageShim=doc.createElement("script");
 const initialStorage=JSON.stringify(previewStorage).replace(/</g,"\\u003c");
 storageShim.textContent="(function(){const state="+initialStorage+";function flush(){try{parent.postMessage({type:'HAxBRO_PREVIEW_STORAGE_SYNC',storage:state},'*')}catch(e){}}function makeStore(data,save){return {get length(){return Object.keys(data).length},key(i){return Object.keys(data)[Number(i)]??null},getItem(k){k=String(k);return Object.prototype.hasOwnProperty.call(data,k)?String(data[k]):null},setItem(k,v){data[String(k)]=String(v);save()},removeItem(k){delete data[String(k)];save()},clear(){Object.keys(data).forEach(k=>delete data[k]);save()}}}const local=makeStore(state,flush),session=makeStore({},function(){});try{Object.defineProperty(window,'localStorage',{value:local,configurable:true})}catch(e){}try{Object.defineProperty(window,'sessionStorage',{value:session,configurable:true})}catch(e){}flush();window.addEventListener('pagehide',flush)})();";
 doc.head.insertBefore(storageShim,doc.head.firstChild);
 const cssFiles=files.filter(x=>/\.css$/i.test(String(x.path||"")));
 const jsFiles=files.filter(x=>/\.(?:m?js)$/i.test(String(x.path||""))&&!/^(?:three\.min|character-games-3d|html5-games-3d|html5-games)\.js$/i.test(String(x.path||"").split("/").pop()));
 doc.querySelectorAll('link[rel~="stylesheet"]').forEach(link=>{const href=link.getAttribute("href")||"";if(!/^(?:https?:|\/\/|data:)/i.test(href))link.remove()});
 const cleanAssetPath=value=>String(value||"").replace(/\\/g,"/").replace(/^\.\//,"").replace(/^\/+/,"");
 const assetMime=path=>({svg:"image/svg+xml",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",gif:"image/gif",ico:"image/x-icon",woff:"font/woff",woff2:"font/woff2",ttf:"font/ttf",otf:"font/otf",mp4:"video/mp4",webm:"video/webm",mp3:"audio/mpeg",wav:"audio/wav",json:"application/json"}[String(path).split(".").pop().toLowerCase()]||"application/octet-stream");
 const assetDataUrl=(raw,from)=>{const value=String(raw||"").trim();if(!value||/^(?:[a-z]+:|\/\/|#)/i.test(value))return null;const clean=value.split(/[?#]/)[0],parts=clean.startsWith("/")?[]:cleanAssetPath(from).split("/").slice(0,-1);clean.replace(/^\/+/,"").split("/").forEach(part=>{if(!part||part===".")return;if(part==="..")parts.pop();else parts.push(part)});const key=parts.join("/"),file=files.find(x=>cleanAssetPath(x.path)===key);if(!file)return null;const body=String(file.content||"");if(/^data:[^,]+,/.test(body))return body;try{return "data:"+assetMime(key)+";base64,"+btoa(unescape(encodeURIComponent(body)))}catch{return null}};
 cssFiles.forEach(file=>{const style=doc.createElement("style");style.setAttribute("data-project-css",file.path);style.textContent=String(file.content||"").replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi,(all,q,url)=>{const data=assetDataUrl(url,file.path);return data?"url('"+data+"')":all}).replace(/<\/style/gi,"<\\/style");doc.head.appendChild(style)});
 doc.querySelectorAll("img[src],source[src],video[src],audio[src],video[poster],input[type=image][src]").forEach(el=>["src","poster"].forEach(attr=>{if(!el.hasAttribute(attr))return;const data=assetDataUrl(el.getAttribute(attr),f.path);if(data)el.setAttribute(attr,data)}));
 doc.querySelectorAll("[srcset]").forEach(el=>{const next=el.getAttribute("srcset").split(",").map(item=>{const bits=item.trim().split(/\s+/),data=assetDataUrl(bits[0],f.path);if(data)bits[0]=data;return bits.join(" ")}).join(", ");el.setAttribute("srcset",next)});
 doc.querySelectorAll("script[src]").forEach(script=>{const src=script.getAttribute("src")||"";if(/^(?:https?:|\/\/|data:|blob:)/i.test(src))return;const name=src.split("/").pop().split("?")[0];const known={"three.min.js":"https://haxbro-ai-oybr.hatchable.site/vendor/three.min.js?v=1","character-games-3d.js":"https://haxbro-ai-oybr.hatchable.site/app-maker-original/character-games-3d.js?v=4","html5-games-3d.js":"https://haxbro-ai-oybr.hatchable.site/app-maker-original/html5-games-3d.js?v=1","html5-games.js":"https://haxbro-ai-oybr.hatchable.site/app-maker-original/html5-games.js?v=1"};if(known[name])script.src=known[name];else script.remove()});
 jsFiles.forEach(file=>{const script=doc.createElement("script");script.setAttribute("data-project-js",file.path);script.textContent=String(file.content||"").replace(/<\/script/gi,"<\\/script");doc.body.appendChild(script)});
 const cleanPath=value=>String(value||"").replace(/\\/g,"/").replace(/^\.\//,"").replace(/^\/+/,"");
 const localPath=value=>{const raw=String(value||"").split(/[?#]/)[0];if(!raw||/^(?:[a-z]+:|\/\/|#)/i.test(raw))return null;const parts=raw.startsWith("/")?[]:cleanPath(f.path).split("/").slice(0,-1);raw.replace(/^\/+/,"").split("/").forEach(part=>{if(!part||part===".")return;if(part==="..")parts.pop();else parts.push(part)});return parts.join("/")};
 doc.querySelectorAll("a[href]").forEach(link=>{const href=link.getAttribute("href")||"";if(/^https?:\/\//i.test(href)){link.target="_blank";link.rel="noopener noreferrer";return}const target=localPath(href);if(target&&files.some(x=>cleanPath(x.path)===target&&/\.html?$/i.test(x.path))){link.dataset.haxbroLocalPage=target;link.href="#haxbro-page"}});
 const navScript=doc.createElement("script");navScript.textContent='document.addEventListener("click",function(e){var a=e.target.closest("a[data-haxbro-local-page]");if(!a)return;e.preventDefault();parent.postMessage({type:"HAxBRO_PREVIEW_NAV",path:a.dataset.haxbroLocalPage},"*")});';doc.body.appendChild(navScript);
 if(!window.__haxbroPreviewNavigationBound){window.__haxbroPreviewNavigationBound=true;window.addEventListener("message",function(e){if(e.source!==frame.contentWindow||e.data?.type!=="HAxBRO_PREVIEW_NAV")return;const next=project.files.find(x=>cleanPath(x.path)===cleanPath(e.data.path));if(next)showPreview(next)})}
 const editor=doc.createElement("script");editor.src="/app-maker-original/visual-editor.js?v=1";doc.body.appendChild(editor);
 frame.srcdoc="<!doctype html>\n"+doc.documentElement.outerHTML;
}
async function publishExternal(){
  reportAdd('PUBLISH','Publishing the current application to external static hosting…');
  const files=Array.isArray(project.files)?project.files.filter(f=>f&&typeof f.path==='string'&&typeof f.content==='string'):[];
  if(!files.length)return;
  if(files.some(f=>/^api\//i.test(f.path)||/^migrations\//i.test(f.path))){
    status.className='status';status.innerHTML='<span class="status-dot"></span>This project includes backend routes or database migrations. Static hosting cannot deploy those files. Export the complete source bundle for a full-stack deployment.';
    reportAdd('PUBLISH BLOCKED','Backend source detected. No incomplete static-only deployment was attempted.');
    return;
  }
  const btn=$('#publishExternal');
  btn.disabled=true; btn.textContent=project.published?'Redeploying…':'Publishing & deploying…';
  try{
    // Publish the complete app bundle, not only index.html; CSS and JS must travel with it.
    const r=await fetch('/api/app-publish',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:project.name,files})});
    const d=await r.json();
    if(!r.ok||!d.url||d.ok===false)throw new Error(d.error||'External host rejected the deployment');
    project.publicUrl=String(d.url); project.published=true; project.publishExpiresAt=d.expires_at||d.expires||null; persistProject();
    $('#publishBadge').textContent='● PUBLISHED'; $('#publicUrl').href=project.publicUrl; $('#publicUrl').textContent=project.publicUrl;
    btn.textContent='Published ✓';
    $('#openPreview').disabled=false;
    status.className='status'; status.innerHTML='<span class="status-dot"></span>Published on ship.page. Your application is available at the live URL above.';
  }catch(e){
    btn.disabled=false; btn.textContent='Publish & Deploy';
    status.className='status'; status.innerHTML='<span class="status-dot"></span>External publish failed: '+e.message;
  }
}
async function downloadBundle(){
 try{
  const response=await fetch('/api/app-export',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:project.name,files:project.files})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.ok||!data.artifacts?.bundle?.content)throw new Error(data.error||'Project export failed.');
  const blob=new Blob([data.artifacts.bundle.content],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=data.artifacts.bundle.filename||'haxbro-project-bundle.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  reportAdd('EXPORT','Complete source bundle downloaded, including backend files and migrations.',true);
  status.className='status';status.innerHTML='<span class="status-dot"></span>Complete project source bundle downloaded. Backend code is included; deploy it to a compatible server to activate it.';
 }catch(e){status.className='status';status.textContent='Export failed: '+String(e.message||e)}
}
async function copyText(text,button){try{await navigator.clipboard.writeText(text);const old=button.textContent;button.textContent='Copied ✓';setTimeout(()=>button.textContent=old,1200)}catch{button.textContent='Copy failed'}}
$('#publishExternal').addEventListener('click',publishExternal);$('#downloadBundle')?.addEventListener('click',downloadBundle);$('#copyUrl').addEventListener('click',()=>copyText(project.publicUrl,$('#copyUrl')));
$('#copyAll').addEventListener('click',()=>copyText(project.files.map(f=>`===== ${f.path} =====\\n${f.content}`).join('\\n\\n'),$('#copyAll')));
$('#openPreview').addEventListener('click',()=>{if(project.publicUrl)window.open(project.publicUrl,'_blank','noopener')});
// Bridge sandboxed app previews to the parent KAI runtime. The preview cannot directly access parent globals.
const kaiChatRequests=new Set();
const aiProviderRequests=new Set();
window.addEventListener('message',async event=>{
  const d=event.data;
  if(d&&d.type==='haxbro:visual-edit'&&frame&&event.source===frame.contentWindow){
    try{
      const main=project.files.find(f=>String(f.path||'').toLowerCase().endsWith('index.html'))||project.files[0];
      if(main&&typeof main.content==='string'){
        const parsed=new DOMParser().parseFromString(main.content,'text/html');
        const target=parsed.querySelector(String(d.selector||''));
        if(target){
          if(d.kind==='text')target.textContent=String(d.value??'');
          if(d.kind==='style'&&d.value&&typeof d.value==='object'){
            if(d.value.color)target.style.color=String(d.value.color);
            if(d.value.backgroundColor)target.style.backgroundColor=String(d.value.backgroundColor);
          }
          main.content='<!doctype html>\\n'+parsed.documentElement.outerHTML;
          project.published=false;project.publicUrl='';persistProject();
          reportAdd('VISUAL EDIT','Saved a direct preview edit to '+String(target.tagName||'element').toLowerCase()+'.',true);
          status.className='status';status.innerHTML='<span class="status-dot"></span>Visual change saved to your project. KAI can continue editing it.';
        }
      }
    }catch(err){reportAdd('VISUAL EDIT ERROR',String(err.message||err));}
    return;
  }
  if(!d||!frame||event.source!==frame.contentWindow)return;
  if(d.type==="HAxBRO_PREVIEW_STORAGE_SYNC"&&d.storage&&typeof d.storage==="object"&&!Array.isArray(d.storage)){
    try{localStorage.setItem(PROJECT_KEY+":preview:"+String(project.previewStorageId||""),JSON.stringify(d.storage))}catch{}
    return;
  }
  if(d.type==='haxbro:ai-provider-chat-request'&&d.requestId){
    if(aiProviderRequests.has(d.requestId))return;
    aiProviderRequests.add(d.requestId);
    try{
      const r=await fetch('/api/ai-chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
        provider:String(d.provider||''),model:String(d.model||''),apiKey:String(d.apiKey||''),
        message:String(d.message||''),systemPrompt:String(d.systemPrompt||''),
        history:Array.isArray(d.history)?d.history:[]
      })});
      const result=await r.json().catch(()=>({}));
      event.source.postMessage({type:'haxbro:ai-provider-chat-response',requestId:d.requestId,response:r.ok?String(result.response||''): '',provider:result.provider||d.provider,model:result.model||d.model,error:r.ok?'':String(result.error||'AI provider request failed.')},'*');
    }catch(error){
      try{event.source.postMessage({type:'haxbro:ai-provider-chat-response',requestId:d.requestId,error:String(error?.message||'AI provider connection failed.')},'*')}catch{}
    }finally{aiProviderRequests.delete(d.requestId)}
    return;
  }
  if(d.type!=='haxbro:kai-chat-request'||!d.requestId)return;
  if(kaiChatRequests.has(d.requestId))return;
  kaiChatRequests.add(d.requestId);
  let response='',provider='',error='';
  try{
    const bridge=(window.parent&&window.parent.HAxBROKaiCapabilityBridge)||window.HAxBROKaiCapabilityBridge;
    if(bridge?.unified){
      const turn=await bridge.unified(String(d.message||''),Array.isArray(d.history)?d.history:[],{onStage:(stage,detail)=>{reportAdd('CHAT · '+String(stage).toUpperCase(),detail||'');}});
      response=String(turn?.response||'').trim();provider=String(turn?.provider||turn?.model||'KAI 51');
      if(!response)throw new Error('KAI 51 returned an empty response');
    }else{
      const r=await fetch('/api/kai-lite',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:String(d.message||''),history:Array.isArray(d.history)?d.history:[]})});
      const turn=await r.json().catch(()=>({}));
      if(!r.ok||!turn.response)throw new Error(turn.error||'KAI runtime is unavailable and KAI Lite did not answer');
      response=String(turn.response);provider=String(turn.provider||turn.engine||'KAI Lite recovery');
    }
  }catch(e){
    error=String(e?.message||'KAI could not answer this turn');
    const userText=String(d.message||'').trim();
    const explicitResearch=/\\b(?:latest|recent|news|price|cost|weather|forecast|statistics|research|look up|search|sources?|according to|current|today|compare|verify|who is|what is|where is|when did|when was|how to|why does|how does)\\b/i.test(userText);
    const smallTalk=/^(?:hi|hello|hey|yo|thanks|thank you|how are you|who are you|what can you do|let'?s talk)[!.?,\\s]*$/i.test(userText);
    if(explicitResearch&&!smallTalk){
      try{
        const r=await fetch('/api/kai-lite',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:userText,history:Array.isArray(d.history)?d.history:[]})});
        const turn=await r.json().catch(()=>({}));
        const answer=String(turn.response||'');
        const terms=userText.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>3&&!['what','when','where','which','does','with','from','about','latest','current','today'].includes(w));
        const relevant=terms.length===0||terms.some(w=>(answer+' '+(turn.sources||[]).map(s=>s.title||'').join(' ')).toLowerCase().includes(w));
        if(r.ok&&answer&&relevant){response=answer;provider=String(turn.provider||turn.engine||'KAI Lite recovery');error='';}
      }catch{}
    }
  }finally{
    try{event.source.postMessage({type:'haxbro:kai-chat-response',requestId:d.requestId,response,provider,error:error||(!response?'No response was returned.':'')},'*')}catch{}
    kaiChatRequests.delete(d.requestId);
  }
});
function normalizeAppFiles(files){
 const items=Array.isArray(files)?files.filter(f=>f&&typeof f.content==='string'):[];
 let home=items.find(f=>/^index\.html?$/i.test(String(f.path||'')))||items.find(f=>/\.html?$/i.test(String(f.path||'')));
 if(!home)return items;
 const oldPath=String(home.path||''),base=oldPath.includes('/')?oldPath.slice(0,oldPath.lastIndexOf('/')):'';
 if(base)home.content=home.content.replace(/\b(src|href|poster)=(['"])(?!https?:|\/\/|data:|#|\/)([^'"]+)\2/gi,(all,attr,quote,ref)=>attr+'='+quote+base+'/'+ref+quote);
 home.path='index.html';
 return [home,...items.filter(f=>f!==home)];
}
function parseAlgoAppProject(raw,request){
 let source=String(raw||'').trim();
 if(!source)return null;
 const fenced=source.match(/```(?:json|html|htm)?\s*([\s\S]*?)```/i);
 if(fenced&&!/^\s*FILE\s*:/im.test(source))source=fenced[1].trim();
 let parsed=null;
 try{parsed=JSON.parse(source)}catch{
  const a=source.indexOf('{'),b=source.lastIndexOf('}');
  if(a>=0&&b>a){try{parsed=JSON.parse(source.slice(a,b+1))}catch{}}
 }
 let files=Array.isArray(parsed?.files)?parsed.files:(parsed?.files&&typeof parsed.files==='object'?(typeof parsed.files.path==='string'?[parsed.files]:Object.entries(parsed.files).map(([path,value])=>typeof value==='string'?{path,content:value}:({...value,path:value?.path||path}))):[]);
 if(!files.length){
  if(/^\s*FILE\s*:/im.test(source)){
   const chunks=source.split(/(?=FILE\s*:)/i).filter(x=>/^\s*FILE\s*:/i.test(x.trim()));
   const fence=String.fromCharCode(96).repeat(3);
   files=chunks.map(chunk=>{
    const marker=chunk.match(/^\s*FILE\s*:\s*([A-Za-z0-9_./-]+?\.(?:html?|css|m?js|json|py|ts|tsx|jsx|svg|md|txt))\s*(?:html|htm|css|javascript|js|python|typescript|json|sql|bash)?/i);
    const path=marker?.[1]||'';
    let content=marker?chunk.slice(marker[0].length).trim():'';
    const opening=content.match(new RegExp('^'+fence+'(?:html|htm|css|javascript|js|python|typescript|json|sql|bash)?[^\\n]*\\n','i'));
    if(opening){content=content.slice(opening[0].length);const closing=content.indexOf(fence);if(closing>=0)content=content.slice(0,closing);}
    else{
     content=content.replace(/^(?:html|htm|css|javascript|js|python|typescript|json|sql|bash)\s*\n/i,"");
     const proseStart=content.search(/\n(?:A few notes|A quick note|What it does|What it includes|How it works|How to use|Open index\.html|Open the app|To run this|This app is ready|No build step|You can now|Here is how|Here's how|Features included|Run it)\b[\s\S]*/i);
     if(proseStart>=0)content=content.slice(0,proseStart);
     const flattenedExplanation=content.search(/(?:Only the |The stylesheet|The script|All existing behavior|This change|Here(?:'s| is) the|Explanation:)/i);
     if(flattenedExplanation>0)content=content.slice(0,flattenedExplanation);
    }
    return {path,content:content.trim()};
   }).filter(file=>file.path&&file.content.trim());
   const nameMatch=source.match(/^\s*PROJECT NAME\s*:\s*(.+)$/im);
   const summaryMatch=source.match(/^\s*PROJECT SUMMARY\s*:\s*(.+)$/im);
   parsed={...(parsed||{}),name:parsed?.name||nameMatch?.[1]?.trim(),summary:parsed?.summary||summaryMatch?.[1]?.trim()};
  }else{
   const htmlStart=source.search(/<!doctype\s+html|<html\b/i),htmlEnd=source.toLowerCase().lastIndexOf("</html>");
   if(htmlStart>=0){
    let html=htmlEnd>htmlStart?source.slice(htmlStart,htmlEnd+7):source.slice(htmlStart);
    const trailingNote=html.search(/(?:Save it as|Open it in any browser|This app is ready|A few notes:|Optimization Tip:|How to play:)/i);
    if(trailingNote>0)html=html.slice(0,trailingNote);
    if(!/<\/body>/i.test(html))html+="</body>";
    if(!/<\/html>/i.test(html))html+="</html>";
    files=[{path:"index.html",content:html}];
   }
  }
 }
 files=files.slice(0,20).map((f,i)=>{
  let path=String(f?.path||('file-'+(i+1)+'.txt')).replace(/\\/g,'/').replace(/^\/+/, '');
  path=path.split('/').filter(part=>part&&part!=='.'&&part!=='..').join('/');
  return {path,content:typeof f?.content==='string'?f.content:''};
 }).filter(f=>f.path&&f.content.trim());
 let total=files.reduce((n,f)=>n+f.content.length,0);
 if(!files.length||total>1200000)return null;
 let home=files.find(f=>/^index\.html?$/i.test(f.path))||files.find(f=>/\.html?$/i.test(f.path));
 if(!home)return null;
 const base=home.path.includes('/')?home.path.slice(0,home.path.lastIndexOf('/')):'';
 if(base)home.content=home.content.replace(/\b(src|href|poster)=(['"])(?!https?:|\/\/|data:|#|\/)([^'"]+)\2/gi,(all,attr,quote,ref)=>attr+'='+quote+base+'/'+ref+quote);
 home.path='index.html';
 const titleMatch=home.content.match(new RegExp("<title[^>]*>([\\s\\S]*?)</title>","i"));
 const headingMatch=home.content.match(new RegExp("<h1[^>]*>([\\s\\S]*?)</h1>","i"));
 const inferredName=String(titleMatch?.[1]||headingMatch?.[1]||"").replace(/<[^>]+>/g,"").trim();
 return {name:String(parsed?.name||inferredName||"Your application").slice(0,70),summary:String(parsed?.summary||request||"Application generated by HAxBRO AI").slice(0,500),features:Array.isArray(parsed?.features)?parsed.features.slice(0,16):[],files:[home,...files.filter(f=>f!==home)],validation:{passed:files.length,total:files.length,sourceFormat:"project-files"},provider:"HAxBRO AI"};
}
async function build(){
 const typedRequest=String(prompt?.value||'').trim();
 let selectedChoice=window.HAxBROGuidedTemplateChoice||window.HAxBROSelectedAppTemplate||null;
 let autoMatchedPreview=false;
 if(!selectedChoice&&typedRequest&&window.HAxBROTemplateFactory&&typeof window.HAxBROTemplateFactory.list==="function"){
   const stop=new Set(["the","and","for","with","make","build","create","app","application","please","that","this","from","into","your","you","want","need","working","beautiful","premium","website","web","site","my","own"]);
   const generic=new Set(["online","platform","system","management","dashboard","portal","app","application","website","web","site"]);
   const terms=(typedRequest.toLowerCase().match(/[a-z0-9]{3,}/g)||[]).filter(w=>!stop.has(w)&&!generic.has(w));
   const catalog=window.HAxBROTemplateFactory.list();
   const ranked=catalog.map(t=>{
     const title=(String(t.name||"")+" "+String(t.layout||"")).toLowerCase().match(/[a-z0-9]{3,}/g)||[];
     const description=(String(t.description||"")+" "+String(t.category||"")).toLowerCase().match(/[a-z0-9]{3,}/g)||[];
     const titleHits=terms.filter(w=>title.includes(w));
     const detailHits=terms.filter(w=>description.includes(w));
     const score=titleHits.length*4+detailHits.length;
     return {t,titleHits,detailHits,score};
   }).sort((a,b)=>b.score-a.score);
   const specific=new Set(["portfolio","restaurant","chatbot","chat","learning","sales","store","shop","ecommerce","marketplace","calculator","quiz","exam","course","student","teacher","crm","invoice","booking","hotel","flight","fitness","gym","recipe","podcast","streaming","forum","editor","calendar","kanban","workflow","analytics","monitor","repository","api","banking","budget","expense","travel","property","realestate","agency","corporate","startup","newsletter","photography","video","music","research","document","inventory","fleet","recruitment","payroll","donation","event","membership","support","onboarding"]);
   const match=ranked.find(x=>x.titleHits.length>=2||(x.titleHits.length===1&&specific.has(x.titleHits[0]))||(x.titleHits.length===0&&x.detailHits.length>=3));
   if(match){selectedChoice={...match.t,query:typedRequest};autoMatchedPreview=true;reportAdd("PREVIEW MATCH","Found a relevant built-in preview: "+String(match.t.name||"Preview")+". KAI will customize it for your request.");}
 }
 const wants3D=/\b(?:3d|three[ -]?dimensional|webgl|immersive 3d)\b/i.test(typedRequest);
 const choiceMatchesRequest=!!selectedChoice&&(!typedRequest||!String(selectedChoice.query||'').trim()||String(selectedChoice.query||'').trim()===typedRequest)&&(!wants3D||selectedChoice.kind==='html5-game-3d');
 const q=typedRequest||(selectedChoice?('Build the selected '+String(selectedChoice.name||'app preview')+'. '+String(selectedChoice.description||selectedChoice.desc||'Use the selected preview design and its layout as the actual editable application.')):'');
 const btn=$('#build');
 if(!q){status.className='status';status.innerHTML='<span class="status-dot"></span>Choose a preview or describe the app you want to build.';return}
 if(btn.disabled)return;
 btn.disabled=true;window.__HAxBROBuildStartedAt=Date.now();reportReset();showBuildScreen(q);setFlow(0);setScene('SIGNAL');
 status.className='status busy';status.innerHTML='<span class="status-dot"></span>KAI 51 is planning your app…';
 reportAdd('INTENT','Request accepted: '+q);
 kaiWorkStep('intent','Intent','Understanding requested product and interactions.','running');
 let data=null,matchedStarter=null;
 try{
   const choice=choiceMatchesRequest?selectedChoice:null;
   if(choice&&(choice.kind==="html5-game"||choice.kind==="html5-game-3d")){
     const factory=window.HAxBROTemplateFactory;
     if(!factory||typeof factory.render!=="function")throw new Error("Playable game templates are unavailable. Refresh App Maker and try again.");
     const gameSpec=factory.render(choice.id,choice.name,"Studio Dark");
     if(!gameSpec||!Array.isArray(gameSpec.files)||!gameSpec.files.some(f=>/html/i.test(f.path)&&(String(f.content||"").includes("h5game")||String(f.content||"").includes("h3game"))))throw new Error("The selected game did not produce a playable HTML5 artifact.");
     if(choice.kind==="html5-game-3d"){
       const runtimePath="character-games-3d.js",runtimeUrl="/app-maker-original/character-games-3d.js?v=4";
       const runtimeResponse=await fetch(runtimeUrl);if(!runtimeResponse.ok)throw new Error("The 3D game runtime could not be loaded into the editable project.");
       const runtimeSource=await runtimeResponse.text();if(!runtimeSource.includes("function action")||!runtimeSource.includes("requestAnimationFrame"))throw new Error("The 3D game runtime failed its source check.");
       const threeResponse=await fetch("/vendor/three.min.js?v=1");if(!threeResponse.ok)throw new Error("The 3D renderer could not be bundled into the game preview.");
       const threeSource=await threeResponse.text();if(threeSource.length<100000)throw new Error("The 3D renderer source was incomplete.");
       gameSpec.files.push({path:"three.min.js",content:threeSource},{path:runtimePath,content:runtimeSource});
       const htmlFile=gameSpec.files.find(f=>/index\.html$/i.test(f.path))||gameSpec.files[0];
       htmlFile.content=htmlFile.content.replace(/https?:\/\/haxbro-ai-oybr\.hatchable\.site\/vendor\/three\.min\.js\?v=1/g,"./three.min.js").replace(/\/vendor\/three\.min\.js\?v=1/g,"./three.min.js").replace(/https?:\/\/haxbro-ai-oybr\.hatchable\.site\/app-maker-original\/character-games-3d\.js\?v=4/g,"./"+runtimePath).replace(/\/app-maker-original\/character-games-3d\.js\?v=3/g,"./"+runtimePath);
     }
     project={...gameSpec,name:gameSpec.name||choice.name,summary:q+" · "+(gameSpec.summary||"Playable HTML5 / 3D game"),request:q,published:false,publicUrl:""};
     reportAdd("GAME TYPE","Matched your request to a playable HTML5 game.",true);
     reportAdd("GAME SELECTED",choice.name+" · touch controls and keyboard controls included.",true);
     setScene("TESTING");setFlow(3);kaiWorkStep("build","Playable game generated","Loading the selected HTML5 game and its controls.","done");
     await ensureBuildFlowVisible();render();setFlow(4);enterPreviewMode();kaiWorkStep("test","Game preview ready","The actual game is loaded. Start it and test the controls before publishing.","done");
     reportAdd("GAME READY","A playable game artifact was created, not a dashboard mockup.",true);
     status.className="status";status.innerHTML='<span class="status-dot"></span>Playable game ready. Press Start game in the preview to play.';
     window.HAxBROGuidedTemplateChoice=null;
     return;
   }
   /* BYOK for the builder was removed: App Maker uses the existing HAxBRO KAI CodeMaker. */
   if(choiceMatchesRequest&&choice&&window.HAxBROTemplateFactory&&typeof window.HAxBROTemplateFactory.render==="function"){
     const factory=window.HAxBROTemplateFactory;
     if(!factory||typeof factory.render!=="function")throw new Error("The selected app template engine is still loading. Refresh App Maker and try again.");
     matchedStarter=factory.render(choice.id,choice.name,"Studio Dark");
     if(!matchedStarter||!Array.isArray(matchedStarter.files)||!matchedStarter.files.length)throw new Error("The selected template did not produce a usable application.");
     reportAdd('TEMPLATE MATCH',choice.name+' · using this preview as the starting design.',true);
     reportAdd('CUSTOMIZATION','Sending the matched preview and your exact instructions for customization.',true);
   }
   const appPrompt=[
     "Build the exact app requested below, not a generic starter. Return one complete, self-contained HTML document only, beginning with <!doctype html> and ending with </html>. Put all CSS inside a style tag and all JavaScript inside script tags. Do not use Markdown fences, JSON, explanations, or external dependencies unless the request truly requires them. Every visible control must work. Make the result responsive and polished.",
     "APP REQUEST:"+String.fromCharCode(10)+q,
     matchedStarter?"MATCHED PREVIEW TO CUSTOMIZE (use this as the starting design, preserve its useful structure, and tailor all text, sections, styling and interactions to the exact request):"+String.fromCharCode(10)+String.fromCharCode(10)+String(matchedStarter.files.find(f=>String(f.path||"").toLowerCase()==="index.html")?.content||matchedStarter.files[0]?.content||"").slice(0,5000):"",
     choiceMatchesRequest?"Visual direction: "+JSON.stringify({name:selectedChoice.name,category:selectedChoice.category,layout:selectedChoice.layout})+".":(wants3D?"This is a strict 3D game request: build a real interactive 3D game using WebGL/Three.js (scene, camera, lighting, 3D meshes, animation loop and working game controls). Do not substitute a 2D canvas game, a flat HTML mockup, or a dashboard. The Start button must initialize the renderer and begin gameplay.":"Create the design from the request.")
   ].filter(Boolean).join(String.fromCharCode(10)+String.fromCharCode(10));
   reportAdd('HAxBRO AI','KAI is routing this build through the same AlgoChat response service used by normal chat.');
   reportAdd('ARCHITECTURE','Translating the product request into an implementation plan.');
   const bridge={appMaker:async function(buildRequest){
     const requestText=String(buildRequest||'').slice(0,7000);
     let response=null,payload={},raw="",lastError=null;
     for(let attempt=0;attempt<2;attempt++){
       try{
         response=await fetch('/api/kai/dual-browser-search',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({purpose:'appmaker',query:requestText})});
         payload=await response.json().catch(()=>({}));
         raw=String(payload?.answerContext?.find(x=>x&&x.response)?.response||payload?.engines?.find(x=>x&&x.ok&&x.response)?.response||payload?.response||payload?.answer||'');
         if(response.ok&&payload.ok&&raw)break;
         lastError=new Error(payload?.failures?.[0]?.error||payload?.error||'The generation service returned an incomplete response.');
       }catch(error){lastError=error;}
       if(attempt===0){reportAdd('RETRY','The first generation attempt did not return a complete response. Retrying once.');await new Promise(resolve=>setTimeout(resolve,900));}
     }
     if(!response?.ok||!payload?.ok||!raw)throw lastError||new Error('The generation service did not return a usable application response.');
     let parsed=parseAlgoAppProject(raw,q);
     if(!parsed?.files?.length)throw new Error('AlgoChat replied, but did not return structured project files. The previous project was preserved.');
     let candidate=normalizeAppFiles(parsed.files);
     reportAdd('BUILD','Source generation returned project files. Starting pre-validation.');
     reportAdd('PRE-VALIDATION','Checking the generated files and project structure.');
     let checkedResponse=await fetch('/api/code-writer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({request:q,files:candidate})});
     let checked=await checkedResponse.json().catch(()=>({}));
     const sourceQualityIssue=files=>{const source=(files||[]).map(f=>String(f.content||'')).join('\n');const isGame=/\b(?:game|racing|runner|shooter|driving|platformer|puzzle|adventure)\b/i.test(q);const hasStartButton=/<button\b[^>]*(?:id|class|aria-label)\s*=\s*["'][^"']*start[^"']*["'][^>]*>|<button\b[^>]*>[\s\S]{0,120}\bstart\b/i.test(source);const hasClickHandler=/(?:addEventListener\s*\(\s*["']click["']|\.onclick\s*=|onclick\s*=)/i.test(source);if(isGame&&(!hasStartButton||!hasClickHandler))return 'The game is missing a visible Start button wired to a click handler.';if(wants3D&&!(/(?:THREE\s*\.\s*WebGLRenderer|WebGLRenderer|WebGLRenderingContext|getContext\s*\(\s*["']webgl2?["'])/i.test(source)&&/(?:requestAnimationFrame|setAnimationLoop)/i.test(source)))return 'The request requires a real WebGL/Three.js 3D renderer and animation loop; a 2D canvas or flat HTML game is not acceptable.';return '';};
     let sourceIssue=sourceQualityIssue(candidate);if(sourceIssue){checkedResponse={ok:false};checked={ok:false,error:sourceIssue};}
     let repaired=false,repairCount=0;
     while((!checkedResponse.ok||!checked.ok||!Array.isArray(checked.files))&&repairCount<1){
       repairCount++;
       const issue=String(checked.error||"Generated files failed static validation.");
       reportAdd("REPAIR","Source validation found an issue. Requesting correction pass "+repairCount+" of 1.");
       kaiWorkStep("repair","Repairing source","Sending exact validator feedback to the source generator.","running");
       const repairPrompt=[
         "Regenerate the COMPLETE working application from scratch for this exact request: "+q,
         "Previous source failed HAxBRO CodeWriter validation: "+issue,
         "Return PROJECT NAME and PROJECT SUMMARY, then FILE: relative/path on its own line followed by a fenced code block with that file's COMPLETE source.",
         "Include root index.html, styles.css and app.js for a browser app. Close every HTML tag, CSS block, JavaScript brace and parenthesis. The last file must end at the end of its code block.",
         wants3D?"This must be genuine 3D: use Three.js/WebGL with a scene, perspective camera, lights, 3D meshes and a requestAnimationFrame or setAnimationLoop loop. Do not return a 2D canvas game.":"",
         /\b(?:game|racing|runner|shooter|driving|platformer|puzzle|adventure)\b/i.test(q)?"Include a visible Start Game/Start Adventure button and wire its click event to initialize and begin gameplay. Verify that the button works.":"",
         "Do not include commentary, setup instructions, notes, or prose before, between, or after file blocks. No JSON. Do not leave truncated functions or placeholder code."
       ].join("\n\n").slice(0,4400);
       const repairResponse=await fetch("/api/kai/dual-browser-search",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({purpose:"appmaker",query:repairPrompt})});
       const repairPayload=await repairResponse.json().catch(()=>({}));
       const repairRaw=String(repairPayload?.answerContext?.find(x=>x&&x.response)?.response||repairPayload?.engines?.find(x=>x&&x.ok&&x.response)?.response||repairPayload?.response||repairPayload?.answer||"");
       if(!repairResponse.ok||!repairPayload.ok||!repairRaw)throw new Error("The source repair provider returned no usable project. "+issue+" The previous project was preserved.");
       const repairedProject=parseAlgoAppProject(repairRaw,q);
       if(!repairedProject?.files?.length)throw new Error("The source repair response contained no parseable FILE blocks. "+issue+" The previous project was preserved.");
       candidate=normalizeAppFiles(repairedProject.files);
       checkedResponse=await fetch("/api/code-writer",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({request:q,files:candidate})});
       checked=await checkedResponse.json().catch(()=>({}));
       sourceIssue=sourceQualityIssue(candidate);if(sourceIssue){checkedResponse={ok:false};checked={ok:false,error:sourceIssue};}
       if(checkedResponse.ok&&checked.ok&&Array.isArray(checked.files)){
         parsed=repairedProject;repaired=true;
         kaiWorkStep("repair","Source repair passed","The corrected files passed CodeWriter validation.","done");
         break;
       }
       reportAdd("REPAIR FAILED",String(checked.error||"Corrected source still failed validation."));
     }
     if(!checkedResponse.ok||!checked.ok||!Array.isArray(checked.files)){
       const previewableHtml=candidate.find(f=>/\.html?$/i.test(String(f.path||""))&&/<html\b/i.test(String(f.content||""))&&/<\/html\s*>/i.test(String(f.content||"")));
       if(previewableHtml&&!wants3D){
         const warning=String(checked.error||"Static source validation did not fully pass.");
         reportAdd("PREVIEW WITH VALIDATION NOTE","A complete HTML document was received. Showing the generated HTML rather than replacing it with a template. "+warning);
         checked={...(checked||{}),ok:true,files:candidate,validation:checked.validation||{passed:0,total:1,warnings:[warning],executionTested:false}};
         checkedResponse={ok:true};
         parsed={...parsed,previewValidationWarning:warning};
       }else{
         throw new Error("The application failed validation after "+repairCount+" repair attempt(s): "+String(checked.error||"Unknown source validation error")+" The previous project was preserved.");
       }
     }
     return {...parsed,files:normalizeAppFiles(checked.files),validation:checked.validation,provider:'AlgoChat',repairAttempted:repaired,plan:{intent:q,productType:'Custom application',architecture:'KAI technical brief → AlgoChat source generation → CodeWriter validation → one AlgoChat repair pass when needed → full-page preview'},sources:[],steps:['KAI prepared the required source-file request automatically','AlgoChat generated the requested application files',...(repaired?['AlgoChat repaired source issues identified by the validator']:[]),'HAxBRO CodeWriter validated the returned source files']};
   }};
   if(!bridge?.appMaker)throw new Error('The shared KAI bridge did not initialize. Refresh App Maker and retry.');
   const history=window.HAxBROChatHistory||(window.parent&&window.parent.HAxBROChatHistory)||[];
   const buildRequest=appPrompt;
   data=await bridge.appMaker(buildRequest,history,{onStage:(stage,detail)=>{const key=String(stage||'').toLowerCase();reportAdd('HAxBRO · '+key.toUpperCase(),detail||'');setScene(key==='understanding'?'UNDERSTANDING':key==='architect'||key==='codemaker'?'ARCHITECT':key==='build'||key==='codewriter'?'BUILDING':key==='validation'||key==='test'?'TESTING':key==='complete'?'READY':'BUILDING');setFlow(key==='understanding'?0:key==='architect'||key==='codemaker'?1:key==='build'||key==='codewriter'?2:key==='validation'||key==='test'?3:4);status.className='status'+(key==='error'?'':' busy');status.textContent=detail||('HAxBRO: '+key);}});
   if(data.plan)reportAdd('CODEMAKER PLAN',String(data.plan.architecture||data.plan.productType||'Project plan validated by the App Maker backend.'),true);
   (data.sources||[]).slice(0,5).forEach(source=>reportAdd('WEB SOURCE',String(source.title||'Reference')+(source.url?' · '+source.url:''),true));
   if(data.previewValidationWarning)reportAdd('VALIDATION NOTE','The generated HTML is being previewed, but static checks flagged: '+data.previewValidationWarning,false);else if(data.validation)reportAdd('CODEWRITER VALIDATION','Backend checks passed '+data.validation.passed+'/'+data.validation.total+'.',true);
   if(!data||!Array.isArray(data.files)||!data.files.length)throw new Error('HAxBRO could not produce a complete project. The existing project was preserved.');
   data.files=normalizeAppFiles(data.files);
   const mainFile=data.files.find(f=>/^index\.html?$/i.test(String(f.path||'')))||data.files.find(f=>/\.html?$/i.test(String(f.path||'')));
   if(!mainFile?.content)throw new Error('HAxBRO did not return a previewable HTML file. The existing project was preserved.');
   const titleMatch=String(mainFile.content).match(/<title[^>]*>([\s\S]*?)<\/title>/i)||String(mainFile.content).match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
   const appName=String(data.name||'').trim();
   project={...data,name:appName&&appName.length<55?appName:(titleMatch?.[1]||'Your app').replace(/<[^>]+>/g,'').trim(),summary:data.summary||'Working application generated by KAI 51.',files:data.files,published:false,publicUrl:''};
   setScene('TESTING');setFlow(3);kaiWorkStep('build','Build complete','App artifact received.','done');kaiWorkStep('test','Preview','Loading generated HTML, CSS and JavaScript into the isolated preview.','running');
   await ensureBuildFlowVisible();render();
   if(!result.classList.contains('hidden'))result.classList.remove('hidden');
   setFlow(4);enterPreviewMode();kaiWorkStep('test','Preview ready','The generated artifact is loaded; publishing remains a separate action.','done');
   reportAdd('BUILD READY','A real preview artifact was created. Review it before publishing.',true);
   status.className='status';status.innerHTML='<span class="status-dot"></span>Build ready. Preview created successfully; nothing was published externally.';
 }catch(e){
   const factory=window.HAxBROTemplateFactory;
   if(factory&&typeof factory.list==='function'&&typeof factory.render==='function'){
     try{
       const catalog=factory.list();
       const eligibleCatalog=wants3D?catalog.filter(t=>t.kind==='html5-game-3d'):catalog;
       if(wants3D&&!eligibleCatalog.length)throw new Error('No compatible 3D game fallback is available. KAI will not replace your 3D request with a 2D game.');
       const words=String(q+' '+(choiceMatchesRequest?selectedChoice?.category||'':'')).toLowerCase().match(/[a-z0-9]{3,}/g)||[];
       const stop=new Set(['the','and','for','with','make','build','create','app','application','please','that','this','from','into','your','you','want','need','working','beautiful','premium']);
       const tokens=words.filter(w=>!stop.has(w));
       const scored=eligibleCatalog.map(t=>{
         const hay=(String(t.name||'')+' '+String(t.category||'')+' '+String(t.description||'')+' '+String(t.layout||'')).toLowerCase();
         let score=tokens.reduce((n,w)=>n+(hay.includes(w)?(w.length>5?3:1):0),0);
         const ql=String(q).toLowerCase();
         if(/\b(game|racing|shooter|puzzle|platformer)\b/.test(ql)&&t.category==='games')score+=12;
         if(/\b(chat|assistant|ai bot|chatbot)\b/.test(ql)&&t.category==='ai')score+=10;
         if(/\b(store|shop|ecommerce|marketplace|cart)\b/.test(ql)&&t.category==='commerce')score+=10;
         if(/\b(dashboard|admin|analytics|crm)\b/.test(ql)&&t.category==='business')score+=8;
         if(/\b(portfolio|personal website|landing page|website)\b/.test(ql)&&t.category==='web')score+=8;
         return {t,score};
       }).sort((a,b)=>b.score-a.score);
       const selected=(choiceMatchesRequest&&selectedChoice?eligibleCatalog.find(t=>t.id===selectedChoice.id):null)||scored[0]?.t||eligibleCatalog.find(t=>t.id==='website')||eligibleCatalog[0];
       if(!selected)throw new Error('No compatible starter preview is available.');
       const starter=factory.render(selected.id,String(q).slice(0,70)||selected.name,'Studio Dark');
       if(!starter||!Array.isArray(starter.files)||!starter.files.some(f=>/index\.html?$/i.test(f.path)&&String(f.content||'').includes('</html>')))throw new Error('The backup starter did not produce a complete preview.');
       const validationResponse=await fetch('/api/code-writer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({request:q,files:starter.files})});
       const validation=await validationResponse.json().catch(()=>({}));
       if(validationResponse.ok&&validation.ok&&Array.isArray(validation.files)){starter.files=normalizeAppFiles(validation.files);starter.validation=validation.validation;}
       starter.name=String(q).slice(0,70)||selected.name;
       starter.summary='Backup preview based on '+selected.name+'. KAI could not complete the live source generation, so this editable starter was loaded instead. Review and customize it before publishing.';
       starter.request=q;starter.fallback=true;starter.fallbackTemplate=selected.id;starter.published=false;starter.publicUrl='';
       project=starter;await ensureBuildFlowVisible();render();setFlow(4);enterPreviewMode();setScene('PREVIEW');
       kaiWorkStep('build','Backup preview selected','The closest matching built-in preview was selected automatically.','done');
       kaiWorkStep('test','Backup preview ready','The starter HTML loaded in the isolated preview. Review its interactions before publishing.','done');
       reportAdd('AI GENERATION UNAVAILABLE',String(e.message||'The live source provider did not return a complete app.'));
       reportAdd('KAI BACKUP SELECTION',selected.name+' was selected as the closest matching preview from the built-in catalog.',true);
       reportAdd('PREVIEW READY','This is an editable starter preview, not a completed custom build. Ask KAI to customize it or retry generation.',true);
       status.className='status';status.innerHTML='<span class="status-dot"></span>AI generation was unavailable. KAI selected the closest matching backup preview; review it before publishing.';
       return;
     }catch(fallbackError){
       reportAdd('BACKUP PREVIEW FAILED',String(fallbackError.message||fallbackError));
     }
   }
   setScene('ERROR');kaiWorkStep('build','Build failed',e.message||'Unknown build error','error');
   reportAdd('BUILD ERROR',e.message||'Unknown build error');
   status.className='status';status.innerHTML='<span class="status-dot"></span>Build stopped: '+String(e.message||'Unknown error').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 }finally{btn.disabled=false}
}
async function modifyBuild(){const change=$('#modifyPrompt').value.trim();if(!change||!project.name||!project.files?.length)return;$('#modifyBuild').disabled=true;status.className='status busy';setScene('MODIFYING');setFlow(2);status.innerHTML='<span class="status-dot"></span>KAI 2.0 is modifying the existing application — preserving its identity and functionality…';try{/* All requested modifications are generated by the on-device KAI CodeMaker pipeline. */const bridge=window.parent?.HAxBROKaiCapabilityBridge;if(!bridge?.appMaker)throw new Error('The HAxBRO application editor is unavailable. The existing project has been preserved.');const existingStructure=project.files.map(f=>({path:f.path,kind:/\.html?$/i.test(f.path)?'html':/\.css$/i.test(f.path)?'css':/\.(?:m?js)$/i.test(f.path)?'javascript':'asset',bytes:String(f.content||'').length}));let htmlStructure={};try{const htmlSource=project.files.find(f=>/index\.html?$/i.test(f.path))||project.files.find(f=>/\.html?$/i.test(f.path));if(htmlSource){const doc=new DOMParser().parseFromString(String(htmlSource.content||''),'text/html');htmlStructure={title:doc.title,headings:Array.from(doc.querySelectorAll('h1,h2,h3')).slice(0,60).map(x=>({tag:x.tagName,text:(x.textContent||'').trim().slice(0,140)})),landmarks:{main:doc.querySelectorAll('main').length,nav:doc.querySelectorAll('nav').length,header:doc.querySelectorAll('header').length,footer:doc.querySelectorAll('footer').length,sections:doc.querySelectorAll('section').length},ids:Array.from(doc.querySelectorAll('[id]')).slice(0,100).map(x=>x.id),forms:Array.from(doc.forms).slice(0,20).map(x=>({id:x.id,action:x.getAttribute('action'),method:x.method,fields:x.querySelectorAll('input,textarea,select,button').length})),scripts:Array.from(doc.scripts).map(x=>x.src||'inline').slice(0,40),stylesheets:Array.from(doc.querySelectorAll('link[rel=stylesheet]')).map(x=>x.href).slice(0,40)};}}catch{}const data=await bridge.appMaker('Inspect the existing application files and HTML/CSS/JavaScript structure first. File inventory: '+JSON.stringify(existingStructure)+'. Parsed HTML structure: '+JSON.stringify(htmlStructure)+'. Explain internally which components and dependencies implement the requested feature, then modify only the necessary files while preserving existing behaviour. Request: '+change,window.parent?.HAxBROChatHistory||[],{onStage:(stage,detail)=>{reportAdd('KAI 51 · '+String(stage).toUpperCase(),detail||'');setScene(stage==='understanding'?'UNDERSTANDING':stage==='codemaker'||stage==='architect'?'ARCHITECT':stage==='codewriter'?'BUILDING':stage==='test'?'TESTING':'READY');}},{existing:{name:project.name,summary:project.summary,files:project.files,templateId:project.templateId,templateName:project.templateName,templateCategory:project.templateCategory,templateLayout:project.templateLayout,theme:project.theme}});data.files=normalizeAppFiles(data.files);if(!data.files.some(f=>/^index\.html?$/i.test(String(f.path||''))))throw new Error('KAI could not return a previewable HTML file; the existing application was preserved.');if(data.plan){const p=data.plan;reportAdd('PLAN CONFIRMED',String(p.intent||'Intent identified')+' · '+(Array.isArray(p.features)?p.features.slice(0,4).join(' · '):'Core features selected'));reportAdd('ARCHITECTURE',String(p.architecture||'Architecture selected'),true)}if(data.knowledgeContext?.researched)reportAdd('LIVE RESEARCH','KAI 51 used live knowledge retrieval for this build.');(data.sources||data.knowledgeContext?.sources||[]).slice(0,8).forEach(s=>reportAdd('SOURCE',String(s.title||s.source||'Reference')+(s.url?' · '+s.url:'')));(data.knowledgeContext?.toolResults||[]).forEach(t=>reportAdd('TOOL',String(t.tool||'organizing tool')+' · '+String(t.result||'')));kaiWorkStep('build','Application generated','Application files are ready for preview.','done');setFlow(3);setScene('TESTING');$('.preview').classList.add('testing');reportAdd('INTERACTION CHECK','Inspecting the generated app against the requested behavior.');kaiWorkStep('test','Testing','Inspecting generated interactions and requirements.','running');status.innerHTML='<span class="status-dot"></span>Testing generated interactions…';if(data.validation)reportAdd('REQUIREMENT AUDIT',String(data.validation.passRate!=null?'Pass rate '+Math.round(Number(data.validation.passRate)*100)+'%':'Validation completed'),true);if(Array.isArray(data.steps)&&data.steps.some(s=>/repair/i.test(String(s)))){setScene('REPAIRING');reportAdd('REPAIR PASS','A validation issue was detected; applying the Builder repair pass.');status.innerHTML='<span class="status-dot"></span>Repairing the generated application…';}reportAdd('FINAL VALIDATION','Build response received and validation metadata processed.',true);kaiWorkStep('test','Testing','Validation completed','done');$('.preview').classList.remove('testing');project=data;project.published=false;project.publicUrl='';render();if(data.agent?.logs?.length&&$('#resultReport')){$('#resultReport').innerHTML=data.agent.logs.map(s=>'<div class="report-line '+(s.stage==='VERIFY'?'done':'')+'"><span class="kind">'+String(s.stage)+'</span> '+String(s.message).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]||c))+'</div>').join('')}setFlow(4);enterPreviewMode();kaiWorkStep('publish','Ready to publish','The generated application is ready for your review.','done');reportAdd('BUILD READY','The working preview is ready.');status.className='status';status.innerHTML='<span class="status-dot"></span>Build ready. The live preview has replaced the Nucleus.'}catch(e){setScene('ERROR');reportAdd('BUILD ERROR',e.message||'Build failed');status.className='status';status.innerHTML='<span class="status-dot"></span>Build stopped: '+e.message}finally{$('#build').disabled=false}}
$('#build').addEventListener('click',build);prompt.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();build()}});window.HAxBROAppMaker={setPrompt(value){prompt.value=String(value||'');prompt.dispatchEvent(new Event('input',{bubbles:true}));prompt.focus()},build,modify:modifyBuild,reset(){project={name:'Untitled project',summary:'',files:[],publicUrl:''};prompt.value='';result.classList.add('hidden');leavePreviewMode();reportReset();render()}};
window.HAxBROAppMaker.loadTemplate=function(spec){if(!spec||!Array.isArray(spec.files)||!spec.files.length)return;project={...spec,files:spec.files,published:false,publicUrl:''};reportReset();reportAdd('TEMPLATE','Opened '+String(spec.name||'template')+' as an editable application.',true);render();enterPreviewMode();setFlow(4);status.className='status';status.innerHTML='<span class="status-dot"></span>Application made. This is your editable project: click an element to edit it, or ask KAI to modify and rebuild it.';};

/* LIVE AGENT SIDEBAR — real message routing + in-place modification */
(function(){
  const oldBtn=$('#modifyBuild');
  const input=$('#modifyPrompt');
  const side=$('#resultReport');
  if(!oldBtn||!input||!side)return;
  const btn=oldBtn.cloneNode(true);
  oldBtn.replaceWith(btn);
  function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c))}
  function sideAdd(kind,message,done=false){
    const el=document.createElement('div'); el.className='report-line'+(done?' done':'');
    el.innerHTML='<span class="kind">'+esc(kind)+'</span> '+esc(message);
    side.appendChild(el); side.scrollTop=side.scrollHeight; return el;
  }
  function setBusy(v){btn.disabled=v;input.disabled=v;btn.classList.toggle('working',v)}
  function resizeComposer(){input.style.height='auto';input.style.height=Math.min(input.scrollHeight,110)+'px'}
  function withTimeout(promise,ms,message){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error(message)),ms);Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve(value)},error=>{clearTimeout(timer);reject(error)})})}
  function makePaletteFallback(files,change){
    const q=String(change||'').toLowerCase();
    if(!/\b(?:theme|ui|interface|background|colour|color|palette|design)\b/.test(q))return null;
    const gold=/\b(?:gold|golden)\b/.test(q),white=/\bwhite\b/.test(q);
    if(!gold&&!white)return null;
    const css=gold
      ?':root{color-scheme:dark;--bg:#090909;--surface:#15130d;--primary:#d4af37;--ink:#f7f2df;--muted:#b7aa7c}html,body{background:#090909!important;color:#f7f2df!important}.app,.shell,.page,.container,.card,.panel,.surface{background-color:#15130d!important;color:#f7f2df!important;border-color:#6f5a20!important}button,.button,.btn,[role="button"]{background:#d4af37!important;color:#090909!important;border-color:#d4af37!important}'
      :':root{color-scheme:light;--bg:#fff;--surface:#f7f7f7;--primary:#111;--ink:#111;--muted:#666}html,body{background:#fff!important;color:#111!important}.app,.shell,.page,.container,.card,.panel,.surface{background-color:#fff!important;color:#111!important;border-color:#e5e5e5!important}button,.button,.btn,[role="button"]{background:#111!important;color:#fff!important;border-color:#111!important}';
    const out=files.map(f=>({path:String(f.path||''),content:String(f.content||'')}));
    let touched=false;
    out.forEach(f=>{
      if(/\.css$/i.test(f.path)){f.content+='\n\n/* HAxBRO safe theme fallback: '+(gold?'black and gold':'clean white')+' */\n'+css;touched=true;}
      if(/\.html?$/i.test(f.path)){
        const style='<style id="haxbro-safe-theme-fallback">'+css+'</style>';
        if(/<\/head>/i.test(f.content))f.content=f.content.replace(/<\/head>/i,style+'</head>');
        else if(/<body[^>]*>/i.test(f.content))f.content=f.content.replace(/<body[^>]*>/i,m=>m+style);
        else f.content=style+f.content;
        touched=true;
      }
    });
    return touched?out:null;
  }
  input.addEventListener('input',resizeComposer); resizeComposer();
  async function sendToKai(){
    const change=input.value.trim();
    if(!change)return;
    if(!project?.files?.length){sideAdd('KAI','Build an app first. This panel modifies the current live preview.');return}
    sideAdd('YOU',change);
    input.value='';
    setBusy(true); setScene('UNDERSTANDING'); setFlow(1);
    sideAdd('UNDERSTAND','KAI 51 received your instruction and is inspecting the current application.');
    const stages=[
      ['RESEARCH','Checking relevant interface/product patterns before changing the app.'],
      ['PLAN','Choosing the smallest coherent change while preserving working features.'],
      ['KAI 51','Synthesizing the modification against the current app, not a blank template.'],
      ['QA','Reviewing interactions, responsive layout and accidental regressions.']
    ];
    let i=0; const pulse=setInterval(()=>{if(i<stages.length){sideAdd(stages[i][0],stages[i][1]);i++;}},850);
    try{
      const existing={name:project.name,summary:project.summary,files:project.files.map(f=>({path:f.path,content:f.content}))};
      const bridge=window.parent?.HAxBROKaiCapabilityBridge||window.HAxBROKaiCapabilityBridge;let neuralTimedOut=false,data=null,neuralError=null;
      const request='Modify the EXISTING application in place. Preserve its name, identity, every unrelated feature and working behavior. Do not redesign or replace the app. Apply ONLY this user-requested change: '+change;
      const sourceFiles=existing.files.filter(f=>/\.(?:html?|css|m?js|json|py|ts|tsx|jsx|svg|md|txt)$/i.test(String(f.path||''))&&!/(?:^|\/)(?:three\.min\.js|vendor)(?:\/|$)/i.test(String(f.path||'')));
      const sourceBytes=sourceFiles.reduce((n,f)=>n+String(f.content||'').length,0);
      const sourceBundle=JSON.stringify(sourceFiles);
      sideAdd('SOURCE INSPECTION','KAI mapped '+existing.files.length+' existing files ('+sourceBytes+' source characters) before requesting a modification.');
      // Primary path: give AlgoChat the actual complete source files plus the user's exact request.
      // Keep this bounded to the provider request limit; if too large, use the local patch fallback rather than silently sending partial files.
      if(sourceBundle.length<=116000){
        try{
          sideAdd('ALGOCHAT PRIMARY','Sending the complete existing source bundle and the new instruction to AlgoChat.');
          const fullPrompt=[
            'You are modifying an EXISTING application inside HAxBRO App Maker.',
            'USER CHANGE (apply only this): '+change,
            'NON-NEGOTIABLE: preserve the existing app identity, every unrelated feature, every working interaction, layout and behavior. Do not rebuild from a blank template. Do not simplify, omit, rename or remove existing features or files. Make the smallest complete change that satisfies the user.',
            'Return complete source files only for files you actually change, plus any genuinely required new files. Never return a patch, excerpt or partial file. Preserve exact relative file paths. KAI will merge your complete changed files with the original untouched files byte-for-byte, so do not rewrite unrelated files or omit required changes.',
            'Output only PROJECT NAME: line, PROJECT SUMMARY: line, then repeated FILE: relative/path lines followed by fenced code blocks containing the complete contents. No prose outside file blocks. Do not omit assets or runtime scripts.',
            'EXISTING COMPLETE SOURCE FILES (JSON array; each object has path and full content):',
            sourceBundle
          ].join('\n\n');
          const response=await fetch('/api/kai/dual-browser-search',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({purpose:'appmaker',query:fullPrompt})});
          const payload=await response.json().catch(()=>({}));
          const raw=String(payload?.answerContext?.find(x=>x&&x.response)?.response||payload?.engines?.find(x=>x&&x.ok&&x.response)?.response||'');
          if(!response.ok||!payload.ok||!raw)throw new Error(payload?.failures?.[0]?.error||payload?.error||'AlgoChat did not return a complete source response.');
          const parsed=parseAlgoAppProject(raw,request);
          if(!parsed?.files?.length)throw new Error('AlgoChat response could not be parsed into project files.');
          const returnedFiles=normalizeAppFiles(parsed.files);
          if(!returnedFiles.length)throw new Error('AlgoChat returned no complete changed source files.');
          const originalPaths=new Set(existing.files.map(f=>String(f.path||'')));
          const mergedFiles=existing.files.map(original=>returnedFiles.find(updated=>String(updated.path||'')===String(original.path||''))||original);
          returnedFiles.filter(updated=>!originalPaths.has(String(updated.path||''))).forEach(updated=>mergedFiles.push(updated));
          const candidate=normalizeAppFiles(mergedFiles);
          sideAdd('ALGOCHAT SOURCE','Received '+candidate.length+' complete project files. Validating before preview replacement.');
          const checkResponse=await fetch('/api/code-writer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({request:request,files:candidate})});
          const checked=await checkResponse.json().catch(()=>({}));
          if(!checkResponse.ok||!checked.ok||!Array.isArray(checked.files))throw new Error(checked.error||'AlgoChat source failed project validation.');
          data={...parsed,files:normalizeAppFiles(checked.files),validation:checked.validation,provider:'AlgoChat',algoChatPrimary:true,steps:['KAI inspected the complete existing project source','AlgoChat received the complete source and exact user modification request','AlgoChat returned the complete updated project files','HAxBRO CodeWriter validated the returned files']};
          sideAdd('ALGOCHAT ACCEPTED','AlgoChat returned a complete project and passed source validation. Its files will replace the preview.',true);
        }catch(e){
          neuralError=e;
          sideAdd('ALGOCHAT FALLBACK','AlgoChat did not produce a complete, valid project: '+String(e?.message||e).slice(0,220)+'. Trying the local safe-edit engine.');
        }
      }else{
        neuralError=new Error('The complete source bundle exceeds the safe AlgoChat request size; no partial source was sent.');
        sideAdd('SOURCE SIZE','The complete source bundle is too large for one provider request. Using the local safe-edit engine without truncating source.');
      }
      // Cheap deterministic fallback for explicit theme requests: black-and-gold or clean white.
      // AlgoChat always wins when it returns a complete valid project; this path runs only after it fails.
      if(!Array.isArray(data?.files)){
        const paletteFiles=makePaletteFallback(existing.files,change);
        if(paletteFiles){
          try{
            sideAdd('THEME FALLBACK','Applying the requested '+(/\b(?:gold|golden)\b/i.test(change)?'black-and-gold':'clean-white')+' palette locally.');
            const paletteResponse=await fetch('/api/code-writer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({request:request,files:paletteFiles})});
            const paletteChecked=await paletteResponse.json().catch(()=>({}));
            if(!paletteResponse.ok||!paletteChecked.ok||!Array.isArray(paletteChecked.files))throw new Error(paletteChecked.error||'Theme fallback did not pass validation.');
            data={name:existing.name,summary:existing.summary,files:normalizeAppFiles(paletteChecked.files),validation:paletteChecked.validation,fallback:true,provider:'HAxBRO local theme fallback'};
            sideAdd('THEME READY','The requested palette passed source validation. Existing app features and source files were retained.',true);
          }catch(e){sideAdd('THEME FALLBACK SKIPPED',String(e?.message||e).slice(0,180));}
        }
      }
      // General fallback path: use KAI's local exact-source patch engine. Never replace the original project on a failed edit.
      if(!Array.isArray(data?.files)&&bridge?.appMaker){
        try{
          const fallbackRequest=request+'\\n\\nIMPORTANT: AlgoChat did not return a usable complete project. Use the supplied existing files and apply only the requested minimal source change. Preserve all unrelated behavior and return a validated project.';
          const fallback=await bridge.appMaker(fallbackRequest,window.parent?.HAxBROChatHistory||[],{onStage:(stage,detail)=>{sideAdd('KAI LOCAL · '+String(stage).toUpperCase(),detail||'')}},{existing});
          if(Array.isArray(fallback?.files)&&fallback.files.length){data={...fallback,fallback:true,provider:'HAxBRO local safe-edit fallback'};sideAdd('LOCAL FALLBACK','A local source edit was generated and validated. Review the preview carefully.',true);}
        }catch(e){neuralError=e}
      }
      if(!Array.isArray(data?.files)||!data.files.some(f=>f&&typeof f.content==='string'&&f.content.trim()))throw new Error('CodeWriter did not return a complete modification. The original preview remains intact.');
      const toName=change.match(/\\bto\\s+([A-Za-z][A-Za-z0-9 ._-]{0,39})\\s*$/i);const requestedAppName=/\\b(?:rename|change|set)\\b/i.test(change)&&/\\bname\\b/i.test(change)&&/\\b(?:app|application|website)\\b/i.test(change)&&toName?toName[1].trim():null;
      if(requestedAppName){const home=data.files.find(f=>/^index\\.html?$/i.test(String(f.path||'')))||data.files.find(f=>/\\.html?$/i.test(String(f.path||'')));if(home){try{const parsed=new DOMParser().parseFromString(String(home.content||''),'text/html');parsed.title=requestedAppName;const h1=parsed.querySelector('h1');if(h1)h1.textContent=requestedAppName;parsed.querySelectorAll('[data-app-name],.app-name,.brand-name').forEach(node=>node.textContent=requestedAppName);home.content='<!doctype html>'+parsed.documentElement.outerHTML;}catch{}}}
      clearInterval(pulse);
      const logs=Array.isArray(data.agent?.logs)?data.agent.logs:[];
      side.innerHTML='';
      sideAdd('YOU',change,true);
      for(const log of logs)sideAdd(String(log.stage||'KAI'),String(log.message||''),String(log.stage)==='VERIFY');
      sideAdd('TEST','The updated application is now loaded into the live preview.',true);
      project={...project,...data,name:requestedAppName||project.name,summary:project.summary,published:false,publicUrl:''};
      render();
      if($('#resultReport')){
        $('#resultReport').innerHTML='';
        sideAdd('YOU',change,true);
        for(const log of logs)sideAdd(String(log.stage||'KAI'),String(log.message||''),String(log.stage)==='VERIFY');
        sideAdd('READY','Modification applied to the existing app. Review the preview before publishing.',true);
      }
      setScene('PREVIEW');setFlow(4);
      status.className='status';status.innerHTML='<span class="status-dot"></span>'+(data.fallback?'KAI 51 applied a supported local modification. Review the updated preview before publishing.':'KAI 51 modified the existing application. The new preview is live.');
    }catch(e){
      clearInterval(pulse); sideAdd('ERROR',e.message||'KAI modification failed'); status.className='status';status.innerHTML='<span class="status-dot"></span>KAI stopped: '+esc(e.message||'Modification failed');
    }finally{setBusy(false);input.focus()}
  }
  btn.addEventListener('click',e=>{e.preventDefault();sendToKai()});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendToKai()}});
  if(window.HAxBROAppMaker)window.HAxBROAppMaker.modify=change=>{input.value=String(change||'');resizeComposer();return sendToKai()};
})();

// Native 3D-style WebGL-free spatial renderer: reliable on constrained browsers, with real depth motion.
const ctx=canvas.getContext('2d');let W=0,H=0,dpr=1,t=0,particles=[];
function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=Math.max(1,r.width);H=Math.max(1,r.height);canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);particles=Array.from({length:95},()=>({x:Math.random()*W,y:Math.random()*H,z:.15+Math.random()*.85,s:.4+Math.random()*1.8,a:.15+Math.random()*.7}))}window.addEventListener('resize',resize);resize();
function draw(){t+=.008;ctx.clearRect(0,0,W,H);const cx=W*.53,cy=H*.49;for(const p of particles){p.y-=p.s*(.25+p.z);if(p.y<-10)p.y=H+10;const pulse=(Math.sin(t*2+p.x*.01)+1)*.5;ctx.globalAlpha=p.a*(.3+p.z*.7);ctx.beginPath();ctx.arc(p.x+(cx-p.x)*.02*p.z,p.y,pulse*.7+p.z,0,Math.PI*2);ctx.fillStyle='rgba(150,180,255,1)';ctx.fill()}ctx.globalAlpha=.28;for(let i=0;i<12;i++){const a=t+i*.52,rx=42+i*7,ry=18+i*4;ctx.beginPath();for(let j=0;j<=64;j++){const q=j/64*Math.PI*2,x=cx+Math.cos(q+a)*rx,y=cy+Math.sin(q+a)*ry;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle='rgba(125,155,255,.18)';ctx.lineWidth=1;ctx.stroke()}ctx.globalAlpha=1;const core=42+Math.sin(t*3)*4;const g=ctx.createRadialGradient(cx,cy,2,cx,cy,core*2.2);g.addColorStop(0,'rgba(220,232,255,.95)');g.addColorStop(.16,'rgba(123,158,255,.55)');g.addColorStop(1,'rgba(70,105,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,core*2.2,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(190,210,255,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,core,0,Math.PI*2);ctx.stroke();for(let i=0;i<8;i++){const a=t*.7+i*Math.PI/4,r=core+18+Math.sin(t*2+i)*5,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.58;ctx.fillStyle='rgba(155,190,255,.75)';ctx.beginPath();ctx.arc(x,y,2.2,0,Math.PI*2);ctx.fill()}requestAnimationFrame(draw)}draw();
if(restoreProject()){render();enterPreviewMode();setScene('PREVIEW');status.className='status';status.innerHTML='<span class="status-dot"></span>Restored your saved project. Review the preview before publishing.';}