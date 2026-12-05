(function(){
"use strict";
const STORE="haxbro.codewriter.projects.v1";
const now=()=>new Date().toISOString();
const read=()=>{try{const v=JSON.parse(localStorage.getItem(STORE)||"[]");return Array.isArray(v)?v:[]}catch{return[]}};
function openStore(){return new Promise((resolve,reject)=>{const request=indexedDB.open("haxbro-codewriter-projects",1);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains("projects"))db.createObjectStore("projects",{keyPath:"id"});};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function save(p){
 const meta={id:p.id,request:p.request,language:p.language,status:p.status,lineCount:p.lineCount,updatedAt:p.updatedAt,filesCount:p.files?.length||0};
 const all=read().filter(x=>x.id!==p.id);all.unshift(meta);
 try{const db=await openStore();await new Promise((resolve,reject)=>{const tx=db.transaction("projects","readwrite");tx.objectStore("projects").put(p);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db.close();localStorage.setItem(STORE,JSON.stringify(all.slice(0,100)));}
 catch(error){try{localStorage.setItem(STORE,JSON.stringify(all.slice(0,20)));}catch{}}
 return p;
}
async function loadProject(id){
 try{const db=await openStore();const value=await new Promise((resolve,reject)=>{const tx=db.transaction("projects","readonly"),req=tx.objectStore("projects").get(id);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);});db.close();return value;}
 catch{return read().find(p=>p.id===id)||null;}
}
const slug=s=>String(s||"project").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,48)||"project";
const languageAlias=value=>({"html-css-js":"html","website":"html","web":"html","js":"javascript","ts":"typescript","golang":"go","csharp":"c#"}[String(value||"").toLowerCase()]||String(value||"").toLowerCase());
async function understand(request){
 const response=await fetch("/api/code-writer-understanding",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text:request})});
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data?.ok||!data.task_spec)throw new Error(data?.error||"The in-house Understanding Engine did not return a valid task specification.");
 return data;
}
async function research(request,language){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
 try{
  const response=await fetch("/api/kai/code-research",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({request,language}),signal:controller.signal});
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.ok)throw new Error(data.error||"Repository research unavailable");
  return data;
 }finally{clearTimeout(timer)}
}
async function plan(request,selectedLanguage){
 const understanding=await understand(request);
 const taskSpec=understanding.task_spec;
 if(!taskSpec.code_generation_requested)throw new Error("The Understanding Engine classified this as a question or non-build instruction. No code was generated.");
 const language=languageAlias(taskSpec.target_language||selectedLanguage||"python");
 const parser=window.HAxBROUnderstanding;
 if(!parser?.parse)throw new Error("The project blueprint parser did not load. Refusing to generate from an incomplete plan.");
 const blueprint=parser.parse(request,{language});
 blueprint.language=language;
 blueprint.taskSpec=taskSpec;
 blueprint.understanding=understanding;
 blueprint.intent=taskSpec.objective||blueprint.intent;
 blueprint.features=[...new Set([...(blueprint.features||[]),...(taskSpec.requested_features||[])])];
 blueprint.constraints=[...new Set([...(blueprint.constraints||[]),...(taskSpec.prohibited_actions||[]),...(taskSpec.required_constraints||[]).map(x=>x.text)])];
 blueprint.requestedFiles=[...new Set([...(blueprint.requestedFiles||[]),...((taskSpec.requested_files)||[])])];
 if(taskSpec.contextual_references?.length && taskSpec.primary_action==="modify"){
  throw new Error("This request refers to existing code, but no source project was attached to this generation run. The engine will not invent a replacement project. Load the existing project files before requesting this modification.");
 }
 return {schema:"haxbro.codewriter.plan.v2",id:slug(request)+"-"+Date.now().toString(36),createdAt:now(),request,language,selectedLanguage,understanding,taskSpec,blueprint,requestedFiles:blueprint.requestedFiles,executionStrategy:"understand → structured task spec → project blueprint → synthesize → validate → save",generationPolicy:"The in-house Understanding Engine is the source of intent and constraints. The local Code Writer generates only supported project families. Never substitute random templates or claim unsupported features are implemented.",largeProjectPolicy:{maxTargetLines:50000,mode:"dependency-aware staged file generation",checkpointing:true,continuation:"resume from the last completed file; never truncate a project to fit one response."}};
}
async function run(request,language,onStage){
 let p=null,refs=null,researchError=null,generated=null,generationError=null,validation=null;
 try{
  onStage?.("UNDERSTANDING","Sending the request to HAxBRO's own Understanding Engine.");
  p=await plan(request,language);
  onStage?.("TASK SPECIFICATION","Identified "+(p.taskSpec.primary_action||"requested action")+" · "+(p.language||"language not specified")+" · "+(p.taskSpec.requested_features||[]).length+" extracted feature(s).");
 }catch(error){
  generationError=String(error?.message||error);
  p={schema:"haxbro.codewriter.plan.v2",id:slug(request)+"-"+Date.now().toString(36),createdAt:now(),request,language,blueprint:null,understanding:null,taskSpec:null};
 }
 if(p.taskSpec && /finance|budget|expense|income|personal money/i.test(String(p.taskSpec.objective||""))){
  onStage?.("CODE GENERATION","Composing the PennyPilot finance application from the requested requirements.");
  try{
   const builder=window.HAxBROPennyPilotBuild;
   if(!builder?.build)throw new Error("PennyPilot source builder did not load.");
   generated=builder.build(request,p.taskSpec);
   if(!generated?.files?.length)throw new Error("PennyPilot builder returned no source files.");
   generated.taskSpec=p.taskSpec;
   generated.files=generated.files.map(f=>({path:String(f.path||""),content:String(f.content||"")}));
   const paths=new Set();
   for(const f of generated.files){if(!f.path||paths.has(f.path)||!f.content.trim())throw new Error("Invalid or duplicate generated file: "+f.path);paths.add(f.path);}
   onStage?.("VALIDATION","Validating the generated PennyPilot project files.");
   const check=await fetch("/api/code-writer",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({request,files:generated.files})});
   validation=await check.json().catch(()=>({ok:false,error:"Validator returned invalid JSON."}));
   if(!check.ok||!validation.ok)throw new Error(validation.error||"PennyPilot project failed validation.");
   generated.files=validation.files||generated.files;
   generated.validation=validation.validation||null;
   generated.review={passed:validation.validation?.passed||0,total:validation.validation?.total||0,warnings:validation.validation?.warnings||[]};
   generated.lineCount=generated.files.reduce((n,f)=>n+String(f.content||"").split("\n").length,0);
   generated.independent=true;generated.externalModels=false;generated.externalAPIs=false;
  }catch(error){generationError=String(error?.message||error);generated=null;}
 }else if(p.taskSpec){
  generationError="The anonymous browser request and Understanding Engine succeeded, and the project plan was saved. This project family does not yet have an HAxBRO-owned code synthesis engine connected. External AI models and predefined template fallbacks remain disabled; no placeholder files were created.";
  onStage?.("GENERATION BLOCKED","No predefined templates or deterministic fallback generators will run.");
 }
 if(false && p.taskSpec){
  onStage?.("RESEARCH","Checking optional public code references. They are evidence only, never the generator or an AI model.");
  try{refs=await research(request,p.language)}catch(e){researchError=String(e?.message||e)}
  const researchSummary=refs?{provider:refs.provider,repositoryCount:refs.repositoryCount,sourceFileCount:refs.sourceFileCount,referenceFileCount:refs.referenceFileCount,repositories:(refs.repositories||[]).map(r=>({name:r.fullName,url:r.url,license:r.license,stars:r.stars,files:(r.files||[]).map(f=>({path:f.path,kind:f.kind,url:f.url}))})),licensePolicy:refs.licensePolicy,note:refs.note}:null;
  if(researchSummary){p.blueprint.researchContext={provider:researchSummary.provider,repositories:researchSummary.repositories.map(r=>({name:r.name,url:r.url,license:r.license,files:r.files})),policy:"Evidence and architecture references only; do not copy source wholesale."};}
  try{
   const synthesis=window.HAxBROSynthesis;
   const adapter=synthesis?.synthesize?.(request,p.language);
   onStage?.("CODE GENERATION","Passing the exact structured task specification to HAxBRO Code Writer.");
   if(adapter){
    generated={name:slug(request),request,language:adapter.language,kind:adapter.kind,files:adapter.files,engine:adapter.engine,independent:true,externalModels:false,externalAPIs:false};
   }else{
    const engine=window.HAxBROCodeWriterLocal;
    if(!engine?.generate)throw new Error("Independent Code Writer engine is unavailable.");
    generated=engine.generate({request,language:p.language,blueprint:p.blueprint,taskSpec:p.taskSpec,understanding:p.understanding});
   }
   if(!generated||!Array.isArray(generated.files)||!generated.files.length)throw new Error("The generator returned no source files. No placeholder project was substituted.");
   generated.taskSpec=p.taskSpec;
   generated.understandingSummary={objective:p.taskSpec.objective,action:p.taskSpec.primary_action,language:p.language,features:p.taskSpec.requested_features,constraints:p.taskSpec.required_constraints,prohibitions:p.taskSpec.prohibited_actions};
   generated.files=generated.files.map(f=>({path:String(f.path||""),content:String(f.content??"")}));
   const duplicatePaths=new Set();for(const file of generated.files){if(!file.path||duplicatePaths.has(file.path))throw new Error("The generator produced an empty or duplicate file path: "+file.path);duplicatePaths.add(file.path);if(!file.content.trim())throw new Error("The generator produced an empty source file: "+file.path);}
   if(adapter&&synthesis?.runTests){
    onStage?.("EXECUTION TESTS","Running the local JavaScript/TypeScript test harness against generated source.");
    generated.executionTests=synthesis.runTests(generated.files,p.language);
    if(generated.executionTests.executed&&generated.executionTests.passed!==generated.executionTests.total)throw new Error("Generated source failed "+(generated.executionTests.total-generated.executionTests.passed)+" runtime test(s).");
    if(generated.executionTests.available&&!generated.executionTests.executed)throw new Error(generated.executionTests.error||"The local test harness could not execute generated source.");
   }
   const repair=window.HAxBROProjectIntelligence?.repair?.(generated.files);
   if(repair){generated.files=repair.files;generated.repairs=repair.actions;if(repair.changed)onStage?.("REPAIR","Applied "+repair.actions.length+" unambiguous local dependency repair(s).");}
   onStage?.("VALIDATION","Checking file safety, duplicate paths, source syntax, manifests and project structure.");
   const check=await fetch("/api/code-writer",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({request,files:generated.files})});
   validation=await check.json().catch(()=>({ok:false,error:"Validator returned invalid JSON."}));
   if(!check.ok||!validation.ok)throw new Error(validation.error||"Generated project failed validation.");
   generated.files=validation.files||generated.files;
   generated.validation=validation.validation||null;
   generated.review={passed:validation.validation?.passed||0,total:validation.validation?.total||0,warnings:validation.validation?.warnings||[]};
   generated.lineCount=generated.files.reduce((n,f)=>n+String(f.content||"").split("\n").length,0);
   generated.independent=true;generated.externalModels=false;generated.externalAPIs=false;
  }catch(error){generationError=String(error?.message||error);}
 }
 const researchSummary=refs?{provider:refs.provider,repositoryCount:refs.repositoryCount,sourceFileCount:refs.sourceFileCount,referenceFileCount:refs.referenceFileCount,repositories:(refs.repositories||[]).map(r=>({name:r.fullName,url:r.url,license:r.license,stars:r.stars,files:(r.files||[]).map(f=>({path:f.path,kind:f.kind,url:f.url}))})),licensePolicy:refs.licensePolicy,note:refs.note}:null;
 const projectIndex=generated?.files?.length?window.HAxBROProjectIntelligence?.analyze?.(generated.files)||null:null;
 if(projectIndex?.warnings?.length&&generated?.review)generated.review.warnings=[...(generated.review.warnings||[]),...projectIndex.warnings];
 const project={...p,status:generated&&!generationError?"generated":"planned",research:researchSummary,researchError,generationError,validation:validation?.validation||null,executionTests:generated?.executionTests||null,projectIndex,files:generated?.files||[],lineCount:generated?.lineCount||0,review:generated?.review||null,updatedAt:now()};
 await save(project);
 return {project,research:refs,generated,generationError,researchError,understanding:p.understanding,taskSpec:p.taskSpec};
}
window.HAxBROCodeWriterOrchestrator=Object.freeze({version:"3.0.0",run,plan,projects:read,load:loadProject});
})();