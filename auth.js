// Staff login with name + 6-digit PIN, checked by Supabase. Publishable key only (safe to be public).
const SB_URL="https://lahnncwdfarfrpnlqxnm.supabase.co",SB_KEY="sb_publishable_ApgUSRaXt-ZRq1dfwo7HEQ_GJYiJCtV";
const staffEmail=n=>n.toLowerCase().replace(/[^a-z0-9]/g,"")+"@maison.staff";
let SESSION=null,loginMsg="",loginBusy=false;
try{SESSION=JSON.parse(localStorage.serviceos_login)}catch(e){}
const keep=s=>{SESSION=s;try{s?localStorage.serviceos_login=JSON.stringify(s):localStorage.removeItem("serviceos_login")}catch(e){}};
const sb=(path,body,token)=>fetch(SB_URL+"/auth/v1/"+path,{method:"POST",headers:{apikey:SB_KEY,"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body||{})});
const session=(name,d)=>({name,access:d.access_token,refresh:d.refresh_token,until:Date.now()+d.expires_in*1000});
async function signIn(name,pin){
  if(!name||!/^\d{6}$/.test(pin))return"Choose your name and enter your 6-digit PIN.";
  try{const r=await sb("token?grant_type=password",{email:staffEmail(name),password:pin});
    if(r.ok){keep(session(name,await r.json()));return""}
    return r.status==429?"Too many tries. Wait a few minutes.":r.status<500?"Name or PIN is not correct.":"Login is not available right now."
  }catch(e){return"Cannot reach the login service. Check your connection."}}
// Renews the session; a removed or banned account is signed out here
async function checkSession(done){if(!SESSION)return;
  try{const r=await sb("token?grant_type=refresh_token",{refresh_token:SESSION.refresh});
    if(r.ok)keep(session(SESSION.name,await r.json()));else if(r.status>=400&&r.status<500&&r.status!=429){keep(null);loginMsg="Please sign in again."}
  }catch(e){}done()}
function signOut(){if(SESSION)sb("logout?scope=local",{},SESSION.access).catch(()=>{});keep(null);loginMsg=""}
