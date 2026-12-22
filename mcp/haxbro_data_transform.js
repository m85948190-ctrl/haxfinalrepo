const clean=(v,n=80000)=>String(v??"").slice(0,n);
const encodeBase64=s=>{const bytes=new TextEncoder().encode(s);let bin="";for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(bin)};
const decodeBase64=s=>{const bin=atob(s.replace(/\s/g,""));const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));return new TextDecoder("utf-8",{fatal:false}).decode(bytes)};
const htmlEscape=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const htmlUnescape=s=>s.replace(/&(amp|lt|gt|quot|#39|apos);/g,(_,k)=>({"amp":"&","lt":"<","gt":">","quot":'"',"#39":"'","apos":"'"}[k]));
export default {
 name:"haxbro_data_transform",
 description:"Use HAxBRO Decoder / Encoder for local data conversions: Base64, URL encoding, HTML entities, hexadecimal, JSON formatting and JWT payload inspection. JWT decoding is not signature verification.",
 access:"admin",
 inputSchema:{type:"object",required:["operation","input"],properties:{operation:{type:"string",enum:["base64_encode","base64_decode","url_encode","url_decode","html_escape","html_unescape","hex_encode","hex_decode","json_pretty","json_minify","jwt_decode"]},input:{type:"string",maxLength:80000}}},
 async handler({operation,input}){
  const value=clean(input);
  let output="",note="";
  if(operation==="base64_encode")output=encodeBase64(value);
  else if(operation==="base64_decode")output=decodeBase64(value);
  else if(operation==="url_encode")output=encodeURIComponent(value);
  else if(operation==="url_decode")output=decodeURIComponent(value.replace(/\+/g," "));
  else if(operation==="html_escape")output=htmlEscape(value);
  else if(operation==="html_unescape")output=htmlUnescape(value);
  else if(operation==="hex_encode")output=Array.from(new TextEncoder().encode(value)).map(b=>b.toString(16).padStart(2,"0")).join("");
  else if(operation==="hex_decode"){const s=value.replace(/\s|0x/gi,"");if(s.length%2||!/^[0-9a-f]*$/i.test(s))throw new Error("Hex input must contain complete byte pairs.");const bytes=Uint8Array.from(s.match(/.{2}/g)||[],x=>parseInt(x,16));output=new TextDecoder("utf-8",{fatal:false}).decode(bytes);}
  else if(operation==="json_pretty"||operation==="json_minify"){const parsed=JSON.parse(value);output=JSON.stringify(parsed,null,operation==="json_pretty"?2:0);}
  else if(operation==="jwt_decode"){const parts=value.split(".");if(parts.length<2)throw new Error("JWT must contain at least a header and payload segment.");const decodePart=p=>JSON.parse(decodeBase64(p.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-p.length%4)%4)));output=JSON.stringify({header:decodePart(parts[0]),payload:decodePart(parts[1]),signaturePresent:!!parts[2],verified:false},null,2);note="JWT payload decoded only. Signature, expiry, issuer and audience have not been verified.";}
  else throw new Error("Unsupported transformation.");
  if(output.length>100000)throw new Error("Transformed output exceeds the 100 KB response limit.");
  return {ok:true,operation,output,note:note||"Transformation completed locally by HAxBRO Decoder / Encoder."};
 }
};