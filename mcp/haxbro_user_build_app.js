import { normalizeFiles, clean } from "./lib/app-files.js";
import { verifyShareablePreview } from "./lib/delivery.js";
export default {
 name:"haxbro_user_build_app",
 description:"Build or modify an application in the signed-in user's private HAxBRO App Maker workspace. Saves the project, creates a token-protected shareable HAxBRO preview URL, verifies that the actual app HTML opens, and returns the link. The preview token expires after 24 hours. Never claim completion without returning the preview result. Pass appId to update an existing project while preserving files not replaced.",
 access:"user",
 inputSchema:{type:"object",required:["name","files"],properties:{name:{type:"string",maxLength:100},summary:{type:"string",maxLength:1000},request:{type:"string",maxLength:5000},appId:{type:"string",description:"Existing app UUID to update; omit for a new app."},files:{type:"array",minItems:1,items:{type:"object",required:["path"],properties:{path:{type:"string"},content:{type:"string"},contentBase64:{type:"string"}}}}}},
 async handler({name,summary="",request="",appId=null,files:incoming},ctx){
  let files=normalizeFiles(incoming),id=null;
  if(appId){
   const {rows}=await ctx.db.query("SELECT id,name,files FROM haxbro_chatgpt_apps WHERE id=$1 AND user_id=$2",[String(appId),ctx.user.id]);
   if(!rows[0])throw new Error("That app was not found in your HAxBRO account.");
   const replace=new Set(files.map(f=>f.path));
   files=normalizeFiles([...(rows[0].files||[]).filter(f=>!replace.has(f.path)),...files]);
   id=rows[0].id;
   await ctx.db.query("UPDATE haxbro_chatgpt_apps SET name=$1,files=$2::jsonb,updated_at=NOW() WHERE id=$3 AND user_id=$4",[clean(name,100)||rows[0].name,JSON.stringify(files),id,ctx.user.id]);
  }else{
   const {rows}=await ctx.db.query("INSERT INTO haxbro_chatgpt_apps (name,files) VALUES ($1,$2::jsonb) RETURNING id",[clean(name,100)||"HAxBRO App",JSON.stringify(files)]);
   id=rows[0].id;
  }
  const tokenBytes=new Uint8Array(32);crypto.getRandomValues(tokenBytes);
  const previewToken=Array.from(tokenBytes,b=>b.toString(16).padStart(2,"0")).join("");
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(previewToken));
  const previewTokenHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  await ctx.db.query("UPDATE haxbro_chatgpt_apps SET preview_token_hash=$1,preview_expires_at=NOW()+INTERVAL '24 hours' WHERE id=$2 AND user_id=$3",[previewTokenHash,id,ctx.user.id]);
  const previewUrl="https://haxbro-ai-tujj.hatchable.site/my-apps/"+id+"?preview="+previewToken;
  const delivery=await verifyShareablePreview(previewUrl);
  return {ok:delivery.previewVerified,saved:true,appId:id,name:clean(name,100)||"HAxBRO App",summary:clean(summary||request,1000),fileCount:files.length,haxbroPreviewUrl:previewUrl,previewExpiresIn:"24 hours",...delivery,deliveryComplete:delivery.previewVerified,message:delivery.previewVerified?"Saved and verified on the HAxBRO App Engine. Return this exact preview link to the user.":"The private project is saved, but the HAxBRO preview did not pass verification. Do not claim completion; report the blocker and retry."};
 }
};
