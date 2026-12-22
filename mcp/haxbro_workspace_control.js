export default {
 name:"haxbro_workspace_control",
 description:"Perform explicit owner-authorized HAxBRO workspace operations: queue knowledge or agent jobs, retry failed jobs, resolve/reopen feedback, enable or disable training examples, and activate or pause a training pack. Every mutation requires confirm=true.",
 access:"admin",
 inputSchema:{type:"object",required:["action"],properties:{action:{type:"string",enum:["queue_knowledge_job","queue_agent_job","retry_agent_job","resolve_feedback","reopen_feedback","set_training_pack_status","toggle_training_example"]},confirm:{type:"boolean",default:false},target:{type:"string",maxLength:1200},category:{type:"string",maxLength:80},priority:{type:"integer",minimum:-10,maximum:10},workerNo:{type:"integer",minimum:1,maximum:10000},taskType:{type:"string",maxLength:80},jobId:{type:"string"},feedbackId:{type:"string"},note:{type:"string",maxLength:2000},packSlug:{type:"string"},status:{type:"string",enum:["active","paused"]},exampleId:{type:"string"},enabled:{type:"boolean"}}},
 async handler(args,ctx){
  if(args.confirm!==true)throw new Error("This operation changes workspace state. Set confirm=true only after the user explicitly requests this exact action.");
  const q=(sql,params=[])=>ctx.db.query(sql,params);
  if(args.action==="queue_knowledge_job"){
   const target=String(args.target||"").trim().slice(0,1200);if(!target)throw new Error("A knowledge target is required.");
   const {rows}=await q("INSERT INTO haxbro_knowledge_jobs (target,category,status,priority) VALUES ($1,$2,'queued',$3) RETURNING id,target,category,status,priority,created_at",[target,String(args.category||"general").slice(0,80),Math.max(-10,Math.min(10,Number(args.priority)||0))]);
   return {ok:true,queuedJob:rows[0]};
  }
  if(args.action==="queue_agent_job"){
   const target=String(args.target||"").trim().slice(0,1200);if(!target)throw new Error("An agent job target is required.");
   const {rows}=await q("INSERT INTO haxbro_agent_jobs (worker_no,task_type,target) VALUES ($1,$2,$3) RETURNING id,worker_no,task_type,target,status,created_at",[Math.max(1,Math.min(10000,Number(args.workerNo)||1)),String(args.taskType||"research").slice(0,80),target]);
   return {ok:true,queuedJob:rows[0]};
  }
  if(args.action==="retry_agent_job"){
   if(!args.jobId)throw new Error("A jobId is required.");
   const {rows}=await q("UPDATE haxbro_agent_jobs SET status='queued',attempts=attempts+1,completed_at=NULL WHERE id=$1 AND status IN ('failed','error') RETURNING id,status,attempts,target",[String(args.jobId)]);
   if(!rows[0])throw new Error("The job was not found or is not in a retryable failed state.");
   return {ok:true,requeuedJob:rows[0]};
  }
  if(args.action==="resolve_feedback"||args.action==="reopen_feedback"){
   if(!args.feedbackId)throw new Error("A feedbackId is required.");
   if(args.action==="resolve_feedback"){
    const {rows}=await q("UPDATE haxbro_complaints SET status='resolved',resolution=$2,resolved_at=NOW() WHERE id=$1 RETURNING id,status,resolution,resolved_at",[String(args.feedbackId),String(args.note||"Resolved by HAxBRO owner").slice(0,2000)]);
    if(!rows[0])throw new Error("Feedback item not found.");
    return {ok:true,feedback:rows[0]};
   }
   const {rows}=await q("UPDATE haxbro_complaints SET status='new',resolution=NULL,resolved_at=NULL WHERE id=$1 RETURNING id,status",[String(args.feedbackId)]);
   if(!rows[0])throw new Error("Feedback item not found.");
   return {ok:true,feedback:rows[0]};
  }
  if(args.action==="set_training_pack_status"){
   if(!args.packSlug||!["active","paused"].includes(args.status))throw new Error("Provide packSlug and status active or paused.");
   const {rows}=await q("UPDATE kai_training_packs SET status=$2,updated_at=NOW() WHERE slug=$1 RETURNING slug,version,status,updated_at",[String(args.packSlug),args.status]);
   if(!rows[0])throw new Error("Training pack not found.");
   return {ok:true,trainingPack:rows[0]};
  }
  if(args.action==="toggle_training_example"){
   if(!args.exampleId||typeof args.enabled!=="boolean")throw new Error("Provide exampleId and enabled=true or false.");
   const {rows}=await q("UPDATE kai_training_examples SET enabled=$2 WHERE id=$1 RETURNING id,pack_slug,capability,enabled",[String(args.exampleId),args.enabled]);
   if(!rows[0])throw new Error("Training example not found.");
   return {ok:true,trainingExample:rows[0]};
  }
  throw new Error("Unsupported workspace operation.");
 }
};