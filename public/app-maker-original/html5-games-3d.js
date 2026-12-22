(()=> {
"use strict";
const root=document.querySelector(".h3game");
if(!root||root.dataset.ready)return;
root.dataset.ready="1";
const THREE=window.THREE;
const canvas=root.querySelector("#h3canvas"),scoreEl=root.querySelector("#h3score"),speedEl=root.querySelector("#h3speed"),overlay=root.querySelector("#h3overlay"),startBtn=root.querySelector("#h3start"),pauseBtn=root.querySelector("#h3pause"),restartBtn=root.querySelector("#h3restart"),help=root.querySelector("#h3help");
if(!THREE||!canvas){if(help)help.textContent="3D renderer could not load. Refresh the preview and try again.";return;}
const mode=root.dataset.game3d||"city";
const scene=new THREE.Scene();scene.background=new THREE.Color(0x91b6d2);scene.fog=new THREE.Fog(0x91b6d2,45,190);
const camera=new THREE.PerspectiveCamera(62,1,.1,260);camera.position.set(0,7,13);camera.lookAt(0,0,-12);
let renderer;
const lowPowerDevice=window.innerWidth<700||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
try{renderer=new THREE.WebGLRenderer({canvas,antialias:!lowPowerDevice,alpha:false,powerPreference:"high-performance"});}catch(e){help.textContent="This device/browser could not start WebGL 3D.";return;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lowPowerDevice?1.1:1.5));renderer.shadowMap.enabled=!lowPowerDevice;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
scene.add(new THREE.HemisphereLight(0xe6f4ff,0x43515a,2.1));
const sun=new THREE.DirectionalLight(0xffffff,2.5);sun.position.set(-8,18,9);sun.castShadow=true;scene.add(sun);
const mat=(color,roughness=.7,metalness=.05)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const roadMat=mat(0x292f37),lineMat=mat(0xe9edf0),grassMat=mat(0x587c55),darkMat=mat(0x171c22),glassMat=new THREE.MeshStandardMaterial({color:0x8ac6dc,roughness:.2,metalness:.15});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,260),grassMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.16;ground.position.z=-90;ground.receiveShadow=true;scene.add(ground);
const road=new THREE.Mesh(new THREE.PlaneGeometry(11,240),roadMat);road.rotation.x=-Math.PI/2;road.position.set(0,-.08,-92);road.receiveShadow=true;scene.add(road);
for(const x of [-5.6,5.6]){const edge=new THREE.Mesh(new THREE.BoxGeometry(.16,.08,240),lineMat);edge.position.set(x,.02,-92);scene.add(edge);}
const laneMarks=[];
for(let lane=-1;lane<=1;lane++){if(lane===0)continue;for(let z=-205;z<15;z+=12){const m=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,5),lineMat);m.position.set(lane*1.83,.015,z);scene.add(m);laneMarks.push(m);}}
function car(color=0xe14b42){
 const group=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(1.45,.48,2.6),mat(color,.35,.22));body.position.y=.62;body.castShadow=true;group.add(body);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.08,.56,1.2),glassMat);cabin.position.set(0,1.08,-.12);cabin.castShadow=true;group.add(cabin);
 const bumper=new THREE.Mesh(new THREE.BoxGeometry(1.35,.16,.22),darkMat);bumper.position.set(0,.43,1.31);group.add(bumper);
 for(const x of [-.78,.78])for(const z of [-.86,.86]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.18,16),darkMat);w.rotation.z=Math.PI/2;w.position.set(x,.34,z);w.castShadow=true;group.add(w);}
 const lamp=mat(0xfff2bf,.2);for(const x of [-.48,.48]){const l=new THREE.Mesh(new THREE.BoxGeometry(.25,.12,.08),lamp);l.position.set(x,.69,1.34);group.add(l);}
 return group;
}
const player=car(mode==="taxi"?0xf1c644:mode==="parking"?0x3c8ce7:0x21a67a);player.position.set(0,0,5);scene.add(player);
const buildings=[];
for(let side of [-1,1])for(let i=0;i<18;i++){const h=4+Math.random()*16,w=3+Math.random()*4;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,3+Math.random()*5),mat([0x8999a6,0xc4b6a0,0x6d8794,0x9a9b91][i%4]));b.position.set(side*(9+Math.random()*9),h/2,-i*13-8);b.castShadow=true;scene.add(b);buildings.push(b);}
const objects=[];const coins=[];let score=0,speed=0,targetSpeed=24,lives=3,running=false,paused=false,raf=0,last=0,elapsed=0,playerX=0,keys={},steer=0,spawnClock=0,objective=0,hitCooldown=0;
const maxSpeed=mode==="parking"?16:mode==="drift"?34:mode==="taxi"?27:32;
function addObstacle(){
 const colors=[0xe45a49,0x4979bf,0xf0b94e,0x9b77c8];const o=car(colors[Math.floor(Math.random()*colors.length)]);
 o.position.set([-3.7,0,3.7][Math.floor(Math.random()*3)],0,-125);o.userData.kind="traffic";scene.add(o);objects.push(o);
}
function addPickup(){const g=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(.52,.12,8,24),mat(mode==="taxi"?0xf6d45c:0x43d6a1,.3,.3));ring.rotation.x=Math.PI/2;g.add(ring);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.8,8),mat(0xffffff));stem.position.y=.4;g.add(stem);g.position.set([-3.7,0,3.7][Math.floor(Math.random()*3)],.8,-120);scene.add(g);coins.push(g);}
function reset(){for(const o of [...objects,...coins])scene.remove(o);objects.length=0;coins.length=0;score=0;speed=0;targetSpeed=maxSpeed*.62;lives=3;elapsed=0;playerX=0;steer=0;spawnClock=0;objective=0;hitCooldown=0;player.position.x=0;player.rotation.z=0;scoreEl.textContent="0";speedEl.textContent="0";overlay.hidden=false;overlay.querySelector("b").textContent=root.querySelector(".h3head h1").textContent;overlay.querySelector("span").textContent="3D road ready. Start driving!";startBtn.textContent="Start driving";running=false;paused=false;pauseBtn.textContent="Pause";renderer.render(scene,camera);}
function finish(message){running=false;cancelAnimationFrame(raf);overlay.hidden=false;overlay.querySelector("b").textContent=message;overlay.querySelector("span").textContent="Score: "+score+" · Drive again to improve your result.";startBtn.textContent="Drive again";}
function start(){if(running)return;overlay.hidden=true;running=true;paused=false;last=performance.now();raf=requestAnimationFrame(loop);}
function resize(){const r=canvas.getBoundingClientRect();const w=Math.max(320,r.width),h=Math.max(220,r.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}
function update(dt){
 elapsed+=dt;hitCooldown=Math.max(0,hitCooldown-dt);const left=keys.ArrowLeft||keys.a||keys.left||steer<-.15,right=keys.ArrowRight||keys.d||keys.right||steer>.15,accelerate=keys.ArrowUp||keys.w||keys.up,brake=keys.ArrowDown||keys.s||keys.down;
 if(accelerate)targetSpeed=Math.min(maxSpeed,targetSpeed+24*dt);else if(brake)targetSpeed=Math.max(5,targetSpeed-34*dt);else targetSpeed+=(maxSpeed*.62-targetSpeed)*.12;
 speed+=(targetSpeed-speed)*Math.min(1,dt*2.2);
 playerX+=(left?-1:0)*dt*4.6+(right?1:0)*dt*4.6;playerX=Math.max(-4.1,Math.min(4.1,playerX));player.position.x+=(playerX-player.position.x)*Math.min(1,dt*8);player.rotation.z+=(left?.1:right?-.1:0-player.rotation.z)*Math.min(1,dt*5);
 camera.position.x+=(player.position.x*.18-camera.position.x)*dt*2;camera.lookAt(player.position.x*.12,0,-12);
 const move=speed*dt;
 for(const m of laneMarks){m.position.z+=move;if(m.position.z>12)m.position.z=-205;}
 for(const b of buildings){b.position.z+=move*.72;if(b.position.z>20)b.position.z-=234;}
 spawnClock+=dt;if(spawnClock>(mode==="parking"?2.2:Math.max(.65,1.65-speed/45))){spawnClock=0;addObstacle();if(Math.random()<.42)addPickup();}
 for(let i=objects.length-1;i>=0;i--){const o=objects[i];o.position.z+=move;if(o.position.z>13){scene.remove(o);objects.splice(i,1);score+=2;continue;}if(hitCooldown<=0&&Math.abs(o.position.z-player.position.z)<2.15&&Math.abs(o.position.x-player.position.x)<1.25){lives--;hitCooldown=1.1;scene.remove(o);objects.splice(i,1);if(lives<=0){finish("Drive ended");return;}}}
 for(let i=coins.length-1;i>=0;i--){const o=coins[i];o.position.z+=move;o.rotation.y+=dt*2;if(o.position.z>13){scene.remove(o);coins.splice(i,1);continue;}if(Math.abs(o.position.z-player.position.z)<2.3&&Math.abs(o.position.x-player.position.x)<1.4){score+=mode==="taxi"?50:25;objective++;scene.remove(o);coins.splice(i,1);}}
 if(mode==="parking"&&elapsed>42){finish(objective>=1?"Perfect parking!":"Parking challenge complete");return;}
 if(mode==="taxi"&&objective>=5){finish("Passenger delivered!");return;}
 score+=Math.floor(speed*dt*.08);scoreEl.textContent=String(score);speedEl.textContent=String(Math.round(speed*3.6))+" km/h";
}
function loop(now){if(!running)return;const dt=Math.min(.04,(now-last)/1000||.016);last=now;update(dt);renderer.render(scene,camera);if(running)raf=requestAnimationFrame(loop);}
function setSteer(v){steer=v;}
canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture?.(e.pointerId);setSteer((e.clientX-canvas.getBoundingClientRect().left)/canvas.clientWidth<.5?-.5:.5);});
canvas.addEventListener("pointerup",()=>setSteer(0));canvas.addEventListener("pointerleave",()=>setSteer(0));
root.tabIndex=0;canvas.tabIndex=0;
const clearKeys=()=>{keys={};steer=0;};
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowleft","arrowright","arrowup","arrowdown"," "].includes(k))e.preventDefault();keys[e.key]=true;keys[k]=true;});
window.addEventListener("keyup",e=>{keys[e.key]=false;keys[e.key.toLowerCase()]=false;});window.addEventListener("blur",clearKeys);
root.querySelectorAll("[data-drive]").forEach(b=>{const raw=b.dataset.drive,k=raw==="jump"?"up":raw==="action"?"down":raw;const down=e=>{e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId);}catch{}keys[k]=true;};const up=e=>{if(e)e.preventDefault();keys[k]=false;};b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("lostpointercapture",up);});
startBtn.addEventListener("click",start);restartBtn.addEventListener("click",()=>{reset();start();});pauseBtn.addEventListener("click",()=>{if(!running&&!paused)return;paused=!paused;if(paused){running=false;cancelAnimationFrame(raf);pauseBtn.textContent="Resume";}else{running=true;pauseBtn.textContent="Pause";last=performance.now();raf=requestAnimationFrame(loop);}});
help.textContent=({city:"City Drive · steer around traffic and collect route tokens",highway:"Highway Drive · accelerate, brake and dodge traffic",parking:"Parking Pro · steer carefully and collect the parking marker",drift:"Drift Circuit · weave through the road and score distance",taxi:"Taxi Mission · collect five passenger markers to complete the trip"})[mode]||"Arrow keys / WASD · touch controls · ↑ accelerate · ↓ brake";
const jumpControl=root.querySelector('[data-drive="jump"]'),actionControl=root.querySelector('[data-drive="action"]');if(jumpControl)jumpControl.textContent="ACCELERATE";if(actionControl)actionControl.textContent="BRAKE";
window.addEventListener("resize",resize);reset();resize();
})();