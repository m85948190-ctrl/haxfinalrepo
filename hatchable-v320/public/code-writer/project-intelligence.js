(function(){
"use strict";
const extensions=[".js",".mjs",".cjs",".jsx",".ts",".tsx",".py",".java",".go",".rs",".php",".rb",".cs",".cpp",".c",".h"];
const base=p=>String(p||"").split("/").pop();
const dir=p=>String(p||"").split("/").slice(0,-1).join("/");
const normalize=p=>{const out=[];for(const part of String(p||"").replace(/\\/g,"/").split("/")){if(!part||part===".")continue;if(part==="..")out.pop();else out.push(part);}return out.join("/");};
function resolve(from,spec,paths){
 if(!spec.startsWith("."))return null;
 const candidate=normalize((dir(from)?dir(from)+"/":"")+spec);
 const stem=candidate.replace(/\.(?:js|mjs|cjs|jsx)$/i,"");
 const options=[candidate,...extensions.map(e=>candidate+e),...extensions.map(e=>stem+e),...extensions.map(e=>candidate+"/index"+e)];
 return options.find(x=>paths.has(x))||null;
}
function analyze(files){
 const list=(files||[]).filter(f=>f&&typeof f.path==="string"&&typeof f.content==="string");
 const paths=new Set(list.map(f=>normalize(f.path))),nodes=[],edges=[],warnings=[],unresolved=[];
 for(const file of list){
  const path=normalize(file.path),source=file.content,ext=(path.split(".").pop()||"").toLowerCase(),lines=source.split("\n");
  const symbols=[];
  const patterns=ext==="py"?[/^\s*(?:async\s+)?def\s+([A-Za-z_]\w*)/gm,/^\s*class\s+([A-Za-z_]\w*)/gm]:ext==="go"?[/\bfunc\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w*)/g,/\btype\s+([A-Za-z_]\w*)/g]:ext==="java"?[/\b(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/g,/\b(?:public|private|protected)\s+(?:static\s+)?[\w<>\[\]]+\s+([A-Za-z_$][\w$]*)\s*\(/g]:[/\b(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g,/\bclass\s+([A-Za-z_$][\w$]*)/g,/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g];
  for(const re of patterns){let m;while((m=re.exec(source)))symbols.push({name:m[1],line:source.slice(0,m.index).split("\n").length,kind:/class/.test(m[0])?"class":"symbol"});}
  const imports=[];
  if(["js","mjs","cjs","jsx","ts","tsx"].includes(ext)){for(const m of source.matchAll(/(?:from\s*|import\s*\()\s*["']([^"']+)["']/g))imports.push(m[1]);}
  else if(ext==="py"){for(const m of source.matchAll(/^\s*(?:from\s+([\w.]+)\s+import|import\s+([\w.]+))/gm))imports.push(m[1]||m[2]);}
  else if(ext==="go"){for(const m of source.matchAll(/^\s*"([^"]+)"/gm))imports.push(m[1]);}
  else if(ext==="java"){for(const m of source.matchAll(/^\s*import\s+(?:static\s+)?([\w.]+);/gm))imports.push(m[1]);}
  const deps=[];
  for(const spec of imports){const target=resolve(path,spec,paths);if(target){deps.push(target);edges.push({from:path,to:target,kind:"import"});}else if(spec.startsWith(".")){unresolved.push({file:path,import:spec});warnings.push(path+" imports missing local file "+spec);}}
  const security=[];
  const rules=[[/\beval\s*\(/,"dynamic eval"],[/\bnew Function\s*\(/,"dynamic code construction"],[/\binnerHTML\s*=/,"HTML injection sink"],[/\bchild_process\b|\bexecSync\s*\(/,"process execution"],[/\bpickle\.loads\s*\(/,"unsafe Python pickle deserialization"],[/\bshell\s*:\s*true\b/,"shell execution option"]];
  for(const [re,label] of rules)if(re.test(source)){security.push(label);warnings.push(path+" contains a security-sensitive pattern: "+label);}
  nodes.push({path,language:ext,lineCount:lines.length,bytes:new TextEncoder().encode(source).length,symbols,imports,deps,security});
 }
 const incoming=new Map(nodes.map(n=>[n.path,0])),outgoing=new Map(nodes.map(n=>[n.path,[]]));
 for(const e of edges){incoming.set(e.from,(incoming.get(e.from)||0)+1);outgoing.get(e.to)?.push(e.from);}
 const queue=nodes.filter(n=>(incoming.get(n.path)||0)===0).map(n=>n.path),order=[];
 while(queue.length){const p=queue.shift();order.push(p);for(const child of outgoing.get(p)||[]){incoming.set(child,incoming.get(child)-1);if(incoming.get(child)===0)queue.push(child);}}
 const cycles=nodes.map(n=>n.path).filter(p=>!order.includes(p));
 if(cycles.length)warnings.push("Dependency cycle or unresolved ordering among: "+cycles.join(", "));
 return {schema:"haxbro.project-index.v1",files:nodes.length,totalLines:nodes.reduce((n,x)=>n+x.lineCount,0),totalBytes:nodes.reduce((n,x)=>n+x.bytes,0),nodes,edges,unresolvedImports:unresolved,dependencyOrder:order,cycles,warnings,symbolCount:nodes.reduce((n,x)=>n+x.symbols.length,0),createdAt:new Date().toISOString()};
}
function relative(from,to){
 const a=normalize(from).split("/").filter(Boolean),b=normalize(to).split("/").filter(Boolean);a.pop();let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;
 const parts=[...a.slice(i).map(()=>".."),...b.slice(i)];const result=parts.join("/")||base(to);return result.startsWith(".")?result:"./"+result;
}
function repair(files){
 let output=(files||[]).map(f=>({path:f.path,content:f.content})),actions=[];
 let index=analyze(output);
 for(const issue of index.unresolvedImports){
  const wanted=base(issue.import).replace(/\.(?:js|mjs|cjs|jsx|ts|tsx|py)$/i,"");
  const matches=output.filter(f=>f.path!==issue.file&&base(f.path).replace(/\.(?:js|mjs|cjs|jsx|ts|tsx|py)$/i,"")===wanted);
  if(matches.length===1){
   const file=output.find(f=>f.path===issue.file),replacement=relative(issue.file,matches[0].path);
   if(file&&file.content.includes(issue.import)){file.content=file.content.split(issue.import).join(replacement);actions.push({type:"repair-local-import",file:issue.file,from:issue.import,to:replacement});}
  }
 }
 const packageFile=output.find(f=>f.path==="package.json");
 if(packageFile&&output.some(f=>/\.(?:js|mjs|cjs)$/i.test(f.path)&&/\b(?:import\s|export\s)/.test(f.content))){
  try{const pkg=JSON.parse(packageFile.content);if(!pkg.type){pkg.type="module";packageFile.content=JSON.stringify(pkg,null,2)+"\n";actions.push({type:"enable-es-modules",file:"package.json"});}}catch{}
 }
 index=analyze(output);
 return {files:output,actions,changed:actions.length>0,analysis:index};
}
window.HAxBROProjectIntelligence=Object.freeze({version:"1.1.0",analyze,repair,capabilities:()=>["file and language indexing","symbol extraction","local dependency graph","unresolved import detection","dependency ordering","security-sensitive pattern warnings","line and byte metrics","safe unique-match import repair","ES module manifest repair"]});
})();