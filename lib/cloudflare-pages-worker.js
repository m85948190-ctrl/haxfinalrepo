const UPSTREAM="https://haxbro-ai-tujj.hatchable.site";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
async function hash(v){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(v||"")));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("")}
function token(){const b=new Uint8Array(32);crypto.getRandomValues(b);return Array.from(b,x=>x.toString(16).padStart(2,"0")).join("")}
async function first(db,sql,...p){return db.prepare(sql).bind(...p).first()}
async function all(db,sql,...p){const r=await db.prepare(sql).bind(...p).all();return r.results||[]}
async function parse(req){try{return await req.json()}catch{return {}}}
const clean=(v,n=12000)=>String(v??"").trim().slice(0,n);
async function meFor(db,t){if(!t)return null;return first(db,"SELECT id,username FROM haxbro_users WHERE chat_token_hash=? LIMIT 1",await hash(t))}
async function threadFor(db,me,other){const a=me.id<other.id?me.id:other.id,b=me.id<other.id?other.id:me.id;const r=await first(db,"INSERT INTO haxbro_chat_threads(user_a,user_b) VALUES(?,?) ON CONFLICT(user_a,user_b) DO UPDATE SET updated_at=CURRENT_TIMESTAMP RETURNING id",a,b);return r.id}
async function social(req,env,url){
 const path=url.pathname.slice("/api/social/".length);
 if(path==="register"){
  if(req.method!=="POST")return json({error:"POST required."},405);
  const body=await parse(req),username=String(body.username||"").trim().replace(/[^a-zA-Z0-9._-]/g,"").slice(0,32);
  if(username.length<2)return json({error:"Username must be at least 2 characters."},400);
  const key=username.toLowerCase(),supplied=String(body.token||"");
  if(supplied){const old=await first(env.DB,"SELECT id,username FROM haxbro_users WHERE username_key=? AND chat_token_hash=? LIMIT 1",key,await hash(supplied));if(old){await env.DB.prepare("UPDATE haxbro_users SET last_seen_at=CURRENT_TIMESTAMP WHERE id=?").bind(old.id).run();return json({ok:true,userId:old.id,username:old.username,token:supplied})}}
  const taken=await first(env.DB,"SELECT id FROM haxbro_users WHERE username_key=? LIMIT 1",key);
  if(taken)return json({error:"That HAxBRO username is already taken.",code:"USERNAME_TAKEN"},409);
  const t=token(),saved=await first(env.DB,"INSERT INTO haxbro_users(username,username_key,chat_token_hash) VALUES(?,?,?) RETURNING id,username",username,key,await hash(t));
  return json({ok:true,userId:saved.id,username:saved.username,token:t});
 }
 if(path==="users"){
  if(req.method!=="GET")return json({error:"GET required."},405);
  const t=String(url.searchParams.get("token")||""),q=String(url.searchParams.get("q")||"").trim().toLowerCase().replace(/[^a-z0-9._-]/g,"").slice(0,32);
  if(!t)return json({error:"Chat identity required."},401);
  const me=await meFor(env.DB,t);if(!me)return json({error:"Chat identity expired."},401);
  if(q.length<2)return json({users:[]});
  return json({users:await all(env.DB,"SELECT id,username FROM haxbro_users WHERE username_key LIKE ? AND id<>? ORDER BY username_key LIMIT 20",q+"%",me.id)});
 }
 if(path==="threads"){
  if(req.method!=="GET")return json({error:"GET required."},405);
  const me=await meFor(env.DB,String(url.searchParams.get("token")||""));if(!me)return json({error:"Chat identity required."},401);
  return json({threads:await all(env.DB,"SELECT t.id,CASE WHEN t.user_a=? THEN b.username ELSE a.username END AS username,t.updated_at FROM haxbro_chat_threads t JOIN haxbro_users a ON a.id=t.user_a JOIN haxbro_users b ON b.id=t.user_b WHERE t.user_a=? OR t.user_b=? ORDER BY t.updated_at DESC LIMIT 30",me.id,me.id,me.id)});
 }
 if(path==="messages"){
  if(req.method!=="GET"&&req.method!=="POST")return json({error:"GET or POST required."},405);
  const body=req.method==="POST"?await parse(req):{},me=await meFor(env.DB,String(body.token||url.searchParams.get("token")||""));
  if(!me)return json({error:"Chat identity required."},401);
  if(req.method==="GET"){
   const key=String(url.searchParams.get("with")||"").trim().toLowerCase();if(!key)return json({error:"Recipient required."},400);
   const other=await first(env.DB,"SELECT id,username FROM haxbro_users WHERE username_key=? LIMIT 1",key);if(!other)return json({error:"HAxBRO user not found."},404);
   const threadId=await threadFor(env.DB,me,other),messages=await all(env.DB,"SELECT m.id,m.body,m.created_at,u.username AS sender FROM haxbro_chat_messages m JOIN haxbro_users u ON u.id=m.sender_id WHERE m.thread_id=? AND (m.sender_id=? OR m.recipient_id=?) ORDER BY m.created_at DESC LIMIT 100",threadId,me.id,me.id);
   return json({threadId,with:other.username,messages:messages.reverse()});
  }
  const key=String(body.to||"").trim().toLowerCase(),message=String(body.message||"").trim().slice(0,4000);
  if(!key||!message)return json({error:"Recipient and message are required."},400);
  const other=await first(env.DB,"SELECT id,username FROM haxbro_users WHERE username_key=? LIMIT 1",key);
  if(!other)return json({error:"That HAxBRO username does not exist."},404);
  if(other.id===me.id)return json({error:"You cannot message yourself."},400);
  const threadId=await threadFor(env.DB,me,other),saved=await first(env.DB,"INSERT INTO haxbro_chat_messages(thread_id,sender_id,recipient_id,body) VALUES(?,?,?,?) RETURNING id,body,created_at",threadId,me.id,other.id,message);
  await env.DB.prepare("UPDATE haxbro_chat_threads SET updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(threadId).run();
  return json({ok:true,threadId,message:{...saved,sender:me.username}});
 }
 return json({error:"Not found."},404);
}
async function redeem(req,env){
 if(req.method!=="POST")return json({ok:false,error:"POST required."},405);
 const body=await parse(req),code=String(body.code||"").trim().toUpperCase().replaceAll(" ","-").replaceAll("_","-"),username=String(body.username||"").trim().slice(0,64);
 if(!code)return json({ok:false,error:"Enter a code."},400);if(!username)return json({ok:false,error:"Enter your HAxBRO username first."},400);
 const campaign={"HXB-PRO-7K4M-X92Q":"pro","HXB-PREMIUM-9X7K-M2QP":"premium"};
 if(campaign[code])return json({ok:true,tier:campaign[code],username,message:"Access code accepted. Universal giveaway code."});
 const row=await first(env.DB,"SELECT code,reward FROM haxbro_pro_codes WHERE upper(code)=? LIMIT 1",code);
 if(row){const tier=String(row.reward||"").toUpperCase().includes("PREMIUM")?"premium":"pro";return json({ok:true,tier,username,message:"Access code accepted. Universal giveaway code."})}
 return json({ok:false,error:"That code is not valid."},404);
}
async function agentCache(req,env,url){
 if(req.method==="OPTIONS")return new Response("",{status:204,headers:{"access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"content-type,authorization"}});
 if(req.method!=="GET"&&req.method!=="POST")return json({ok:false,error:"GET or POST required"},405);
 const body=req.method==="POST"?await parse(req):{},t=clean(body.token||url.searchParams.get("token"),500),user=await meFor(env.DB,t);
 if(!user)return json({ok:false,error:"Authenticated HAxBRO user token required."},401);
 if(req.method==="GET"){const records=await all(env.DB,"SELECT id,question,answer,provider,verification_status,sources,created_at FROM haxbro_agent_response_cache WHERE agent_owner_uuid=? ORDER BY created_at DESC LIMIT 150",user.id);return json({ok:true,records,limit:150});}
 const question=clean(body.question,2000),answer=clean(body.answer,12000),provider=clean(body.provider,100)||"HAxBRO",verification=clean(body.verification_status,60)||"unverified",allowed=["verified","unverified","fallback","incomplete"];
 const sources=Array.isArray(body.sources)?body.sources.slice(0,12).map(s=>({title:clean(s?.title,300),url:(String(s?.url||"").startsWith("https://")||String(s?.url||"").startsWith("http://"))?clean(s.url,1500):"",snippet:clean(s?.snippet||s?.text,1200)})).filter(s=>s.url):[];
 if(!question||!answer)return json({ok:false,error:"question and answer are required"},400);
 const saved=await first(env.DB,"INSERT INTO haxbro_agent_response_cache(agent_owner_uuid,question,answer,provider,verification_status,sources) VALUES(?,?,?,?,?,?) RETURNING id,created_at",user.id,question,answer,provider,allowed.includes(verification)?verification:"unverified",JSON.stringify(sources));
 await env.DB.prepare("DELETE FROM haxbro_agent_response_cache WHERE agent_owner_uuid=? AND id NOT IN (SELECT id FROM haxbro_agent_response_cache WHERE agent_owner_uuid=? ORDER BY created_at DESC LIMIT 150)").bind(user.id,user.id).run();
 return json({ok:true,saved,limit:150});
}
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(req.method==="GET"&&url.pathname==="/api/status")return json({ok:true,name:"HAxBRO",version:"1.0.0",modes:["normal","beast"],api:"/api/chat",runtime:"cloudflare-pages"});
 if(req.method==="GET"&&url.pathname==="/api/health"){
  try{const names=["haxbro_generated_apps","haxbro_pro_codes","users","haxbro_users","haxbro_chat_threads","haxbro_chat_messages","haxbro_agent_response_cache"],counts={};for(const name of names){const r=await env.DB.prepare("SELECT count(*) AS n FROM "+name).first();counts[name]=Number(r?.n||0)}return json({ok:true,service:"HAxBRO",status:"healthy",runtime:"cloudflare-pages",database:"connected",counts})}
  catch(e){return json({ok:false,service:"HAxBRO",status:"degraded",runtime:"cloudflare-pages",database:"unavailable",error:String(e?.message||e).slice(0,300)},503)}
 }
 if(url.pathname.startsWith("/api/social/")){try{return await social(req,env,url)}catch(e){return json({error:String(e?.message||e).slice(0,300)},500)}}
 if(url.pathname==="/api/pro/redeem"){try{return await redeem(req,env)}catch(e){return json({ok:false,error:String(e?.message||e).slice(0,300)},500)}}
 if(url.pathname==="/api/kai/agent-cache"){try{return await agentCache(req,env,url)}catch(e){return json({ok:false,error:String(e?.message||e).slice(0,300)},500)}}
 const target=new URL(url.pathname+url.search,UPSTREAM),response=await fetch(new Request(target.toString(),req)),headers=new Headers(response.headers),location=headers.get("location");
 if(location&&location.startsWith(UPSTREAM))headers.set("location",url.origin+location.slice(UPSTREAM.length));
 const type=headers.get("content-type")||"";
 if(type.includes("application/json")||type.includes("text/html")||type.includes("text/css")||type.includes("javascript")||type.includes("text/plain")){
  let body=await response.text();
  body=body.split(UPSTREAM).join(url.origin).split("https://haxbro.hatchable.site").join(url.origin);
  headers.delete("content-length");headers.delete("content-encoding");
  return new Response(body,{status:response.status,statusText:response.statusText,headers});
 }
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}};