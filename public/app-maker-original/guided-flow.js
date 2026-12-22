(()=> {
const $=s=>document.querySelector(s),prompt=$("#prompt"),build=$("#build");
if(!prompt||!build)return;
const style=document.createElement("style");
style.textContent="#guidedAppFlow{display:none;margin:10px 0 14px;padding:11px;border:1px solid #dedede;border-radius:10px;background:#fff;color:#111}#guidedAppFlow .g-head{display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:8px}#guidedAppFlow .g-kicker{font-size:9px;letter-spacing:.12em;color:#666;font-weight:750}#guidedAppFlow .g-count{font-size:9px;color:#777}#guidedAppFlow h3{font-size:14px;margin:3px 0 5px;font-weight:680}#guidedAppFlow .g-sub{font-size:11px;color:#666;margin:0 0 10px;line-height:1.4}#guidedAppFlow .g-questions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}#guidedAppFlow .g-question{min-width:0;border:1px solid #e2e2e2;border-radius:7px;padding:7px;background:#fff}#guidedAppFlow .g-question label{display:block;font-size:10px;font-weight:650;margin-bottom:5px;color:#333}#guidedAppFlow .g-question select{width:100%;min-width:0;height:30px;border:1px solid #ddd;border-radius:5px;background:#fff;color:#222;font:11px system-ui;padding:3px 5px}#guidedAppFlow .g-continue{margin-top:9px;border:1px solid #111;border-radius:6px;background:#111;color:#fff;padding:7px 11px;font:600 11px system-ui;cursor:pointer}#guidedAppFlow .g-options{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;max-height:70vh;overflow:auto;padding:3px}#guidedAppFlow .g-option{min-width:0;border:1px solid #dedede;border-radius:8px;padding:6px;background:#fff;cursor:pointer;text-align:left;transition:border-color .15s,box-shadow .15s}#guidedAppFlow .g-option:hover{border-color:#888}#guidedAppFlow .g-option[aria-pressed=true]{border-color:#111;box-shadow:0 0 0 1px #111}#guidedAppFlow .g-preview{width:100%;height:104px;border:1px solid #e5e5e5;border-radius:5px;background:#f5f5f5;display:block;pointer-events:none}#guidedAppFlow .g-meta{display:flex;justify-content:space-between;gap:4px;align-items:center;margin-top:6px}#guidedAppFlow .g-name{font-size:10px;font-weight:700;display:block}#guidedAppFlow .g-desc{font-size:9px;color:#777;line-height:1.3;display:block;margin-top:3px;min-height:22px}#guidedAppMakerStatus{font-size:9px;color:#777;margin-top:8px}#guidedAppFlow .g-option .g-choice{font-size:8px;color:#777;letter-spacing:.04em;white-space:nowrap}#guidedAppFlow .g-option[aria-pressed=true] .g-choice{color:#111;font-weight:800}#guidedAppFlow .g-back{border:0;background:transparent;color:#555;font:10px system-ui;padding:0;cursor:pointer;margin:0 0 7px}@media(max-width:760px){#guidedAppFlow .g-questions{grid-template-columns:1fr}#guidedAppFlow .g-options{grid-template-columns:repeat(2,minmax(0,1fr));max-height:68vh}#guidedAppFlow .g-preview{height:100px}}";
document.head.appendChild(style);style.textContent+='#guidedAppFlow{background:#090909!important;color:#f2f2f2!important;border-color:#333!important}#guidedAppFlow .g-question,#guidedAppFlow .g-option{background:#111!important;border-color:#3b3b3b!important;color:#eee!important}#guidedAppFlow .g-question label,#guidedAppFlow .g-name{color:#eee!important}#guidedAppFlow .g-question select{background:#080808!important;color:#eee!important;border-color:#444!important}#guidedAppFlow .g-sub,#guidedAppFlow .g-desc,#guidedAppMakerStatus{color:#aaa!important}#guidedAppFlow .g-preview-art{height:104px;border:1px solid #444;border-radius:6px;background:linear-gradient(145deg,#1a1a1a,#080808);padding:9px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}.g-art-kicker,.g-art-layout{font-size:8px;letter-spacing:.12em;color:#aaa;font-weight:700}.g-art-window{height:53px;border:1px solid #555;border-radius:4px;padding:5px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:8px 1fr;gap:4px}.g-art-window i{background:#777;border-radius:3px;width:7px;height:7px}.g-art-window b{background:linear-gradient(90deg,#777,#333);border-radius:3px;min-height:16px}#guidedAppFlow .g-continue{background:#eee!important;color:#080808!important;border-color:#eee!important}#guidedAppFlow .g-option[aria-pressed=true]{border-color:#eee!important;box-shadow:0 0 0 1px #eee!important}#browseAppPreviews{display:none!important;background:#111!important;color:#eee!important;border-color:#555!important}';
const panel=document.createElement("section");panel.id="guidedAppFlow";panel.setAttribute("aria-live","polite");
const anchor=document.querySelector("#buildPathChoices");const galleryButton=document.createElement("button");galleryButton.type="button";galleryButton.id="browseAppPreviews";galleryButton.textContent="Browse preview gallery";galleryButton.style.cssText="display:block;margin:12px 0 4px;padding:10px 14px;border:1px solid #555;border-radius:9px;background:#111;color:#eee;font:600 11px system-ui;cursor:pointer";if(anchor){anchor.insertAdjacentElement("afterend",galleryButton);galleryButton.insertAdjacentElement("afterend",panel)}galleryButton.addEventListener("click",()=>{currentQuery=prompt.value.trim()||"Explore all app previews";answers={audience:"The public",goal:"Create, analyse and automate",style:"Professional minimal interface"};galleryPage=0;showPreviews()});
let currentQuery="",timer=0,stage="questions",answers={},galleryPage=0;
const catalog=()=>{const base=window.HAxBROTemplateFactory&&typeof window.HAxBROTemplateFactory.list==="function"?window.HAxBROTemplateFactory.list():(Array.isArray(window.HAxBROAppTemplateCatalog)?window.HAxBROAppTemplateCatalog:[{id:"calculator",name:"Smart Calculator",category:"finance",kind:"pro-template",layout:"calculator",description:"A working calculator with history and keyboard support."},{id:"tasks",name:"Task Manager",category:"productivity",kind:"pro-template",layout:"tasks",description:"Organize tasks, priorities and completion."},{id:"chatbot",name:"AI Chat Workspace",category:"ai",kind:"pro-template",layout:"chat",description:"A clean AI conversation workspace."},{id:"crm",name:"CRM Dashboard",category:"business",kind:"pro-template",layout:"crm",description:"Manage leads, contacts and customer activity."},{id:"store",name:"Online Store",category:"commerce",kind:"pro-template",layout:"storefront",description:"Browse products and manage a shopping cart."},{id:"portfolio",name:"Creative Portfolio",category:"web",kind:"landing",layout:"portfolio",description:"Showcase projects, work and contact details."},{id:"quiz",name:"Quiz & Learning",category:"education",kind:"pro-template",layout:"quiz",description:"An interactive quiz and learning experience."},{id:"api",name:"Developer Toolkit",category:"developer",kind:"pro-template",layout:"api",description:"A workspace for developer utilities and tools."}]);const required=[{id:"game3d-jungle-runner",name:"Jungle Guardian 3D",category:"games",kind:"html5-game-3d",layout:"html5-game-3d",description:"Guide a forest guardian through a 3D jungle, jump over obstacles and collect glowing fruit."},{id:"game3d-crystal-quest",name:"Crystal Quest 3D",category:"games",kind:"html5-game-3d",layout:"html5-game-3d",description:"Explore a crystal cave, avoid hazards and collect ancient crystals."},{id:"game3d-sky-platform",name:"Skybound Hero 3D",category:"games",kind:"html5-game-3d",layout:"html5-game-3d",description:"Leap between floating islands and collect sky stars."},{id:"game3d-robot-arena",name:"Mech Guardian Arena 3D",category:"games",kind:"html5-game-3d",layout:"html5-game-3d",description:"Control a battle robot, dodge rival drones and fire energy bolts."},{id:"game3d-ocean-rescue",name:"Ocean Rescue 3D",category:"games",kind:"html5-game-3d",layout:"html5-game-3d",description:"Swim through an underwater world, avoid hazards and rescue sea turtles."},{id:"game3d-volcano-escape",name:"Volcano Escape 3D",category:"games",kind:"html5-game-3d",layout:"html5-game-3d",description:"Race through a volcanic valley, leap over lava hazards and collect glowing embers."},{id:"game3d-snowboard-sprint",name:"Snowboard Sprint 3D",category:"games",kind:"html5-game-3d",layout:"html5-game-3d",description:"Ride a snowy mountain trail, dodge ice obstacles, jump ramps and collect stars."},{id:"game3d-castle-climb",name:"Castle Climb 3D",category:"games",kind:"html5-game-3d",layout:"html5-game-3d",description:"Jump between floating castle towers, gather magical runes and reach the sky gate."},{id:"game3d-space-pilot",name:"Space Pilot 3D",category:"games",kind:"html5-game-3d",layout:"html5-game-3d",description:"Pilot a guardian mech through a star arena, evade drones and fire energy bolts."}];const byId=new Map(base.map(t=>[t.id,t]));required.forEach(t=>{if(!byId.has(t.id))byId.set(t.id,t)});return Array.from(byId.values()).map(t=>({...t,category:t.category||t.cat}));};
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const tokens=s=>norm(s).split(/\s+/).filter(x=>x.length>1&&!["the","and","for","with","that","this","make","build","create","please","app","application","website","tool","platform","using","called","named","want","need","me","my","a","an","of","to","in","on","from","into","your"].includes(x));
function recommend(q){
 const list=catalog();if(!list.length)return [];
 const w=tokens(q),raw=norm(q),has=re=>re.test(raw);
 const categoryRules=[{cat:"ai",re:/\b(ai|artificial intelligence|chatbot|assistant|copilot|llm|agent|prompt)\b/},{cat:"developer",re:/\b(code|developer|api|database|ide|repository|programming|automation)\b/},{cat:"business",re:/\b(crm|customer|sales|business|employee|hr|team|company)\b/},{cat:"finance",re:/\b(finance|budget|expense|money|bank|payment|invoice|tax|portfolio|calculator)\b/},{cat:"education",re:/\b(school|student|course|learning|quiz|exam|teacher|education|class)\b/},{cat:"commerce",re:/\b(shop|store|ecommerce|marketplace|product|cart|order|selling)\b/},{cat:"productivity",re:/\b(project|task|planner|workflow|calendar|schedule|habit)\b/},{cat:"social",re:/\b(social|community|forum|messaging|chat|network|feed)\b/},{cat:"media",re:/\b(video|music|podcast|photo|gallery|media|stream|editor)\b/},{cat:"travel",re:/\b(travel|hotel|flight|restaurant|booking|trip|reservation)\b/},{cat:"fitness",re:/\b(fitness|gym|workout|meal|diet)\b/}];
 const gameIntent=has(/\b(game|games|gaming|playable|arcade|platformer|runner|racing|racer|puzzle|snake|shooter|space invaders|brick breaker|tower defense|mobile game|3d|three dimensional|open world|adventure|character game|hero shooter)\b/);
 const cat=gameIntent?"games":categoryRules.find(x=>x.re.test(raw))?.cat;
 const aiWorkspace=has(/\b(ai|artificial intelligence)\b/)&&has(/\b(workspace|workbench|studio|assistant|chat|copilot)\b/);
 const aiAgent=has(/\b(agent|workflow|automation)\b/)&&has(/\b(ai|assistant|agent)\b/);
 const aiWriter=has(/\b(write|writing|writer|content|copywriting)\b/)&&has(/\b(ai|assistant|studio)\b/);
 const aiImage=has(/\b(image|picture|art|design|visual)\b/)&&has(/\b(ai|generator|studio)\b/);
 const scored=list.map(t=>{
  const text=norm([t.name,t.description,t.category,t.layout,t.kind].join(" "));
  let score=0;w.forEach(word=>{if(text.includes(word))score+=3});
  if(cat&&t.category===cat)score+=5;
  if(gameIntent){if(t.category==="games"&&t.kind==="html5-game")score+=1000;else score-=1000;}
  if(aiWorkspace){if(t.id==="pro-021")score+=60;if(t.id==="ai-black")score+=34;if(t.id==="ai-blue")score+=32;if(t.id==="ai-gradient")score+=25;if(t.id==="chatbot")score+=22;}
  if(aiAgent){if(t.id==="pro-022")score+=65;if(t.id==="ai-agent")score+=45;}
  if(aiWriter&&t.id==="writer")score+=65;
  if(aiImage&&t.id==="pro-029")score+=65;
  if(has(/\b(chat|chatbot|conversation|messaging)\b/)&&t.id==="pro-021")score+=28;
  if(has(/\b(customer support|support desk|helpdesk|ticket)\b/)&&t.id==="pro-008")score+=50;
  if(has(/\b(api tester|api testing|request tester)\b/)&&t.id==="pro-030")score+=55;
  if(has(/\b(online ide|code editor|coding workspace)\b/)&&t.id==="pro-024")score+=55;
  if(has(/\b(database|sql|records|tables)\b/)&&t.id==="pro-026")score+=55;
  if(has(/\b(crm|customer relationship|leads)\b/)&&t.id==="pro-002")score+=55;
  if(has(/\b(ecommerce|online store|shopping|shop)\b/)&&t.id==="pro-011")score+=55;
  if(has(/\b(invoice|billing|payment portal)\b/)&&t.id==="pro-005")score+=55;
  if(has(/\b(analytics|metrics|kpi)\b/)&&t.id==="pro-001")score+=55;
  return {t,score};
 }).sort((a,b)=>b.score-a.score);
 if(gameIntent){
  const wants3D=has(/\b(3d|three dimensional|webgl|immersive)\b/);
  const games=scored.filter(x=>(x.t.category==="games"||x.t.cat==="games")&&(x.t.kind==="html5-game"||x.t.kind==="html5-game-3d"));
  games.forEach(x=>{
   const kind3d=x.t.kind==="html5-game-3d";
   if(wants3D)x.score+=kind3d?80:-80;
   else x.score+=kind3d?12:0;
   const gameText=norm([x.t.id,x.t.name,x.t.description,x.t.game,x.t.game3d].join(" "));
   w.forEach(word=>{if(gameText.includes(word))x.score+=18});
  });
  return games.sort((a,b)=>b.score-a.score).map(x=>x.t);
 }
 return scored.filter(x=>x.score>=8&&(gameIntent?x.t.category==="games":x.t.category!=="games")).slice(0,24).map(x=>x.t);
}
function enrichedQuery(){return [currentQuery,answers.audience,answers.goal,answers.style].filter(Boolean).join(" ");}
function choose(t,button){
 window.HAxBROGuidedTemplateChoice={id:t.id,name:t.name,category:t.category,kind:t.kind,layout:t.layout,query:currentQuery};
 panel.querySelectorAll(".g-option").forEach(el=>{const active=el===button;el.setAttribute("aria-pressed",String(active));const label=el.querySelector(".g-choice");if(label)label.textContent=active?"SELECTED":"SELECT";el.disabled=false;});
 const note=$("#guidedAppMakerStatus");
 if(note)note.textContent="Selected: "+t.name+". You can still inspect and select the other previews. Press Build Product only when you are ready.";
}
function showQuestions(){
 stage="questions";window.HAxBROGuidedTemplateChoice=null;
 panel.innerHTML='<div class="g-head"><span class="g-kicker">QUICK PROJECT BRIEF</span><span class="g-count">STEP 1 OF 2</span></div><h3>Let’s clarify what you’re building</h3><p class="g-sub">A few quick choices help KAI shape the right starting point.</p><div class="g-questions"><div class="g-question"><label for="gAudience">Who is it for?</label><select id="gAudience"><option value="Personal use">Just me</option><option value="A team">A team</option><option value="Customers">Customers</option><option value="The public">The public</option></select></div><div class="g-question"><label for="gGoal">Main purpose?</label><select id="gGoal"><option value="Organize work and information">Organize work</option><option value="Communicate and collaborate">Communicate</option><option value="Sell products or services">Sell or manage</option><option value="Create, analyse and automate">Create and automate</option></select></div><div class="g-question"><label for="gStyle">Preferred experience?</label><select id="gStyle"><option value="Professional minimal interface">Professional minimal</option><option value="Simple and beginner friendly">Simple and clear</option><option value="Feature rich workspace">Feature-rich</option></select></div></div><button type="button" class="g-continue" id="gContinue">Continue to previews</button>';
 panel.style.display="block";
 $("#gContinue").addEventListener("click",()=>{
  answers={audience:$("#gAudience").value,goal:$("#gGoal").value,style:$("#gStyle").value};
  showPreviews();
 });
}
function characterGamePreview(t){
 const scenes={
  "game3d-jungle-runner":'<svg viewBox="0 0 320 150"><defs><linearGradient id="j" x2="0" y2="1"><stop stop-color="#174b37"/><stop offset="1" stop-color="#071d18"/></linearGradient></defs><rect width="320" height="150" fill="url(#j)"/><path d="M0 130L70 70 125 130 190 58 260 130 320 72V150H0" fill="#285d3c"/><path d="M145 150L170 72 200 150" fill="#8b6238"/><g fill="#36a56b"><circle cx="45" cy="48" r="30"/><circle cx="270" cy="43" r="35"/></g><g fill="#8d5a32"><rect x="28" y="50" width="9" height="62"/><rect x="270" y="53" width="10" height="62"/></g><g transform="translate(152 74)"><circle cx="0" cy="0" r="10" fill="#f0c49b"/><rect x="-8" y="10" width="16" height="25" rx="6" fill="#38bd78"/><path d="M-5 34L-12 52M5 34L13 51M-8 16L-20 29M8 16L20 27" stroke="#e8c18c" stroke-width="5" stroke-linecap="round"/></g><circle cx="220" cy="75" r="7" fill="#ffd45b"/><circle cx="240" cy="95" r="5" fill="#ffd45b"/></svg>',
  "game3d-crystal-quest":'<svg viewBox="0 0 320 150"><defs><linearGradient id="c" x2="0" y2="1"><stop stop-color="#493a79"/><stop offset="1" stop-color="#17132e"/></linearGradient></defs><rect width="320" height="150" fill="url(#c)"/><path d="M0 0L55 42 90 0 125 50 170 0 220 45 260 0 320 42V0Z" fill="#211b43"/><path d="M0 130L50 90 90 130 130 85 180 130 230 92 280 130 320 105V150H0" fill="#332957"/><g fill="#80f1ff" stroke="#d6fbff" stroke-width="2"><path d="M95 112L108 60 122 112Z"/><path d="M212 115L230 48 247 115Z"/><path d="M165 110L176 76 188 110Z"/></g><g transform="translate(150 72)"><circle r="9" fill="#f2c6a4"/><rect x="-8" y="9" width="16" height="28" rx="5" fill="#43c8db"/><path d="M-4 36L-10 53M4 36L10 53" stroke="#d5e6ff" stroke-width="5" stroke-linecap="round"/></g></svg>',
  "game3d-sky-platform":'<svg viewBox="0 0 320 150"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#8dd6ff"/><stop offset="1" stop-color="#e4f5ff"/></linearGradient></defs><rect width="320" height="150" fill="url(#s)"/><circle cx="260" cy="30" r="19" fill="#fff4b0"/><path d="M0 120Q40 85 85 115T170 108T250 100T320 112V150H0" fill="#8fb4d2"/><g fill="#6b91b0" stroke="#e5f4ff" stroke-width="2"><path d="M25 112L55 85 88 112Z"/><path d="M118 91L152 59 187 91Z"/><path d="M220 76L255 43 290 76Z"/></g><g transform="translate(151 49)"><circle r="8" fill="#f2c49a"/><path d="M-8 8H8L12 29H-12Z" fill="#ed765e"/><path d="M-5 28L-17 42M5 28L16 41M-8 12L-22 1M8 12L22 1" stroke="#f7d2a6" stroke-width="5" stroke-linecap="round"/></g><path d="M188 52L204 38" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  "game3d-robot-arena":'<svg viewBox="0 0 320 150"><defs><linearGradient id="r" x2="0" y2="1"><stop stop-color="#34465d"/><stop offset="1" stop-color="#141d2b"/></linearGradient></defs><rect width="320" height="150" fill="url(#r)"/><path d="M0 130L160 72 320 130V150H0" fill="#29384a"/><path d="M15 130L160 91 305 130" fill="none" stroke="#70849b" stroke-width="2"/><g transform="translate(155 62)"><rect x="-24" y="-10" width="48" height="45" rx="8" fill="#e7a34e" stroke="#ffe0a2" stroke-width="3"/><rect x="-19" y="-36" width="38" height="28" rx="8" fill="#829eb3" stroke="#d9e9f5" stroke-width="3"/><circle cx="-8" cy="-23" r="4" fill="#43edff"/><circle cx="8" cy="-23" r="4" fill="#43edff"/><path d="M-18 34L-25 53M18 34L25 53M-24 0L-43 15M24 0L43 15" stroke="#9eb4c7" stroke-width="8" stroke-linecap="round"/></g><g fill="#e85e68"><circle cx="65" cy="88" r="13"/><circle cx="265" cy="80" r="11"/></g><path d="M180 62L247 80" stroke="#55edff" stroke-width="3" stroke-dasharray="5 4"/></svg>',
  "game3d-ocean-rescue":'<svg viewBox="0 0 320 150"><defs><linearGradient id="o" x2="0" y2="1"><stop stop-color="#51c6d7"/><stop offset="1" stop-color="#075070"/></linearGradient></defs><rect width="320" height="150" fill="url(#o)"/><path d="M0 118Q35 105 70 118T140 118T210 118T280 118T350 118V150H0" fill="#17647c"/><g fill="none" stroke="#a7f3f7" stroke-width="2"><circle cx="40" cy="40" r="8"/><circle cx="78" cy="22" r="4"/><circle cx="265" cy="38" r="7"/></g><g transform="translate(120 80)"><ellipse cx="0" cy="0" rx="28" ry="17" fill="#4d9b68" stroke="#b2e2a9" stroke-width="3"/><circle cx="30" cy="-2" r="10" fill="#88c88c"/><path d="M-15 -10L-26 -24M14 -10L25 -24M-15 10L-26 24M14 10L25 24" stroke="#88c88c" stroke-width="7" stroke-linecap="round"/></g><g transform="translate(228 62)"><circle cx="0" cy="0" r="9" fill="#f3d2a5"/><rect x="-8" y="8" width="16" height="28" rx="7" fill="#f0bd54"/><path d="M-6 35L-13 48M6 35L13 48M-8 13L-20 22M8 13L20 22" stroke="#f3d2a5" stroke-width="5" stroke-linecap="round"/></g></svg>'
 };
 const svg=scenes[t.id]||'<svg viewBox="0 0 320 150"><rect width="320" height="150" fill="#182538"/></svg>';
 const name=String(t.name||"3D Adventure").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
 return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:#0b1018;color:#fff;font:12px system-ui}.scene{height:100vh;display:grid;grid-template-rows:1fr auto;overflow:hidden}.art{min-height:0}.art svg{width:100%;height:100%;display:block}.foot{padding:7px 10px;background:#101b27;color:#dce7f2;display:flex;justify-content:space-between;gap:8px}.foot b{font-size:10px}.foot span{font-size:8px;letter-spacing:.12em;color:#9eb6c8}</style></head><body><div class="scene"><div class="art">'+svg+'</div><div class="foot"><b>'+name+'</b><span>CHARACTER 3D</span></div></div></body></html>';
}
async function ensureTemplateFactory(){
 if(window.HAxBROTemplateFactory&&typeof window.HAxBROTemplateFactory.render==="function")return window.HAxBROTemplateFactory;
 // The gallery remains usable even if the legacy template renderer is unavailable.
 return null;
}
async function showPreviews(){
 stage="previews";panel.style.display="block";
 panel.innerHTML='<div class="g-head"><span class="g-kicker">HAxBRO PREVIEW LIBRARY</span><span class="g-count">LOADING ALL PREVIEWS</span></div><p class="g-sub">Loading the complete starter collection…</p>';
 try{await ensureTemplateFactory()}catch(error){panel.innerHTML='<p class="g-sub">'+String(error.message||error)+'</p>';return;}
 const all=catalog();
 if(!all.length){panel.innerHTML='<p class="g-sub">The preview library could not be loaded. Refresh App Maker and try again.</p>';return;}
 const suggested=recommend(enrichedQuery()),suggestedIds=new Set(suggested.map(t=>t.id));
 const gameRequest=/\b(game|games|gaming|playable|arcade|platformer|runner|racing|racer|puzzle|snake|shooter|space invaders|brick breaker|tower defense|mobile game|3d|three dimensional|open world|adventure|character game|hero shooter)\b/i.test(currentQuery);
 if(gameRequest&&suggested.length){
  const current=window.HAxBROGuidedTemplateChoice;
  if(!current||String(current.query||"").trim()!==currentQuery){
   const best=suggested[0];
   window.HAxBROGuidedTemplateChoice={id:best.id,name:best.name,category:best.category||best.cat,kind:best.kind,layout:best.layout,description:best.description||best.desc,query:currentQuery,autoMatched:true};
  }
 }
 const options=[...suggested,...all.filter(t=>!suggestedIds.has(t.id))];
 const categories=[...new Set(all.map(t=>t.category||t.cat||"other"))].sort();
 panel.innerHTML='<button type="button" class="g-back" id="gBack">← Back to builder</button><div class="g-head"><span class="g-kicker">THE COMPLETE APP STARTER LIBRARY</span><span class="g-count" id="gTotalCount"></span></div><h3>Explore the app preview library</h3><p class="g-sub">Browse every starter, inspect its live preview, then select one as the starting point. Your own app idea can still be built from scratch.</p><div class="g-toolbar" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(140px,210px);gap:8px;margin:10px 0"><input id="gPreviewSearch" type="search" placeholder="Search all previews…" aria-label="Search previews" style="min-width:0;padding:10px;border:1px solid #444;border-radius:8px;background:#080808;color:#eee"><select id="gPreviewCategory" aria-label="Filter previews by category" style="padding:10px;border:1px solid #444;border-radius:8px;background:#080808;color:#eee"><option value="">All categories</option>'+categories.map(c=>'<option value="'+String(c).replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'">'+String(c).replace(/&/g,"&amp;")+'</option>').join("")+'</select></div><div class="g-options" id="gTemplateChoices"></div><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px"><button type="button" class="g-continue" id="gPrevPage">← Previous</button><span class="g-count" id="gPageInfo"></span><button type="button" class="g-continue" id="gNextPage">Next →</button></div><div id="guidedAppMakerStatus">No preview selected. Choose a design direction, or leave the gallery and build directly from your idea.</div>';
 $("#gBack").addEventListener("click",()=>{panel.style.display="none";panel.replaceChildren();});
 const search=$("#gPreviewSearch"),category=$("#gPreviewCategory"),choices=$("#gTemplateChoices"),count=$("#gTotalCount"),pageInfo=$("#gPageInfo"),prev=$("#gPrevPage"),next=$("#gNextPage"),status=$("#guidedAppMakerStatus"),pageSize=24;
 if(gameRequest&&window.HAxBROGuidedTemplateChoice?.autoMatched)status.textContent="KAI matched your request to "+window.HAxBROGuidedTemplateChoice.name+". This existing playable game is preselected; choose another preview if you prefer, then press Build Product.";
 function draw(){
  const query=norm(search.value),cat=category.value;
  const filtered=options.filter(t=>(!cat||(t.category||t.cat)===cat)&&(!query||norm([t.name,t.description,t.category,t.layout].join(" ")).includes(query)));
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize));galleryPage=Math.min(galleryPage,pages-1);
  const start=galleryPage*pageSize,visible=filtered.slice(start,start+pageSize),selectedId=window.HAxBROGuidedTemplateChoice?.id;
  count.textContent=all.length+" TOTAL · "+filtered.length+" MATCHING";
  pageInfo.textContent=filtered.length?("Showing "+(start+1)+"–"+(start+visible.length)+" · Page "+(galleryPage+1)+" of "+pages):"No matching previews";
  prev.disabled=galleryPage===0;next.disabled=galleryPage>=pages-1;
  choices.replaceChildren();
  if(!visible.length){const empty=document.createElement("p");empty.className="g-sub";empty.textContent="No previews match that search. Try another term or choose All categories.";choices.append(empty);return;}
  visible.forEach((t,index)=>{
   const button=document.createElement("button");button.type="button";button.className="g-option";button.setAttribute("aria-pressed",String(t.id===selectedId));
   const preview=document.createElement("div");preview.className="g-preview-art";preview.setAttribute("aria-hidden","true");preview.innerHTML="<span class=\"g-art-kicker\">"+String(t.category||t.cat||"APP").toUpperCase()+"</span><div class=\"g-art-window\"><i></i><i></i><i></i><b></b><b></b><b></b></div><span class=\"g-art-layout\">"+String(t.layout||t.kind||"workspace").replace(/-/g," ").toUpperCase()+"</span>";
   /* Preview tiles are static selection references; no template HTML is generated here. */
   const meta=document.createElement("span");meta.className="g-meta";
   const title=document.createElement("span");title.className="g-name";title.textContent=t.name;
   const label=document.createElement("span");label.className="g-choice";label.textContent=t.id===selectedId?"SELECTED":(start+index<suggested.length?"RECOMMENDED":"SELECT");
   meta.append(title,label);
   const desc=document.createElement("span");desc.className="g-desc";desc.textContent=t.description||"A matching application starter, ready to customise.";
   button.append(preview,meta,desc);button.addEventListener("click",()=>{choose(t,button);status.textContent="Selected: "+t.name+". Build Product will load this exact template design as your editable app preview."; });
   choices.append(button);
  });
 }
 search.addEventListener("input",()=>{galleryPage=0;draw()});
 category.addEventListener("change",()=>{galleryPage=0;draw()});
 prev.addEventListener("click",()=>{galleryPage=Math.max(0,galleryPage-1);draw()});
 next.addEventListener("click",()=>{galleryPage++;draw()});
 draw();
}
function render(){const q=prompt.value.trim();if(q.length<3){panel.style.display="none";panel.replaceChildren();currentQuery="";answers={};stage="questions";window.HAxBROGuidedTemplateChoice=null;return;}if(q!==currentQuery){currentQuery=q;answers={};showQuestions();}}
function renderQueryOnly(){const q=prompt.value.trim();if(q!==currentQuery){currentQuery=q;answers={};/* A preview selection only applies to the exact request that was matched. Editing the request cancels the old selection so a stale card cannot hijack the next build. */window.HAxBROGuidedTemplateChoice=null;window.HAxBROSelectedAppTemplate=null;}}
prompt.addEventListener("input",renderQueryOnly);prompt.addEventListener("change",renderQueryOnly);
// No gallery choice is required to build. The AI handles all requests unless a person explicitly selects a preview.
})();