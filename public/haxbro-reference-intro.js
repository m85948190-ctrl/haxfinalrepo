(()=>{'use strict';
if(!/^\/app(?:\/|$)/.test(location.pathname))return;
const KEY='haxbro-reference-intro-seen-v1';
let raf=0,active=false,startedAt=0,shown=false,resizeHandler=null;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>1-Math.pow(1-clamp(v),3);
function makeOverlay(){
 const root=document.createElement('section');
 root.id='haxbro-reference-intro';
 root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','HAxBRO AI welcome');
 root.innerHTML='<canvas class="hbri-canvas" aria-hidden="true"></canvas><button class="hbri-skip" type="button">Skip intro</button><div class="hbri-showcase" hidden><div class="hbri-radar" aria-hidden="true"><i></i><i></i><i></i></div><div class="hbri-showcase-content"><div class="hbri-brand"><img src="/logo-symbol.svg?v=753" alt="HAxBRO AI"><span class="hbri-ready"><i></i> KAI 51 · WORKSPACE READY</span></div><p class="hbri-eyebrow">YOUR AI WORKSPACE</p><h1>Meet <span>HAxBRO AI</span></h1><p class="hbri-lead">One workspace. Ask, Build, Explore.</p><div class="hbri-cards"><article><b>01 · ASK</b><strong>Think it through.</strong><span>Have a natural conversation with HAxBRO AI.</span></article><article><b>02 · BUILD</b><strong>Make it real.</strong><span>Generate code and build working applications.</span></article><article><b>03 · EXPLORE</b><strong>Go deeper.</strong><span>Research the web and explore useful sources.</span></article></div><button class="hbri-continue" type="button">Continue to HAxBRO AI <span>→</span></button><p class="hbri-footnote">KAI continues preparing in the background. You can enter without waiting for model setup.</p></div></div>';
 document.body.append(root);
 root.querySelector('.hbri-skip').addEventListener('click',close);
 root.querySelector('.hbri-continue').addEventListener('click',close);
 return root;
}
function close(){
 if(!active)return;active=false;cancelAnimationFrame(raf);
 try{sessionStorage.setItem(KEY,'1')}catch{}
 const root=document.getElementById('haxbro-reference-intro');
 if(root){root.classList.add('hbri-exit');setTimeout(()=>root.remove(),420)}
 window.removeEventListener('resize',resizeHandler);
}
function drawDot(ctx,x,y,r,color,alpha=1){
 ctx.save();ctx.globalAlpha=alpha*.17;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r*3,0,Math.PI*2);ctx.fill();ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();
}
function boot(){
 let root;
 try{if(sessionStorage.getItem(KEY)==='1')return}catch{}
 root=makeOverlay();
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 active=true;
 if(!ctx){root.querySelector('.hbri-showcase').hidden=false;root.classList.add('hbri-showcase-on');return}
 let w=innerWidth,h=innerHeight,dpr=1;
 const resize=()=>{dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0)};
 resize();resizeHandler=resize;window.addEventListener('resize',resizeHandler,{passive:true});
 const labels=['HAxBRO','KAI 51','ASK','BUILD','EXPLORE','CODE','APPS','WEB'];
 const colors=['#2563eb','#0ea5e9','#6366f1'];
 startedAt=performance.now();active=true;
 const reduced=matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 function render(now){
  if(!active)return;
  const t=reduced?16.2:(now-startedAt)/1000,cx=w/2,cy=h/2,min=Math.min(w,h);
  ctx.clearRect(0,0,w,h);
  const bg=ctx.createRadialGradient(cx,cy,8,cx,cy,Math.max(w,h)*.72);
  bg.addColorStop(0,'#f1f7ff');bg.addColorStop(.56,'#fbfdff');bg.addColorStop(1,'#fff');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  if(t<10.9){
   if(t<3.7){
    const ex=ease(t/1.8),cv=t>2.65?ease((t-2.65)/1.05):0;
    const nodes=labels.map((label,i)=>{const a=i*Math.PI/4+t*.12;const tx=cx+Math.cos(a)*min*.34,ty=cy+Math.sin(a)*min*.25;return{x:cx+(tx-cx)*ex,y:cy+(ty-cy)*ex*(1-cv)+cy*cv,label}});
    nodes.forEach((n,i)=>nodes.slice(i+1).forEach(m=>{const d=Math.hypot(n.x-m.x,n.y-m.y);if(d<min*.68){ctx.strokeStyle='rgba(37,99,235,'+((1-d/(min*.68))*.25)+')';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(n.x,n.y);ctx.lineTo(m.x,m.y);ctx.stroke()}}));
    nodes.forEach((n,i)=>{drawDot(ctx,n.x,n.y,4,colors[i%3],1-cv*.3);if(t>.65&&t<2.7){ctx.fillStyle='rgba(30,55,90,'+(1-cv)+')';ctx.font='600 10px Inter,system-ui,sans-serif';ctx.textAlign='center';ctx.fillText(n.label,n.x,n.y-13)}})
   }
   if(t>=2.8&&t<6.1){
    const p=ease((t-2.8)/.65),out=t>5.25?ease((t-5.25)/.85):0,a=p*(1-out),half=Math.min(w*.34,300)*p;
    const beam=ctx.createLinearGradient(cx-half,cy,cx+half,cy);beam.addColorStop(0,'rgba(37,99,235,0)');beam.addColorStop(.5,'rgba(37,99,235,'+(.72*a)+')');beam.addColorStop(1,'rgba(14,165,233,0)');
    ctx.strokeStyle=beam;ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(cx-half,cy+9);ctx.lineTo(cx+half,cy+9);ctx.stroke();
    ctx.save();ctx.globalAlpha=ease((t-3.15)/.6)*(1-out);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 '+Math.max(34,Math.min(64,w*.075))+'px Inter,system-ui,sans-serif';
    const g=ctx.createLinearGradient(cx-170,cy,cx+170,cy);g.addColorStop(0,'#2563eb');g.addColorStop(.5,'#0ea5e9');g.addColorStop(1,'#4f46e5');ctx.fillStyle=g;ctx.fillText('HAxBRO AI',cx,cy-24);
    ctx.font='500 13px Inter,system-ui,sans-serif';ctx.fillStyle='#526174';ctx.fillText('ASK  ·  BUILD  ·  EXPLORE  ·  POWERED BY KAI 51',cx,cy+35);ctx.restore();
   }
   if(t>=5.5&&t<8.55){
    const p1=ease((t-5.5)/.8),p2=ease((t-6.3)/.8),p3=ease((t-7.1)/.8),fade=t>8?1-(t-8)/.55:1,step=Math.min(w*.105,116);
    ctx.save();ctx.globalAlpha=clamp(fade);
    for(const dir of [-1,1])for(let i=0;i<2;i++){const y1=(i?1:-1)*48*p1,x1=cx+dir*step*p1;ctx.strokeStyle='rgba(37,99,235,.48)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x1,cy+y1);ctx.stroke();drawDot(ctx,x1,cy+y1,3,'#2563eb',p1);
      for(let j=0;j<2;j++){const y2=y1+((i*2+j)?1:-1)*76*p2,x2=x1+dir*step*p2;ctx.beginPath();ctx.moveTo(x1,cy+y1);ctx.lineTo(x2,cy+y2);ctx.stroke();drawDot(ctx,x2,cy+y2,2.8,'#0ea5e9',p2);
       for(let k=0;k<2;k++){const y3=y2+(k?22:-22)*p3,x3=x2+dir*step*p3;ctx.beginPath();ctx.moveTo(x2,cy+y2);ctx.lineTo(x3,cy+y3);ctx.stroke();drawDot(ctx,x3,cy+y3,2.7,colors[(i+j+k)%3],p3)}
      }
    }
    drawDot(ctx,cx,cy,5,'#2563eb',1);ctx.restore();
   }
   if(t>=8.1){
    const p=(t-8.1)/2.8,fade=ease(Math.min(1,p*3))*(t>10.2?1-(t-10.2)/.7:1);
    ctx.save();ctx.globalAlpha=clamp(fade);
    for(let i=0;i<8;i++){const a=i*Math.PI/4+t*3.1,r=min*(.36-p*.23);ctx.strokeStyle=colors[i%3];ctx.lineWidth=1.4;ctx.beginPath();for(let k=0;k<25;k++){const q=a-k*.15,rr=Math.max(7,r+k*4.6),x=cx+Math.cos(q)*rr,y=cy+Math.sin(q)*rr*.72;if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke();drawDot(ctx,cx+Math.cos(a)*Math.max(7,r),cy+Math.sin(a)*Math.max(7,r)*.72,3.5,colors[i%3],1)}
    ctx.restore();
   }
  }
  if(t>=10.4){
   const alpha=ease((t-10.4)/.9),floorY=h*.76,heroY=h*.43,sphere=Math.max(38,min*.085);
   ctx.save();ctx.globalAlpha=alpha;
   for(let r=-3;r<=3;r++)for(let c=-Math.ceil(w/60);c<=Math.ceil(w/60);c++){const x=c*48,y=floorY+r*20,dist=Math.hypot(x,r*20),fade=clamp(1-dist/(Math.max(w,600)*.6));if(!fade)continue;ctx.strokeStyle='rgba(37,99,235,'+(.06+Math.max(0,Math.sin(dist*.025-t*3))*.22)*fade+')';ctx.beginPath();ctx.moveTo(cx+x-17,y);ctx.lineTo(cx+x,y-10);ctx.lineTo(cx+x+17,y);ctx.lineTo(cx+x,y+10);ctx.closePath();ctx.stroke()}
   const span=Math.min(w*.84,900);
   for(let i=0;i<24;i++){const p=i/23,x=cx-span/2+p*span,base=h*.31+Math.sin(p*Math.PI*1.4)*32,a=i*.5+t*1.8,y1=base+Math.sin(a)*24,y2=base+Math.sin(a+Math.PI)*24;ctx.strokeStyle='rgba(59,130,246,'+(.15*Math.sin(p*Math.PI))+')';ctx.beginPath();ctx.moveTo(x,y1);ctx.lineTo(x,y2);ctx.stroke();drawDot(ctx,x,y1,2,'#2563eb',.5);drawDot(ctx,x,y2,2,'#0ea5e9',.5)}
   const fy=heroY+Math.sin(t*1.5)*6,rot=t*.5,core=1+Math.sin(t*2.4)*.06;
   const halo=ctx.createRadialGradient(cx,fy,2,cx,fy,sphere*2);halo.addColorStop(0,'rgba(56,189,248,.32)');halo.addColorStop(1,'rgba(37,99,235,0)');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(cx,fy,sphere*2,0,Math.PI*2);ctx.fill();
   const sg=ctx.createRadialGradient(cx-sphere*.28,fy-sphere*.28,2,cx,fy,sphere);sg.addColorStop(0,'rgba(255,255,255,.96)');sg.addColorStop(.48,'rgba(186,230,253,.52)');sg.addColorStop(1,'rgba(37,99,235,.22)');ctx.fillStyle=sg;ctx.beginPath();ctx.arc(cx,fy,sphere*core,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='rgba(37,99,235,.38)';ctx.lineWidth=1;
   for(let lat=-2;lat<=2;lat++){const py=Math.sin(lat/3*Math.PI/2)*sphere,rx=Math.cos(lat/3*Math.PI/2)*sphere;ctx.beginPath();for(let k=0;k<=48;k++){const a=k/48*Math.PI*2,x=cx+Math.cos(a)*rx*Math.cos(rot),y=fy+py+Math.sin(a)*rx*.45;if(!k)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke()}
   const s=sphere*1.28,cs=Math.cos(rot),sn=Math.sin(rot),verts=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([x,y,z])=>{const xx=x*s,yy=y*s,zz=z*s;const rx=xx*cs-zz*sn,rz=xx*sn+zz*cs;return{x:cx+rx*.82,y:fy+yy*.82+rz*.18}});
   const edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
   ctx.strokeStyle='rgba(37,99,235,.46)';ctx.lineWidth=1.5;edges.forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(verts[a].x,verts[a].y);ctx.lineTo(verts[b].x,verts[b].y);ctx.stroke()});verts.forEach((v,i)=>drawDot(ctx,v.x,v.y,2.5,colors[i%3],.8));
   drawDot(ctx,cx,fy,5,'#2563eb',1);ctx.restore();
  }
  if(t>=15.8&&!shown){shown=true;root.querySelector('.hbri-showcase').hidden=false;root.classList.add('hbri-showcase-on')}
  raf=requestAnimationFrame(render);
 }
 raf=requestAnimationFrame(render);
}
function accessReady(){
 try{return document.documentElement.dataset.haxbroAccess==='guest'||!!localStorage.getItem('haxbro_username')}catch{return document.documentElement.dataset.haxbroAccess==='guest'}
}
function startWhenReady(){
 let attempts=0;
 const timer=setInterval(()=>{attempts++;if(accessReady()){clearInterval(timer);boot()}else if(attempts>=32)clearInterval(timer)},250);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startWhenReady,{once:true});else startWhenReady();
})();