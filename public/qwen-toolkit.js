(()=>{"use strict";
const ITEMS=[
["web_search","Web Search","Search the public web and return source-backed results."],
["page_viewer","Page Viewer","Open and read a public webpage."],
["browser_navigator","Browser Navigator","Navigate to a public page and inspect its destination."],
["link_explorer","Link Explorer","Discover and organize links on a website."],
["page_inspector","Page Inspector","Inspect page structure, metadata, scripts and endpoints."],
["screenshot_analyzer","Screenshot Analyzer","Capture a page and review its visible layout evidence."],
["website_crawler","Website Crawler","Read a small set of linked pages on the same website."],
["search_within_pages","Search Within Pages","Find matching terms inside readable website content."],
["code_analyzer","Code Analyzer","Review supplied code for bugs and quality issues."],
["performance_auditor","Performance Auditor","Review page loading and resource timing indicators."],
["cross_check_engine","Cross-Check Engine","Compare evidence across independent search results."],
["report_generator","Report Generator","Create a concise structured report from gathered evidence."],
["file_generator","File Generator","Create a downloadable document or source file."],
["zip_generator","ZIP Generator","Create and package multiple files into a downloadable ZIP."]
];
const MOBILE=new Set(["web_search","file_generator","zip_generator"]);
const isMobile=()=>/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||"")||(/Macintosh/i.test(navigator.userAgent||"")&&Number(navigator.maxTouchPoints||0)>1);
const KEY="haxbro:qwen-toolkit:selected:v2";
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v.filter(id=>ITEMS.some(x=>x[0]===id)):[]}catch{return[]}};
let selected=read(),menu=null,form=null,trigger=null;
const allowed=id=>!isMobile()||MOBILE.has(id);
function publish(){window.HAxBROSelectedTools=selected.filter(allowed);try{localStorage.setItem(KEY,JSON.stringify(selected))}catch{}}
function capsules(){
 let bar=form.querySelector(".qwen-tool-capsules");
 if(!bar){bar=document.createElement("div");bar.className="qwen-tool-capsules";bar.setAttribute("aria-label","Selected tools");const wrap=form.querySelector(".input-wrap");form.insertBefore(bar,form.firstChild)}
 bar.replaceChildren();bar.hidden=!selected.length;
 for(const id of selected){if(!allowed(id))continue;const item=ITEMS.find(x=>x[0]===id);if(!item)continue;
  const pill=document.createElement("span");pill.className="qwen-tool-capsule";
  const name=document.createElement("span");name.textContent=item[1];
  const remove=document.createElement("button");remove.type="button";remove.className="qwen-tool-remove";remove.textContent="×";remove.setAttribute("aria-label","Remove "+item[1]);remove.addEventListener("click",()=>{selected=selected.filter(x=>x!==id);publish();capsules();renderMenu()});
  pill.append(name,remove);bar.append(pill);
 }
}
function renderMenu(){
 if(!menu)return;
 const grid=menu.querySelector(".qwen-tools-grid");grid.replaceChildren();
 for(const [id,name,description] of ITEMS){
  const disabled=!allowed(id),on=selected.includes(id),button=document.createElement("button");button.type="button";button.className="qwen-tool-option";button.dataset.tool=id;button.disabled=disabled;button.setAttribute("aria-pressed",String(on));
  const check=document.createElement("span");check.className="qwen-tool-check";check.textContent=on?"✓":"";
  const copy=document.createElement("span");copy.className="qwen-tool-copy";
  const title=document.createElement("b");title.textContent=name;
  const desc=document.createElement("small");desc.textContent=description;copy.append(title,desc);
  if(disabled){const note=document.createElement("span");note.className="qwen-tool-mobile-note";note.textContent="Laptop only";copy.append(note)}
  button.append(check,copy);button.addEventListener("click",()=>{if(!allowed(id))return;selected=selected.includes(id)?selected.filter(x=>x!==id):[...selected,id];publish();capsules();renderMenu();menu.hidden=false;trigger.setAttribute("aria-expanded","true")});grid.append(button);
 }
 menu.querySelector(".qwen-tools-mode").textContent=selected.length?selected.length+" selected":"All tools available to Quin";
}
function close(){if(menu){menu.hidden=true;trigger?.setAttribute("aria-expanded","false")}}
function open(){if(!menu)return;menu.hidden=!menu.hidden;trigger?.setAttribute("aria-expanded",String(!menu.hidden))}
function makeMenu(){
 menu=document.createElement("div");menu.id="qwenToolsMenu";menu.className="qwen-tools-menu";menu.hidden=true;menu.setAttribute("role","dialog");menu.setAttribute("aria-label","Attachments and tools");
 menu.innerHTML='<div class="qwen-tools-head"><strong>Add to your message</strong><button class="qwen-tools-close" type="button" aria-label="Close">×</button></div><div class="qwen-attachment-actions"><button type="button" data-attach="photo"><span>＋</span><b>Photo</b></button><button type="button" data-attach="video"><span>▶</span><b>Video</b></button></div><div class="qwen-tools-subhead"><b>Tools</b><small>Available to Quin on every chat turn</small></div><div class="qwen-tools-grid"></div><div class="qwen-tools-foot"><span class="qwen-tools-mode"></span><button class="qwen-tools-reset" type="button">Clear selected</button></div>';
 form.append(menu);
 menu.querySelector(".qwen-tools-close").addEventListener("click",close);
 menu.querySelector('[data-attach="photo"]').addEventListener("click",()=>{close();document.getElementById("imageInput")?.click()});
 menu.querySelector('[data-attach="video"]').addEventListener("click",()=>{close();document.getElementById("videoInput")?.click()});
 menu.querySelector(".qwen-tools-reset").addEventListener("click",()=>{selected=[];publish();capsules();renderMenu()});
 renderMenu();
}
function init(){
 form=document.getElementById("chatForm");trigger=document.getElementById("attachBtn");
 if(!form||!trigger)return;
 document.getElementById("qwenToolsBtn")?.remove();
 let video=document.getElementById("videoInput");
 if(!video){video=document.createElement("input");video.type="file";video.id="videoInput";video.accept="video/*";video.hidden=true;form.append(video)}
 makeMenu();publish();capsules();
 trigger.title="Add photos, videos or tools";trigger.setAttribute("aria-label","Add photos, videos or tools");
 trigger.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();open()},true);
 document.addEventListener("pointerdown",e=>{if(menu&&!menu.hidden&&!menu.contains(e.target)&&!trigger.contains(e.target))close()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
 window.HAxBROQwenToolkitUI={items:ITEMS,mobileOnly:MOBILE,openMenu:open,closeMenu:close,getSelected:()=>selected.slice()};
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();