"use strict";
/* Deployment preflight. Local tests may use mock hosts; no deployed stage may
   use a production database for Preview. No key value is returned to clients.
   The current production ref was checked against the live Storeway session.
   Explicitly changing production ref requires a coordinated migration review. */
const ACTIVE_STOREWAY_REF = "igignylgzjphtnyxhhsd";
const env = n => String(process.env[n] || "").trim();
const refOK = r => /^[a-z]{20}$/.test(r);
function jwt(k){
  try {
    if(!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(k)) return null;
    const j=JSON.parse(Buffer.from(k.split(".")[1],"base64url").toString("utf8"));
    return j && typeof j==="object" ? j : null;
  } catch (_) { return null; }
}
function stage(){
  const s=env("VERCEL_ENV");
  if(!s&&!env("VERCEL")&&env("NODE_ENV")!=="production")return "local";
  return s || "unknown";
}
function target(){
  const s=stage(), url=env("SUPABASE_URL").replace(/\/+$/,"");
  if(!url)return {ok:false,reason:"url_missing"};
  if(s==="local")return {ok:true,local:true};
  // The native local test stack is not a Vercel deployment. Permit only
  // an explicit QA mode at a loopback host, never an external URL.
  if(!env("VERCEL")&&env("STOREWAY_LOCAL_QA")==="1"&&s==="preview"&&/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(url))
    return {ok:true,local:true};
  const prod=env("STOREWAY_PRODUCTION_REF")||ACTIVE_STOREWAY_REF;
  // An accidental env override cannot silently redirect production accounts.
  if(prod!==ACTIVE_STOREWAY_REF)return {ok:false,reason:"production_ref_unverified"};
  if(s==="production"){
    if(url!==("https://"+prod+".supabase.co"))return {ok:false,reason:"production_target"};
    return {ok:true,ref:prod};
  }
  if(s==="preview"){
    const ref=env("STOREWAY_PREVIEW_REF");
    if(!refOK(ref)||ref===prod||ref==="gzdofrwhfbmbcqgzwtef")return {ok:false,reason:"preview_ref_unverified"};
    if(url!==("https://"+ref+".supabase.co"))return {ok:false,reason:"preview_target"};
    return {ok:true,ref};
  }
  return {ok:false,reason:"unknown_stage"};
}
function keyCheck(name,role){
  const k=env(name), t=target(), p=jwt(k);
  if(!t.ok)return t;
  if(!k)return {ok:false,reason:"key_missing"};
  // An accidentally assigned service/secret key is never a public key.
  if(role==="anon"&&(k===env("SUPABASE_SERVICE_KEY")||k.startsWith("sb_secret_")||(p&&p.role!=="anon")))
    return {ok:false,reason:"public_key_privileged"};
  if(role==="service_role"&&(k.startsWith("sb_publishable_")||(p&&p.role!=="service_role")))
    return {ok:false,reason:"service_key_wrong_role"};
  if(t.local)return {ok:true};
  // Keys with an opaque format are checked against the backend by Supabase.
  // A format check is not proof that the key belongs to this project.
  if(role==="anon"&&/^sb_publishable_[A-Za-z0-9_-]{16,}$/.test(k))return {ok:true};
  if(role==="service_role"&&/^sb_secret_[A-Za-z0-9_-]{16,}$/.test(k))return {ok:true};
  return p&&p.ref===t.ref&&p.role===role ? {ok:true} : {ok:false,reason:"key_target_or_role"};
}
const publicReady=()=>keyCheck("SUPABASE_ANON_KEY","anon").ok;
const serviceReady=()=>keyCheck("SUPABASE_SERVICE_KEY","service_role").ok;
function status(){
  return {target:target().ok, publicKey:publicReady(), serviceKey:serviceReady()};
}
module.exports={target,publicReady,serviceReady,status,ACTIVE_STOREWAY_REF};
