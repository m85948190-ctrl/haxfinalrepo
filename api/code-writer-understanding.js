// Independent Code Writer milestone endpoint. Does not invoke generation or App Maker.
export const access = "public";
export const methods = ["POST","OPTIONS"];
import { understandEnglish } from "lib/english-understanding.js";

export default async function(req,res) {
  if(req.method==="OPTIONS") return res.status(204).send("");
  if(req.method!=="POST") return res.status(405).json({ok:false,error:"POST required"});
  const text=String(req.body?.text ?? req.body?.message ?? "").slice(0,12000);
  if(!text.trim()) return res.status(400).json({ok:false,error:"text is required"});
  const context=Array.isArray(req.body?.context)?req.body.context.slice(-12):[];
  try {
    const result=understandEnglish(text,{context});
    return res.json(result);
  } catch(error) {
    console.error("English understanding failed",error);
    return res.status(500).json({ok:false,error:"English understanding failed safely."});
  }
}