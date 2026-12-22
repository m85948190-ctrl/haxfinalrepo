import { normalizeFiles, validateApp } from "./lib/app-files.js";
export default {
  name: "haxbro_test_app",
  description: "Run HAxBRO's App Maker source-level test environment against a saved app or a supplied file set. Checks document structure, responsive foundation, styles, JavaScript, interactive controls, handlers, and request-specific game/calculator requirements. Returns explicit pass/fail checks; it does not pretend to perform full browser QA.",
  access: "admin",
  inputSchema: { type: "object", properties: { appId:{type:"string",description:"Saved HAxBRO app UUID."}, request:{type:"string",maxLength:5000}, files:{type:"array",items:{type:"object",required:["path"],properties:{path:{type:"string"},content:{type:"string"},contentBase64:{type:"string"}}}} } },
  async handler({appId=null,request="",files:incoming=null},ctx) {
    let files;
    if(appId){
      const {rows}=await ctx.db.query("SELECT name, files FROM haxbro_generated_apps WHERE id=$1",[String(appId)]);
      if(!rows[0])throw new Error("The saved HAxBRO app was not found.");
      files=normalizeFiles(rows[0].files||[]);
    }else files=normalizeFiles(incoming||[]);
    const report=validateApp(files,request);
    return {ok:report.passRate>=75,appId:appId||null,report,interpretation:report.passRate>=90?"Strong source-level smoke-check result. Review the live preview before publishing.":report.passRate>=75?"Most source checks passed. Fix any failed checks and inspect the preview.":"The build needs repair before publishing.",limits:"Static source checks only. Browser execution, accessibility audit, security review, and cross-device QA remain separate."};
  }
};