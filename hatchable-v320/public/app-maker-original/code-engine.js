(function(){
"use strict";
const clean=(v,n=12000)=>String(v==null?"":v).replace(/\u0000/g,"").slice(0,n).trim();
function emit(h,s,d){try{h?.onStage?.(s,d)}catch{}}
function extractJson(raw){
 const s=String(raw||"").trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
 const a=s.indexOf("{"),b=s.lastIndexOf("}");
 if(a<0||b<=a)throw new Error("KAI did not return a valid edit patch. The original app was preserved.");
 return JSON.parse(s.slice(a,b+1));
}
async function modifyExisting(request,history,hooks,options){
 const existing=options.existing,all=Array.isArray(existing?.files)?existing.files.map(f=>({path:String(f.path||""),content:String(f.content||"")})):[];
 const entry=all.find(f=>/index\.html?$/i.test(f.path));
 if(entry){
  const runtimes=[
   {path:"three.min.js",url:"/vendor/three.min.js?v=1",pattern:/src=(["'])[^"']*vendor\/three\.min\.js(?:\?[^"']*)?\1/i},
   {path:"character-games-3d.js",url:"/app-maker-original/character-games-3d.js?v=4",pattern:/src=(["'])[^"']*character-games-3d\.js(?:\?[^"']*)?\1/i},
   {path:"html5-games-3d.js",url:"/app-maker-original/html5-games-3d.js",pattern:/src=(["'])[^"']*html5-games-3d\.js(?:\?[^"']*)?\1/i},
   {path:"html5-games.js",url:"/app-maker-original/html5-games.js",pattern:/src=(["'])[^"']*html5-games\.js(?:\?[^"']*)?\1/i}
  ];
  for(const runtime of runtimes){
   if(!entry.content.includes(runtime.path)||all.some(f=>f.path===runtime.path))continue;
   const response=await fetch(runtime.url);
   if(!response.ok)throw new Error("The existing game runtime could not be added to this editable project: "+runtime.path);
   const source=await response.text();
   if(source.length<500)throw new Error("The existing game runtime source was incomplete: "+runtime.path);
   all.push({path:runtime.path,content:source});
   entry.content=entry.content.replace(runtime.pattern,'src="./'+runtime.path+'"');
  }
 }
 if(!all.length)throw new Error("No existing project files were supplied; nothing was changed.");
 const candidates=all.filter(f=>f&&typeof f.content==="string"&&/\.(?:html?|css|js|mjs|json)$/i.test(String(f.path||""))&&!/^(?:three\.min\.js|vendor\/)/i.test(String(f.path||"")));
 if(!candidates.length)throw new Error("This project has no editable HTML, CSS, JavaScript or JSON source files.");
 const rawRequest=String(request||"");const q=(rawRequest.split(/Apply ONLY this requested modification:/i).pop()||rawRequest).toLowerCase();
 const ranked=[...candidates].sort((a,b)=>{
  const score=f=>{const p=String(f.path||"").toLowerCase();let n=0;
   if(/style|css|theme|color|font|spacing|layout|responsive/.test(q)&&/\.css$/i.test(p))n+=8;
   if(/button|click|interaction|logic|function|game|movement|jump|action|score|behavior/.test(q)&&/\.js$/i.test(p))n+=8;
   if(/page|text|heading|section|image|html|design|layout/.test(q)&&/\.html?$/i.test(p))n+=8;
   if(/index\.html$/i.test(p))n+=3;
   if(/app\.(?:js|mjs)$/i.test(p))n+=2;
   return n;};
  return score(b)-score(a);
 });
 function sourceExcerpt(source,request,path){
  if(source.length<=9500)return source;
  const q=String(request||"").toLowerCase(),p=String(path||"").toLowerCase(),anchors=[];
  const add=(label,needle)=>{const at=source.indexOf(needle);if(at>=0)anchors.push({label,at});};
  if(/game|jump|action|attack|shoot|movement|move|control|touch|button|score|enemy|collision/.test(q)||/game/.test(p)){
   if(/jump/.test(q)){add("jump function","function jump");add("jump handler","keys.jump");}
   if(/action|attack|shoot/.test(q)){add("action function","function action");add("attack handler","function shoot");}
   if(/control|touch|button|keyboard/.test(q)){add("touch controls",'root.querySelectorAll("[data-drive]")');add("keyboard controls",'window.addEventListener("keydown"');}
   if(/move|movement|speed|runner|collision/.test(q)){add("movement loop","function loop");add("movement speed","const move=");}
   if(!anchors.length){add("action function","function action");add("jump function","function jump");add("game loop","function loop");}
  }
  if(/style|color|font|spacing|layout|responsive|theme/.test(q)&&/\.css$/i.test(p)){add("root styles",":root");add("body styles","body");add("main layout",".app");}
  if(/\.html?$/i.test(p)){add("document head","<head");add("main heading","<h1");add("main content","<main");}
  const words=q.split(/[^a-z0-9_-]+/).filter(x=>x.length>3).slice(0,8);
  for(const word of words){if(anchors.length>=9)break;add("request term "+word,word);}
  const chunks=[];
  for(const a of anchors){
   const from=Math.max(0,a.at-850),to=Math.min(source.length,a.at+1250);
   if(chunks.some(c=>from<=c.to&&to>=c.from))continue;
   chunks.push({from,to,label:a.label,text:source.slice(from,to)});
   if(chunks.reduce((n,c)=>n+c.text.length,0)>8200)break;
  }
  if(!chunks.length)return "";
  return chunks.map(c=>"/* EXACT SOURCE EXCERPT: "+c.label+" · chars "+c.from+"-"+c.to+" */\n"+c.text).join("\n\n");
 }
 const selected=[];let budget=0;
 for(const f of ranked){
  const content=String(f.content||"");
  const excerpt=sourceExcerpt(content,q,f.path);
  if(!excerpt||excerpt.length>9500)continue;
  if(budget+excerpt.length>12500)continue;
  selected.push({path:String(f.path),content:excerpt});budget+=excerpt.length;
  if(selected.length>=4)break;
 }
 if(!selected.length)throw new Error("The relevant source files are too large for a safe in-place edit. The original app was preserved.");
 const boot=window.parent?.HAxBROKai51Bootstrap||window.HAxBROKai51Bootstrap;
 if(!boot?.prepare)throw new Error("KAI 51 is not available in this App Maker session. The original app was preserved.");
 emit(hooks,"understanding","KAI is inspecting the existing application files and identifying the smallest safe change.");
 const engine=await boot.prepare({signal:options.signal});
 if(!engine?.generate)throw new Error("KAI 51's local generation interface is unavailable. The original app was preserved.");
 const recent=(Array.isArray(history)?history:[]).slice(-4).map(x=>String(x?.text||x?.content||"").slice(0,350)).join("\n");
 const prompt=[
  "You are KAI, the in-place application editor inside HAxBRO App Maker.",
  "Modify the EXISTING project. Do not create a replacement app, generic template, explanation, or a new project.",
  "Return ONLY valid JSON with this exact schema: {\"summary\":\"short description\",\"changes\":[{\"path\":\"existing/path\",\"find\":\"exact unique source text\",\"replace\":\"replacement source text\"}]}",
  "Make the smallest coherent source edits that fully implement the user's requested change. Preserve unrelated behavior, existing features, branding, layout and working code.",
  "Every find string must be copied exactly from the supplied file and must occur exactly once. Do not use an empty find. Do not invent paths. Do not include markdown fences.",
  "If the requested change cannot safely be implemented from the supplied files, return {\"summary\":\"Cannot safely apply this change\",\"changes\":[]}.",
  recent?"RECENT CONVERSATION:\n"+recent:"",
  "USER'S MODIFICATION:\n"+request,
  "EXISTING PROJECT FILES:\n"+JSON.stringify(selected)
 ].filter(Boolean).join("\n\n");
 emit(hooks,"codewriter","KAI 51 is preparing exact, reversible source patches for the existing app.");
 const generated=await engine.generate(prompt,[],{signal:options.signal,maxTokens:1400,timeoutMs:120000,temperature:0.1,topP:0.75});
 const parsed=extractJson(generated?.response||generated?.text||generated||"");
 const changes=Array.isArray(parsed.changes)?parsed.changes:[];
 if(!changes.length)throw new Error(String(parsed.summary||"KAI could not produce a safe source edit. The original app was preserved."));
 const updated=all.map(f=>({path:String(f.path),content:String(f.content||"")}));
 const changedPaths=new Set();
 for(const change of changes){
  const path=String(change?.path||"");
  if(!path||path.startsWith("/")||path.split("/").includes("..")||changedPaths.has(path))throw new Error("KAI returned an unsafe or duplicate project path. The original app was preserved.");
  const file=updated.find(f=>f.path===path);
  if(!file)throw new Error("KAI tried to edit a file that is not part of this project: "+path);
  const find=String(change.find||""),replace=String(change.replace??"");
  if(find.length<12||find.length>5000)throw new Error("KAI returned an invalid source match for "+path+".");
  const first=file.content.indexOf(find);
  if(first<0||file.content.indexOf(find,first+find.length)>=0)throw new Error("KAI's source match was not unique in "+path+". The original app was preserved.");
  file.content=file.content.slice(0,first)+replace+file.content.slice(first+find.length);
  if(!file.content.trim())throw new Error("KAI attempted to empty "+path+".");
  changedPaths.add(path);
 }
 emit(hooks,"validation","Validating the edited project files before replacing the preview.");
 const checked=await validate(request,updated);
 const validation=checked.validation||{};
 if(validation.checks?.some(x=>x.ok===false))throw new Error("The edited project failed static validation. The original app was preserved.");
 emit(hooks,"complete","Applied "+changes.length+" source patch(es) across "+changedPaths.size+" file(s). Static validation passed.");
 return {
  ok:true,name:existing.name||"Updated application",summary:String(parsed.summary||"Updated the existing application in place."),
  files:checked.files,validation,backendValidation:{engine:checked.engine,generatedBy:checked.generatedBy,manifest:checked.manifest,totalBytes:checked.totalBytes},
  plan:{intent:String(parsed.summary||request),architecture:"Existing project inspection → KAI 51 local edit patches → static validation",features:[...changedPaths]},
  agent:{name:"HAxBRO KAI App Editor",provider:"KAI 51 local",model:boot.state?.()?.model||"KAI 51",local:true,externalModel:false},
  steps:["Inspected the supplied existing project files","Applied targeted source edits without replacing the project","Validated the updated files"],
  previewAvailable:checked.files.some(f=>/\.html?$/i.test(f.path)),fallback:false,modifiedInPlace:true
 };
}
async function validate(request,files){
 const response=await fetch("/api/code-writer",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({request,files})});
 const result=await response.json().catch(()=>({}));
 if(!response.ok||!result.ok||!Array.isArray(result.files))throw new Error(result.error||"The generated files failed CodeWriter validation.");
 return result;
}
async function build(request,history,hooks,options){
 hooks=hooks||{};options=options||{};
 const q=clean(request,10000);
 if(!q)throw new Error("Describe what you want to build.");
 if(options.existing?.files?.length)return await modifyExisting(q,history,hooks,options);
 const understanding=window.HAxBROUnderstanding;
 const local=window.HAxBROCodeWriterLocal;
 if(!understanding?.parse||!local?.generate)throw new Error("The independent HAxBRO Code Writer modules are not loaded. Refresh App Maker; no external model will be started.");
 emit(hooks,"understanding","HAxBRO Understanding Engine is parsing the request locally without a model runtime.");
 const blueprint=understanding.parse(q,{language:"html"});
 emit(hooks,"architect",understanding.explain(blueprint));
 if(!blueprint.generationSupported)throw new Error((blueprint.unsupportedOrUnverified||[]).join(" ")||"This request is outside the currently implemented independent generator capabilities. No placeholder project was created.");
 emit(hooks,"build","Independent HAxBRO Code Writer is generating the supported project files.");
 const artifact=local.generate({request:q,language:blueprint.language||"html",blueprint,name:(q.match(/\b(?:called|named)\s+([A-Z0-9][A-Z0-9 _-]{1,48})/i)||[])[1]||undefined});
 if(!artifact||!Array.isArray(artifact.files)||!artifact.files.length)throw new Error("The independent generator returned no files. The build was not marked ready.");
 emit(hooks,"validation","Checking paths, file contents, syntax and project structure.");
 const checked=await validate(q,artifact.files);
 const files=checked.files;
 const html=files.find(f=>/\.html?$/i.test(f.path));
 const validation=checked.validation||{};
 const result={
  ok:true,name:artifact.name||"HAxBRO Project",summary:artifact.kind||blueprint.intent,
  files,validation,backendValidation:{engine:checked.engine,generatedBy:checked.generatedBy,manifest:checked.manifest,totalBytes:checked.totalBytes},
  plan:{intent:blueprint.intent,productType:blueprint.projectType,architecture:"HAxBRO Understanding Engine → independent local Code Writer → static validation",features:blueprint.features,screens:blueprint.pages},
  agent:{name:"HAxBRO CodeMaker",provider:"Independent HAxBRO local generator",model:"No external model",local:true,externalModel:false,externalModels:false},
  steps:["Parsed the request using HAxBRO Understanding Engine","Generated files using the independent local Code Writer","Validated generated paths and source structure","No external model runtime or AI API was invoked"],
  previewAvailable:!!html,independent:true,externalModels:false,externalAPIs:false
 };
 emit(hooks,"complete","Generated "+files.length+" file(s). Static validation passed "+(validation.passed||0)+"/"+(validation.total||0)+". Runtime execution remains a separate test.");
 return result;
}
function compileSpecification(spec,hooks){
 const writer=window.HAxBROCodeWriterEngine;
 if(!writer?.compile)throw new Error("The local project compiler is unavailable.");
 emit(hooks,"build","Compiling the supplied local project specification.");
 const result=writer.compile(spec);
 if(!Array.isArray(result?.files)||!result.files.length)throw new Error("The local compiler returned no files.");
 return result;
}
window.HAxBROCodeMaker=Object.freeze({version:"9.0.0-kai-in-place-editor",build,compileSpecification,capabilities:()=>({...window.HAxBROCodeWriterLocal?.capabilities?.(),inPlaceEditing:true,editor:"KAI 51 local patch engine"})});
})();