import { db, auth } from "hatchable";
import { renderApp } from "lib/haxbro-app-renderer.js";
export const access = "user";
export default async function(req,res){
 const id=String(req.params.id||"");
 if(!/^[0-9a-f-]{36}$/i.test(id))return res.status(404).send("App not found");
 const user=req.user || await auth.getUser(req);
 if(!user)return res.status(401).send("Sign in to view this app.");
 const {rows}=await db.query("SELECT name,files FROM haxbro_chatgpt_apps WHERE id=$1 AND user_id=$2",[id,user.id]);
 if(!rows[0])return res.status(404).send("App not found");
 let html;
 try{html=renderApp(Array.isArray(rows[0].files)?rows[0].files:[])}catch(e){return res.status(422).send("This saved app could not be rendered.");}
 res.setHeader("Content-Type","text/html; charset=utf-8");
 res.setHeader("Cache-Control","private, no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("Content-Security-Policy","default-src 'none'; script-src 'unsafe-inline' https: data: blob:; style-src 'unsafe-inline' https: data:; img-src https: data: blob:; font-src https: data:; connect-src https:; form-action https:; base-uri 'none'; sandbox allow-scripts allow-forms allow-popups allow-modals");
 return res.send(html);
}