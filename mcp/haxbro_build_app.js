import { normalizeFiles, clean } from "./lib/app-files.js";
import { verifyShareablePreview } from "./lib/delivery.js";
export default {
  name: "haxbro_build_app",
  description: "Build or modify an application in HAxBRO App Maker's shared app engine. HAxBRO saves the project, creates its own public HAxBRO App Engine preview URL, checks that the actual app HTML opens, and returns the link in the same call. Never claim the build is complete without returning the HAxBRO preview URL and its verification status. Pass appId to modify an existing saved project while preserving files not replaced.",
  access: "admin",
  inputSchema: { type: "object", required: ["name", "files"], properties: { name:{type:"string",maxLength:100}, summary:{type:"string",maxLength:1000}, request:{type:"string",maxLength:5000}, appId:{type:"string",description:"Existing HAxBRO app UUID to update; omit for a new app."}, files:{type:"array",minItems:1,items:{type:"object",required:["path"],properties:{path:{type:"string"},content:{type:"string"},contentBase64:{type:"string"}}}} } },
  async handler({name,summary="",request="",appId=null,files:incoming},ctx) {
    let files=normalizeFiles(incoming), id=null;
    if(appId){
      const {rows}=await ctx.db.query("SELECT id, name, files FROM haxbro_generated_apps WHERE id=$1",[String(appId)]);
      if(!rows[0])throw new Error("The requested saved HAxBRO app was not found.");
      const existing=Array.isArray(rows[0].files)?rows[0].files:[];
      const replaced=new Set(files.map(f=>f.path));
      files=normalizeFiles([...existing.filter(f=>!replaced.has(f.path)),...files]);
      id=rows[0].id;
      await ctx.db.query("UPDATE haxbro_generated_apps SET name=$1, files=$2::jsonb WHERE id=$3",[clean(name,100)||rows[0].name,JSON.stringify(files),id]);
    }else{
      const {rows}=await ctx.db.query("INSERT INTO haxbro_generated_apps (name,files) VALUES ($1,$2::jsonb) RETURNING id",[clean(name,100)||"HAxBRO App",JSON.stringify(files)]);
      id=rows[0].id;
    }
    const previewUrl="https://haxbro-ai-tujj.hatchable.site/apps/"+id;
    const delivery=await verifyShareablePreview(previewUrl);
    return {ok:delivery.previewVerified,saved:true,appId:id,name:clean(name,100)||"HAxBRO App",summary:clean(summary||request,1000),fileCount:files.length,haxbroPreviewUrl:previewUrl,...delivery,deliveryComplete:delivery.previewVerified,message:delivery.previewVerified?"Saved and verified on the HAxBRO App Engine. Return this exact preview link to the user.":"The project is saved, but the HAxBRO preview did not pass verification. Do not claim completion; report the blocker and retry."};
  }
};
