(function(){
"use strict";
const VERSION="2.1.0";
const TYPE_RULES=[
  ["store",["ecommerce","e-commerce","online store","shopping cart","product catalog","product catalogue","storefront","inventory store"]],
  ["crm",["crm","customer relationship","lead tracker","sales pipeline","client management","customer manager"]],
  ["tracker",["todo","to-do","task manager","task tracker","habit tracker","daily planner","project tracker","kanban","checklist"]],
  ["dashboard",["dashboard","admin panel","analytics dashboard","control panel","reporting dashboard","management dashboard"]],
  ["portfolio",["portfolio","personal website","developer site","designer site","case studies"]],
  ["landing",["landing page","marketing website","business website","company website","launch page","website","web site","web app","web application","browser app"]],
  ["python",["python","command line","command-line","cli","terminal","automation script"]]
];
const FEATURE_RULES=[
  ["authentication",/\b(login|log in|sign in|sign up|register|account|authentication|auth)\b/],
  ["roles and permissions",/\b(admin role|roles|permissions|role based|access control)\b/],
  ["database or persistent storage",/\b(database|persistent storage|save data|store data|sqlite|postgres|mysql)\b/],
  ["search and filtering",/\b(search|filter|find|sort)\b/],
  ["create, edit and delete records",/\b(add|create|edit|update|delete|remove|manage)\b/],
  ["analytics and metrics",/\b(analytics|metrics|statistics|stats|charts|graphs|kpi|reports|reporting)\b/],
  ["export and import",/\b(export|download|csv|excel|import|upload file)\b/],
  ["notifications",/\b(notification|notify|reminder|alert|email)\b/],
  ["payments",/\b(payment|payments|checkout|billing|subscription|stripe|upi)\b/],
  ["calendar and scheduling",/\b(calendar|schedule|booking|appointment|availability|events)\b/],
  ["messaging",/\b(chat|messaging|messages|inbox|comments)\b/],
  ["file handling",/\b(file upload|upload files|file manager|documents|attachments)\b/],
  ["responsive interface",/\b(mobile|responsive|phone|tablet)\b/]
];
const PAGE_RULES=[
  ["Dashboard",/\b(dashboard|overview|home screen|summary)\b/],
  ["User management",/\b(user management|manage users|users|accounts)\b/],
  ["Products",/\b(products|catalog|inventory|items)\b/],
  ["Cart and checkout",/\b(cart|checkout|orders|purchases)\b/],
  ["Reports",/\b(reports|analytics|charts|statistics)\b/],
  ["Settings",/\b(settings|preferences|configuration)\b/],
  ["Profile",/\b(profile|my account|personal details)\b/],
  ["Calendar",/\b(calendar|schedule|appointments|booking)\b/],
  ["Tasks",/\b(tasks|to do|todo|checklist|kanban)\b/],
  ["Customers or leads",/\b(customers|clients|leads|sales pipeline)\b/]
];
const ENTITY_RULES=[
  ["students",/\b(student|students|pupil|pupils|learner|learners)\b/],
  ["attendance",/\b(attendance|present|absent|absence)\b/],
  ["marks",/\b(marks|grades|scores|results|exams|examination)\b/],
  ["teachers",/\b(teacher|teachers|faculty|staff)\b/],
  ["classes",/\b(class|classes|classroom|sections)\b/],
  ["courses",/\b(course|courses|subject|subjects|curriculum)\b/],
  ["users",/\b(user|users|member|members|account|accounts)\b/],
  ["products",/\b(product|products|inventory|stock|items|sku)\b/],
  ["orders",/\b(order|orders|purchase|purchases)\b/],
  ["customers",/\b(customer|customers|client|clients|lead|leads)\b/],
  ["tasks",/\b(task|tasks|todo|to do|project|projects)\b/],
  ["appointments",/\b(appointment|appointments|booking|bookings|event|events)\b/],
  ["payments",/\b(payment|payments|invoice|invoices|billing)\b/]
];
const ACTION_RULES=[
  ["create",/\b(add|create|new|register|submit|generate)\b/],
  ["read",/\b(view|show|display|list|open|read|browse)\b/],
  ["update",/\b(edit|update|modify|change|revise)\b/],
  ["delete",/\b(delete|remove|archive|cancel)\b/],
  ["search",/\b(search|find|look up|lookup)\b/],
  ["filter and sort",/\b(filter|sort|order by)\b/],
  ["import",/\b(import|upload|load from)\b/],
  ["export",/\b(export|download|save as|report as)\b/],
  ["track",/\b(track|monitor|manage|record)\b/]
];
const norm=s=>String(s||"").toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9._\s-]/g," ").replace(/\s+/g," ").trim();
function detectLanguage(raw,selected){
 const q=norm(raw);
 if(/\b(python|\.py)\b/.test(q))return {value:"python",source:"request"};
 if(/\b(typescript|\.tsx?)\b/.test(q))return {value:"typescript",source:"request"};
 if(/\b(javascript|node\.js|\.mjs?|\.cjs)\b/.test(q))return {value:"javascript",source:"request"};
 if(/\b(java|\.java)\b/.test(q))return {value:"java",source:"request"};
 if(/\b(c\+\+|cpp|\.cpp)\b/.test(q))return {value:"cpp",source:"request"};
 if(/\b(c#|csharp|\.cs)\b/.test(q))return {value:"csharp",source:"request"};
 if(/\b(go language|golang|\.go)\b/.test(q))return {value:"go",source:"request"};
 if(/\b(rust|\.rs)\b/.test(q))return {value:"rust",source:"request"};
 if(/\b(php|\.php)\b/.test(q))return {value:"php",source:"request"};
 if(/\b(ruby|\.rb)\b/.test(q))return {value:"ruby",source:"request"};
 if(/\b(sql|\.sql)\b/.test(q))return {value:"sql",source:"request"};
 if(/\b(html|css|website|web site|web app|web application|frontend|front end|browser app)\b/.test(q))return {value:"html",source:"request"};
 return {value:selected||null,source:selected?"selected language":"not specified"};
}
function classify(q){
 const scores={store:0,crm:0,tracker:0,dashboard:0,portfolio:0,landing:0,python:0};
 if(/\b(calculator|arithmetic calculator|math tool|task manager|task list|file organizer|organize files|sort files)\b/.test(q)&&!(/\b(html|css|javascript|typescript|web app|web application|browser app|dashboard|productivity dashboard|responsive)\b/.test(q)))return {type:"python",scores,evidence:{python:["recognized local Python utility"]},reason:"recognized Python utility"};
 const evidence={};
 for(const [type,terms] of TYPE_RULES){
  evidence[type]=terms.filter(term=>q.includes(term));
  if(type in scores)scores[type]=evidence[type].reduce((n,term)=>n+(term.includes(" ")?3:1),0);
 }
 if(/\b(build|make|create|develop|generate|write)\b/.test(q)&&scores.python>0)scores.python+=2;
 if(/\b(admin|management|manage|monitor)\b/.test(q)&&scores.dashboard>0)scores.dashboard+=1;
 if(/\b(school|student|attendance|college|university)\b/.test(q)&&/\b(management system|portal|software|app|application)\b/.test(q))return {type:"custom",scores,evidence,reason:"education records workflow"};
 if(/\b(inventory|stock|warehouse)\b/.test(q)&&/\b(management|tracker|system|app|application)\b/.test(q))return {type:"custom",scores,evidence,reason:"inventory records workflow"};
 if(/\b(employee|staff|hr|human resources)\b/.test(q)&&/\b(management|directory|system|app|application)\b/.test(q))return {type:"custom",scores,evidence,reason:"people records workflow"};
 if(/\bcalculator\b/.test(q)&&/\b(dashboard|productivity)\b/.test(q))scores.dashboard+=12;
 let type=Object.keys(scores).sort((a,b)=>scores[b]-scores[a])[0];
 if(!type||scores[type]===0)type=null;
 return {type,scores,evidence,reason:type?"weighted phrase match":"no supported product architecture matched"};
}
function parse(request,opts){
 const raw=String(request||"").trim();
 if(!raw)throw new Error("Describe the app or program you want to build.");
 opts=opts&&typeof opts==="object"?opts:{};
 const q=norm(raw),prior=opts.previous&&typeof opts.previous==="object"?opts.previous:null;
 const lang=detectLanguage(raw,opts.language||opts.selectedLanguage||null);
 const classified=classify(q);
 const entities=ENTITY_RULES.filter(([name,re])=>re.test(q)).map(([name])=>name);
 let actions=ACTION_RULES.filter(([name,re])=>re.test(q)).map(([name])=>name);
 const recordContext=entities.length>0||/\b(records?|entries|items|data rows)\b/.test(q);
 if(!recordContext)actions=actions.filter(name=>["import","export"].includes(name));
 const features=FEATURE_RULES.filter(([name,re])=>re.test(q)).map(([name])=>name).filter(name=>name!=="create, edit and delete records"||recordContext);
 const pages=PAGE_RULES.filter(([name,re])=>re.test(q)).map(([name])=>name);
 const constraints=[];
 if(/\b(no backend|frontend only|front end only|local only|offline|browser only)\b/.test(q))constraints.push("local-only");
 if(/\b(no api|without api|no external api|no external apis)\b/.test(q))constraints.push("no-external-api");
 if(/\b(no login|without login|no authentication|without authentication|guest access)\b/.test(q))constraints.push("no-authentication");
 if(/\b(mobile|responsive|phone|tablet)\b/.test(q)||lang.value==="html")constraints.push("responsive");
 if(/\b(no database|without database|no persistent storage)\b/.test(q))constraints.push("no-database");
 const asksAI=/\b(ai assistant|ai chatbot|chatbot|artificial intelligence|llm|language model|machine learning|neural network|autonomous agent|generative ai|ai-powered|ai writer|ai story|make ai|build ai|create ai)\b/.test(q);
 const asksBackend=/\b(backend|database|authentication|login|payments|payment gateway|cloud sync|server|multi.?user|shared data)\b/.test(q)&&!constraints.includes("local-only")&&!constraints.includes("no-authentication");
 const asksExternal=/\b(api integration|third.party|external api|stripe|google maps|sendgrid|webhook|oauth|cloud service)\b/.test(q)&&!constraints.includes("no-external-api")&&!q.includes("no external ai services")&&!q.includes("no external api")&&!q.includes("no external apis")&&!q.includes("no third-party model")&&!q.includes("no third party model");
 const requestedFiles=[...new Set(raw.match(/\b[\w.-]+\.(?:html|css|js|jsx|ts|tsx|py|java|go|rs|php|rb|sql|json|md)\b/gi)||[])];
 const projectType=classified.type;
 const isRecordWorkflow=projectType==="custom"&&entities.length>0&&actions.length>0;
 const supportedPython=/\b(calculator|arithmetic|math tool|calculate|to.?do|task list|task manager|organize.*files|file organizer|sort.*files|password generator|generate passwords|secure password|json formatter|format json|pretty.?print json|validate json|json validator|csv analyzer|analyze csv|analyse csv|csv summary|inspect csv)\b/.test(q);
 const supportedWeb=["store","crm","tracker","dashboard","portfolio","landing"].includes(projectType)||isRecordWorkflow;
 const supportedLanguage=lang.value===null||["python","html","javascript","typescript"].includes(lang.value);
 const generationSupported=!asksAI&&!asksBackend&&!asksExternal&&supportedLanguage&&(
   lang.value==="python"?supportedPython:
   ["html","javascript","typescript"].includes(lang.value)?supportedWeb:
   lang.value===null?(supportedPython||supportedWeb):false
 );
 const unsupportedOrUnverified=[];
 if(constraints.includes("no-authentication")){const i=features.indexOf("authentication");if(i>=0)features.splice(i,1);}
 if(constraints.includes("no-database")){const i=features.indexOf("database or persistent storage");if(i>=0)features.splice(i,1);}
 if(asksAI)unsupportedOrUnverified.push("Genuine AI inference was requested. This independent offline engine has no trained model and must not substitute a scripted chatbot.");
 if(asksBackend)unsupportedOrUnverified.push("A server, database, authentication or shared multi-user backend was requested; this offline generator cannot provide a live backend.");
 if(asksExternal)unsupportedOrUnverified.push("An external service or API integration was requested; external integrations are not enabled in this independent build.");
 if(projectType==="custom"&&!isRecordWorkflow)unsupportedOrUnverified.push("The request does not map to the supported local records-workspace architecture.");
 if(lang.value&&!supportedLanguage)unsupportedOrUnverified.push("The selected language is identified, but its generator is not implemented in this release.");
 if(lang.value==="python"&&!supportedPython)unsupportedOrUnverified.push("The Python generator currently supports calculator, task manager, file organizer, secure password generator, JSON formatter/validator and CSV analyzer projects.");
 if(lang.value==="html"&&!supportedWeb)unsupportedOrUnverified.push("The HTML generator currently supports storefront, CRM, task tracker, dashboard, portfolio, landing page and recognized records-workspace projects.");
 if(!projectType&&!supportedPython&&!supportedWeb)unsupportedOrUnverified.push("The product type is not mapped to a supported project architecture yet.");
 const dependencies=projectType==="store"?["product catalogue","cart state","checkout demonstration"]:
  projectType==="crm"?["customer and lead records","lead status workflow"]:
  projectType==="tracker"?["task records","completion state","filter state"]:
  projectType==="dashboard"?["metric aggregation","report views","sample-data labels"]:
  projectType==="custom"?["recognized entity records","browser-local persistence","create/read/delete workflows"]:
  projectType==="python"?["Python standard library"]:lang.value==="python"?["Python standard library"]:[];
 const testPlan=[];
 if(actions.includes("create"))testPlan.push("Create a valid record and verify it appears in the relevant view.");
 if(actions.includes("update"))testPlan.push("Edit an existing record and verify the saved values.");
 if(actions.includes("delete"))testPlan.push("Delete a record and verify it is removed.");
 if(actions.includes("search")||actions.includes("filter and sort"))testPlan.push("Search and filter using matching and non-matching values.");
 if(actions.includes("export"))testPlan.push("Export data and verify headers, rows and special characters.");
 if(projectType==="python"||lang.value==="python")testPlan.push("Run the program with valid input, invalid input and boundary values.");
 if(lang.value==="html"||supportedWeb)testPlan.push("Check responsive layout and every visible interactive control.");
 if(!testPlan.length)testPlan.push("Run the generated project against the requested behavior and inspect error paths.");
 const modules=[...new Set([...pages,...features])];
 const complexityScore=modules.length+entities.length+actions.length+(asksBackend?3:0)+(asksAI?4:0);
 const blueprint={
  schema:"haxbro.project-blueprint.v2",understandingEngine:"HAxBRO Understanding Engine "+VERSION,
  request:raw,normalizedRequest:q,projectType,language:lang.value,languageSource:lang.source,
  intent:projectType?("Create a "+({landing:"landing page",python:"Python utility",custom:"custom records workspace"}[projectType]||projectType)+" project"):(supportedPython?"Create a Python utility project":supportedWeb?"Create a browser application":"Unclassified software request"),
  evidence:classified.evidence,classification:classified.reason,classificationScores:classified.scores,
  features:[...new Set(features)],pages:[...new Set(pages)],dataEntities:entities,actions,
  constraints,requestedFiles,modules,dependencies,testPlan,
  complexity:complexityScore>12?"high":complexityScore>6?"medium":"low",
  requiresAI:asksAI,requiresBackend:asksBackend,requiresExternalService:asksExternal,
  generationSupported,unsupportedOrUnverified,
  generationPolicy:"Generate only functionality supported by the selected local architecture. Never label sample data, browser storage, scripted behavior or unavailable services as production services.",
  contextReference:false,previousProjectType:null,createdAt:new Date().toISOString()
 };
 if(prior&&/\b(that|it|same app|also add|add this|change it|update it)\b/.test(q)){
  blueprint.contextReference=true;blueprint.previousProjectType=prior.projectType||null;
  if(!projectType&&prior.projectType)blueprint.projectType=prior.projectType;
  blueprint.intent="Refine the previous "+(blueprint.projectType||"")+" project";
 }
 return blueprint;
}
function explain(b){
 const items=[];
 if(b.features.length)items.push("features: "+b.features.join(", "));
 if(b.pages.length)items.push("pages: "+b.pages.join(", "));
 if(b.dataEntities.length)items.push("data: "+b.dataEntities.join(", "));
 if(b.actions.length)items.push("actions: "+b.actions.join(", "));
 return "Understood as "+(b.projectType||"unclassified request")+" ("+(b.language||"selected language")+"). "+(items.length?items.join(" · "):"No specific modules detected.")+" Complexity: "+b.complexity+". "+(b.generationSupported?"A matching local generator is available.":"This request needs a capability that is not available in this offline release.");
}
window.HAxBROUnderstanding=Object.freeze({
 version:VERSION,parse,explain,
 capabilities:()=>({
  externalModels:false,externalAPIs:false,
  methods:["weighted intent classification","phrase and synonym matching","feature extraction","entity and action extraction","negation-aware constraints","language selection","dependency mapping","test-plan generation","unsupported-capability detection","context references"],
  output:"structured project blueprint v2",
  generatorLanguages:["Python","HTML/CSS/JavaScript"],
  pythonGenerators:["Calculator","Task manager","File organizer","Secure password generator","JSON formatter and validator","CSV analyzer"],
  limitations:["not a trained AI model","no general-purpose arbitrary-code synthesis","no live backend or external API integration"]
 })
});
})();