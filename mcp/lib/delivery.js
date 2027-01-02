export async function verifyShareablePreview(url) {
  let statusCode=null, finalUrl=url, verified=false, verification="unverified";
  for(let attempt=0;attempt<3&&!verified;attempt++){
    try{
      const response=await fetch(url,{method:"GET",redirect:"follow"});
      statusCode=response.status;
      finalUrl=response.url||url;
      const contentType=response.headers.get("content-type")||"";
      const body=await response.text();
      const html=/<!doctype html|<html[\s>]/i.test(body.slice(0,12000));
      const notMissing=!/app not found|preview not found|invalid or expired/i.test(body.slice(0,2000));
      verified=response.ok&&/^https:\/\//i.test(finalUrl)&&(!contentType||/text\/html|application\/xhtml/i.test(contentType))&&html&&notMissing;
      verification=verified?"verified":"failed";
    }catch(error){verification="unreachable";}
    if(!verified&&attempt<2)await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));
  }
  return {shareablePreviewUrl:url,previewVerified:verified,previewVerification:verification,previewHttpStatus:statusCode,previewFinalUrl:finalUrl,previewHosting:"HAxBRO App Engine"};
}
