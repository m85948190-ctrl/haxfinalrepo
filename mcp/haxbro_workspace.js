export default {
 name:"haxbro_workspace",
 description:"The HAxBRO owner-mode capability map for connected AI clients. Call this first when a user asks what HAxBRO can do. It documents the actual connected tools for App Maker, project management, testing, publishing, live search, anonymous browser automation and owner workspace inspection. Do not claim an unexposed feature is controllable.",
 access:"admin",
 inputSchema:{type:"object",properties:{detail:{type:"string",enum:["overview","build_workflow","testing","publishing","browser_automation","owner_control","model_access","security"],default:"overview"}}},
 async handler({detail="overview"}){
  const tools={
   inspect:"haxbro_workspace_inventory",
   build:"haxbro_build_app",
   manageApps:"haxbro_app_manager",
   test:"haxbro_test_app",
   publish:"haxbro_publish_app",
   search:"haxbro_search",
   browserRead:"haxbro_browser",
   browserAutomation:"haxbro_browser_automation",
   siteAudit:"haxbro_site_audit",
   fileCreator:"haxbro_file_create",
   dataTransform:"haxbro_data_transform",
   workspaceControl:"haxbro_workspace_control"
  };
  const data={
   overview:{
    product:"HAxBRO AI",
    modes:["Ask","Build","Search"],
    assistantIdentity:"KAI · Online · Ready to help",
    primaryWorkspaceFeatures:["New conversation","Recent conversations","Ask mode","Build mode with App Maker","Search mode","Connect ChatGPT"],
    connectedTools:tools,
    localOnlyOrHumanGesture:["New conversation and Recent conversations are currently stored in the browser and are not exposed through the owner MCP tools.","HAxBRO Secrets is encrypted in browser IndexedDB; the MCP tools never read the vault passphrase or raw API-key values.","Install HAxBRO App requires a user gesture in the browser.","Upgrade and Pro-code redemption require the user to complete the account action."],
    capabilities:{
     appMaker:["Create complete applications","Modify saved applications","List and inspect saved projects","Rename or delete a saved project with explicit confirmation","Run source-level tests","Publish a static app when the user asks"],
     browser:["Inspect public websites","Run planned multi-step anonymous Chromium workflows","Navigate, click, type, select, press keys, wait and read results"],
     research:["Live web search","News search","X Pro / DeepX public website investigation"],
     creation:["App Maker in Build mode","Downloadable file creation: text/source, PDF, PowerPoint and ZIP"],
     utilities:["Decoder / Encoder: Base64, URL, HTML entities, hexadecimal, JSON and JWT payload inspection"],
     ownerWorkspace:["Inspect model and training metadata","Review app inventory","Inspect usage analytics and traffic aggregates","Review knowledge jobs, agent jobs and feedback","Queue or retry jobs","Manage training-pack status and examples","Resolve feedback"]
    },
    workflow:"Inspect with haxbro_workspace_inventory. Build or modify with haxbro_build_app. Manage saved projects with haxbro_app_manager. Test with haxbro_test_app. Create files with haxbro_file_create. Use haxbro_data_transform for encoding and decoding, haxbro_site_audit for X Pro / DeepX analysis, and haxbro_browser_automation for multi-step public-site tasks. Use haxbro_workspace_control only for explicitly confirmed owner operations. Publish only when the user asks."
   },
   build_workflow:{
    steps:["Understand the user's product request","Generate complete source files in the AI client","Save the app with haxbro_build_app","Inspect or update saved projects with haxbro_app_manager","Run haxbro_test_app and repair failures","Open the returned HAxBRO preview","Publish only after the user explicitly requests publishing"],
    limits:"Up to 60 files and 6 MB source per build. A root index.html is required. Static app publishing does not deploy a custom backend or database."
   },
   testing:{tool:tools.test,checks:["HTML document and viewport","Responsive styles","JavaScript presence","Interactive controls and handlers","Request-specific game or calculator checks"],note:"These are source-level smoke checks, not full browser, accessibility, security or cross-device QA."},
   publishing:{tool:tools.publish,target:"HAxBRO public static app hosting",rule:"Publishing is a side effect. Only publish after the user explicitly asks. Static front-end files are published; custom backend and database files are not."},
   browser_automation:{
    tool:tools.browserAutomation,
   sequence:["Read the public page first","Plan a short sequence of visible browser actions","Run the sequence in a temporary anonymous Chromium session","Inspect the final page and verify the result"],
    actions:["navigate","click","click_text","type","select","press","wait_for_selector","wait","read"],
    limits:["Public HTTP/HTTPS websites only","No localhost or private-network targets","No CAPTCHA, bot-protection, login, paywall or access-control bypass","No automatic payments or irreversible account actions","Session cookies and credentials are not saved"]
   },
   owner_control:{
    readOnlyTool:tools.inspect,
    mutationTool:tools.workspaceControl,
    sections:["overview","models","apps","analytics","knowledge","jobs","complaints","traffic"],
    projectTool:tools.manageApps,
    availableOperations:["Inspect workspace capability and status","List saved App Maker projects","Inspect project metadata or one source file","Rename a saved App Maker project","Delete a saved project only with explicit confirmation","Queue knowledge or agent jobs","Retry a failed agent job","Resolve or reopen feedback","Activate or pause training packs","Enable or disable training examples"],
    note:"Owner inspection is not the same as unrestricted access to every private end-user record or secret. Sensitive credentials are never returned."
   },
   model_access:{
    sharedCapabilityContract:"The workspace inventory is the shared capability reference for connected AI clients. Each model still needs a compatible tool adapter and the same permission checks; documentation alone does not grant execution access.",
    tools,
    note:"KAI's in-product routing and an external ChatGPT MCP connection are separate runtimes. Do not imply that every local or hosted model automatically receives the external MCP tools."
   },
   security:{
    authorization:"These tools use owner/admin OAuth authorization. Revoke an AI connection from the project's MCP settings when needed.",
    safeguards:["No secret values or provider API keys returned","App deletion requires explicit confirmation","Publishing requires an explicit user request","Browser actions are limited to public websites and visible page controls","CAPTCHAs and site access restrictions are respected","Sensitive or irreversible website actions require user confirmation"],
    privacy:"The anonymous browser session is temporary and does not save website credentials or cookies.",
    excludedFromMCP:["Browser-local chat history and the user's current localStorage session","Raw Secrets Vault values and passphrases","Device installation prompts and payment/account upgrade flows"]
   }
  };
  return data[detail]||data.overview;
 }
};