export default {
 name:"haxbro_workspace_inventory",
 description:"Inspect the live HAxBRO owner workspace and its actual capabilities, models, App Maker projects, usage analytics, knowledge jobs, agent jobs, feedback and traffic. Read-only; use the dedicated build, test, publish, browser, file and owner-control tools for actions.",
 access:"admin",
 inputSchema:{type:"object",properties:{section:{type:"string",enum:["overview","models","apps","analytics","knowledge","jobs","complaints","traffic"],default:"overview"},limit:{type:"integer",default:20}}},
 async handler({section="overview",limit=20},ctx){
  const n=Math.max(1,Math.min(50,Number(limit)||20));
  const query=async(sql,params=[])=>{const r=await ctx.db.query(sql,params);return r.rows||[]};
  const count=async(table)=>{const rows=await query("SELECT COUNT(*)::int AS count FROM "+table);return Number(rows[0]?.count||0)};
  const capabilities={
   modes:["Ask","Build","Search"],
   build:["Create complete App Maker applications","Modify saved App Maker projects","Run source-level tests","Publish user-approved static apps"],
   research:["Live web search","News search","X Pro / DeepX public website investigation","Managed anonymous Chromium browser","Multi-step browser automation on public websites"],
   creation:["App Maker in Build mode","Downloadable file creation: text/source, PDF, PowerPoint and ZIP"],
   utilities:["Decoder / Encoder: Base64, URL, HTML entities, hexadecimal, JSON and JWT payload inspection"],
   ownerWorkspace:["Inspect models and runtime telemetry","Review App Maker projects","Inspect knowledge and agent queues","Review feedback and aggregate traffic","Queue or retry jobs","Manage training packs and examples"],
   limits:["No bypass of CAPTCHA, bot protection, paywalls or site access controls","No automatic payments or irreversible account actions","Static source tests are not full browser QA","Private end-user credentials and provider secrets are never returned"],
   localOnlyOrHumanGesture:["New conversation and Recent conversations are currently browser-local and not exposed through MCP","HAxBRO Secrets remains encrypted in browser IndexedDB; raw keys and passphrases are never returned","Device installation and Pro/upgrade flows require the user's own browser action"]
  };
  if(section==="overview"){
   const [apps,users,jobs,knowledge,complaints,traffic,analytics]=await Promise.all([
    count("haxbro_generated_apps"),count("haxbro_users"),count("haxbro_agent_jobs"),count("haxbro_knowledge_jobs"),count("haxbro_complaints"),
    query("SELECT COUNT(DISTINCT visitor_key)::int AS visitors, COUNT(*)::int AS page_views FROM haxbro_public_traffic WHERE visit_date >= CURRENT_DATE - INTERVAL '30 days'"),
    query("SELECT COUNT(*)::int AS requests, COUNT(*) FILTER (WHERE success)::int AS successful FROM haxbro_chat_analytics WHERE created_at >= NOW() - INTERVAL '30 days'")
   ]);
   return {product:"HAxBRO AI",workspaceStatus:"Connected",capabilities,metrics:{savedApps:apps,workspaceUsers:users,agentJobs:jobs,knowledgeJobs:knowledge,feedbackItems:complaints,last30Days:{visitors:Number(traffic[0]?.visitors||0),pageViews:Number(traffic[0]?.page_views||0),chatRequests:Number(analytics[0]?.requests||0),successfulChatRequests:Number(analytics[0]?.successful||0)}},recommendedWorkflow:"Use haxbro_workspace_inventory to inspect; haxbro_build_app and haxbro_app_manager for App Maker; haxbro_test_app to validate; haxbro_publish_app only after the user asks; haxbro_browser_automation for planned anonymous website workflows; haxbro_workspace_control for confirmed owner operations."};
  }
  if(section==="models"){
   const [sync,packs,usage]=await Promise.all([
    query("SELECT pack_slug,pack_version,checksum,model_identity,source,last_synced_at FROM kai_training_sync_state ORDER BY id DESC LIMIT 5"),
    query("SELECT slug,version,status,created_at,updated_at FROM kai_training_packs ORDER BY updated_at DESC LIMIT 20"),
    query("SELECT model,provider,COUNT(*)::int AS requests,ROUND(AVG(response_ms))::int AS avg_response_ms,COUNT(*) FILTER (WHERE success)::int AS successes FROM haxbro_chat_analytics WHERE created_at >= NOW() - INTERVAL '30 days' GROUP BY model,provider ORDER BY requests DESC LIMIT 20")
   ]);
   return {trainingSync:sync,trainingPacks:packs,observedModelUsageLast30Days:usage,note:"This is recorded runtime and training metadata, not a live benchmark of every model currently installed on each device."};
  }
  if(section==="apps")return {apps:await query("SELECT id,name,created_at FROM haxbro_generated_apps ORDER BY created_at DESC LIMIT $1",[n]),total:await count("haxbro_generated_apps"),note:"Use haxbro_app_manager to inspect individual project files or manage saved projects."};
  if(section==="analytics")return {byMode:await query("SELECT mode,COUNT(*)::int AS requests,COUNT(*) FILTER (WHERE success)::int AS successful,ROUND(AVG(response_ms))::int AS avg_response_ms FROM haxbro_chat_analytics WHERE created_at >= NOW() - INTERVAL '30 days' GROUP BY mode ORDER BY requests DESC"),byModel:await query("SELECT model,provider,COUNT(*)::int AS requests,ROUND(AVG(response_ms))::int AS avg_response_ms FROM haxbro_chat_analytics WHERE created_at >= NOW() - INTERVAL '30 days' GROUP BY model,provider ORDER BY requests DESC LIMIT 20")};
  if(section==="knowledge")return {workers:await query("SELECT id,status,jobs_completed,last_heartbeat,created_at FROM haxbro_knowledge_workers ORDER BY last_heartbeat DESC LIMIT $1",[n]),jobs:await query("SELECT id,target,category,status,priority,source_url,created_at,completed_at FROM haxbro_knowledge_jobs ORDER BY created_at DESC LIMIT $1",[n]),bridgeLogs:await query("SELECT action,target,ok,detail,created_at FROM haxbro_knowledge_bridge_logs ORDER BY created_at DESC LIMIT $1",[Math.min(n,15)])};
  if(section==="jobs")return {jobs:await query("SELECT id,worker_no,task_type,target,status,result_summary,attempts,created_at,completed_at FROM haxbro_agent_jobs ORDER BY created_at DESC LIMIT $1",[n])};
  if(section==="complaints")return {feedback:await query("SELECT id,username,priority,category,status,LEFT(message,700) AS message,resolution,created_at,resolved_at FROM haxbro_complaints ORDER BY created_at DESC LIMIT $1",[n])};
  if(section==="traffic")return {daily:await query("SELECT visit_date,COUNT(DISTINCT visitor_key)::int AS visitors,COUNT(*)::int AS page_views FROM haxbro_public_traffic WHERE visit_date >= CURRENT_DATE - INTERVAL '30 days' GROUP BY visit_date ORDER BY visit_date DESC"),topPages:await query("SELECT path,COUNT(DISTINCT visitor_key)::int AS visitors,COUNT(*)::int AS page_views FROM haxbro_public_traffic WHERE visit_date >= CURRENT_DATE - INTERVAL '30 days' GROUP BY path ORDER BY page_views DESC LIMIT 15")};
  throw new Error("Unknown inventory section.");
 }
};