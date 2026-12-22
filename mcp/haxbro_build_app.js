import { normalizeFiles, clean } from "./lib/app-files.js";
export default {
  name: "haxbro_build_app",
  description: "Build or modify an application in HAxBRO App Maker's shared app engine. The AI client supplies complete source files; HAxBRO validates paths, stores the project, and returns a runnable preview URL. Pass appId to modify an existing saved project while preserving files not replaced.",
  access: "admin",
  inputSchema: { type: "object", required: ["name","files"], properties: { name:{type:"string",maxLength:100}, summary:{type:"string",maxLength:1000}, request:{type:"string",maxLength:5000}, appId:{type:"string",description:"Existing HAxBRO app UUID to update; omit for a new app."}, files:{type:"array",minItems:1,items:{type:"object",required:["path"],properties:{path:{type:"string"},content:{type:"string"},contentBase64:{type:"string"}}}} } },
  async handler({name,summary="",request="",appId=null,files:incoming},ctx) {
    let files=normalizeFiles(incoming);
    let id=null;
    if(appId){
      const {rows}=await ctx.db.query("SELECT id, name, files FROM haxbro_generated_apps WHERE id=$1",[String(appId)]);
      if(!rows[0])throw new Error("The requested saved HAxBRO app was not found.");
      const existing=Array.isArray(rows[0].files)?rows[0].files:[];
      const replaced=new Set(files.map(f=>f.path));
      files=[...existing.filter(f=>!replaced.has(f.path)),...files];
      files=normalizeFiles(files);id=rows[0].id;
      await ctx.db.query("UPDATE haxbro_generated_apps SET name=$1, files=$2::jsonb WHERE id=$3",[clean(name,100)||rows[0].name,JSON.stringify(files),id]);
    }else{
      const {rows}=await ctx.db.query("INSERT INTO haxbro_generated_apps (name,files) VALUES ($1,$2::jsonb) RETURNING id",[clean(name,100)||"HAxBRO App",JSON.stringify(files)]);
      id=rows[0].id;
    }
    return {ok:true,appId:id,name:clean(name,100)||"HAxBRO App",summary:clean(summary||request,1000),fileCount:files.length,previewUrl:"https://haxbro-ai-tujj.hatchable.site/apps/"+id,projectEngine:"HAxBRO App Engine",nextStep:"Call haxbro_test_app with this appId, repair any failed checks, then call haxbro_publish_app only when the user requests public publishing."};
  }
};