import { generateMedia } from "./lib/media.js";
export default {
 name:"haxbro_user_generate_media",
 description:"Generate an actual image asset through a configured HAxBRO image provider. For video production, use haxbro_user_video_plan and haxbro_user_video_create; this tool does not generate videos.",
 access:"user",
 inputSchema:{type:"object",required:["type","prompt"],properties:{type:{type:"string",enum:["image"]},prompt:{type:"string",maxLength:5000},provider:{type:"string",enum:["image2","image3","imageGoogle","video1"]},aspectRatio:{type:"string",enum:["1:1","16:9","9:16","4:3","3:4"],default:"16:9"}}},
 async handler(args){return await generateMedia(args);}
};
