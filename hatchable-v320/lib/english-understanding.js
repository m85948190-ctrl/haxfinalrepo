// HAxBRO Understanding Engine v0.2.0
// Original in-house language analysis. No model downloads, external AI, or API calls.
// This component only converts user language into a structured task brief; it never writes code or replies.
const VERSION = "0.2.0";
const ACTIONS = {
  create:["build","create","develop","design","generate","produce","implement","write","craft","construct","set up","setup","make"],
  modify:["change","modify","update","edit","improve","upgrade","fix","repair","refactor","optimize","optimise","enhance"],
  remove:["remove","delete","erase","drop","disable","uninstall"],
  explain:["explain","describe","clarify","teach","define","summarize","summarise"],
  inspect:["inspect","review","check","test","evaluate","debug","diagnose","analyze","analyse"],
  find:["find","search","look up","locate","discover","identify"],
  execute:["run","execute","launch","start","deploy","publish"],
  plan:["plan","organize","organise","prepare","outline","schedule"],
  translate:["translate","convert","rewrite","rephrase"],
  store:["save","store","remember","record","keep"],
  add:["add","include","insert","attach","connect","integrate"],
  display:["show","display","render","list","present"]
};
const DOMAINS = {
  web:["website","web site","webpage","web page","web app","browser","html","css","javascript","frontend","backend","landing page"],
  python:["python","django","flask","pandas"],
  java:["java","spring","jvm"],
  cpp:["c++","cpp"],
  programming:["code","coding","program","programming","software","function","class","api","algorithm","compiler","typescript","node.js"],
  data:["database","data","records","customer","customers","spreadsheet","csv","sql","table"],
  mobile:["mobile","android","ios","iphone","application","app"],
  design:["logo","brand","color","colour","layout","ui","ux","interface","theme","button","dashboard"],
  files:["file","files","folder","folders","directory","directories"],
  security:["security","authentication","login","password","permission","permissions","encrypt"],
  media:["photo","photos","image","images","video","audio","upload","download"],
  math:["calculate","calculator","math","equation","algebra","formula","arithmetic"]
};
const LANGUAGES = [
  ["typescript",/\btypescript\b|\bts\b/i],["javascript",/\bjavascript\b|\bjs\b|\bnode(?:\.js)?\b/i],
  ["python",/\bpython\b|\bpy\b/i],["java",/\bjava\b/i],["c++",/\bc\+\+\b|\bcpp\b/i],
  ["c#",/\bc#\b|\bcsharp\b/i],["go",/\bgolang\b|\bgo language\b/i],["rust",/\brust\b/i],
  ["php",/\bphp\b/i],["ruby",/\bruby\b/i],["swift",/\bswift\b/i],
  ["html-css-js",/\bhtml\b|\bcss\b|\bwebsite\b|\bweb app\b/i]
];
const NEGATIONS = ["not","never","no","don't","dont","doesn't","doesnt","shouldn't","shouldnt","cannot","can't","cant","without","avoid","exclude","except","rather than"];
const PRONOUNS = new Set(["it","this","that","these","those","they","them","their","there","same","one","ones","its"]);
const STOP = new Set(["the","a","an","and","or","but","to","of","for","in","on","at","with","from","by","as","is","are","be","please","me","my","you","your","i","we","they","it","this","that","then","now","want","need","like","make","build","create","update"]);
const clean = s => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim();
const tokenize = s => (s.toLowerCase().match(/[a-z]+(?:['’][a-z]+)?|\d+(?:\.\d+)?|c\+\+|[^\s]/g)||[]).map(x=>x.replace("’","'"));
const splitSentences = s => (s.match(/[^.!?]+[.!?]?/g)||[]).map(x=>x.trim()).filter(Boolean);
const escapeRx = s => s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
function hasPhrase(text, phrase){return new RegExp("(^|\\b)"+escapeRx(phrase)+"(\\b|$)","i").test(text);}
function detectAction(sentence){
  const text=sentence.toLowerCase();
  // Imperatives and requests are resolved before generic verbs; "do not use X" is a constraint, not an action.
  if(/\b(do not|don't|never|avoid)\s+use\b/i.test(text)) return null;
  let best=null;
  for(const [action,words] of Object.entries(ACTIONS)){
    for(const word of words) if(hasPhrase(text,word)){
      const at=text.search(new RegExp("(^|\\b)"+escapeRx(word)+"(\\b|$)","i"));
      if(!best || at<best.at || (at===best.at && word.length>best.word.length)) best={action,word,at};
    }
  }
  if(best?.word==="make" && /\b(faster|slower|better|accessible|secure|reliable|efficient)\b/i.test(text) && /\b(this|it|existing|current|already|the website|the app|the code|the button)\b/i.test(text)) best.action="modify";
  return best;
}
function detectDomains(text){
  return Object.entries(DOMAINS).filter(([,words])=>words.some(w=>hasPhrase(text,w))).map(([k])=>k);
}
function detectLanguage(text){
  for(const [name,re] of LANGUAGES) if(re.test(text)) return name;
  return null;
}
function sentenceConstraints(sentence){
  const out=[], low=sentence.toLowerCase();
  const condition=sentence.match(/\b(if|unless|only when|provided that|in case)\b[^,.;!?]*/i);
  if(condition) out.push({type:"condition",text:condition[0],source:sentence});
  const temporal=sentence.match(/\b(after|before|until|once|during|within)\b[^,.;!?]*/i);
  if(temporal) out.push({type:"temporal",text:temporal[0],source:sentence});
  const sequence=sentence.match(/\b(first|initially|then|next|after that|finally|later)\b[^,.;!?]*/i);
  if(sequence) out.push({type:"sequence",text:sequence[0],source:sentence});
  const scope=sentence.match(/\b(only|exactly|at least|at most|no more than|less than|more than)\b[^,.;!?]*/i);
  if(scope) out.push({type:"scope",text:scope[0],source:sentence});
  const noUse=sentence.match(/\b(?:do not|don't|never|avoid)\s+(?:use|include|add|change|modify|remove|install|call|connect)\b[^,.;!?]*/i);
  const noExplicit=sentence.match(/\bno\s+(?:external\s+)?(?:ai\s+)?(?:apis?|services?|backend|database|login|authentication)\b[^,.;!?]*/i)||sentence.match(/\bno\s+third[- ]party\s+(?:ai\s+)?(?:models?|services?|tools?)\b[^,.;!?]*/i);
  if(noUse) out.push({type:"prohibition",text:noUse[0],source:sentence});
  else if(noExplicit) out.push({type:"prohibition",text:noExplicit[0],source:sentence});
  const without=sentence.match(/\bwithout\b[^,.;!?]*/i);
  if(without && !noUse) out.push({type:"prohibition",text:without[0],source:sentence});
  const preserve=sentence.match(/\b(?:keep|preserve|retain|leave)\b[^,.;!?]*/i);
  if(preserve) out.push({type:"preservation",text:preserve[0],source:sentence});
  const modality=sentence.match(/\b(must|should|prefer|need to|needs to|required)\b[^,.;!?]*/i);
  if(modality) out.push({type:"requirement_strength",level:/\bmust|required|need/i.test(modality[1])?"required":"preferred",text:modality[0],source:sentence});
  return out;
}
function speechAct(sentence){
  const s=sentence.trim();
  if(/\b(do not|don't|never|avoid)\b/i.test(s) && /\b(use|include|add|change|modify|remove|install|call|connect)\b/i.test(s)) return "constraint";
  if(/[?]$/.test(s)) return "question";
  if(/^(please\s+)?(build|create|develop|design|generate|write|explain|show|tell|find|check|run|fix|remove|add|update|modify|make|display|implement)\b/i.test(s)) return "directive";
  if(/\b(i want|i need|i'd like|i would like|can you|could you|would you|please)\b/i.test(s)) return "request";
  return "statement";
}
function extractTarget(sentence, action){
  if(!action) return null;
  let s=sentence.replace(/^(please\s+)?(can|could|would|will)\s+you\s+/i,"")
    .replace(/^(please\s+)?(i want|i need|i'd like|i would like)\s+(you to\s+)?/i,"");
  const re=new RegExp("(^|\\b)"+escapeRx(action.word)+"(\\b|$)","i");
  const match=re.exec(s); if(!match) return null;
  let target=s.slice(match.index+match[0].length).trim();
  target=target.replace(/^(me\s+)?/i,"").replace(/[.!?]+$/,"");
  target=target.split(/\b(so that|so|in order to|but|however|although|and then|without|do not|don't)\b/i)[0].trim();
  return target||null;
}
function extractFeaturePhrases(text){
  const out=[];
  const patterns=[
    /\b(?:with|including|supports?|supporting|featuring|that has|that includes|must have|should have)\b[^.;!?]*/gi,
    /\b(?:login|sign[- ]?up|authentication|dashboard|search|filter|sort|export|import|upload|download|notifications?|dark mode|light mode|responsive|accessibility|offline|real[- ]time|pagination|validation|error handling|unit tests?|[a-z-]+ button (?:works?|must work|should work|is clickable|saves?|submits?))\b/gi
  ];
  for(const re of patterns){let m;while((m=re.exec(text))) {const value=clean(m[0]).replace(/^[,\s]+|[,\s]+$/g,"");if(value&&!out.includes(value))out.push(value);}}
  return out.slice(0,40);
}
function resolveReferences(tokens,context,normalized){
  const contextItems=(context||[]).map(x=>clean(typeof x==="string"?x:(x?.content||x?.text||""))).filter(Boolean);
  const pronouns=tokens.filter((t,i)=>{
    if(!PRONOUNS.has(t))return false;
    const before=tokens[i-1]||"", after=tokens[i+1]||"";
    if(t==="that" && after && /^(supports?|includes?|has|uses?|reads?|contains?)$/.test(after))return false;
    if(t==="their" && /\bthe user\b/i.test(normalized))return false;
    if(t==="it" && /\bmake it\b/i.test(normalized))return true;
    return true;
  });
  return [...new Set(pronouns)].map(expression=>({expression,resolved:false,context_available:contextItems.length>0,
    context_candidates:contextItems.slice(-4),requires_contextual_resolution:true}));
}
function buildTaskSpec(input, rows, intents, constraints, features, language, domains, refs){
  const meaningful=rows.filter(r=>r.action);
  const target=meaningful[0]?.object||null;
  const actionSequence=intents.map((x,i)=>({order:i+1,action:x.action,target:x.object,source_sentence:x.source_sentence}));
  const prohibitions=constraints.filter(x=>x.type==="prohibition").map(x=>x.text);
  const requirements=constraints.filter(x=>["condition","temporal","sequence","scope","preservation","requirement_strength"].includes(x.type));
  return {
    schema:"haxbro.codewriter.task-spec.v1",
    objective:target,
    primary_action:intents[0]?.action||null,
    action_sequence:actionSequence,
    target_language:language,
    domains,
    requested_features:features,
    required_constraints:requirements,
    prohibited_actions:prohibitions,
    contextual_references:refs,
    original_request:input,
    instruction_to_code_writer:"Implement the user's requested outcome. Preserve every explicit requirement, condition, sequence, and prohibition. Do not invent missing requirements. Resolve contextual references from supplied project context before changing existing files.",
    response_required:false,
    code_generation_requested:intents.some(x=>["create","modify","remove","add","display","execute"].includes(x.action))
  };
}
export function understandEnglish(input, options={}){
  if(typeof input!=="string") throw new TypeError("text must be a string");
  const original=input, normalized=clean(input), context=Array.isArray(options.context)?options.context.slice(-12):[];
  if(!normalized) return {ok:true,engine:"HAxBRO Understanding Engine",version:VERSION,original_text:original,normalized_text:"",language:"en",speech_act:"empty",sentences:[],intents:[],primary_intent:null,entities:[],constraints:[],references:[],requested_features:[],task_spec:null,ambiguities:["Input is empty."],confidence:0,generated:false,replied:false};
  const sentences=[],intents=[],entities=[],constraints=[];
  splitSentences(normalized).forEach((sentence,index)=>{
    const action=detectAction(sentence),domains=detectDomains(sentence);
    const row={index,text:sentence,tokens:tokenize(sentence),speech_act:speechAct(sentence),action:action?.action||null,action_lexeme:action?.word||null,object:extractTarget(sentence,action),domains};
    sentences.push(row);
    if(action) intents.push({action:action.action,action_lexeme:action.word,object:row.object,domains,source_sentence:index});
    for(const domain of domains) if(!entities.some(e=>e.type==="domain"&&e.value===domain)) entities.push({type:"domain",value:domain});
    constraints.push(...sentenceConstraints(sentence));
  });
  const tokens=tokenize(normalized), references=resolveReferences(tokens,context,normalized);
  const language=detectLanguage(normalized), domains=detectDomains(normalized), requested_features=extractFeaturePhrases(normalized);
  const ambiguities=[];
  if(!intents.length) ambiguities.push("No actionable verb was confidently identified; classify as a question or statement rather than inventing a task.");
  if(intents.some(x=>!x.object)) ambiguities.push("At least one action has no extracted target.");
  if(references.length) ambiguities.push("Pronouns require project-context resolution; do not guess their referents.");
  if(constraints.some(x=>x.type==="condition")) ambiguities.push("Conditional behavior must be implemented only under its stated condition.");
  if(constraints.some(x=>x.type==="prohibition")) ambiguities.push("Explicit prohibitions must be enforced and must not be overridden by inferred defaults.");
  const confidence=Math.max(0.15,Math.min(0.95,0.48+(intents.length?0.18:0)+(intents[0]?.object?0.12:0)+(language?0.06:0)+(requested_features.length?0.06:0)-(ambiguities.length*0.025)));
  const task_spec=buildTaskSpec(normalized,sentences,intents,constraints,requested_features,language,domains,references);
  return {ok:true,engine:"HAxBRO Understanding Engine",version:VERSION,original_text:original,normalized_text:normalized,language:"en",
    speech_act:sentences.length>1?"multi_sentence":sentences[0]?.speech_act||"statement",sentences,intents,primary_intent:intents[0]||null,
    entities,constraints,references,requested_features,target_language:language,task_spec,ambiguities,confidence:Number(confidence.toFixed(2)),
    context_used:context.length>0,generated:false,replied:false};
}
export const engineVersion=VERSION;