(()=>{'use strict';
const $=id=>document.getElementById(id),menu=$('menu'),race=$('race'),canvas=$('world'),result=$('result');
const ui={speed:$('speed'),distance:$('distance'),score:$('score'),cores:$('cores'),hull:$('hull'),hullBar:$('hullBar'),countdown:$('countdown'),message:$('raceMessage')};
let THREE=window.THREE,renderer,scene,camera,clock,state='menu',raf=0,last=0,player,roadMarks=[],buildings=[],traffic=[],pickups=[],particles=[],roadEdges=[],wheelMeshes=[];
let speed=0,distance=0,score=0,cores=0,hull=100,playerX=0,targetX=0,spawnTraffic=0,spawnPickup=0,damageFlash=0,shake=0,keys={},touch={left:false,right:false,gas:false,brake:false},best=Number(localStorage.getItem('haxbro_neon_racer_best')||0),banked=Number(localStorage.getItem('haxbro_neon_racer_cores')||0),countdownTimer=null;
$('bestScore').textContent=best.toLocaleString('en-IN');$('bankedCores').textContent=banked.toLocaleString('en-IN');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
function mat(color,emissive=0x000000,intensity=0,roughness=.45,metalness=.2){return new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:intensity,roughness,metalness})}
function box(w,h,d,material,x=0,y=0,z=0,parent=scene){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function makeCar(color=0xe72d9c,glow=0xff36c7){
 const g=new THREE.Group(),body=mat(color,glow,.22,.27,.55),glass=mat(0x102b46,0x168cff,.35,.16,.55),dark=mat(0x080b14),rubber=mat(0x030409),lamp=mat(0xc8ffff,0x5cf3ff,3,.15,.1),tail=mat(0xff4b80,0xff146c,3,.15,.1);
 box(1.55,.42,3.05,body,0,.65,0,g);box(1.27,.14,2.25,mat(0x15172b,glow,.4,.25,.4),0,.89,-.05,g);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.12,.55,1.48),glass);cabin.position.set(0,1.08,-.28);cabin.castShadow=true;g.add(cabin);
 box(1.62,.12,.22,dark,0,.48,1.48,g);box(1.62,.12,.22,dark,0,.48,-1.48,g);
 for(const x of [-.83,.83])for(const z of [-1.03,1.03]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.2,18),rubber);w.rotation.z=Math.PI/2;w.position.set(x,.34,z);g.add(w);wheelMeshes.push(w);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.205,12),mat(0x9ba4b9,glow,.7,.25,.8));hub.rotation.z=Math.PI/2;hub.position.copy(w.position);g.add(hub)}
 for(const x of [-.5,.5]){box(.32,.1,.06,lamp,x,.72,1.54,g);box(.3,.08,.05,tail,x,.72,-1.54,g)}
 const under=box(1.35,.035,2.7,mat(glow,glow,2,.3,.1),0,.27,0,g);under.material.transparent=true;under.material.opacity=.72;
 box(1.8,.08,.12,mat(glow,glow,2),0,.92,-1.36,g);
 return g;
}
function addBuilding(side,z){
 const h=rand(8,25),w=rand(3.4,6.2),d=rand(4,9),x=side*rand(9,18),hue=Math.random()>.5?0x173c62:0x30153f;
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 box(w,h,d,mat(hue,side>0?0x062f58:0x350a43,.22,.8,.25),0,h/2,0,g);
 const stripColor=side>0?0x45edff:0xff40c8;
 for(let y=1.5;y<h-1;y+=3.6){box(w*.72,.045,.035,mat(stripColor,stripColor,2.2,.2,.1),0,y,d/2+.03,g)}
 for(let y=1.7;y<h-1;y+=3.7)for(let xx=-w*.32;xx<w*.35;xx+=1.55){box(.45,.8,.035,mat(0x15304a,stripColor,Math.random()>.45?1.1:.25,.2,.1),xx,y,d/2+.04,g)}
 buildings.push(g);
}
function addTraffic(){
 const lane=[-3.35,0,3.35][Math.floor(Math.random()*3)],colors=[[0x1c7dbe,0x26cfff],[0x9b246c,0xff3dba],[0xc36a20,0xffa23e],[0x444b62,0x8c9dff]];
 const c=colors[Math.floor(Math.random()*colors.length)],car=makeCar(c[0],c[1]);car.scale.setScalar(rand(.88,1.02));car.position.set(lane,0,-135);car.userData.speed=rand(10,34);scene.add(car);traffic.push(car);
}
function addPickup(){
 const g=new THREE.Group(),ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.13,10,28),mat(0x5cf3ff,0x5cf3ff,3,.18,.7));ring.rotation.x=Math.PI/2;g.add(ring);
 const core=new THREE.Mesh(new THREE.OctahedronGeometry(.34,1),mat(0xffffff,0x5cf3ff,3,.16,.4));g.add(core);
 const light=new THREE.PointLight(0x5cf3ff,2,9);g.add(light);g.position.set([-3.35,0,3.35][Math.floor(Math.random()*3)],1.15,-130);scene.add(g);pickups.push(g);
}
function buildWorld(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x050510);scene.fog=new THREE.FogExp2(0x080817,.012);
 camera=new THREE.PerspectiveCamera(62,1,.1,260);camera.position.set(0,7.2,14);camera.lookAt(0,1,-14);
 scene.add(new THREE.HemisphereLight(0x9bdcff,0x160b2c,1.35));
 const key=new THREE.DirectionalLight(0x8edcff,1.8);key.position.set(-8,18,8);scene.add(key);
 const pink=new THREE.PointLight(0xff2bbd,65,85);pink.position.set(-8,7,-22);scene.add(pink);
 const blue=new THREE.PointLight(0x27dfff,65,85);blue.position.set(8,8,-48);scene.add(blue);
 const ground= new THREE.Mesh(new THREE.PlaneGeometry(260,300),mat(0x080b19));ground.rotation.x=-Math.PI/2;ground.position.set(0,-.22,-90);scene.add(ground);
 box(12,.18,260,mat(0x121525),0,-.08,-105);
 const edgeL=box(.16,.08,260,mat(0x4befff,0x20cfff,3),-6,.05,-105),edgeR=box(.16,.08,260,mat(0xff4bc8,0xff29ae,3),6,.05,-105);roadEdges=[edgeL,edgeR];
 for(let lane=-1;lane<=1;lane++){if(lane===0)continue;for(let z=-220;z<20;z+=13){const m=box(.095,.025,5,mat(lane<0?0x43dcff:0xff5bcc,lane<0?0x43dcff:0xff5bcc,1.6),lane*2,-.0,z);roadMarks.push(m)}}
 for(let i=0;i<34;i++){addBuilding(i%2?1:-1,-i*13-rand(0,8))}
 // distant skyline and stars
 for(let i=0;i<180;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(rand(.025,.07),5,5),mat(0x9ddfff,0x408cff,1.3));s.position.set(rand(-95,95),rand(8,65),rand(-230,-40));scene.add(s);particles.push(s)}
 player=makeCar(0xe927a4,0xff36c7);player.position.set(0,0,6);scene.add(player);
}
function init(){
 if(!THREE){$('resultTitle').textContent='3D ENGINE UNAVAILABLE';$('resultText').textContent='The browser could not load the 3D renderer. Refresh and try again.';result.hidden=false;return false}
 try{renderer=new THREE.WebGLRenderer({canvas,antialias:window.innerWidth>700,alpha:false,powerPreference:'high-performance'});}catch(e){$('resultTitle').textContent='3D RENDERER UNAVAILABLE';$('resultText').textContent='This browser could not start WebGL. Try updating the browser.';result.hidden=false;return false}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.setSize(window.innerWidth,window.innerHeight,false);renderer.shadowMap.enabled=window.innerWidth>700;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 buildWorld();clock=new THREE.Clock();return true;
}
function clearRun(){traffic.forEach(x=>scene.remove(x));pickups.forEach(x=>scene.remove(x));traffic=[];pickups=[];speed=0;distance=0;score=0;cores=0;hull=100;playerX=0;targetX=0;spawnTraffic=.8;spawnPickup=1.8;damageFlash=0;shake=0;player.position.x=0;player.rotation.z=0;keys={};touch={left:false,right:false,gas:false,brake:false};updateHud()}
function updateHud(){ui.speed.textContent=String(Math.round(speed)).padStart(3,'0');ui.distance.textContent=Math.floor(distance).toLocaleString('en-IN');ui.score.textContent=Math.floor(score).toLocaleString('en-IN');ui.cores.textContent=cores;ui.hull.textContent=Math.max(0,Math.round(hull))+'%';ui.hullBar.style.width=Math.max(0,hull)+'%'}
function startRace(){if(!renderer&&!init())return;menu.hidden=true;result.hidden=true;race.hidden=false;clearRun();state='countdown';ui.countdown.hidden=false;let n=3;ui.countdown.textContent='3';clearInterval(countdownTimer);countdownTimer=setInterval(()=>{n--;if(n>0)ui.countdown.textContent=String(n);else{clearInterval(countdownTimer);ui.countdown.hidden=true;state='running';last=performance.now();raf=requestAnimationFrame(loop)}},650)}
function finish(){if(state==='result')return;state='result';cancelAnimationFrame(raf);best=Math.max(best,Math.floor(score));banked+=cores;localStorage.setItem('haxbro_neon_racer_best',String(best));localStorage.setItem('haxbro_neon_racer_cores',String(banked));$('bestScore').textContent=best.toLocaleString('en-IN');$('bankedCores').textContent=banked.toLocaleString('en-IN');$('finalScore').textContent=Math.floor(score).toLocaleString('en-IN');$('finalCores').textContent=cores;$('finalDistance').textContent=Math.floor(distance).toLocaleString('en-IN')+' M';$('resultTitle').textContent=hull<=0?'GRID CRASHED':'NICE RUN';$('resultText').textContent=hull<=0?'The city took that one. Tune your line and go again.':'You carved through '+Math.floor(distance)+' metres of neon. The grid remembers.';race.hidden=true;result.hidden=false}
function setPaused(v){if(state!=='running'&&state!=='paused')return;state=v?'paused':'running';ui.message.hidden=!v;if(v)cancelAnimationFrame(raf);else{last=performance.now();raf=requestAnimationFrame(loop)}}
function loop(now){if(state!=='running')return;const dt=Math.min(.04,(now-last)/1000||.016);last=now;update(dt);renderer.render(scene,camera);if(state==='running')raf=requestAnimationFrame(loop)}
function update(dt){
 const left=keys.ArrowLeft||keys.a||touch.left,right=keys.ArrowRight||keys.d||touch.right,gas=keys.ArrowUp||keys.w||touch.gas,brake=keys.ArrowDown||keys.s||touch.brake;
 speed=clamp(speed+(gas?105:-18)-(brake?190:0),55,gas?295:220);if(!gas&&!brake)speed+=(145-speed)*dt*.55;
 const steer=(left?-1:0)+(right?1:0);targetX=clamp(targetX+steer*dt*(5.4+speed*.004),-4.25,4.25);playerX+=(targetX-playerX)*Math.min(1,dt*7.5);player.position.x=playerX;player.rotation.z+=(steer? -steer*.11:0-player.rotation.z)*Math.min(1,dt*5);
 const flow=(speed/3.6)*dt*1.25;distance+=flow;score+=flow*.85+speed*dt*.08;
 roadMarks.forEach(m=>{m.position.z+=flow;if(m.position.z>20)m.position.z=-220});
 buildings.forEach(b=>{b.position.z+=flow*.7;if(b.position.z>30)b.position.z-=460});
 particles.forEach(s=>{s.position.z+=flow*.35;if(s.position.z>18){s.position.z=-220;s.position.x=rand(-95,95);s.position.y=rand(8,65)}});
 camera.position.x+=(playerX*.17-camera.position.x)*dt*2;camera.position.y=7.2+Math.sin(now*.0015)*.07+shake*.06;camera.lookAt(playerX*.12,1,-14);
 spawnTraffic-=dt;if(spawnTraffic<=0){addTraffic();spawnTraffic=Math.max(.48,1.35-speed/430)*rand(.75,1.25)}
 spawnPickup-=dt;if(spawnPickup<=0){addPickup();spawnPickup=rand(1.3,2.3)}
 for(let i=traffic.length-1;i>=0;i--){const c=traffic[i];c.position.z+=flow*(.72+c.userData.speed/100);c.rotation.z=Math.sin(now*.0008+i)*.012;if(c.position.z>18){scene.remove(c);traffic.splice(i,1);continue}if(Math.abs(c.position.z-player.position.z)<2.3&&Math.abs(c.position.x-playerX)<1.55&&damageFlash<=0){hull-=24;damageFlash=1.1;shake=1;speed*=.62;scene.remove(c);traffic.splice(i,1);if(hull<=0){hull=0;updateHud();finish();return}}}
 for(let i=pickups.length-1;i>=0;i--){const c=pickups[i];c.position.z+=flow;c.rotation.y+=dt*2.5;if(c.position.z>18){scene.remove(c);pickups.splice(i,1);continue}if(Math.abs(c.position.z-player.position.z)<2.5&&Math.abs(c.position.x-playerX)<1.55){cores++;score+=250;scene.remove(c);pickups.splice(i,1)}}
 damageFlash=Math.max(0,damageFlash-dt);shake=Math.max(0,shake-dt*2.5);player.visible=damageFlash<=0||Math.floor(now/90)%2===0;updateHud();
}
function resize(){if(!renderer||!camera)return;const w=window.innerWidth,h=window.innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
$('startBtn').addEventListener('click',startRace);$('againBtn').addEventListener('click',startRace);$('menuBtn').addEventListener('click',()=>{result.hidden=true;menu.hidden=false;state='menu'});$('howBtn').addEventListener('click',()=>$('how').scrollIntoView({behavior:'smooth',block:'center'}));$('exitBtn').addEventListener('click',()=>{cancelAnimationFrame(raf);clearInterval(countdownTimer);race.hidden=true;menu.hidden=false;state='menu'});$('pauseBtn').addEventListener('click',()=>setPaused(true));$('resumeBtn').addEventListener('click',()=>setPaused(false));
document.querySelectorAll('[data-control]').forEach(b=>{const k=b.dataset.control;const on=e=>{e.preventDefault();touch[k]=true};const off=e=>{e.preventDefault();touch[k]=false};b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave','lostpointercapture'].forEach(ev=>b.addEventListener(ev,off))});
canvas.addEventListener('pointermove',e=>{if(state!=='running'||e.pointerType!=='touch')return;const r=canvas.getBoundingClientRect();targetX=clamp(((e.clientX-r.left)/r.width-.5)*8.5,-4.25,4.25)});
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys[e.key]=true;keys[e.key.toLowerCase()]=true;if(e.key==='Escape'){if(state==='running'||state==='paused')setPaused(true);else if(state==='menu'||state==='result')$('exitBtn').click()}if(e.key.toLowerCase()==='p'&&state==='running')setPaused(true)},{passive:false});
window.addEventListener('keyup',e=>{keys[e.key]=false;keys[e.key.toLowerCase()]=false});window.addEventListener('blur',()=>{keys={};touch={left:false,right:false,gas:false,brake:false}});window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='running')setPaused(true)});
})();