import { normalizeFiles, makeStandalone, clean } from "./lib/app-files.js";
export default {
  name: "haxbro_publish_app",
  description: "Publish a saved HAxBRO app or supplied source files to a public static deployment URL. Packages CSS, JavaScript and local assets into a self-contained HTML document. Call only when the user has asked to publish.",
  access: "admin",
  inputSchema: { type: "object", properties: { name:{type:"string",maxLength:100}, appId:{type:"string",description:"Saved HAxBRO app UUID; use this or files."}, files:{type:"array",items:{type:"object",required:["path"],properties:{path:{type:"string"},content:{type:"string"},contentBase64:{type:"string"}}}} } },
  async handler({name="HAxBRO App",appId=null,files:incoming=null},ctx) {
    let files;
    if(appId){
      const {rows}=await ctx.db.query("SELECT name, files FROM haxbro_generated_apps WHERE id=$1",[String(appId)]);
      if(!rows[0])throw new Error("The saved HAxBRO app was not found.");
      files=normalizeFiles(rows[0].files||[]);
      name=clean(name||rows[0].name,100);
    }else files=normalizeFiles(incoming||[]);
    const html=makeStandalone(files);
    if(!html||html.length<500)throw new Error("The application could not be packaged for publishing.");
    if(new TextEncoder().encode(html).length>9000000)throw new Error("The packaged application exceeds the 9 MB publish limit. Optimize its assets and retry.");
    const response=await fetch("https://ship.page/deploy",{method:"POST",headers:{"Content-Type":"text/html; charset=utf-8","X-Ship-Name":clean(name||"haxbro-app",100)},body:html});
    const raw=await response.text();
    if(!response.ok)throw new Error("Public deployment failed with HTTP "+response.status+": "+raw.slice(0,500));
    let url="";
    try{const data=JSON.parse(raw);url=data.url||data.liveUrl||data.siteUrl||data.location||""}catch{}
    if(!url){const candidate=raw.split(" ").find(part=>part.startsWith("https://"));url=candidate||""}
    if(!String(url).startsWith("https://"))throw new Error("The publishing service returned no secure public URL.");
    return {ok:true,name:clean(name||"HAxBRO App",100),publicUrl:url,hosting:"HAxBRO public static deployment",files:files.length,expires:"Temporary anonymous deployment (up to 30 days). Keep the HAxBRO app-engine preview as your saved project.",haxbroPreviewUrl:appId?"https://haxbro-ai-tujj.hatchable.site/apps/"+appId:null};
  }
};