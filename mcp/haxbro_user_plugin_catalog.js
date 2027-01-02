import { getPluginCatalog } from "./lib/plugins.js";
export default {
 name:"haxbro_user_plugin_catalog",
 description:"List the actual HAxBRO plugin registry and execution types. Call this to discover available HAxBRO specialist plugins before choosing one. The catalog is live data from the HAxBRO backend.",
 access:"user",
 inputSchema:{type:"object",properties:{}},
 async handler(){return await getPluginCatalog();}
};
