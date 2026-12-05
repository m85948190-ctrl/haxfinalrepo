(function(){
"use strict";
function workerMain(){
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const OPS=[[" + "," - "],[" - "," + "],[" * "," + "],[" / "," * "],[" === "," !== "],[" !== "," === "],[" > "," >= "],[" < "," <= "],[" >= "," > "],[" <= "," < "],[" && "," || "],[" || "," && "]];
 const NUMS=["0","1","-1","2","10","100","0.5"];
 const WORDS=["true","false","null","undefined"];
 function mutate(src){
  let s=String(src),r=Math.random();
  if(r<.28){
   const matches=[...s.matchAll(/(?<![\w$])(?:\d+(?:\.\d+)?)(?![\w$])/g)];
   if(matches.length){const m=pick(matches),v=pick(NUMS);s=s.slice(0,m.index)+v+s.slice(m.index+m[0].length);}
  }else if(r<.58){
   const matches=[...s.matchAll(/\s(?:\+|-|\*|\/|%|===|!==|>=|<=|>|<|&&|\|\|)\s/g)];
   if(matches.length){const m=pick(matches),v=pick(OPS);s=s.slice(0,m.index)+v[0]+s.slice(m.index+m[0].length);}
  }else if(r<.78){
   const patterns=[/return\s+([^;]+);?/,/if\s*\(([^)]+)\)/];
   const p=pick(patterns),m=s.match(p);
   if(m&&p.source.startsWith("return"))s=s.replace(p,"return ("+m[1]+") ?? 0;");
   else if(m)s=s.replace(p,"if (!("+m[1]+"))");
  }else{
   const m=s.match(/return\s+([^;]+);?/);
   if(m){const expr=m[1];s=s.replace(m[0],"return "+pick(["Math.abs("+expr+")","("+expr+") || 0","("+expr+") ?? 0","("+expr+") * 1"] )+";");}
  }
  return s;
 }
 function compile(src){return new Function('"use strict"; return ('+src+');')();}
 function same(a,b){try{return JSON.stringify(a)===JSON.stringify(b);}catch{return Object.is(a,b);}}
 function evaluate(src,cases){
  let fn;try{fn=compile(src);if(typeof fn!=="function")throw Error("Candidate is not a function");}catch(e){return {passed:0,fitness:1e6,error:e.message};}
  let passed=0,penalty=0;
  for(const c of cases){try{const got=fn(...c.input);if(same(got,c.expected))passed++;else penalty+=1;}catch(e){penalty+=2;}}
  return {passed,fitness:(cases.length-passed)+penalty*.001};
 }
 function tournament(pop){let best=null;for(let i=0;i<4;i++){const x=pick(pop);if(!best||x.fitness<best.fitness)best=x;}return best;}
 onmessage=e=>{
  const {starter,cases,population,generations,seconds}=e.data,start=Date.now();
  let pop=[{code:starter,...evaluate(starter,cases)}];
  while(pop.length<population){let code=starter;for(let j=0;j<1+Math.floor(Math.random()*4);j++)code=mutate(code);pop.push({code,...evaluate(code,cases)});}
  pop.sort((a,b)=>a.fitness-b.fitness);let best=pop[0],gen=0;
  while(gen<generations&&Date.now()-start<seconds*1000&&best.passed<cases.length){
   const next=pop.slice(0,Math.max(2,Math.floor(population*.08)));
   while(next.length<population){
    let code=tournament(pop).code;
    const steps=1+Math.floor(Math.random()*3);
    for(let k=0;k<steps;k++)code=mutate(code);
    const item={code,...evaluate(code,cases)};
    next.push(item);
   }
   pop=next.sort((a,b)=>a.fitness-b.fitness);
   if(pop[0].fitness<best.fitness)best=pop[0];
   gen++;
   if(gen%2===0||best.passed===cases.length)postMessage({type:"progress",generation:gen,passed:best.passed,total:cases.length,fitness:best.fitness,elapsed:Date.now()-start});
  }
  postMessage({type:"done",generation:gen,passed:best.passed,total:cases.length,fitness:best.fitness,elapsed:Date.now()-start,code:best.code,success:best.passed===cases.length});
 };
}
let worker=null,resolveRun=null;
function validate(starter,cases){
 if(typeof starter!=="string"||starter.length<8||starter.length>30000)throw Error("Provide a JavaScript function (8–30,000 characters).");
 if(!Array.isArray(cases)||cases.length<1||cases.length>100)throw Error("Provide 1–100 test cases.");
 for(let i=0;i<cases.length;i++)if(!cases[i]||!Array.isArray(cases[i].input)||!("expected" in cases[i]))throw Error("Test "+(i+1)+" needs input array and expected value.");
 return cases;
}
function run(config,onProgress){
 stop();const cases=validate(config.starter,config.cases);
 const population=Math.max(20,Math.min(250,Number(config.population)||80));
 const generations=Math.max(1,Math.min(3000,Number(config.generations)||500));
 const seconds=Math.max(1,Math.min(30,Number(config.seconds)||10));
 const url=URL.createObjectURL(new Blob(["("+workerMain.toString()+")()"],{type:"text/javascript"}));
 return new Promise((resolve,reject)=>{
  worker=new Worker(url);resolveRun=resolve;
  worker.onmessage=e=>{if(e.data.type==="progress"){onProgress&&onProgress(e.data);}else{worker.terminate();worker=null;URL.revokeObjectURL(url);resolveRun=null;resolve(e.data);}};
  worker.onerror=e=>{worker?.terminate();worker=null;URL.revokeObjectURL(url);resolveRun=null;reject(Error(e.message||"Source evolution worker failed"));};
  worker.postMessage({starter:config.starter,cases,population,generations,seconds});
 });
}
function stop(){if(worker){worker.terminate();worker=null;if(resolveRun){resolveRun({cancelled:true,success:false,passed:0,total:0,generation:0,fitness:Infinity,elapsed:0,code:""});resolveRun=null;}}}
window.HAxBROSourceEvolution={run,stop,validate};
})();