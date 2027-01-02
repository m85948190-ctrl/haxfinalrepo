import { normalizeFiles, validateApp } from "./lib/app-files.js";
export default {
 name:"haxbro_user_test_app",
 description:"Run HAxBRO's source-level testing environment against one of the signed-in user's saved apps or supplied files. Reports HTML, responsive foundation, styles, JavaScript, interactive controls and request-specific game/calculator checks.",
 access:"user",
 inputSchema:{type:"object",properties:{appId:{type:"string"},request:{type:"string",maxLength:5000},files:{type:"array",items:{type:"object",required:["path"],properties:{path:{type:"string"},content:{type:"string"},contentBase64:{type:"string"}}}}}},
 async handler({appId=null,request="",files:incoming=null},ctx){
  let files;
  if(appId){const {rows}=await ctx.db.query("SELECT files FROM haxbro_chatgpt_apps WHERE id=$1 AND user_id=$2",[String(appId),ctx.user.id]);if(!rows[0])throw new Error("That app was not found in your HAxBRO account.");files=normalizeFiles(rows[0].files||[])}
  else files=normalizeFiles(incoming||[]);
  const report=validateApp(files,request);
  return {ok:report.passRate>=75,appId:appId||null,report,limits:"Source-level smoke checks only. Browser execution, accessibility, security and cross-device QA remain separate."};
 }
};