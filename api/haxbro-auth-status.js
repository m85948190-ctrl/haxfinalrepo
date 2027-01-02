import { auth } from "hatchable";
export const access = "public";
export const methods = ["GET"];
export default async function(req,res){
 const user=await auth.getUser(req);
 return res.json({ok:true,signedIn:!!user,user:user?{email:user.email||null,name:user.name||null}:null});
}