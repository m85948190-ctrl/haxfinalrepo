(function(){
"use strict";
function workerMain(){
 const rand=n=>Math.floor(Math.random()*n),pick=a=>a[rand(a.length)],clone=n=>JSON.parse(JSON.stringify(n));
 const OPS=["+","-","*","/","%","min","max","abs","neg"];
 const arity=o=>o==="abs"||o==="neg"?1:o==="min"||o==="max"?2:2;
 function leaf(n){return Math.random()<.7?{t:"v",i:rand(n)}:{t:"c",v:pick([-10,-5,-3,-2,-1,0,1,2,3,5,10,0.5,1.5])};}
 function make(depth,n,full){
  if(depth<=0||(!full&&Math.random()<.28))return leaf(n);
  const op=pick(OPS);return {t:"o",o:op,a:Array.from({length:arity(op)},()=>make(depth-1,n,full))};
 }
 function size(t){return t.t==="o"?1+t.a.reduce((s,x)=>s+size(x),0):1;}
 function evalTree(t,x){
  if(t.t==="v")return Number(x[t.i]||0);
  if(t.t==="c")return t.v;
  const a=evalTree(t.a[0],x),b=t.a[1]?evalTree(t.a[1],x):0;
  let v;
  switch(t.o){case "+":v=a+b;break;case "-":v=a-b;break;case "*":v=a*b;break;case "/":v=Math.abs(b)<1e-9?a:(a/b);break;case "%":v=Math.abs(b)<1e-9?0:a%b;break;case "min":v=Math.min(a,b);break;case "max":v=Math.max(a,b);break;case "abs":v=Math.abs(a);break;case "neg":v=-a;break;default:v=0;}
  return Number.isFinite(v)?Math.max(-1e12,Math.min(1e12,v)):1e12;
 }
 function score(t,cases){
  let error=0,passed=0;
  for(const c of cases){
   const got=evalTree(t,c.input),want=c.expected;
   if(!Number.isFinite(got)){error+=1e9;continue;}
   const e=Math.abs(got-want),scale=Math.max(1,Math.abs(want));
   if(e<=1e-8)passed++;
   error+=Math.min(1e6,e/scale);
  }
  return {fitness:error/cases.length,passed};
 }
 function choose(pop){let best=null;for(let i=0;i<4;i++){const c=pick(pop);if(!best||c.fitness<best.fitness)best=c;}return best;}
 function replaceAt(root,path,node){if(!path.length)return clone(node);const out=clone(root);let p=out;for(let i=0;i<path.length-1;i++)p=p.a[path[i]];p.a[path[path.length-1]]=clone(node);return out;}
 function randomPath(t,path=[]){if(t.t!=="o"||!t.a.length||Math.random()<.25)return path;const i=rand(t.a.length);return randomPath(t.a[i],path.concat(i));}
 function mutate(t,n){const p=randomPath(t);return replaceAt(t,p,make(rand(3)+1,n,false));}
 function crossover(a,b){const pa=randomPath(a),pb=randomPath(b),sub=pb.reduce((x,i)=>x.a[i],b);return replaceAt(a,pa,sub);}
 function expr(t,names){
  if(t.t==="v")return names[t.i]||"x"+t.i;
  if(t.t==="c")return Number(t.v).toString();
  const a=expr(t.a[0],names),b=t.a[1]?expr(t.a[1],names):"";
  if(t.o==="abs")return "Math.abs("+a+")";
  if(t.o==="neg")return "(-"+a+")";
  if(t.o==="min"||t.o==="max")return "Math."+t.o+"("+a+", "+b+")";
  if(t.o==="/")return "((Math.abs("+b+")<1e-9)?("+a+"):("+a+" / "+b+"))";
  if(t.o==="%")return "((Math.abs("+b+")<1e-9)?0:("+a+" % "+b+"))";
  return "("+a+" "+t.o+" "+b+")";
 }
 let stopped=false;
 onmessage=event=>{
  const {cases,names,population,generations,seconds}=event.data;
  const started=Date.now(),n=cases[0].input.length;
  let pop=Array.from({length:population},()=>{const tree=make(4,n,false),s=score(tree,cases);return {tree,...s};});
  pop.sort((a,b)=>a.fitness-b.fitness);
  let best=pop[0],generation=0;
  while(generation<generations&&(Date.now()-started)<seconds*1000&&best.passed<cases.length&&!stopped){
   const next=pop.slice(0,Math.max(2,Math.floor(population*.06))).map(clone);
   while(next.length<population){
    let child;
    if(Math.random()<.72)child=crossover(choose(pop).tree,choose(pop).tree);
    else child=clone(choose(pop).tree);
    if(Math.random()<.78)child=mutate(child,n);
    if(size(child)>80)child=make(3,n,false);
    const s=score(child,cases);next.push({tree:child,...s});
   }
   pop=next;pop.sort((a,b)=>a.fitness-b.fitness);
   if(pop[0].fitness<best.fitness)best=pop[0];
   generation++;
   if(generation%2===0||best.passed===cases.length)postMessage({type:"progress",generation,fitness:best.fitness,passed:best.passed,total:cases.length,elapsed:Date.now()-started});
  }
  postMessage({type:"done",generation,fitness:best.fitness,passed:best.passed,total:cases.length,elapsed:Date.now()-started,expression:expr(best.tree,names),code:"function solution("+names.join(", ")+") {\n  return "+expr(best.tree,names)+";\n}",success:best.passed===cases.length});
 };
 }
 let worker=null;
 function validate(cases,names){
  if(!Array.isArray(cases)||cases.length<2||cases.length>200)throw Error("Provide between 2 and 200 unit-test cases.");
  if(!Array.isArray(names)||!names.length||names.length>8)throw Error("Provide between 1 and 8 argument names.");
  const clean=cases.map((c,i)=>{
   if(!c||!Array.isArray(c.input)||c.input.length!==names.length||!Number.isFinite(Number(c.expected))||c.input.some(v=>!Number.isFinite(Number(v))))throw Error("Test "+(i+1)+" must have numeric input array and numeric expected value.");
   return {input:c.input.map(Number),expected:Number(c.expected)};
  });
  return clean;
 }
 function run(config,onProgress){
  if(worker)worker.terminate();
  const cases=validate(config.cases,config.names),population=Math.max(30,Math.min(500,Number(config.population)||120)),generations=Math.max(1,Math.min(5000,Number(config.generations)||300)),seconds=Math.max(1,Math.min(60,Number(config.seconds)||15));
  const source="("+workerMain.toString()+")()";
  const blob=new Blob([source],{type:"text/javascript"}),url=URL.createObjectURL(blob);
  return new Promise((resolve,reject)=>{
   worker=new Worker(url);
   worker.onmessage=e=>{
    if(e.data.type==="progress"){if(onProgress)onProgress(e.data);}
    else if(e.data.type==="done"){const result=e.data;worker.terminate();worker=null;URL.revokeObjectURL(url);resolve(result);}
   };
   worker.onerror=e=>{if(worker)worker.terminate();worker=null;URL.revokeObjectURL(url);reject(Error(e.message||"Evolution worker failed."));};
   worker.postMessage({cases,names:config.names,population,generations,seconds});
  });
 }
 function stop(){if(worker){worker.terminate();worker=null;}}
 window.HAxBROEvolution={run,stop,validate};
})();