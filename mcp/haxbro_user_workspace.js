export default {
 name:"haxbro_user_workspace",
 description:"Show the HAxBRO capabilities available to this signed-in app user through ChatGPT, including App Maker, search, browser interaction, testing and publishing.",
 access:"user",
 inputSchema:{type:"object",properties:{detail:{type:"string",enum:["overview","build_workflow","testing","publishing"],default:"overview"}}},
 async handler({detail="overview"}) {
  const data={
   overview:{product:"HAxBRO AI",connection:"User-authorized ChatGPT connection",capabilities:["Build and modify applications in HAxBRO App Maker","Save private app projects to your HAxBRO account","Automatically create a shareable preview URL after every build and report its verification status","Build playable 2D and 3D browser games","Generate images through configured providers","Create video storyboards and frame-based production projects with HAxBRO Video Studio","Run source-level smoke tests","Search the live web","Operate a managed browser on public websites","Publish a separate public static app when you ask"],tools:["haxbro_user_supercharge","haxbro_user_plugin_catalog","haxbro_user_run_plugin","haxbro_user_build_app","haxbro_user_generate_media","haxbro_user_media_job_status","haxbro_user_video_plan","haxbro_user_video_create","haxbro_user_code_review","haxbro_user_test_app","haxbro_user_publish_app","haxbro_user_search","haxbro_user_browser"]},
   build_workflow:{steps:["Generate complete application source","Call haxbro_user_build_app to save it and automatically create a shareable preview","Return shareablePreviewUrl and state previewVerified honestly","Open and inspect the shareable preview","Call haxbro_user_test_app and fix failures; rebuild to refresh the preview","Use haxbro_user_video_plan and haxbro_user_video_create for frame-based video projects; return the verified studio preview URL","Call haxbro_user_publish_app only when the user asks for a separate publication"],limits:"Up to 60 files and 6 MB source. Root index.html is required."},
   testing:{tool:"haxbro_user_test_app",note:"Source-level smoke checks; not a substitute for full browser, accessibility, security or cross-device QA."},
   publishing:{tool:"haxbro_user_publish_app",note:"Publishing creates a temporary anonymous static deployment (up to 30 days). Your HAxBRO account keeps the saved project."}
  };
  return data[detail]||data.overview;
 }
};