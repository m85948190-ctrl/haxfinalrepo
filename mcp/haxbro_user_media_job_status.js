import { getMediaJobStatus } from "./lib/media.js";
export default {
 name:"haxbro_user_media_job_status",
 description:"Check a real HAxBRO image-generation job and return its final image URL when complete. Video rendering is handled by HAxBRO Video Studio, not this provider-job tool.",
 access:"user",
 inputSchema:{type:"object",required:["provider","taskId"],properties:{provider:{type:"string",enum:["image3"]},taskId:{type:"string",maxLength:200}}},
 async handler(args){
  const result=await getMediaJobStatus(args);
  const complete=String(result.status||"").toLowerCase()==="completed"&&!!result.url;
  return {...result,complete,deliveryUrl:complete?result.url:null,message:complete?"Media generation completed; return this actual URL to the user.":"Media is not complete yet. Do not claim a finished result."};
 }
};
