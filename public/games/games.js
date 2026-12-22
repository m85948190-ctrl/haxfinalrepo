const THREE_URL="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
let THREEPromise=null,engine=null,currentGame=null,currentDifficulty="EASY",overlayPause=false;
const $=id=>document.getElementById(id);
const menu=$("menu"),gameView=$("gameView"),viewport=$("gameViewport"),overlay=$("gameOverlay");
const keys=new Set();
const titles={sniper:"SILENT VECTOR",doctor:"DOCTOR DRIVING"};
const controlText={sniper:"AIM WITH POINTER · TAP / CLICK TO FIRE · FIVE LEVELS",doctor:"A / D OR ← / → STEER · W / ↑ ACCELERATE · S / ↓ BRAKE · SPACE HANDBRAKE"};
function loadThree(){if(!THREEPromise)THREEPromise=import(THREE_URL).then(m=>m).catch(e=>{THREEPromise=null;throw e});return THREEPromise}
function bestFor(id){try{return Number(localStorage.getItem("haxbro-best-"+id)||0)}catch{return 0}}
function saveBest(id,value){try{const next=Math.max(bestFor(id),Math.floor(value));localStorage.setItem("haxbro-best-"+id,String(next));return next}catch{return Math.floor(value)}}
function showOverlay(kicker,title,copy,button="PLAY AGAIN ↗",mode="over"){
 overlayPause=mode==="pause";$("overlayKicker").textContent=kicker;$("overlayTitle").textContent=title;$("overlayText").textContent=copy;$("restartBtn").textContent=button;$("gameStatus").textContent=mode==="pause"?"PAUSED":"COMPLETE";overlay.hidden=false;
}
function updateMetric(label1,value1,label2,value2,label3,value3){
 $("metricOneLabel").textContent=label1;$("metricOne").textContent=String(value1);
 $("metricTwoLabel").textContent=label2;$("metricTwo").textContent=String(value2);
 $("metricThreeLabel").textContent=label3;$("metricThree").textContent=String(value3);
}
function makeControls(id){
 const defs={
  sniper:[["fire","FIRE"]],
  doctor:[["left","◀"],["brake","BRAKE"],["gas","ACCELERATE"],["right","▶"]]
 };
 const root=$("mobileControls");root.innerHTML="";
 for(const [action,label] of defs[id]){
  const b=document.createElement("button");b.type="button";b.textContent=label;if(action==="jump"||action==="gas"||action==="fire")b.className="primary-control";
  const down=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);engine?.action(action,true)};
  const up=e=>{e.preventDefault();engine?.action(action,false)};
  b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("pointerleave",up);root.appendChild(b);
 }
}
async function startGame(id){
 if(engine){engine.destroy();engine=null}
 currentGame=id;keys.clear();menu.hidden=true;gameView.hidden=false;overlay.hidden=true;$("gameTitle").textContent=titles[id];$("gameStatus").textContent="LOADING 3D WORLD";$("controlHint").textContent=controlText[id];$("difficultyBar").hidden=id!=="fighter";$("crosshair").hidden=id!=="sniper";
 makeControls(id);updateMetric("SCORE","0","HEALTH","100%","BEST",bestFor(id));
 try{const THREE=await loadThree();engine=createEngine(THREE,id);$("gameStatus").textContent=id==="doctor"?"MISSION 1 / 5 · CITY DRIVE":"IN GAME"}
 catch(e){showOverlay("3D ENGINE","WORLD DID NOT LOAD","The 3D renderer could not load. Check your connection and try again.","RETRY ↗")}
}
function exitGame(){if(engine){engine.destroy();engine=null}currentGame=null;keys.clear();gameView.hidden=true;menu.hidden=false;overlay.hidden=true}
$("exitBtn").addEventListener("click",exitGame);
$("pauseBtn").addEventListener("click",()=>{if(!engine)return;engine.pause(true);showOverlay("RUN SUSPENDED","PAUSED","The world is waiting. Resume when you're ready.","RESUME ↗","pause")});
$("restartBtn").addEventListener("click",()=>{if(overlayPause&&engine){overlayPause=false;engine.pause(false);overlay.hidden=true;$("gameStatus").textContent="IN GAME"}else startGame(currentGame)});
$("overlayBackBtn").addEventListener("click",exitGame);
document.querySelectorAll("[data-game]").forEach(b=>b.addEventListener("click",()=>startGame(b.dataset.game)));
document.querySelectorAll("[data-difficulty]").forEach(b=>b.addEventListener("click",()=>{currentDifficulty=b.dataset.difficulty;document.querySelectorAll("[data-difficulty]").forEach(x=>x.classList.toggle("active",x===b));if(engine)engine.setDifficulty(currentDifficulty)}));

