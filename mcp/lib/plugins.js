const BASE_URL = "https://haxbro-ai-tujj.hatchable.site";
async function requestJson(path, options={}) {
  const response=await fetch(BASE_URL+path,options);
  const data=await response.json().catch(()=>({}));
  if(!response.ok||data.ok===false||data.executed===false)throw new Error(data.error||("HAxBRO plugin service returned HTTP "+response.status));
  return data;
}
export async function getPluginCatalog(){
  return await requestJson("/api/plugins",{method:"GET",headers:{"cache-control":"no-store"}});
}
export async function runHaxbroPlugin({pluginId,request,username="",history=""}){
  return await requestJson("/api/plugin-run",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({pluginId,request,username,history})});
}
