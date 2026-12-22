export default {
 name:"haxbro_app_manager",
 description:"Manage saved HAxBRO App Maker projects in the shared app engine. List projects, inspect project metadata or one source file, rename a project, or delete it only with explicit confirmation.",
 access:"admin",
 inputSchema:{type:"object",required:["action"],properties:{action:{type:"string",enum:["list","inspect","rename","delete"]},appId:{type:"string"},filePath:{type:"string"},newName:{type:"string",maxLength:100},confirmDelete:{type:"boolean",default:false},limit:{type:"integer",default:20}}},
 async handler({action,appId=null,filePath=null,newName="",confirmDelete=false,limit=20},ctx){
  const n=Math.max(1,Math.min(50,Number(limit)||20));
  if(action==="list"){
   const {rows}=await ctx.db.query("SELECT id,name,created_at FROM haxbro_generated_apps ORDER BY created_at DESC LIMIT $1",[n]);
   return {apps:rows,totalReturned:rows.length,note:"Use inspect with an appId to view its file list or one source file."};
  }
  if(!appId)throw new Error("Provide the saved HAxBRO appId.");
  const {rows}=await ctx.db.query("SELECT id,name,files,created_at FROM haxbro_generated_apps WHERE id=$1",[String(appId)]);
  if(!rows[0])throw new Error("The requested HAxBRO App Maker project was not found.");
  const app=rows[0];
  if(action==="inspect"){
   const files=Array.isArray(app.files)?app.files:[];
   const selected=filePath?files.find(f=>String(f.path||"")===String(filePath)):null;
   if(filePath&&!selected)throw new Error("That file path does not exist in this project.");
   let file=null;
   if(selected){
    if(typeof selected.content==="string")file={path:selected.path,content:selected.content.slice(0,120000),truncated:selected.content.length>120000};
    else if(typeof selected.contentBase64==="string")file={path:selected.path,contentBase64:selected.contentBase64.slice(0,120000),truncated:selected.contentBase64.length>120000,binary:true};
    else file={path:selected.path};
   }
   return {appId:app.id,name:app.name,createdAt:app.created_at,fileCount:files.length,files:files.map(f=>({path:f.path,bytes:typeof f.content==="string"?new TextEncoder().encode(f.content).length:typeof f.contentBase64==="string"?Math.floor(f.contentBase64.length*.75):0})),...(file?{selectedFile:file}:{})};
  }
  if(action==="rename"){
   const label=String(newName||"").trim().slice(0,100);
   if(!label)throw new Error("Provide a newName for the project.");
   await ctx.db.query("UPDATE haxbro_generated_apps SET name=$1 WHERE id=$2",[label,String(appId)]);
   return {ok:true,appId,name:label};
  }
  if(action==="delete"){
   if(confirmDelete!==true)throw new Error("Deletion is blocked until confirmDelete=true. Ask the user to confirm the exact app before retrying.");
   await ctx.db.query("DELETE FROM haxbro_generated_apps WHERE id=$1",[String(appId)]);
   return {ok:true,deletedAppId:String(appId),deletedName:app.name};
  }
  throw new Error("Unsupported App Maker management action.");
 }
};