function createGameEngine(T,id){
 const host=viewport,scene=new T.Scene();
 const pal={
  neon:{bg:0x070b18,floor:0x111a2d,glow:0x19dfff},
  fighter:{bg:0x100b13,floor:0x211721,glow:0xff624d},
  doctor:{bg:0x07121b,floor:0x1b2630,glow:0x55dfff},
  sniper:{bg:0x0c1017,floor:0x202d25,glow:0xb9a0ff},
  royale:{bg:0x10100d,floor:0x263326,glow:0xffc36f}
 }[id];
 scene.background=new T.Color(pal.bg);scene.fog=new T.Fog(pal.bg,id==="sniper"?32:24,id==="sniper"?110:100);
 const camera=new T.PerspectiveCamera(id==="sniper"?48:64,1,.1,240);
 const renderer=new T.WebGLRenderer({antialias:window.innerWidth>700,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));renderer.shadowMap.enabled=window.innerWidth>700;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;host.appendChild(renderer.domElement);
 scene.add(new T.HemisphereLight(0xb8d5ff,0x18202b,1.7));
 const key=new T.DirectionalLight(0xffffff,2.1);key.position.set(-7,14,9);key.castShadow=window.innerWidth>700;key.shadow.mapSize.set(1024,1024);scene.add(key);
 const glow=new T.PointLight(pal.glow,id==="doctor"?24:30,55);glow.position.set(0,7,-10);scene.add(glow);
 const mat=(c,e=0x000000,i=0,m=.3,r=.4)=>new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:i,metalness:m,roughness:r});
 const box=(w,h,d,c,e=0x000000,i=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c,e,i));o.castShadow=true;o.receiveShadow=true;return o};
 const addBox=(p,w,h,d,c,x,y,z,e=0x000000,i=0)=>{const o=box(w,h,d,c,e,i);o.position.set(x,y,z);p.add(o);return o};
 const ground=new T.Mesh(new T.PlaneGeometry(150,190),mat(pal.floor));ground.rotation.x=-Math.PI/2;ground.position.z=-42;ground.receiveShadow=true;scene.add(ground);
 let active=true,paused=false,frame=0,last=performance.now(),elapsed=0,uiAt=0;
 let score=0,hp=100,foeHp=100,kills=0,level=1,driveMission=1,ammo=9,targetsLeft=0,speed=18,distance=0,shards=0,playerX=0,lane=1,vertical=0,vy=0,slide=0,fireDelay=0,enemyDelay=1.5,spawnDelay=0,aimX=0,aimY=2,playerAction=0,playerActionUntil=0,enemyActionUntil=0;
 const objects=[],hazards=[],pickups=[],targets=[],bots=[],shots=[],traffic=[],buildings=[],runnerLimbs=[];
 let player=null,enemy=null,runner=null,steeringWheel=null,levelTimer=0;
 const resize=()=>{const w=Math.max(1,host.clientWidth||innerWidth),h=Math.max(1,host.clientHeight||innerHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};const ro=new ResizeObserver(resize);ro.observe(host);resize();
 function updateHud(){
  if(id==="neon")updateMetric("DISTANCE",Math.floor(score)+" M","SHARDS",shards,"BEST",bestFor(id));
  else if(id==="fighter")updateMetric("SCORE",Math.floor(score),"HULL",hp+"%","OPPONENT",foeHp+"%");
  else if(id==="doctor")updateMetric("DISTANCE",distance.toFixed(2)+" KM","SPEED",Math.round(speed)+" KM/H","DAMAGE",(100-hp)+"%");
  else if(id==="sniper")updateMetric("SCORE",Math.floor(score),"LEVEL",level+"/5","AMMO",ammo);
  else updateMetric("SCORE",Math.floor(score),"HULL",hp+"%","RIVALS",bots.filter(b=>b.root.visible).length);
 }
 function gameOver(title,copy){
  if(!active)return;active=false;const best=saveBest(id,score);updateHud();showOverlay("GAME COMPLETE",title,copy,"PLAY AGAIN ↗");$("metricThree").textContent=best;
 }
 function addArena(wide=22){
  const f=new T.Mesh(new T.PlaneGeometry(wide,wide*1.55),mat(pal.floor));f.rotation.x=-Math.PI/2;f.position.z=-8;scene.add(f);
  const ring=new T.Mesh(new T.TorusGeometry(wide*.37,.07,8,64),mat(pal.glow,pal.glow,2));ring.rotation.x=Math.PI/2;ring.position.set(0,.12,-7);scene.add(ring);
  for(const x of [-wide/2,wide/2]){const wall=box(.35,3,wide*1.5,0x1b2733,pal.glow,.5);wall.position.set(x,1,-8);scene.add(wall)}
 }
 function makeHuman(x,z,color,accent){
  const root=new T.Group();scene.add(root);root.position.set(x,0,z);
  const armor=mat(color,accent,.16,.68,.28),alloy=mat(0xb4c6cc,accent,.16,.72,.25),joint=mat(0x384553,accent,.32,.62,.3),skin=mat(0xd9b99a,0x25170f,.04,.08,.58),glowMat=mat(accent,accent,2.2,.35,.24);
  const torso=new T.Group();root.add(torso);
  const stomach=new T.Mesh(new T.SphereGeometry(1,20,16),armor);stomach.scale.set(.31,.32,.23);stomach.position.y=1.16;torso.add(stomach);
  const chest=new T.Mesh(new T.SphereGeometry(1,24,18),alloy);chest.scale.set(.49,.34,.29);chest.position.y=1.57;chest.castShadow=true;torso.add(chest);
  addBox(torso,.13,.38,.06,accent,0,1.55,.285,accent,1.1);addBox(torso,.68,.12,.34,0x18212d,0,.91,0,accent,.5);
  const head=new T.Group();head.position.set(0,2.08,0);root.add(head);
  addBox(head,.43,.53,.31,0x26313b,0,0,-.02);
  const shape=new T.Shape();shape.moveTo(0,.36);shape.bezierCurveTo(.15,.35,.27,.22,.27,.04);shape.bezierCurveTo(.26,-.13,.13,-.31,0,-.35);shape.bezierCurveTo(-.13,-.31,-.26,-.13,-.27,.04);shape.bezierCurveTo(-.27,.22,-.15,.35,0,.36);
  const face=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.035,bevelThickness:.035,curveSegments:12}),skin);face.position.set(0,-.01,.13);head.add(face);
  addBox(head,.085,.035,.035,0x101a23,-.105,.055,.31,accent,1.1);addBox(head,.085,.035,.035,0x101a23,.105,.055,.31,accent,1.1);
  addBox(head,.11,.035,.025,0x49352f,-.105,.105,.305);addBox(head,.11,.035,.025,0x49352f,.105,.105,.305);
  const nose=new T.Mesh(new T.ConeGeometry(.045,.14,4),skin);nose.rotation.x=Math.PI/2;nose.position.set(0,-.025,.34);head.add(nose);addBox(head,.12,.025,.028,0x2a1b1b,0,-.16,.31);
  const earL=new T.Mesh(new T.SphereGeometry(.075,10,8),skin);earL.position.set(-.27,-.02,.08);head.add(earL);const earR=earL.clone();earR.position.x=.27;head.add(earR);addBox(head,.42,.11,.34,0x18212c,0,.31,-.01,accent,.18);
  const arms=[],forearms=[],hands=[],fingers=[],legs=[],shins=[];
  for(const side of [-1,1]){
   const arm=new T.Group();arm.position.set(side*.51,1.72,0);root.add(arm);arms.push(arm);
   const shoulder=new T.Mesh(new T.SphereGeometry(.18,14,12),armor);shoulder.scale.set(1.15,1,.95);arm.add(shoulder);
   const upper=new T.Mesh(new T.CapsuleGeometry(.105,.29,5,10),alloy);upper.position.y=-.25;arm.add(upper);
   const elbow=new T.Mesh(new T.SphereGeometry(.105,12,10),joint);elbow.position.y=-.48;arm.add(elbow);
   const fore=new T.Group();fore.position.y=-.49;arm.add(fore);forearms.push(fore);
   const forearm=new T.Mesh(new T.CapsuleGeometry(.09,.27,5,10),armor);forearm.position.y=-.18;fore.add(forearm);
   const cuff=new T.Mesh(new T.TorusGeometry(.095,.023,7,18),glowMat);cuff.position.y=-.32;fore.add(cuff);
   const hand=new T.Group();hand.position.set(0,-.39,.025);fore.add(hand);hands.push(hand);
   const palm=new T.Mesh(new T.BoxGeometry(.15,.14,.09),skin);palm.position.y=-.04;hand.add(palm);const row=[];
   for(let f=0;f<4;f++){const finger=new T.Group();finger.position.set((f-1.5)*.043,-.105,.005);hand.add(finger);const a=new T.Mesh(new T.CapsuleGeometry(.018,.052,3,7),skin);a.position.y=-.04;finger.add(a);const b=new T.Mesh(new T.CapsuleGeometry(.015,.043,3,7),skin);b.position.y=-.105;finger.add(b);row.push(finger)}
   const thumb=new T.Mesh(new T.CapsuleGeometry(.023,.07,3,7),skin);thumb.position.set(side*.095,-.06,.015);thumb.rotation.z=side*-.8;hand.add(thumb);fingers.push(row);
   const leg=new T.Group();leg.position.set(side*.22,.95,0);root.add(leg);legs.push(leg);
   const thigh=new T.Mesh(new T.CapsuleGeometry(.14,.33,5,10),armor);thigh.position.y=-.22;leg.add(thigh);
   const knee=new T.Mesh(new T.SphereGeometry(.12,12,10),alloy);knee.position.y=-.46;leg.add(knee);
   const shin=new T.Group();shin.position.y=-.48;leg.add(shin);shins.push(shin);
   const calf=new T.Mesh(new T.CapsuleGeometry(.105,.3,5,10),alloy);calf.position.y=-.17;shin.add(calf);
   addBox(shin,.06,.22,.045,accent,0,-.18,.105,accent,1.6);addBox(shin,.26,.16,.4,0x111a25,0,-.39,.1);addBox(shin,.27,.035,.42,accent,0,-.48,.1,accent,1.7);
  }
  const hit=addBox(root,.95,2.45,.68,0xffffff,0,1.22,0);hit.material.transparent=true;hit.material.opacity=0;hit.material.colorWrite=false;hit.material.depthWrite=false;hit.castShadow=false;
  return {root,arms,forearms,hands,fingers,legs,shins,hit,animate(t,action=0){const swing=Math.sin(t*7);legs.forEach((l,i)=>l.rotation.x=swing*(i===0?-.42:.42));arms.forEach((a,i)=>{a.rotation.x=action>0?-.95+action*.08:-swing*.24;a.rotation.z=(i===0?-.12:.12)+(action>0?(i===0?-.45:.45):0)});forearms.forEach((f,i)=>f.rotation.x=action>0?-.85:-.16+Math.max(0,swing)*(i===0?.28:.28));hands.forEach(h=>h.rotation.x=action>0?-.25:.08);shins.forEach((s,i)=>s.rotation.x=Math.max(0,swing)*(i===0?-.46:.46));fingers.forEach(row=>row.forEach((f,i)=>f.rotation.x=.08+Math.sin(t*4+i)*.03));head.rotation.y=Math.sin(t*1.4)*.04;torso.rotation.z=Math.sin(t*3)*.018}};
 }
 // Unused prototype helpers removed; createNeonRunner() below is the production rig.
 // The original NEON RIFT runner rig, with articulated shoulder/elbow/hand and knee joints.
 function createNeonRunner(){
  const root=new T.Group();scene.add(root);const rig=new T.Group();root.add(rig);
  const armor=mat(0x1a2c46,0x072d4a,.8),alloy=mat(0xa8c7d5,0x16394d,.45),joint=mat(0x080f1b,0x071b2b,.35),glowMat=mat(0x65f5ff,0x18dff5,2.7);
  const profile=[new T.Vector2(.2,-.52),new T.Vector2(.25,-.4),new T.Vector2(.29,-.2),new T.Vector2(.37,.02),new T.Vector2(.44,.25),new T.Vector2(.4,.43),new T.Vector2(.31,.53)];
  const torso=new T.Mesh(new T.LatheGeometry(profile,24),armor);torso.position.y=1.34;torso.castShadow=true;rig.add(torso);
  for(const sx of [-1,1]){const chest=new T.Mesh(new T.SphereGeometry(1,18,14),alloy);chest.scale.set(.235,.19,.105);chest.position.set(sx*.205,1.57,-.315);rig.add(chest)}
  const core=new T.Mesh(new T.OctahedronGeometry(.13,1),glowMat);core.position.set(0,1.55,-.39);rig.add(core);addBox(rig,.55,.12,.38,0xd28c43,0,.98,0,0xff9d35,1.2);
  const head=new T.Group();head.position.y=2.08;rig.add(head);const skull=new T.Mesh(new T.SphereGeometry(.28,20,16),alloy);skull.scale.set(1,1.12,.9);head.add(skull);addBox(head,.4,.105,.08,0x06111d,0,.015,-.245,0x1deaff,3);const antenna=new T.Mesh(new T.CylinderGeometry(.018,.025,.2,8),glowMat);antenna.position.y=.36;head.add(antenna);
  const limbs=[];
  for(const side of [-1,1]){
   const arm=new T.Group();arm.position.set(side*.47,1.73,0);rig.add(arm);const shoulder=new T.Mesh(new T.SphereGeometry(.19,14,12),alloy);shoulder.scale.set(1.2,.9,.9);arm.add(shoulder);const upper=new T.Mesh(new T.CapsuleGeometry(.095,.29,4,9),armor);upper.position.y=-.25;arm.add(upper);const elbow=new T.Mesh(new T.SphereGeometry(.105,12,10),mat(0xd18b48,0xff9d35,.7));elbow.position.y=-.48;arm.add(elbow);
   const forearm=new T.Group();forearm.position.y=-.49;arm.add(forearm);const fore=new T.Mesh(new T.CapsuleGeometry(.085,.27,4,9),alloy);fore.position.y=-.19;forearm.add(fore);const cuff=new T.Mesh(new T.TorusGeometry(.09,.025,6,16),glowMat);cuff.position.y=-.34;forearm.add(cuff);
   const hand=new T.Group();hand.position.set(0,-.4,-.015);forearm.add(hand);const palm=new T.Mesh(new T.SphereGeometry(1,12,10),armor);palm.scale.set(.095,.105,.065);palm.position.y=-.045;hand.add(palm);const fingers=[];
   for(let f=0;f<4;f++){const finger=new T.Group();finger.position.set((f-1.5)*.047,-.105,-.005);hand.add(finger);const proximal=new T.Mesh(new T.CapsuleGeometry(.019,.055,3,7),alloy);proximal.position.y=-.045;finger.add(proximal);const knuckle=new T.Mesh(new T.SphereGeometry(.021,8,8),joint);knuckle.position.y=-.09;finger.add(knuckle);const distal=new T.Mesh(new T.CapsuleGeometry(.016,.045,3,7),alloy);distal.position.y=-.135;finger.add(distal);fingers.push(finger)}
   const thumb=new T.Mesh(new T.CapsuleGeometry(.025,.065,3,6),alloy);thumb.position.set(side*.105,-.075,-.025);thumb.rotation.z=side*-.8;hand.add(thumb);
   const leg=new T.Group();leg.position.set(side*.2,.99,0);rig.add(leg);const thigh=new T.Mesh(new T.CapsuleGeometry(.125,.32,4,9),armor);thigh.position.y=-.23;leg.add(thigh);const knee=new T.Mesh(new T.SphereGeometry(.12,12,10),alloy);knee.position.y=-.47;leg.add(knee);const shin=new T.Group();shin.position.y=-.48;leg.add(shin);const calf=new T.Mesh(new T.CapsuleGeometry(.095,.31,4,9),alloy);calf.position.y=-.19;shin.add(calf);addBox(shin,.045,.22,.035,0x65f5ff,0,-.2,-.095,0x18dff5,2);addBox(shin,.25,.17,.39,0x080f1b,0,-.42,-.09);addBox(shin,.26,.035,.4,0x65f5ff,0,-.51,-.09,0x18dff5,2);
   limbs.push({arm,leg,side,forearm,shin,hand,fingers});
  }
  const backpack=addBox(rig,.52,.56,.25,0x263d58,0,1.4,.25,0x0a263e,.8);const ring=new T.Mesh(new T.TorusGeometry(.57,.025,8,36),mat(0x59f3ff,0x20dfff,2));ring.rotation.x=Math.PI/2;ring.position.y=.08;rig.add(ring);
  root.position.set(0,0,2);
  return {root,rig,head,core,ring,limbs,reset(){root.position.set(0,0,2);rig.scale.set(1,1,1);rig.position.set(0,0,0);limbs.forEach(({arm,leg,forearm,shin,hand,fingers})=>{arm.rotation.set(0,0,0);leg.rotation.set(0,0,0);forearm.rotation.set(0,0,0);shin.rotation.set(0,0,0);hand.rotation.set(0,0,0);fingers.forEach(f=>f.rotation.set(0,0,0))})}};
 }
 const addCrystal=(lane,z)=>{const g=new T.Group();const gem=new T.Mesh(new T.OctahedronGeometry(.28),mat(0xb7ffff,0x1ceaff,2.5));g.add(gem);const halo=new T.Mesh(new T.TorusGeometry(.38,.018,6,24),mat(0x5af2ff,0x20dfff,2));g.add(halo);g.position.set((lane-1)*3,1.25,z);scene.add(g);pickups.push(g)};
 const addHazard=(lane,z,kind)=>{const g=new T.Group(),hazardMats={block:mat(0x4b183f,0xff268c,1.5),bar:mat(0x55371b,0xff9b37,1.8),low:mat(0x203c58,0x37e4ff,1.7),car:mat(0x192b43,0x062d50,.9)};if(kind==="car"){const body=box(1.75,.58,2.65,hazardMats.car);body.position.y=.55;g.add(body);const cabin=box(1.28,.58,1.28,mat(0x172c46,0x123d5c,1.1));cabin.position.set(0,1.05,.12);g.add(cabin);const wind=box(1.12,.35,.035,mat(0x071522,0x14bfe5,1.8));wind.position.set(0,1.1,-.55);g.add(wind);const bumper=box(1.68,.13,.12,mat(0x8dfaff,0x2beaff,2.5));bumper.position.set(0,.43,-1.34);g.add(bumper);for(const sx of [-1,1]){const lamp=box(.34,.13,.06,mat(0xfff1c2,0xffcf73,3));lamp.position.set(sx*.57,.69,-1.35);g.add(lamp);for(const sz of [-.82,.82]){const w=new T.Mesh(new T.CylinderGeometry(.25,.25,.16,14),joint);w.rotation.z=Math.PI/2;w.position.set(sx*.91,.34,sz);g.add(w)}}}else{const dims=kind==="block"?[1.45,1.35,.82]:kind==="bar"?[1.75,.38,.72]:[1.5,.5,.86];const cube=box(dims[0],dims[1],dims[2],hazardMats[kind]);cube.position.y=kind==="block"?.68:kind==="bar"?1.63:.25;g.add(cube);const edge=box(dims[0]+.08,.035,dims[2]+.05,mat(0xffd1f0,0xff4ab8,2));edge.position.y=cube.position.y+(kind==="bar"?.2:.35);g.add(edge)}g.position.set((lane-1)*3,0,z);scene.add(g);hazards.push({mesh:g,kind,hit:false})};
 const addTraffic=()=>{const lane=[-3.7,0,3.7][Math.floor(Math.random()*3)],colors=[0x27516a,0x673b4e,0x59616a,0x73552d];const g=new T.Group();const body=box(1.7,.62,3.1,colors[Math.floor(Math.random()*colors.length)],pal.glow,.3);body.position.y=.55;g.add(body);const cabin=box(1.25,.55,1.4,0x122c3c,0x39bfe7,.5);cabin.position.set(0,1.08,-.15);g.add(cabin);for(const sx of [-1,1])for(const sz of [-1,1]){const w=new T.Mesh(new T.CylinderGeometry(.24,.24,.16,14),mat(0x080a0d));w.rotation.z=Math.PI/2;w.position.set(sx*.9,.32,sz*1.05);g.add(w)}g.position.set(lane,0,-120);g.userData.speed=10+Math.random()*20;scene.add(g);traffic.push(g)};
 const addBuilding=(side,z)=>{const g=new T.Group(),h=4+Math.random()*12,w=2+Math.random()*3;const body=box(w,h,3.5,side>0?0x17344d:0x291b3c,side>0?0x062f58:0x350a43,.2);body.position.y=h/2;g.add(body);const win=box(w*.7,.055,.05,side>0?0x25dff5:0xff42b5,side>0?0x25dff5:0xff42b5,2);win.position.set(0,h*.6,1.8);g.add(win);g.position.set(side*(10+Math.random()*8),0,z);scene.add(g);buildings.push(g)};
 if(id==="neon"){
  camera.position.set(0,5.1,9.5);camera.lookAt(0,1,-7);
  const floor=new T.Mesh(new T.PlaneGeometry(17,190),mat(0x111a2d));floor.rotation.x=-Math.PI/2;floor.position.set(0,-.08,-65);scene.add(floor);
  const grid=new T.GridHelper(17,34,0x28dff5,0x25334d);grid.position.set(0,.012,-52);grid.scale.z=5.8;scene.add(grid);
  for(const x of [-3,0,3]){const stripe=box(.025,.018,185,mat(0x35dff5,0x12bddd,1.8));stripe.position.set(x,.015,-65);scene.add(stripe)}
  for(const side of [-1,1])for(let i=0;i<22;i++)addBuilding(side,-i*7.8-8);
  for(let i=0;i<100;i++){const s=new T.Mesh(new T.SphereGeometry(.035,5,5),mat(0x9ddfff,0x408cff,1.3));s.position.set((Math.random()-.5)*100,8+Math.random()*55,-Math.random()*180);scene.add(s)}
  runner=createNeonRunner();player=runner.root;
 }
 if(id==="fighter"){
  addArena(22);camera.position.set(0,5.3,13);camera.lookAt(0,1.25,-1);
  player=makeHuman(-2.4,1,0x24516a,0x61eaff);player.root.rotation.y=Math.PI/2;
  enemy=makeHuman(2.4,-2,0x642c36,0xff765c);enemy.root.rotation.y=-Math.PI/2;
  for(let i=0;i<8;i++){const p=box(.7,2.2,.7,0x2a2430,pal.glow,.2);p.position.set((i%2?1:-1)*10,1,-22-i*2);scene.add(p)}
 }
 if(id==="doctor"){
  scene.remove(ground);
  const road=new T.Mesh(new T.PlaneGeometry(18,340),mat(0x252d35));road.rotation.x=-Math.PI/2;road.position.set(0,-.02,-145);scene.add(road);
  const sidewalkMat=mat(0x69727a),curbMat=mat(0xb6c0c8),laneMat=mat(0xe9edf0),streetGlow=mat(0x42d8f4,0x1aa9d5,.8);
  for(const x of [-9.35,9.35]){const sidewalk=new T.Mesh(new T.PlaneGeometry(4,340),sidewalkMat);sidewalk.rotation.x=-Math.PI/2;sidewalk.position.set(x,-.04,-145);scene.add(sidewalk);const curb=box(.18,.18,340,curbMat);curb.position.set(x>0?-7.35:7.35,.02,-145);scene.add(curb)}
  for(const x of [-6,0,6]){const edge=box(.1,.035,340,streetGlow,0x21d9ff,.55);edge.position.set(x,.035,-145);scene.add(edge)}
  for(const x of [-3,3])for(let z=-320;z<10;z+=12){const line=box(.12,.025,5.5,laneMat);line.position.set(x,.035,z);scene.add(line)}
  // A compact city street: varied building silhouettes, shopfront glass, signs and street lamps.
  for(let i=0;i<30;i++)for(const side of [-1,1]){const z=-i*11-12,h=7+Math.random()*19,w=3.4+Math.random()*3.4,x=side*(12+Math.random()*2);const shell=box(w,h,7,[0x34424d,0x41434a,0x263b49,0x4a4140][i%4]);shell.position.set(x,h/2,z);scene.add(shell);for(let floor=1;floor<Math.floor(h/2.5);floor++){const glass=box(w*.7,.78,.07,[0x6ba6b8,0x8c9da8,0xc18c68][(i+floor)%3],0x1a4054,.22);glass.position.set(x,h-floor*2.15,z+3.55);scene.add(glass)}const sign=box(w*.65,.24,.08,side>0?0x4acfe5:0xf1a45d,side>0?0x22bcd9:0xc77a35,1.1);sign.position.set(x,h*.32,z+3.6);scene.add(sign)}
  for(let i=0;i<22;i++)for(const side of [-1,1]){const z=-i*15-8,x=side*8.3;const pole=box(.12,4.8,.12,0x303b45);pole.position.set(x,2.4,z);scene.add(pole);const arm=box(.9,.09,.09,0x3a4651);arm.position.set(x-side*.38,4.65,z);scene.add(arm);const lamp=box(.62,.1,.28,0xffe7ae,0xffd27a,2.2);lamp.position.set(x-side*.72,4.58,z);scene.add(lamp)}
  // Driver's cockpit: dashboard, instrument cluster, windshield frame, mirrors and wheel.
  camera.position.set(0,1.86,5.05);camera.lookAt(0,1.55,-35);
  const dash=box(5.1,.72,1.2,0x111a22);dash.position.set(0,.86,4.18);scene.add(dash);
  const dashTop=box(5.05,.09,1.18,0x283640);dashTop.position.set(0,1.25,4.08);scene.add(dashTop);
  const cluster=box(1.55,.46,.06,0x07131d,0x123d56,.35);cluster.position.set(0,1.25,3.55);scene.add(cluster);
  const screen=box(.78,.34,.035,0x102b37,0x1aa9d5,1.2);screen.position.set(-1.55,1.29,3.63);scene.add(screen);
  for(const x of [-2.55,2.55]){const pillar=box(.18,1.7,.28,0x0b121a);pillar.position.set(x,2.12,4.25);scene.add(pillar);const mirror=box(.58,.22,.32,0x101a22);mirror.position.set(x*1.13,2.36,3.85);scene.add(mirror)}
  const roof=box(5.3,.16,.28,0x0b121a);roof.position.set(0,2.92,4.3);scene.add(roof);
  steeringWheel=new T.Group();steeringWheel.position.set(0,1.38,3.32);scene.add(steeringWheel);const rim=new T.Mesh(new T.TorusGeometry(.5,.075,12,56),mat(0x11151c,0x243c50,.3,.65));steeringWheel.add(rim);const spoke=box(.09,.84,.09,0x75838d);steeringWheel.add(spoke);const cross=box(.76,.08,.08,0x75838d);steeringWheel.add(cross);const hub=new T.Mesh(new T.CylinderGeometry(.16,.16,.14,20),mat(0x1e2d39,pal.glow,.65));hub.rotation.x=Math.PI/2;steeringWheel.add(hub);
  // Hands at the wheel make the cockpit perspective read as a driver's seat.
  for(const side of [-1,1]){const forearm=new T.Mesh(new T.CapsuleGeometry(.105,.72,5,10),mat(0x26313a));forearm.position.set(side*.68,1.13,3.82);forearm.rotation.z=side*.72;scene.add(forearm);const hand=new T.Mesh(new T.SphereGeometry(.15,14,12),mat(0xc69b7b));hand.position.set(side*.43,1.55,3.34);scene.add(hand)}
  for(let i=0;i<12;i++)addTraffic();
 }
 if(id==="sniper"){
  camera.position.set(0,2.8,15);camera.lookAt(0,2,-24);
  const terrain=new T.Mesh(new T.PlaneGeometry(100,160),mat(0x344b38));terrain.rotation.x=-Math.PI/2;terrain.position.set(0,-.1,-35);scene.add(terrain);
  for(let i=0;i<34;i++){const x=(Math.random()-.5)*70,z=-Math.random()*90;const trunk=box(.5,3,.5,0x554331);trunk.position.set(x,1.5,z);scene.add(trunk);const leaves=new T.Mesh(new T.IcosahedronGeometry(2.2,1),mat(0x345b3c));leaves.position.set(x,4,z);scene.add(leaves)}
  makeSniperLevel(1);
 }
 if(id==="royale"){
  addArena(34);camera.position.set(0,17,13);camera.lookAt(0,0,-6);
  player=makeHuman(0,5,0x24516a,0x61eaff);player.root.scale.setScalar(.9);
  for(let i=0;i<3;i++){const b=makeHuman((i-1)*8,-10-(i%2)*4,[0x653d34,0x354d6c,0x5a4b32][i],0xffc36f);b.root.scale.setScalar(.9);bots.push(b)}
  for(let i=0;i<14;i++){const c=box(2.5,1.6,2.2,0x344038);c.position.set((Math.random()-.5)*27,.8,-16-Math.random()*18);scene.add(c)}
 }
 function makeSniperLevel(n){
  targets.forEach(t=>scene.remove(t.root));targets.length=0;level=n;ammo=8+n;targetsLeft=2+n;
  for(let i=0;i<targetsLeft;i++){const t=makeHuman((i-(targetsLeft-1)/2)*5,-24-Math.random()*28,0x394e59,0xb9a0ff);t.root.scale.setScalar(.72);targets.push(t)}
  updateHud();$("gameStatus").textContent="LEVEL "+n+" / 5";
 }
 function shootSniper(){
  if(!active||paused||ammo<=0||fireDelay>0)return;fireDelay=.25;ammo--;
  camera.updateMatrixWorld(true);
  const hit=targets.filter(t=>t.root.visible).map(t=>({target:t,screen:t.root.position.clone().add(new T.Vector3(0,1.22,0)).project(camera)})).filter(x=>Math.abs(x.screen.x)<.16&&Math.abs(x.screen.y)<.22&&x.screen.z>-1&&x.screen.z<1).sort((a,b)=>a.screen.z-b.screen.z)[0]?.target;
  if(hit){scene.remove(hit.root);hit.root.visible=false;targetsLeft--;score+=100;if(targetsLeft<=0){if(level>=5)gameOver("CAMPAIGN COMPLETE","You cleared all five levels of Silent Vector.");else{ $("gameStatus").textContent="LEVEL "+level+" CLEAR";levelTimer=setTimeout(()=>{if(active)makeSniperLevel(level+1)},1200)}}}
  else $("gameStatus").textContent="MISSED · "+ammo+" ROUNDS LEFT";
  if(ammo<=0&&targetsLeft>0)setTimeout(()=>{if(active&&targetsLeft>0)gameOver("OUT OF AMMO","The campaign ended before the targets were cleared. Try again." )},300);
  updateHud();
 }
 function addShot(from,to,owner){const mesh=new T.Mesh(new T.SphereGeometry(.09,8,8),mat(owner==="player"?pal.glow:0xff5b5b,owner==="player"?pal.glow:0xff3030,2));mesh.position.copy(from);scene.add(mesh);shots.push({mesh,velocity:to.clone().sub(from).normalize().multiplyScalar(owner==="player"?30:17),owner})}
 function shootRoyale(){if(!active||paused||fireDelay>0)return;fireDelay=.35;const living=bots.filter(b=>b.root.visible);if(!living.length)return;const target=living.sort((a,b)=>a.root.position.distanceTo(player.root.position)-b.root.position.distanceTo(player.root.position))[0];const from=player.root.position.clone();from.y+=1.45;const to=target.root.position.clone();to.y+=1.3;addShot(from,to,"player")}
 function attack(type){if(id!=="fighter"||!active||paused||!player)return;playerAction=type;playerActionUntil=elapsed+.28;if(enemy&&Math.abs(player.root.position.x-enemy.root.position.x)<3.1){foeHp=Math.max(0,foeHp-(type===1?9:15));score+=type===1?10:20;if(foeHp<=0)gameOver("YOU WIN","The rival is down. You own the arena.")}}
 function action(name,pressed=true){
  if(id==="doctor"){const map={left:"a",right:"d",gas:"w",brake:"s"};const key=map[name]||name;if(pressed)keys.add(key);else keys.delete(key);return}
  if(!pressed)return;
  if(id==="neon"){if(name==="left")lane=Math.max(0,lane-1);if(name==="right")lane=Math.min(2,lane+1);if(name==="jump"&&vertical<=.01&&slide<=0)vy=10.6;if(name==="slide"&&vertical<=.05)slide=.68}
  if(id==="fighter"){if(name==="left")player.root.position.x=Math.max(-7,player.root.position.x-1.3);if(name==="right")player.root.position.x=Math.min(7,player.root.position.x+1.3);if(name==="punch")attack(1);if(name==="kick")attack(2)}
  if(id==="sniper"&&name==="fire")shootSniper();
  if(id==="royale"){if(name==="left")player.root.position.x=Math.max(-14,player.root.position.x-1.4);if(name==="right")player.root.position.x=Math.min(14,player.root.position.x+1.4);if(name==="up")player.root.position.z=Math.max(-20,player.root.position.z-1.4);if(name==="down")player.root.position.z=Math.min(13,player.root.position.z+1.4);if(name==="fire")shootRoyale()}
 }
 function onKeyDown(e){
  const k=e.key.toLowerCase();if([" ","arrowleft","arrowright","arrowup","arrowdown"].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;
  if(id==="neon"){if(k==="a"||k==="arrowleft")action("left");if(k==="d"||k==="arrowright")action("right");if(k===" "||k==="w"||k==="arrowup")action("jump");if(k==="s"||k==="arrowdown")action("slide")}
  if(id==="fighter"){if(k==="j")attack(1);if(k==="k")attack(2)}
  if(id==="sniper"&&k===" ")shootSniper();if(id==="royale"&&k===" ")shootRoyale();if(k==="p"||k==="escape")togglePause()
 }
 function onKeyUp(e){keys.delete(e.key.toLowerCase())}
 function onPointerDown(e){if(id==="sniper")shootSniper();if(id==="royale")shootRoyale()}
 function onAim(e){if(id!=="sniper")return;const r=renderer.domElement.getBoundingClientRect();aimX=((e.clientX-r.left)/Math.max(1,r.width)-.5)*22;aimY=2.2-((e.clientY-r.top)/Math.max(1,r.height)-.5)*8;camera.lookAt(aimX,aimY,-24)}
 renderer.domElement.addEventListener("pointerdown",onPointerDown);renderer.domElement.addEventListener("pointermove",onAim);window.addEventListener("keydown",onKeyDown);window.addEventListener("keyup",onKeyUp);
 function togglePause(force){if(!active)return;paused=typeof force==="boolean"?force:!paused;if(paused){showOverlay("RUN SUSPENDED","PAUSED","The world is waiting. Resume when you're ready.","RESUME ↗","pause");$("restartBtn").onclick=()=>{paused=false;overlay.hidden=true;$("gameStatus").textContent="IN GAME";last=performance.now()}}else{overlay.hidden=true;last=performance.now()}}
 function update(now,dt){
  elapsed+=dt;fireDelay=Math.max(0,fireDelay-dt);
  if(id==="neon"){
   speed=Math.min(32,19+score*.012);score+=speed*dt*.62;const target=(lane-1)*3;player.root.position.x+=(target-player.root.position.x)*Math.min(1,dt*13);
   if(vy!==0||vertical>0){vy-=25*dt;vertical+=vy*dt;if(vertical<=0){vertical=0;vy=0}}player.root.position.y=vertical;
   const gait=now*.012*(speed/19);if(slide>0){slide-=dt;runner.rig.scale.y=T.MathUtils.lerp(runner.rig.scale.y,.58,dt*18);runner.rig.position.y=.12}else{runner.rig.scale.y=T.MathUtils.lerp(runner.rig.scale.y,1,dt*14);runner.rig.position.y=Math.abs(Math.sin(gait*2))*.045}
   runner.limbs.forEach(({arm,leg,side,forearm,shin,hand,fingers})=>{const swing=Math.sin(gait+(side<0?Math.PI:0));if(slide<=0){leg.rotation.x=swing*.72;arm.rotation.x=-swing*.62;forearm.rotation.x=-.18+Math.max(0,-swing)*.52;shin.rotation.x=Math.max(0,-swing)*.62;hand.rotation.x=.12+Math.max(0,swing)*.18}else{leg.rotation.x=-.9;arm.rotation.x=side*.3;forearm.rotation.x=-.7;shin.rotation.x=.65;hand.rotation.x=-.2}fingers.forEach((f,i)=>{f.rotation.x=.12+Math.max(0,-swing)*.22;f.rotation.z=(i-1.5)*-.035})});
   runner.root.rotation.z=T.MathUtils.lerp(runner.root.rotation.z,(target-player.root.position.x)*-.045,dt*8);runner.ring.rotation.z+=dt*2.3;runner.core.rotation.y+=dt*1.8;runner.head.rotation.y=Math.sin(now*.001)*.06;
   if(!update.hazardTimer)update.hazardTimer=.7;update.hazardTimer-=dt;if(update.hazardTimer<=0){const r=Math.random(),kind=r<.32?"car":["block","bar","low"][Math.floor(Math.random()*3)];addHazard(Math.floor(Math.random()*3),-86,kind);update.hazardTimer=Math.max(.62,1.22-(speed-19)*.023)}
   if(!update.pickupTimer)update.pickupTimer=1.2;update.pickupTimer-=dt;if(update.pickupTimer<=0){const l=Math.floor(Math.random()*3);for(let i=0;i<4;i++)addCrystal(l,-72-i*3.1);update.pickupTimer=2.3+Math.random()*1.2}
   for(let i=hazards.length-1;i>=0;i--){const h=hazards[i];h.mesh.position.z+=speed*dt;if(h.mesh.position.z>7){scene.remove(h.mesh);hazards.splice(i,1);continue}if(!h.hit&&Math.abs(player.root.position.x-h.mesh.position.x)<1.12&&Math.abs(player.root.position.z-h.mesh.position.z)<.88){const safe=(h.kind==="bar"&&vertical>1.02)||(h.kind==="low"&&slide>0);if(!safe){gameOver("RIFT ENDED","You travelled "+Math.floor(score)+"m and collected "+shards+" energy shards.");break}h.hit=true}}
   for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.position.z+=speed*dt;p.rotation.y+=dt*2.4;p.rotation.z+=dt*1.2;if(p.position.z>7){scene.remove(p);pickups.splice(i,1);continue}if(Math.abs(player.root.position.x-p.position.x)<.95&&Math.abs(player.root.position.z-p.position.z)<.9&&vertical<1.8){shards++;scene.remove(p);pickups.splice(i,1)}}
   buildings.forEach(b=>{b.position.z+=speed*dt*.78;if(b.position.z>15)b.position.z-=172});camera.position.x=T.MathUtils.lerp(camera.position.x,player.root.position.x*.17,dt*2.2);camera.position.y=5.05+Math.sin(now*.0018)*.07;camera.lookAt(player.root.position.x*.14,1,-7);
  }
  if(id==="fighter"){
   if(player&&enemy){const dx=enemy.root.position.x-player.root.position.x;if(keys.has("a")||keys.has("arrowleft"))player.root.position.x-=dt*5;if(keys.has("d")||keys.has("arrowright"))player.root.position.x+=dt*5;player.root.position.x=T.MathUtils.clamp(player.root.position.x,-7,7);const diff=currentDifficulty==="EASY"?.75:currentDifficulty==="HARD"?1.75:1.25;enemyDelay-=dt;if(enemyDelay<=0&&Math.abs(dx)<3.5){hp=Math.max(0,hp-(currentDifficulty==="EASY"?5:currentDifficulty==="HARD"?13:9));enemyActionUntil=elapsed+.24;enemyDelay=currentDifficulty==="EASY"?2.5:1.15;if(hp<=0)gameOver("DEFEATED","The AI fighter won this round. Change the difficulty and try again.")}enemy.root.position.x+=Math.sign(-dx)*dt*diff;enemy.root.position.x=T.MathUtils.clamp(enemy.root.position.x,-7,7);player.animate(elapsed,elapsed<playerActionUntil?playerAction:0);enemy.animate(elapsed,elapsed<enemyActionUntil?1:0);camera.position.x=T.MathUtils.lerp(camera.position.x,(player.root.position.x+enemy.root.position.x)*.18,dt*2);camera.lookAt(0,1.2,-1)}
  }
  if(id==="doctor"){
   const left=keys.has("a")||keys.has("arrowleft"),right=keys.has("d")||keys.has("arrowright"),gas=keys.has("w")||keys.has("arrowup"),brake=keys.has("s")||keys.has("arrowdown"),handbrake=keys.has(" ");const steer=(left?-1:0)+(right?1:0);playerX=T.MathUtils.clamp(playerX+steer*dt*(gas?7.4:4.5),-5.1,5.1);const targetSpeed=gas?145:brake?18:82;speed=T.MathUtils.lerp(speed,targetSpeed,Math.min(1,dt*(brake?2.7:gas?1.05:.42)));if(handbrake)speed=Math.max(0,speed-85*dt);distance+=speed*dt/18;score=distance;if(distance>=driveMission*.65){if(driveMission>=5){gameOver("LICENSE PASSED","You completed all five Doctor Driving city missions. Clean driving, controlled speed and safe overtakes.")}else{driveMission++;$("gameStatus").textContent="MISSION "+driveMission+" / 5 · CHECKPOINT PASSED"}}steeringWheel.rotation.z=T.MathUtils.lerp(steeringWheel.rotation.z,-steer*.72,dt*6);camera.position.x=T.MathUtils.lerp(camera.position.x,playerX*.12,dt*2.4);camera.lookAt(playerX*.2,1.52,-36);traffic.forEach((c,i)=>{c.position.z+=dt*(speed*.22+13+(i%3)*3);c.position.x+=Math.sin(elapsed*.55+i)*dt*.22;if(c.position.z>7)c.position.z=-185-i*15;if(Math.abs(c.position.z+7)<2.8&&Math.abs(c.position.x-playerX)<1.8){hp=Math.max(0,hp-24);c.position.z=-155-i*3;speed*=.48;$("gameStatus").textContent="COLLISION · DAMAGE -24%";if(hp<=0)gameOver("VEHICLE DAMAGED","Your drive ended after "+Math.floor(distance)+" km. Avoid traffic and keep your car intact.")}});
  }
  if(id==="sniper"){targets.forEach((t,i)=>{t.root.position.x+=(Math.sin(elapsed*(.7+i*.12)+i)*4-t.root.position.x)*dt*.6;t.root.position.y=Math.abs(Math.sin(elapsed*2+i))*.12;t.animate(elapsed,0)})}
  if(id==="royale"&&player){const dx=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0),dz=(keys.has("s")||keys.has("arrowdown")?1:0)-(keys.has("w")||keys.has("arrowup")?1:0);player.root.position.x=T.MathUtils.clamp(player.root.position.x+dx*dt*7,-14,14);player.root.position.z=T.MathUtils.clamp(player.root.position.z+dz*dt*7,-20,13);player.animate(elapsed,0);spawnDelay-=dt;bots.forEach((b,i)=>{if(!b.root.visible)return;const v=player.root.position.clone().sub(b.root.position),dist=v.length();if(dist>4)b.root.position.add(v.clone().normalize().multiplyScalar(dt*(2.1+i*.18)));b.animate(elapsed,0);if(spawnDelay<=0&&dist<22){const from=b.root.position.clone();from.y+=1.35;addShot(from,player.root.position.clone().add(new T.Vector3(0,1.2,0)),"bot");spawnDelay=currentDifficulty==="HARD"?.8:1.4}});camera.position.x=T.MathUtils.lerp(camera.position.x,player.root.position.x*.32,dt*2);camera.position.z=T.MathUtils.lerp(camera.position.z,player.root.position.z+15,dt*2);camera.lookAt(player.root.position.x*.2,0,player.root.position.z-7);
   for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.mesh.position.addScaledVector(s.velocity,dt);if(s.mesh.position.length()>180){scene.remove(s.mesh);shots.splice(i,1);continue}if(s.owner==="player"){const hit=bots.find(b=>b.root.visible&&s.mesh.position.distanceTo(new T.Vector3(b.root.position.x,b.root.position.y+1.2,b.root.position.z))<1.2);if(hit){hit.root.visible=false;scene.remove(s.mesh);shots.splice(i,1);kills++;score+=100;if(bots.filter(b=>b.root.visible).length===0)gameOver("CHAMPION","You eliminated all three rivals.")}}else if(s.mesh.position.distanceTo(new T.Vector3(player.root.position.x,player.root.position.y+1.1,player.root.position.z))<1.2){hp=Math.max(0,hp-8);scene.remove(s.mesh);shots.splice(i,1);if(hp<=0)gameOver("ELIMINATED","The squad caught up with you. Try another drop.")}}
  }
  if(now-uiAt>130){updateHud();$("gameStatus").textContent=paused?"PAUSED":active?("IN GAME"): "COMPLETE";uiAt=now}
 }
 function animate(now){frame=requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;if(active&&!paused)update(now,dt);renderer.render(scene,camera)}
 frame=requestAnimationFrame(animate);
 function destroy(){active=false;cancelAnimationFrame(frame);clearTimeout(levelTimer);window.removeEventListener("keydown",onKeyDown);window.removeEventListener("keyup",onKeyUp);renderer.domElement.removeEventListener("pointerdown",onPointerDown);renderer.domElement.removeEventListener("pointermove",onAim);ro.disconnect();renderer.dispose();scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}});renderer.domElement.remove();keys.clear()}
 return {action,pause:togglePause,setDifficulty(v){currentDifficulty=v;hp=100;foeHp=100;enemyDelay=1.5;updateHud()},destroy};
}
function createEngine(THREE,id){
 const engine=createGameEngine(THREE,id);
 return engine;
}