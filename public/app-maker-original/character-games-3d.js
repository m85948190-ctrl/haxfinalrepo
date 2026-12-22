(()=> {
"use strict";
const root=document.querySelector(".h3game");
if(!root||root.dataset.ready)return;
root.dataset.ready="1";
const THREE=window.THREE,canvas=root.querySelector("#h3canvas");
const scoreEl=root.querySelector("#h3score"),progressEl=root.querySelector("#h3speed");
const overlay=root.querySelector("#h3overlay"),startBtn=root.querySelector("#h3start");
const pauseBtn=root.querySelector("#h3pause"),restartBtn=root.querySelector("#h3restart"),help=root.querySelector("#h3help");
if(!THREE||!canvas){if(help)help.textContent="3D renderer unavailable. Refresh this preview.";return;}
const mode=root.dataset.game3d||"jungle-runner";
const cfgs={
 "jungle-runner":{bg:0x9ccf9b,fog:0x9ccf9b,floor:0x416d38,goal:12,unit:"fruit",help:"JUNGLE RUN · A/D or arrows to dodge · SPACE / JUMP to leap · collect 12 fruit",hero:0x278b54},
 "crystal-quest":{bg:0x211b42,fog:0x211b42,floor:0x39305d,goal:8,unit:"crystals",help:"CRYSTAL QUEST · Explore the cavern · collect 8 crystals · avoid the glowing spikes",hero:0x38aeca},
 "sky-platform":{bg:0x8bc7ee,fog:0x8bc7ee,floor:0x8d9eac,goal:6,unit:"stars",help:"SKYBOUND HERO · Jump between floating islands · collect 6 stars",hero:0xe96a4e},
 "robot-arena":{bg:0x172435,fog:0x172435,floor:0x303d50,goal:10,unit:"drones",help:"MECH GUARDIAN · Move with arrows / WASD · press SPACE or ACTION to fire",hero:0xe59a3c},
 "ocean-rescue":{bg:0x1687a6,fog:0x1687a6,floor:0x15566c,goal:5,unit:"turtles",help:"OCEAN RESCUE · Swim with arrows / WASD · get close and press ACTION to rescue",hero:0xeab94e},
 "volcano-runner":{bg:0x5a2921,fog:0x5a2921,floor:0x352321,goal:12,unit:"embers",help:"VOLCANO ESCAPE · A/D or arrows to dodge · JUMP over lava · ACTION to dash · collect 12 embers",hero:0xe36a32},
 "snowboard-run":{bg:0xc9e7f5,fog:0xc9e7f5,floor:0xb6d4e6,goal:12,unit:"stars",help:"SNOWBOARD SPRINT · A/D or arrows to dodge · JUMP over ice · ACTION for a speed boost · collect 12 stars",hero:0x287db2},
 "castle-climb":{bg:0x9cc8e6,fog:0x9cc8e6,floor:0x7e9eae,goal:8,unit:"runes",help:"CASTLE CLIMB · Move with arrows / WASD · JUMP between towers · collect 8 runes",hero:0xb85c47},
 "space-pilot":{bg:0x090f25,fog:0x090f25,floor:0x111a31,goal:10,unit:"drones",help:"SPACE PILOT · Move with arrows / WASD · JUMP to evade · ACTION to fire energy bolts",hero:0x46b9dc}
};
const cfg=cfgs[mode]||cfgs["jungle-runner"];
const runnerMode=mode==="jungle-runner"||mode==="volcano-runner"||mode==="snowboard-run";
const platformMode=mode==="sky-platform"||mode==="castle-climb";
const robotMode=mode==="robot-arena"||mode==="space-pilot";
function fallback2DGame(){
 let ctx;try{ctx=canvas.getContext("2d")}catch{}
 if(!ctx){if(help)help.textContent="This browser cannot create a 2D or 3D game canvas.";return}
 const W=960,H=520;canvas.width=W;canvas.height=H;
 const player={x:W/2,y:390,w:42,h:64,vy:0};
 let score=0,lives=3,distance=0,running=false,paused=false,last=0,spawn=0,items=[],hazards=[],keys={},raf=0,flash=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function reset(){score=0;lives=3;distance=0;spawn=0;items=[];hazards=[];keys={};player.x=W/2;player.y=390;player.vy=0;if(scoreEl)scoreEl.textContent="0";if(progressEl)progressEl.textContent="0";if(help)help.textContent="2D fallback mode · A/D or arrows to move · SPACE / JUMP to leap · collect glowing items"}
 function rounded(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
 function draw(){
  const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,mode==="ocean-rescue"?"#0c617b":mode==="crystal-quest"?"#211a42":mode==="space-pilot"?"#090f25":"#132d28");grad.addColorStop(1,"#071018");ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  ctx.fillStyle=mode==="ocean-rescue"?"#15576a":mode==="snowboard-run"?"#c6e5f4":"#263b32";ctx.beginPath();ctx.moveTo(260,0);ctx.lineTo(700,0);ctx.lineTo(920,H);ctx.lineTo(40,H);ctx.closePath();ctx.fill();
  ctx.strokeStyle="rgba(255,255,255,.25)";ctx.lineWidth=4;ctx.setLineDash([22,20]);ctx.beginPath();ctx.moveTo(480,0);ctx.lineTo(480,H);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle="rgba(255,255,255,.08)";for(let i=0;i<9;i++){const y=(i*78+distance*1.7)%H;ctx.fillRect(95,y,770,2)}
  hazards.forEach(o=>{rounded(o.x,o.y,o.w,o.h,9,o.color);ctx.fillStyle="rgba(255,255,255,.24)";ctx.fillRect(o.x+7,o.y+6,o.w-14,5)});
  items.forEach(o=>{ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.spin);ctx.fillStyle="#ffd45b";ctx.beginPath();ctx.arc(0,0,o.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff3b1";ctx.lineWidth=3;ctx.stroke();ctx.restore()});
  const x=player.x,y=player.y;ctx.fillStyle=cfg&&cfg.hero?"#"+cfg.hero.toString(16).padStart(6,"0"):"#45bd85";rounded(x-18,y-38,36,43,10,mode==="robot-arena"?"#d9a04e":"#2dbb7d");ctx.fillStyle="#e8c49d";ctx.beginPath();ctx.arc(x,y-48,15,0,Math.PI*2);ctx.fill();ctx.fillStyle="#1b2734";ctx.fillRect(x-9,y-52,5,4);ctx.fillRect(x+4,y-52,5,4);ctx.fillStyle="#26394a";rounded(x-20,y+2,14,19,4,"#34465a");rounded(x+6,y+2,14,19,4,"#34465a");
  ctx.fillStyle="#fff";ctx.font="700 18px system-ui";ctx.fillText("SCORE "+score,28,38);ctx.font="12px system-ui";ctx.fillStyle="#c8d7e4";ctx.fillText("LIVES "+lives+"   ·   "+Math.floor(distance)+"m",28,60);
  if(!running||paused){ctx.fillStyle="#06101bbb";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="800 30px system-ui";ctx.fillText(paused?"PAUSED":lives<=0?"GAME OVER":"READY TO PLAY",W/2,H/2);ctx.font="14px system-ui";ctx.fillText("Use the Start / Restart controls below the game.",W/2,H/2+30);ctx.textAlign="left"}
 }
 function frame(now){const dt=Math.min(.035,(now-last)/1000||0);last=now;if(running&&!paused){distance+=dt*12;spawn+=dt;flash=Math.max(0,flash-dt);if(spawn>.85){spawn=0;hazards.push({x:280+Math.random()*400,y:-35,w:42+Math.random()*26,h:42,color:mode==="volcano-runner"?"#e56c3a":"#7d8796"});if(Math.random()>.25)items.push({x:300+Math.random()*360,y:-110,r:11,spin:0})}hazards.forEach(o=>o.y+=dt*(220+distance*.7));items.forEach(o=>{o.y+=dt*210;o.spin+=dt*3});hazards=hazards.filter(o=>o.y<H+60);items=items.filter(o=>o.y<H+30);if(keys.left)player.x-=dt*320;if(keys.right)player.x+=dt*320;if(keys.jump&&player.y>=390)player.vy=-430;player.vy+=dt*1050;player.y=clamp(player.y+player.vy*dt,270,390);if(player.y===390)player.vy=0;player.x=clamp(player.x,280,680);hazards=hazards.filter(o=>{const hit=Math.abs(o.x+o.w/2-player.x)<(o.w/2+16)&&Math.abs(o.y+o.h/2-(player.y-12))<38;if(hit&&flash<=0){lives--;flash=.7;if(lives<=0){running=false;overlay.hidden=false;overlay.querySelector("span").textContent="Game over · Score "+score;startBtn.textContent="Play again"} }return !hit});items=items.filter(o=>{const hit=Math.abs(o.x-player.x)<26&&Math.abs(o.y-(player.y-15))<38;if(hit){score+=10;if(scoreEl)scoreEl.textContent=String(score)}return !hit});if(progressEl)progressEl.textContent=String(Math.floor(distance));}
  draw();raf=requestAnimationFrame(frame)}
 function start(){if(lives<=0)reset();running=true;paused=false;overlay.hidden=true;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}
 function pause(){if(!running)return;paused=!paused;pauseBtn.textContent=paused?"Resume":"Pause";last=performance.now()}
 function restart(){reset();running=false;paused=false;overlay.hidden=false;startBtn.textContent="Start adventure";draw()}
 startBtn.addEventListener("click",start);pauseBtn.addEventListener("click",pause);restartBtn.addEventListener("click",restart);
 window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowleft","arrowright"," ","arrowup","a","d","w"].includes(k))e.preventDefault();if(k==="arrowleft"||k==="a")keys.left=true;if(k==="arrowright"||k==="d")keys.right=true;if(k===" "||k==="arrowup"||k==="w")keys.jump=true});
 window.addEventListener("keyup",e=>{const k=e.key.toLowerCase();if(k==="arrowleft"||k==="a")keys.left=false;if(k==="arrowright"||k==="d")keys.right=false;if(k===" "||k==="arrowup"||k==="w")keys.jump=false});
 root.querySelectorAll("[data-drive]").forEach(b=>{const key=b.dataset.drive==="left"?"left":b.dataset.drive==="right"?"right":b.dataset.drive==="jump"?"jump":"action";b.addEventListener("pointerdown",e=>{e.preventDefault();keys[key]=true});["pointerup","pointercancel","pointerleave"].forEach(type=>b.addEventListener(type,()=>keys[key]=false))});
 if(help)help.textContent="2D fallback mode · A/D or arrows to move · SPACE / JUMP to leap · collect glowing items";
 reset();draw();
}
if(!THREE){fallback2DGame();return;}
const scene=new THREE.Scene();scene.background=new THREE.Color(cfg.bg);scene.fog=new THREE.Fog(cfg.fog,32,115);
const camera=new THREE.PerspectiveCamera(56,1,.1,220);camera.position.set(0,7,15);
let renderer;const lowPowerDevice=window.innerWidth<700||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
try{renderer=new THREE.WebGLRenderer({canvas,antialias:!lowPowerDevice,alpha:false,powerPreference:"high-performance"});}catch(e){fallback2DGame();return;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lowPowerDevice?1.1:1.5));renderer.shadowMap.enabled=!lowPowerDevice;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
if("outputColorSpace" in renderer)renderer.outputColorSpace=THREE.SRGBColorSpace;
scene.add(new THREE.HemisphereLight(0xeaf6ff,0x3c4650,2.1));
const sun=new THREE.DirectionalLight(0xfff1d7,2.35);sun.position.set(-10,18,12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const fill=new THREE.PointLight(mode==="crystal-quest"?0x9b7cff:mode==="ocean-rescue"?0x4bdfff:0xffd48a,1.3,55);fill.position.set(2,8,-9);scene.add(fill);
const mat=(c,r=.68,m=.04)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const mats={
 bark:mat(0x65402b),leaf:mat(0x236a3c),leaf2:mat(0x34874a),stone:mat(0x4b466a),crystal:mat(0x75eaff,.2,.35),gold:mat(0xffd34e,.25,.2),
 metal:mat(0x687f96,.38,.55),dark:mat(0x182431),glow:mat(0x42e8ff,.22,.35),sand:mat(0xc3a36b),coral:mat(0xe87978),seaweed:mat(0x2a9d83)
};
const floor=new THREE.Mesh(new THREE.PlaneGeometry(180,180),mat(cfg.floor,.92));floor.rotation.x=-Math.PI/2;floor.position.set(0,-.18,-35);floor.receiveShadow=true;scene.add(floor);
const groupStatic=new THREE.Group();scene.add(groupStatic);
const groupDynamic=new THREE.Group();scene.add(groupDynamic);
const playerGroup=new THREE.Group();scene.add(playerGroup);
const props=[],collectibles=[],hazards=[],enemies=[],shots=[],limbs=[],platforms=[];
let score=0,progress=0,lives=3,running=false,paused=false,raf=0,last=0,elapsed=0,spawn=0,vy=0,keys={},jumping=false,hitLock=0,playerX=0,playerZ=5,boost=0;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function mesh(geo,material,parent=groupStatic,x=0,y=0,z=0){const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function box(w,h,d,c,x,y,z,parent=groupStatic){return mesh(new THREE.BoxGeometry(w,h,d),typeof c==="number"?mat(c):c,parent,x,y,z);}
function sphere(r,c,x,y,z,parent=groupStatic,seg=16){return mesh(new THREE.SphereGeometry(r,seg,12),typeof c==="number"?mat(c):c,parent,x,y,z);}
function cylinder(rt,rb,h,c,x,y,z,parent=groupStatic,n=12){return mesh(new THREE.CylinderGeometry(rt,rb,h,n),typeof c==="number"?mat(c):c,parent,x,y,z);}
function cone(r,h,c,x,y,z,parent=groupStatic,n=8){return mesh(new THREE.ConeGeometry(r,h,n),typeof c==="number"?mat(c):c,parent,x,y,z);}
function addTree(x,z,scale=1){
 const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);groupStatic.add(g);
 cylinder(.25,.42,3.3,mats.bark,0,1.65,0,g,10);
 for(let i=0;i<3;i++){const crown=cone(1.45-i*.18,2.25,mat(i%2?0x2c7942:0x1d6339),0,3.1+i*1.05,0,g,9);crown.rotation.y=i*.45;}
 sphere(.18,0x8bcf69,.42,2.2,.1,g,8);
}
function addCrystal(x,y,z,scale=1){
 const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(scale);groupStatic.add(g);
 const c=mesh(new THREE.OctahedronGeometry(.62),mats.crystal,g,0,.65,0);c.scale.y=1.8;c.rotation.z=.12;
 const c2=mesh(new THREE.OctahedronGeometry(.32),mat(0x9a83ff,.2,.4),g,.55,.38,.1);c2.scale.y=1.5;
 const ring=mesh(new THREE.TorusGeometry(.82,.035,7,28),mat(0x63eaff,.22,.4),g,0,.6,0);ring.rotation.x=Math.PI/2;
}
function addFloatingIsland(x,y,z,size=1){
 const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(size);groupStatic.add(g);platforms.push({x:x,y:y+.3*size,z:z,r:1.8*size});
 const top=mesh(new THREE.CylinderGeometry(2.15,1.05,.6,7),mat(0x6c9870),g,0,0,0);top.rotation.y=.2;
 const rock=mesh(new THREE.ConeGeometry(1.45,2.8,7),mat(0x66788b),g,0,-1.55,0);rock.rotation.z=Math.PI;
 for(let i=0;i<3;i++)mesh(new THREE.OctahedronGeometry(.14),mats.gold,g,(i-1)*.7,.48,.2);
}
function makeCharacter(){
 const g=new THREE.Group(),robot=robotMode,diver=mode==="ocean-rescue",sky=platformMode;
 const skin=mat(robot?0x93a8b8:diver?0xe9c99e:0xc9875f,.72,.02);
 const cloth=mat(cfg.hero,.48,.12),trim=mat(robot?0x27384a:sky?0xf3c75b:0x263d39,.42,.15);
 const boot=mat(robot?0x303e51:0x3a3540,.5,.18),eye=mat(robot?0x4cf2ff:0x182a36,.2,.2);
 // legs and boots
 for(const side of [-1,1]){
  const leg=new THREE.Group();leg.position.set(side*.22,.56,0);g.add(leg);
  const thigh=mesh(new THREE.CylinderGeometry(.14,.17,.43,12),robot?trim:cloth,leg,0,-.12,0);
  const shin=mesh(new THREE.CylinderGeometry(.12,.14,.34,12),robot?mats.metal:skin,leg,0,-.47,.015);
  const foot=mesh(new THREE.BoxGeometry(.28,.16,.43),boot,leg,0,-.68,.11);
  limbs.push({node:leg,phase:side>0?Math.PI:0,kind:"leg"});
 }
 // torso shaped as jacket / armor
 const torso=mesh(robot?new THREE.BoxGeometry(.92,.88,.52):new THREE.CylinderGeometry(.32,.43,.9,12),cloth,g,0,1.18,0);
 const chest=mesh(new THREE.BoxGeometry(robot?1:.68,.27,.56),trim,g,0,1.38,.025);
 if(!robot){
  const belt=mesh(new THREE.CylinderGeometry(.37,.39,.12,12),mat(0x46382b),g,0,.86,0);
  const buckle=mesh(new THREE.BoxGeometry(.16,.15,.06),mats.gold,g,0,.86,.3);
 }
 // neck and detailed head
 cylinder(.13,.14,.2,skin,0,1.7,0,g,12);
 const head=mesh(new THREE.SphereGeometry(.34,20,16),robot?mats.metal:skin,g,0,2.02,.015);head.scale.set(1,1.12,.92);
 if(robot){
  const face=mesh(new THREE.BoxGeometry(.5,.24,.07),mats.dark,g,0,2.02,.31);
  for(const x of [-.13,.13])sphere(.055,mats.glow,x,2.03,.36,g,10);
  box(.12,.34,.12,mats.metal,0,2.42,0,g);sphere(.13,mats.glow,0,2.62,0,g,12);
  for(const x of [-.48,.48]){const shoulder=sphere(.23,mats.metal,x,1.46,0,g);shoulder.scale.set(1,1,.9);}
 }else{
  // hair cap, fringe and face
  const hair=mat(mode==="jungle-runner"?0x35251f:diver?0x523c31:0x6b3d2c);
  const cap=mesh(new THREE.SphereGeometry(.355,18,12,0,Math.PI*2,0,Math.PI*.57),hair,g,0,2.12,-.005);
  for(const x of [-.14,0,.14])sphere(.085,hair,x,2.22,.27,g,10);
  for(const x of [-.115,.115])sphere(.035,eye,x,2.03,.32,g,10);
  sphere(.025,mat(0xf7f0df),-.105,2.045,.35,g,8);sphere(.025,mat(0xf7f0df),.125,2.045,.35,g,8);
  const mouth=mesh(new THREE.BoxGeometry(.12,.025,.025),mat(0x754b42),g,0,1.91,.34);
 }
 // arms, hands and shoulder details
 for(const side of [-1,1]){
  const arm=new THREE.Group();arm.position.set(side*.49,1.48,0);g.add(arm);
  const upper=mesh(new THREE.CylinderGeometry(.12,.15,.43,12),robot?mats.metal:cloth,arm,0,-.2,0);upper.rotation.z=side*.12;
  const fore=mesh(new THREE.CylinderGeometry(.095,.12,.38,12),robot?trim:skin,arm,side*.025,-.56,.025);
  const hand=sphere(.13,robot?mats.metal:skin,side*.025,-.79,.09,arm,12);
  if(robot){const cuff=mesh(new THREE.TorusGeometry(.13,.035,6,16),mats.glow,arm,0,-.52,0);cuff.rotation.x=Math.PI/2;}
  limbs.push({node:arm,phase:side<0?Math.PI:0,kind:"arm"});
 }
 // themed gear
 if(runnerMode){
  const pack=box(.48,.55,.28,mat(0x8b5b32),0,1.18,-.36,g);pack.rotation.x=-.08;
  const strap=mesh(new THREE.TorusGeometry(.39,.045,7,24),mat(0xd2a65e),g,0,1.2,-.19);strap.rotation.x=Math.PI/2;
  const band=mesh(new THREE.TorusGeometry(.36,.055,7,24),mats.gold,g,0,1.68,0);band.rotation.x=Math.PI/2;
  if(mode==="snowboard-run"){const board=box(1.25,.12,.42,mat(0x237da9,.3,.35),0,.02,.12,g);board.rotation.y=.04;}
 }else if(mode==="crystal-quest"){
  const hood=mesh(new THREE.SphereGeometry(.39,16,12,0,Math.PI*2,0,Math.PI*.5),mat(0x283b70),g,0,2.12,-.08);
  const lantern=sphere(.13,0x8af5ff,.57,1.02,.12,g);const handle=cylinder(.025,.025,.3,mats.gold,.57,1.22,.12,g);
 }else if(sky){
  const cape=mesh(new THREE.ConeGeometry(.48,.95,5),mat(0xb7443e),g,0,1.1,-.47);cape.rotation.x=-.22;
  const scarf=mesh(new THREE.TorusGeometry(.36,.08,8,24),mats.gold,g,0,1.72,-.02);scarf.rotation.x=Math.PI/2;
 }else if(diver){
  const helmet=mesh(new THREE.SphereGeometry(.43,18,14),new THREE.MeshStandardMaterial({color:0x9beeff,transparent:true,opacity:.27,roughness:.12}),g,0,2.04,.02);
  const tank=box(.3,.68,.28,mat(0xe0a94f,.38,.4),0,1.2,-.42,g);
  for(const x of [-.19,.19])sphere(.08,mats.glow,x,1.22,-.42,g);
 }else{
  const shoulderL=sphere(.28,mat(0x718ba0,.4,.55),-.52,1.47,0,g);const shoulderR=sphere(.28,mat(0x718ba0,.4,.55),.52,1.47,0,g);
  const chestLight=mesh(new THREE.OctahedronGeometry(.16),mats.glow, g,0,1.3,.32);
  if(mode==="space-pilot"){for(const x of [-.28,.28]){const thruster=cylinder(.12,.18,.55,mat(0x415a78,.3,.5),x,.8,-.42,g,8);const flame=cone(.1,.48,mat(0x44d9ff,.25,.2),x,.35,-.42,g,8);}}
  for(const x of [-.62,.62]){const blade=mesh(new THREE.BoxGeometry(.12,.34,.12),mats.gold,g,x,1.53,0);blade.rotation.z=x*.5;}
 }
 g.userData.head=head;g.userData.limbs=limbs;return g;
}
const hero=makeCharacter();playerGroup.add(hero);playerGroup.position.set(0,0,5);
function addFruit(x,z){const g=new THREE.Group();sphere(.24,0xf3a63a,0,0,0,g,12);cylinder(.035,.04,.16,0x5d7936,0,.2,0,g,7);const leaf=mesh(new THREE.SphereGeometry(.12,8,6),mat(0x55a94c),g,.1,.25,0);leaf.scale.set(1,.35,.65);g.position.set(x,.95,z);groupDynamic.add(g);g.userData.spin=true;collectibles.push(g);}
function addStar(x,y,z){const g=new THREE.Group();const s=mesh(new THREE.OctahedronGeometry(.42),mats.gold,g,0,0,0);s.scale.y=1.25;mesh(new THREE.TorusGeometry(.58,.035,7,24),mat(0xffffff,.25,.2),g,0,0,0);g.position.set(x,y,z);groupDynamic.add(g);collectibles.push(g);}
function addTurtle(x,z){const g=new THREE.Group();const shell=mesh(new THREE.SphereGeometry(.52,16,12),mat(0x397f59),g,0,0,0);shell.scale.set(1.15,.55,.9);sphere(.23,0x8fc58b,.63,.02,.02,g,12);for(const x0 of [-.38,.38])for(const z0 of [-.28,.28]){const f=mesh(new THREE.SphereGeometry(.17,10,8),mat(0x78b88b),g,x0,-.16,z0);f.scale.set(1.5,.55,.75);}g.position.set(x,.48,z);groupDynamic.add(g);collectibles.push(g);}
function addDrone(x,z){const g=new THREE.Group();sphere(.36,mat(0xb54d5d,.35,.35),0,0,0,g);const eye=sphere(.13,mats.glow,0,.03,.3,g,10);for(let i=0;i<4;i++){const a=i*Math.PI/2;const arm=box(.5,.09,.12,mats.metal,Math.cos(a)*.48,0,Math.sin(a)*.48,g);arm.rotation.y=-a;}for(const x0 of [-.23,.23])sphere(.1,mats.gold,x0,-.25,0,g);g.position.set(x,.95,z);groupDynamic.add(g);enemies.push(g);}
function addHazard(kind,x,z){
 let o;
 if(kind==="log"){o=cylinder(.27,.27,2.6,mat(0x80502e),x,.42,z,groupDynamic,10);o.rotation.z=Math.PI/2;}
 else if(kind==="jelly"){o=new THREE.Group();sphere(.42,0xe67ec1,0,0,0,o,12);for(let i=0;i<6;i++){const t=cylinder(.035,.06,.7,mat(0xd99ce8),(i-2.5)*.13,-.55,0,o,6);t.rotation.z=(i-2.5)*.08;}o.position.set(x,.85,z);groupDynamic.add(o);}
 else{o=cone(.52,1.15,mat(0xb39be7),x,.52,z,groupDynamic,5);}
 hazards.push(o);
}
function addCoral(x,z){const g=new THREE.Group();g.position.set(x,0,z);groupStatic.add(g);for(let i=0;i<5;i++){const h=.8+Math.random()*1.3;const branch=cylinder(.09,.15,h,mat(i%2?0xe07879:0xf1a46f),(Math.random()-.5)*.65,h/2,0,g,7);branch.rotation.z=(Math.random()-.5)*.65;}for(let i=0;i<3;i++)sphere(.16,mat(0xf2c76c),(Math.random()-.5)*.7,.4+Math.random(),.12,g,8);}
function buildWorld(){
 if(runnerMode){
  for(let z=-62;z<18;z-=8){addTree(-8,z,.9+Math.random()*.3);addTree(8,z,.9+Math.random()*.3);}
  for(let i=0;i<10;i++){const x=(Math.random()-.5)*11;const rock=sphere(.55,mat(0x6d7950),x,.22,-10-i*6);rock.scale.set(1.4,.55,.8);}
  for(let i=0;i<4;i++)addHazard("log",[-3,0,3][i%3],-16-i*12);
  for(let i=0;i<8;i++)addFruit([-3,0,3][i%3],-12-i*7);
  if(mode==="volcano-runner"){for(let side of [-1,1]){for(let z=-55;z<10;z-=11){const peak=cone(3.1,7.5,mat(0x542b2a),side*8,3.7,z,groupStatic,7);peak.rotation.z=Math.PI;const glow=cone(1.35,2.8,mat(0xf05a24,.3,.1),side*8,1.3,z+1,groupStatic,7);glow.rotation.z=Math.PI;}}}
  if(mode==="snowboard-run"){for(let side of [-1,1]){for(let z=-55;z<12;z-=9){const trunk=cylinder(.18,.25,2.4,mat(0x76533b),side*8,1.2,z,groupStatic,8);cone(1.25,2.6,mat(0xf7fbff),side*8,3.1,z,groupStatic,8);cone(.9,2.0,mat(0x9ac9df),side*8,4.2,z,groupStatic,8);}}}
 }else if(mode==="crystal-quest"){
  for(let side of [-1,1]){for(let z=-40;z<15;z-=7){const stal=cone(1.0,3.2,mat(0x393251),side*(8+Math.random()*2),2,z,groupStatic,7);stal.rotation.z=Math.PI;const floorStal=cone(.75,2.2,mat(0x40375e),side*(8+Math.random()*2),1,z-3,groupStatic,7);}}
  for(let i=0;i<26;i++)addCrystal((Math.random()-.5)*15,.2+Math.random()*.5,-4-Math.random()*48,.5+Math.random()*.8);
  for(let i=0;i<10;i++)addHazard("spike",(Math.random()-.5)*13,-8-Math.random()*38);
 }else if(platformMode){
  groupStatic.children.filter(o=>o!==floor).forEach(o=>groupStatic.remove(o));
  addFloatingIsland(0,0,5,1.5);
  const pts=[[-3,1,-2],[2,2,-7],[5,3,-12],[1,4,-17],[-4,5,-22],[0,6,-28]];
  pts.forEach((p,i)=>{addFloatingIsland(p[0],p[1],p[2],.9);addStar(p[0],p[1]+1.5,p[2]);if(mode==="castle-climb"){for(const side of [-1,1]){const tower=box(.42,2.3,.42,mat(0x9c6b61),p[0]+side*1.25,p[1]+1.15,p[2]);const roof=cone(.48,.9,mat(0x6b3341),p[0]+side*1.25,p[1]+2.75,p[2],groupStatic,6);}}});
  for(let i=0;i<12;i++){const cloud=sphere(1.4,mat(0xe9f6ff,.95), (Math.random()-.5)*25,2+Math.random()*8,-8-Math.random()*35);cloud.scale.set(1.6,.42,1);}
  const portal=mesh(new THREE.TorusGeometry(1.2,.13,10,32),mats.glow,groupStatic,0,7.5,-34);portal.userData.portal=true;
 }else if(robotMode){
  const ring=mesh(new THREE.TorusGeometry(13,.24,10,64),mats.metal,groupStatic,0,.12,0);ring.rotation.x=Math.PI/2;
  const center=mesh(new THREE.CircleGeometry(9,48),mat(0x263d53,.5,.25),groupStatic,0,.015,0);center.rotation.x=-Math.PI/2;
  for(let i=0;i<16;i++){const a=i*Math.PI/8,x=Math.cos(a)*13,z=Math.sin(a)*13;const p=box(.65,2.6,.65,mats.metal,x,1.3,z);const light=box(.12,1.2,.12,mats.glow,x,1.3,z+.34);}
  for(let i=0;i<8;i++){const x=(Math.random()-.5)*18,z=(Math.random()-.5)*18;const crate=box(1.4,1.2,1.4,mat(0x40556a),x,.6,z);crate.rotation.y=Math.random();}
  for(let i=0;i<4;i++)addDrone((Math.random()-.5)*16,(Math.random()-.5)*16);
  if(mode==="space-pilot"){for(let i=0;i<90;i++){const star=sphere(.035+Math.random()*.045,mat(0xd5e9ff,.25), (Math.random()-.5)*48,2+Math.random()*22,-35+Math.random()*35,groupStatic,6);star.userData.star=true;}const planet=sphere(4,mat(0x334f83,.8),-15,10,-28,groupStatic,18);planet.scale.set(1,1,.7);}
 }else if(mode==="ocean-rescue"){
  const seabed=mesh(new THREE.PlaneGeometry(100,100),mat(0xc1a16b),groupStatic,0,-.13,0);seabed.rotation.x=-Math.PI/2;
  for(let i=0;i<18;i++)addCoral((Math.random()-.5)*24,-18+Math.random()*35);
  for(let i=0;i<22;i++){const x=(Math.random()-.5)*22,z=-25+Math.random()*40;const stem=cylinder(.08,.16,1.2,mats.seaweed,x,.6,z,groupStatic,7);stem.rotation.z=(Math.random()-.5)*.35;for(let j=0;j<3;j++)sphere(.1,0x3aa78a,x+(Math.random()-.5)*.5,1+j*.2,z,groupStatic,8);}
  for(let i=0;i<cfg.goal;i++)addTurtle((Math.random()-.5)*17,-5-Math.random()*30);
  for(let i=0;i<8;i++)addHazard("jelly",(Math.random()-.5)*18,-4-Math.random()*30);
  for(let i=0;i<38;i++){const b=sphere(.045+Math.random()*.06,mat(0xa9f5ff,.18), (Math.random()-.5)*20,.3+Math.random()*7,-35+Math.random()*45,groupStatic,7);b.userData.bubble=true;}
 }
}
function clearDynamic(){while(groupDynamic.children.length){const o=groupDynamic.children[groupDynamic.children.length-1];groupDynamic.remove(o);}collectibles.length=0;hazards.length=0;enemies.length=0;shots.length=0;}
function reset(){
 running=false;paused=false;cancelAnimationFrame(raf);clearDynamic();while(groupStatic.children.length)groupStatic.remove(groupStatic.children[groupStatic.children.length-1]);
 score=0;progress=0;lives=3;elapsed=0;spawn=0;vy=0;hitLock=0;playerX=0;playerZ=5;jumping=false;boost=0;platforms.length=0;
 playerGroup.position.set(0,platformMode?.3:0,5);hero.rotation.set(0,0,0);
 scoreEl.textContent="0";progressEl.textContent="0 / "+cfg.goal;
 overlay.hidden=false;overlay.querySelector("b").textContent=root.querySelector(".h3head h1").textContent;
 overlay.querySelector("span").textContent=cfg.help;startBtn.textContent="Start adventure";pauseBtn.textContent="Pause";
 buildWorld();renderer.render(scene,camera);
}
function finish(title,detail){running=false;cancelAnimationFrame(raf);overlay.hidden=false;overlay.querySelector("b").textContent=title;overlay.querySelector("span").textContent=detail+" · Score "+score;startBtn.textContent="Play again";}
function start(){if(running)return;overlay.hidden=true;running=true;paused=false;last=performance.now();try{canvas.focus({preventScroll:true});}catch{canvas.focus();}raf=requestAnimationFrame(loop);}
function resize(){const r=canvas.getBoundingClientRect(),w=Math.max(320,r.width),h=Math.max(220,r.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}
function shoot(){
 const target=enemies.slice().sort((a,b)=>a.position.distanceTo(playerGroup.position)-b.position.distanceTo(playerGroup.position))[0];
 const dir=target?V(target.position.x-playerGroup.position.x,0,target.position.z-playerGroup.position.z).normalize():V(0,0,-1);
 const s=sphere(.15,mats.glow,playerGroup.position.x,1.35,playerGroup.position.z-.5,groupDynamic,10);s.userData.v=dir;s.userData.life=2.5;shots.push(s);
}
function jump(){
 if(platformMode&&!jumping){vy=9;jumping=true;}
 else if((runnerMode||robotMode||mode==="crystal-quest")&&playerGroup.position.y<.16&&!jumping){vy=robotMode?7.2:8.2;jumping=true;}
 else if(mode==="ocean-rescue"){playerGroup.position.z=Math.max(-22,playerGroup.position.z-1.1);}else if(platformMode){if(jumping)vy=Math.max(vy,6.5);else jump();}
}
function action(){
 if(robotMode){shoot();return;}
 if(mode==="ocean-rescue"){const t=collectibles.find(o=>o.position.distanceTo(playerGroup.position)<2.8);if(t){groupDynamic.remove(t);collectibles.splice(collectibles.indexOf(t),1);progress++;score+=100;}return;}
 if(runnerMode){boost=1.15;return;}
 if(platformMode){jump();return;}
 if(mode==="crystal-quest"){const c=collectibles.find(o=>o.position.distanceTo(playerGroup.position)<2.5);if(c){groupDynamic.remove(c);collectibles.splice(collectibles.indexOf(c),1);progress++;score+=100;}}
}
function update(dt){
 elapsed+=dt;hitLock=Math.max(0,hitLock-dt);
 const left=keys.ArrowLeft||keys.a||keys.left,right=keys.ArrowRight||keys.d||keys.right,forward=keys.ArrowUp||keys.w||keys.up,back=keys.ArrowDown||keys.s||keys.down;
 const dx=((right?1:0)-(left?1:0)),dz=((back?1:0)-(forward?1:0));
 boost=Math.max(0,boost-dt);const move=(runnerMode?6:mode==="ocean-rescue"?5:7)*(boost>0?1.7:1);
 if(runnerMode){
  playerX=Math.max(-5,Math.min(5,playerX+dx*move*dt));playerGroup.position.x+=(playerX-playerGroup.position.x)*Math.min(1,dt*9);
  spawn+=dt;if(spawn>1.5){spawn=0;addHazard("log",[-4,0,4][Math.floor(Math.random()*3)],-48);if(Math.random()<.8)addFruit([-4,0,4][Math.floor(Math.random()*3)],-53);}
  [...hazards,...collectibles].forEach(o=>{o.position.z+=17*dt;if(o.position.z>10){groupDynamic.remove(o);const a=hazards.includes(o)?hazards:collectibles;const i=a.indexOf(o);if(i>=0)a.splice(i,1);}});
  hazards.forEach(o=>{if(Math.abs(o.position.z-playerGroup.position.z)<1.35&&Math.abs(o.position.x-playerGroup.position.x)<1.2&&playerGroup.position.y<.95&&hitLock<=0){lives--;hitLock=1.1;if(lives<=0)finish("Jungle run over","You used all three hearts");}});
  collectibles.forEach(o=>{if(o.position.distanceTo(playerGroup.position.clone().add(V(0,1,0)))<1.35){groupDynamic.remove(o);collectibles.splice(collectibles.indexOf(o),1);progress++;score+=25;}});
  if(keys[" "]||keys.jump){if(playerGroup.position.y<.12&&!jumping){vy=8.2;jumping=true;}}
  vy-=19*dt;playerGroup.position.y=Math.max(0,playerGroup.position.y+vy*dt);if(playerGroup.position.y===0){vy=0;jumping=false;}
 }else{
  playerGroup.position.x=Math.max(-11,Math.min(11,playerGroup.position.x+dx*move*dt));
  if(platformMode){playerGroup.position.z=Math.max(-34,Math.min(12,playerGroup.position.z+dz*move*dt));if((keys[" "]||keys.jump)&&!jumping){jump();}vy-=20*dt;const oldY=playerGroup.position.y;playerGroup.position.y+=vy*dt;if(vy<0){const land=platforms.find(p=>Math.abs(playerGroup.position.x-p.x)<p.r&&Math.abs(playerGroup.position.z-p.z)<p.r&&oldY>=p.y&&playerGroup.position.y<=p.y);if(land){playerGroup.position.y=land.y;vy=0;jumping=false;}}if(playerGroup.position.y< -5){playerGroup.position.set(0,.3,5);vy=0;jumping=false;lives--;}}
  else {playerGroup.position.z=Math.max(-22,Math.min(12,playerGroup.position.z+dz*move*dt));}
  if(!platformMode&&mode!=="ocean-rescue"&&jumping){vy-=20*dt;playerGroup.position.y=Math.max(0,playerGroup.position.y+vy*dt);if(playerGroup.position.y===0){vy=0;jumping=false;}}
  if(mode==="crystal-quest"){collectibles.forEach(o=>{o.rotation.y+=dt*1.5;if(o.position.distanceTo(playerGroup.position.clone().add(V(0,1,0)))<1.65){groupDynamic.remove(o);collectibles.splice(collectibles.indexOf(o),1);progress++;score+=100;}});hazards.forEach(o=>{if(o.position.distanceTo(playerGroup.position)<1.2&&hitLock<=0){lives--;hitLock=1.2;playerGroup.position.z+=1.5;}});}
  if(robotMode){
   spawn+=dt;if(spawn>2.1&&enemies.length<7){spawn=0;addDrone((Math.random()-.5)*19,(Math.random()-.5)*19);}
   enemies.forEach(e=>{const d=V(playerGroup.position.x-e.position.x,0,playerGroup.position.z-e.position.z),len=Math.max(.01,d.length());e.position.addScaledVector(d.normalize(),2.1*dt);e.rotation.y+=dt*2.2;if(len<1.35&&hitLock<=0){lives--;hitLock=1;}});
   shots.forEach(s=>{s.position.addScaledVector(s.userData.v,25*dt);s.userData.life-=dt;for(let i=enemies.length-1;i>=0;i--){if(s.position.distanceTo(enemies[i].position)<.9){groupDynamic.remove(enemies[i]);enemies.splice(i,1);groupDynamic.remove(s);shots.splice(shots.indexOf(s),1);progress++;score+=120;break;}}if(s.userData.life<=0&&shots.includes(s)){groupDynamic.remove(s);shots.splice(shots.indexOf(s),1);}});
  }
  if(mode==="ocean-rescue"){
   collectibles.forEach(o=>{o.rotation.y+=dt*.7;o.position.y=.48+Math.sin(elapsed*2+o.position.x)*.12;});
   hazards.forEach(o=>{o.position.x+=Math.sin(elapsed+o.position.z)*dt*.65;if(o.position.distanceTo(playerGroup.position)<1.25&&hitLock<=0){lives--;hitLock=1.1;playerGroup.position.z+=1.2;}});
   if(keys[" "]||keys.action){const t=collectibles.find(o=>o.position.distanceTo(playerGroup.position)<2.8);if(t){groupDynamic.remove(t);collectibles.splice(collectibles.indexOf(t),1);progress++;score+=100;}}
  }
 }
 if(lives<=0){finish("Adventure over","Your hero needs another try");return;}
 if(platformMode){collectibles.forEach(o=>{o.rotation.y+=dt*2;if(o.position.distanceTo(playerGroup.position)<1.7){groupDynamic.remove(o);collectibles.splice(collectibles.indexOf(o),1);progress++;score+=100;}});}
 if(robotMode&&keys.e&&elapsed%0.22<dt)shoot();
 hero.rotation.z+=(dx<0?.12:dx>0?-.12:0-hero.rotation.z)*Math.min(1,dt*6);
 limbs.forEach(l=>{const swing=Math.sin(elapsed*9+l.phase)*.55;l.node.rotation.x=(Math.abs(dx)+Math.abs(dz)>.05)?swing*.7:Math.sin(elapsed*2+l.phase)*.035;});
 if(hero.userData.head)hero.userData.head.rotation.y=Math.sin(elapsed*1.3)*.045;
 if(mode==="ocean-rescue")playerGroup.position.y=.12+Math.sin(elapsed*2)*.045;
 if(runnerMode){camera.position.lerp(V(playerGroup.position.x*.3,6.5,15),.06);camera.lookAt(playerGroup.position.x*.18,1.3,-7);}
 else if(platformMode){camera.position.lerp(V(playerGroup.position.x*.35,playerGroup.position.y+7,playerGroup.position.z+13),.08);camera.lookAt(playerGroup.position.x,playerGroup.position.y+1,playerGroup.position.z-5);}
 else {camera.position.lerp(V(playerGroup.position.x*.38,7,playerGroup.position.z+14),.07);camera.lookAt(playerGroup.position.x,1.2,playerGroup.position.z-5);}
 groupStatic.children.forEach(o=>{if(o.userData.bubble){o.position.y+=dt*.5;if(o.position.y>9)o.position.y=.2;}});
 score+=Math.floor(dt*(runnerMode?3:1));scoreEl.textContent=String(score);progressEl.textContent=progress+" / "+cfg.goal;
 if(progress>=cfg.goal){const titles={"jungle-runner":"Jungle champion!","volcano-runner":"Volcano escaped!","snowboard-run":"Snowboard champion!","crystal-quest":"Crystal master!","sky-platform":"Skybound victory!","castle-climb":"Castle conquered!","robot-arena":"Arena cleared!","space-pilot":"Space sector secured!","ocean-rescue":"Ocean hero!"};finish(titles[mode]||"Level complete","Objective completed");}
}
function loop(now){if(!running)return;const dt=Math.min(.04,(now-last)/1000||.016);last=now;update(dt);renderer.render(scene,camera);if(running)raf=requestAnimationFrame(loop);}
root.tabIndex=0;canvas.tabIndex=0;canvas.setAttribute("aria-label","3D game area. Use arrow keys or WASD. Touch controls are below.");
const clearKeys=()=>{keys={};};
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowleft","arrowright","arrowup","arrowdown"," "].includes(k))e.preventDefault();keys[e.key]=true;keys[k]=true;if(e.key===" ")jump();if(k==="e")action();});
window.addEventListener("keyup",e=>{keys[e.key]=false;keys[e.key.toLowerCase()]=false;});
window.addEventListener("blur",clearKeys);
root.querySelectorAll("[data-drive]").forEach(b=>{const k=b.dataset.drive;const down=e=>{e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId);}catch{}keys[k]=true;if(k==="action")action();if(k==="jump")jump();};const up=e=>{if(e)e.preventDefault();keys[k]=false;};b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("lostpointercapture",up);});
startBtn.addEventListener("click",start);restartBtn.addEventListener("click",()=>{reset();start();});
pauseBtn.addEventListener("click",()=>{if(!running&&!paused)return;paused=!paused;if(paused){running=false;cancelAnimationFrame(raf);pauseBtn.textContent="Resume";}else{running=true;pauseBtn.textContent="Pause";last=performance.now();raf=requestAnimationFrame(loop);}});
help.textContent=cfg.help;window.addEventListener("resize",resize);reset();resize();
})();