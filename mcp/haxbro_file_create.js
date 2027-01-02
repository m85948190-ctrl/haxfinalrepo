export default {
 name:"haxbro_file_create",
 description:"Create a real downloadable file through HAxBRO File Creator. Supports text/source files, PDF documents, PowerPoint decks and ZIP bundles. The AI client supplies complete content; HAxBRO stores the generated artifact and returns a download link.",
 access:"admin",
 inputSchema:{type:"object",required:["prompt","type","contentData"],properties:{prompt:{type:"string",maxLength:5000},type:{type:"string",enum:["text","pdf","pptx","zip"]},contentData:{type:"object",properties:{name:{type:"string"},extension:{type:"string"},content:{type:"string"},title:{type:"string"},body:{type:"string"},slides:{type:"array",items:{type:"object",properties:{title:{type:"string"},body:{type:"string"}}}},files:{type:"array",items:{type:"object",properties:{path:{type:"string"},content:{type:"string"}}}}}}}},
 async handler({prompt,type,contentData}){
  const request=String(prompt||"").trim().slice(0,5000);
  if(!request)throw new Error("Describe the file to create.");
  if(!contentData||typeof contentData!=="object")throw new Error("Complete file content is required; HAxBRO will not create a placeholder.");
  if(type==="text"&&(!String(contentData.content||"").trim()||!String(contentData.extension||"txt").trim()))throw new Error("Text files require complete content and an extension.");
  if(type==="pdf"&&(!String(contentData.title||"").trim()||!String(contentData.body||"").trim()))throw new Error("PDFs require a title and complete document body.");
  if(type==="pptx"&&(!Array.isArray(contentData.slides)||contentData.slides.length<2||contentData.slides.length>30))throw new Error("PowerPoint requires between 2 and 30 complete slides.");
  if(type==="zip"&&(!Array.isArray(contentData.files)||!contentData.files.length||contentData.files.length>60))throw new Error("ZIP bundles require between 1 and 60 files.");
  const response=await fetch("https://haxbro-ai-tujj.hatchable.site/api/file-create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:request,type,contentData})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.ok)throw new Error(data.error||"HAxBRO File Creator could not create the file.");
  return {ok:true,type:data.type,name:data.name,downloadUrl:data.downloadUrl,sizeBytes:data.size,createdBy:"HAxBRO File Creator",fallback:!!data.fallback,note:"The file is stored in HAxBRO artifact storage. The download link is the user-facing result."};
 }
};