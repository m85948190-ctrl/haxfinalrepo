import { runHaxbroPlugin } from "./lib/plugins.js";
export default {
 name:"haxbro_user_run_plugin",
 description:"Execute one plugin from HAxBRO's existing plugin registry. Use haxbro_user_plugin_catalog first, then pass an exact pluginId and the user's task. Returns the actual execution result or a clear error; do not describe a plugin as executed unless executed is true.",
 access:"user",
 inputSchema:{type:"object",required:["pluginId","request"],properties:{pluginId:{type:"string",maxLength:80},request:{type:"string",maxLength:9000},username:{type:"string",maxLength:80},history:{type:"string",maxLength:5000}}},
 async handler(args){return await runHaxbroPlugin(args);}
};
