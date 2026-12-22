(()=>{"use strict";
const $=id=>document.getElementById(id);
const run=$("run"),request=$("request"),language=$("language"),status=$("modelStatus"),progress=$("progress"),output=$("output"),meta=$("meta");
let busy=false;
function stage(name,detail){progress.textContent=(name?name.toUpperCase()+" · ":"")+String(detail||"Working…");}
function setStatus(value,error=false){status.textContent=value;status.classList.toggle("error",!!error);}
function fileCard(file,index){
 const card=document.createElement("section");card.className="file";
 const head=document.createElement("div");head.className="file-head";
 const name=document.createElement("span");name.textContent=file.path||("generated-"+(index+1)+".txt");
 const actions=document.createElement("div");actions.className="file-actions";
 const copy=document.createElement("button");copy.type="button";copy.textContent="Copy";
 copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(String(file.content||""));copy.textContent="Copied";setTimeout(()=>copy.textContent="Copy",1200)}catch{copy.textContent="Copy unavailable"}});
 const download=document.createElement("button");download.type="button";download.textContent="Download";
 download.addEventListener("click",()=>{const blob=new Blob([String(file.content||"")],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=String(file.path||"generated.txt").split("/").pop();a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 actions.append(copy,download);head.append(name,actions);const pre=document.createElement("pre");pre.textContent=String(file.content||"");card.append(head,pre);return card;
}
function researchCard(data){
 const wrap=document.createElement("section");wrap.className="file";const head=document.createElement("div");head.className="file-head";head.textContent="Repository research · "+(data.repositoryCount||0)+" matching repositories";wrap.append(head);
 const body=document.createElement("div");body.style.padding="14px";
 (data.repositories||[]).forEach(repo=>{const p=document.createElement("p");const a=document.createElement("a");a.href=repo.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=repo.fullName;a.style.color="#2563eb";p.append(a,document.createTextNode(" · "+(repo.license||"license unavailable")+" · "+(repo.stars||0)+" stars"));body.append(p);(repo.files||[]).forEach(f=>{const line=document.createElement("p");line.style.margin="4px 0 4px 14px";const link=document.createElement("a");link.href=f.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent=f.kind+": "+f.path;link.style.color="#2563eb";line.append(link);body.append(line)})});
 if(!data.repositoryCount){const p=document.createElement("p");p.textContent=data.note||"No suitable repository references found. The engine should proceed from first principles.";body.append(p)}
 const note=document.createElement("p");note.textContent=data.note||"Repository snippets are references, not code to copy.";note.style.color="#667085";body.append(note);wrap.append(body);return wrap;
}
function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^0xffffffff)>>>0}
function makeZip(files){
 const enc=new TextEncoder(),locals=[],centrals=[];let offset=0;
 const u16=(v)=>{const b=new Uint8Array(2);new DataView(b.buffer).setUint16(0,v,true);return b};
 const u32=(v)=>{const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,v>>>0,true);return b};
 for(const file of files){
  const name=enc.encode(String(file.path||"file.txt")),data=enc.encode(String(file.content||"")),crc=crc32(data);
  const local=[u32(0x04034b50),u16(20),u16(0x800),u16(0),u16(0),u16(0x21),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),name,data];
  const localBytes=local.reduce((n,x)=>n+x.length,0);locals.push(...local);
  const central=[u32(0x02014b50),u16(20),u16(20),u16(0x800),u16(0),u16(0),u16(0x21),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset),name];
  centrals.push(...central);offset+=localBytes;
 }
 const centralSize=centrals.reduce((n,x)=>n+x.length,0),count=files.length;
 const end=[u32(0x06054b50),u16(0),u16(0),u16(count),u16(count),u32(centralSize),u32(offset),u16(0)];
 return new Blob([...locals,...centrals,...end],{type:"application/zip"});
}
function downloadProject(files,name){
 const blob=makeZip(files),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=(String(name||"haxbro-project").replace(/[^a-z0-9_-]+/gi,"-")||"haxbro-project")+".zip";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function refresh(){const ready=!!window.HAxBROCodeWriterOrchestrator?.run&&!!window.HAxBROCodeWriterLocal?.generate;setStatus(ready?"Anonymous browser verified · generation capability limited":"Code Writer modules failed to load",!ready);return ready}
async function generate(){
 const prompt=String(request.value||"").trim();if(!prompt||busy)return;
 if(!refresh())return;
 busy=true;run.disabled=true;output.replaceChildren();meta.textContent="";
 try{
  const result=await window.HAxBROCodeWriterOrchestrator.run(prompt,language.value,stage);
  if(result.research)output.append(researchCard(result.research));
  if(result.taskSpec){
   const card=document.createElement("section");card.className="file";
   const head=document.createElement("div");head.className="file-head";head.textContent="Understanding Engine → Code Writer · verified task specification";
   const body=document.createElement("div");body.style.padding="14px";
   const spec=result.taskSpec;
   const lines=["Action: "+(spec.primary_action||"not identified"),"Objective: "+(spec.objective||"not identified"),"Language: "+(result.project?.language||"selected generator"),"Features: "+((spec.requested_features||[]).join("; ")||"none explicitly extracted"),"Conditions: "+((spec.required_constraints||[]).map(x=>x.text).join("; ")||"none"),"Prohibitions: "+((spec.prohibited_actions||[]).join("; ")||"none")];
   body.textContent=lines.join("\n");body.style.whiteSpace="pre-wrap";card.append(head,body);output.append(card);
  }
  if(result.generated?.files?.length){
   const files=result.generated.files;files.forEach((f,i)=>output.append(fileCard(f,i)));
   const packageRow=document.createElement("div");packageRow.className="actions";
   const zipButton=document.createElement("button");zipButton.type="button";zipButton.className="run";zipButton.textContent="Download complete project (.zip)";
   zipButton.addEventListener("click",()=>downloadProject(files,result.generated.name||"haxbro-project"));packageRow.append(zipButton);output.prepend(packageRow);
   const index=result.project?.projectIndex;
   if(index){const report=document.createElement("section");report.className="file";const head=document.createElement("div");head.className="file-head";head.textContent="Project intelligence report";const body=document.createElement("div");body.style.padding="14px";body.textContent=index.files+" files indexed · "+index.symbolCount+" symbols · "+index.edges.length+" local dependencies · "+index.unresolvedImports.length+" unresolved imports · "+(result.generated.repairs?.length||0)+" automatic safe repairs · "+index.totalLines+" lines";report.append(head,body);output.prepend(report);}
   const tests=result.generated.executionTests;
   if(tests?.executed){const report=document.createElement("section");report.className="file";const head=document.createElement("div");head.className="file-head";head.textContent="Local runtime tests · "+tests.passed+"/"+tests.total+" passed";const body=document.createElement("div");body.style.padding="14px";body.textContent=(tests.tests||[]).map(t=>(t.ok?"PASS · ":"FAIL · ")+t.name+(t.error?" · "+t.error:"")).join("\\n");report.append(head,body);output.prepend(report);}
   else if(files.some(f=>/test|spec/i.test(f.path))){const report=document.createElement("section");report.className="file";const head=document.createElement("div");head.className="file-head";head.textContent="Native test suite included";const body=document.createElement("div");body.style.padding="14px";body.textContent="The project includes tests for its target runtime. This workspace cannot execute that language's compiler/runtime, so run the documented test command before release.";report.append(head,body);output.prepend(report);}
   const review=result.generated.review||{};meta.textContent=[result.generated.language||language.value,files.length+" file(s)",(review.passed??0)+"/"+(review.total??0)+" static review checks",tests?.executed?tests.passed+"/"+tests.total+" runtime tests":"native tests included",result.project.lineCount+" lines",(result.research?.repositoryCount||0)+" repositories"].join(" · ");
   stage("SAVED","Generated source and project checkpoint saved locally in this browser. Run it in its target environment before release.");
   setStatus("Generation complete · "+(result.generated.engine||"Independent Code Writer"));
  }else{
   const plan=document.createElement("section");plan.className="file";const h=document.createElement("div");h.className="file-head";h.textContent="Project plan saved · generator capability needed";const p=document.createElement("div");p.style.padding="14px";p.textContent=result.generationError||"No compatible generator is installed for this language yet.";plan.append(h,p);output.append(plan);
   meta.textContent="Plan saved · "+(result.research?.repositoryCount||0)+" repositories researched · source generation not completed";
   stage("PLAN SAVED","Research and project requirements were saved. This language or project type still needs a real synthesis adapter; no placeholder source was generated.");
   setStatus("Research complete · generation adapter required",true);
  }
 }catch(error){stage("FAILED",String(error?.message||error));setStatus("Code Writer run failed",true)}
 finally{busy=false;run.disabled=false;refresh()}
}
run.addEventListener("click",generate);
request.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key==="Enter")generate()});
refresh();
})();