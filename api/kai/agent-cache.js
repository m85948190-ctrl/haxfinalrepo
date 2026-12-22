import { db } from "hatchable";
export const access="public"; export const methods=["GET","POST","OPTIONS"];
const clean=(v,n=12000)=>String(v??"").trim().slice(0,n);
async function hash(v){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(v||"")));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");}
async function identify(token){if(!token)return null;const r=await db.query("SELECT id FROM haxbro_users WHERE chat_token_hash=$1 LIMIT 1",[await hash(token)]);return r.rows[0]?.id||null;}
export default async function(req,res){
 if(req.method==="OPTIONS")return res.status(204).send("");
 const token=clean(req.body?.token||req.query?.token,500),userId=await identify(token);
 if(!userId)return res.status(401).json({ok:false,error:"Authenticated HAxBRO user token required."});
 if(req.method==="GET"){const r=await db.query("SELECT id,question,answer,provider,verification_status,sources,created_at FROM haxbro_agent_response_cache WHERE agent_owner_uuid=$1 ORDER BY created_at DESC LIMIT 150",[userId]);return res.json({ok:true,records:r.rows,limit:150});}
 if(req.method!=="POST")return res.status(405).json({ok:false,error:"GET or POST required"});
 const question=clean(req.body?.question,2000),answer=clean(req.body?.answer,12000),provider=clean(req.body?.provider,100)||"HAxBRO",verification=clean(req.body?.verification_status,60)||"unverified";
 const allowed=["verified","unverified","fallback","incomplete"];
 const sources=Array.isArray(req.body?.sources)?req.body.sources.slice(0,12).map(s=>({title:clean(s?.title,300),url:(String(s?.url||"").startsWith("https://")||String(s?.url||"").startsWith("http://"))?clean(s.url,1500):"",snippet:clean(s?.snippet||s?.text,1200)})).filter(s=>s.url):[];
 if(!question||!answer)return res.status(400).json({ok:false,error:"question and answer are required"});
 const row=await db.query("INSERT INTO haxbro_agent_response_cache(agent_owner_uuid,question,answer,provider,verification_status,sources) VALUES($1,$2,$3,$4,$5,$6::jsonb) RETURNING id,created_at",[userId,question,answer,provider,allowed.includes(verification)?verification:"unverified",JSON.stringify(sources)]);
 await db.query("DELETE FROM haxbro_agent_response_cache WHERE agent_owner_uuid=$1 AND id NOT IN (SELECT id FROM haxbro_agent_response_cache WHERE agent_owner_uuid=$1 ORDER BY created_at DESC LIMIT 150)",[userId]);
 return res.json({ok:true,saved:row.rows[0],limit:150});
}