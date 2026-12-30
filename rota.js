// Shared rota: READ ONLY from the Maison rota site's database. Never writes.
const ROTA_CONFIG={apiKey:"AIzaSyDYq_BBQZW88dYp_nCGvyfyOh-llA_1roM",authDomain:"maison-rota.firebaseapp.com",projectId:"maison-rota",appId:"1:1033578649071:web:cd8953c1ad344275b8121a"};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const pd=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const weekday=s=>(pd(s).getDay()+6)%7;
const monday=s=>addD(s,-weekday(s));
const nice=s=>pd(s).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
const BUILTIN="2027-01-04";
let ROTA=null,rotaStatus="Connecting to the live rota…";
const CODE={AM:"A",MID:"M",PM:"P",OFF:"O",PH:"H",LEAVE:"V"};
const ROLE={SERVICE:"Service",HOSTESS:"Hostess",CASHIERS:"Cashier",BARISTAS:"Barista",SUPERVISOR:"Supervisor",MANAGER:"Manager"};
function useLive(json){const db=JSON.parse(json);
  const staff=(db.staff||[]).flatMap(([r,list])=>ROLE[r]?list.map(n=>[n,ROLE[r]]):[]);
  if(!staff.length)throw new Error("no staff");
  ROTA={staff,weeks:db.weeks||{}};rotaStatus="Live rota connected"}
// Staff with their shifts for the week of a date. "N" = no rota published.
function rosterFor(date){if(!ROTA)return[];const w=ROTA.weeks[monday(date)]||{};
  return ROTA.staff.map(([n,r])=>[n,r,[0,1,2,3,4,5,6].map(i=>w[n]?CODE[w[n][i]]||"O":"N").join("")])}
async function connectRota(done){setTimeout(()=>{if(!ROTA){rotaStatus="Cannot reach the live rota.";done()}},12000);try{
  const V="https://www.gstatic.com/firebasejs/10.12.2/firebase-";
  const[A,F]=await Promise.all([import(V+"app.js"),import(V+"firestore.js")]);
  const db=F.getFirestore(A.initializeApp(ROTA_CONFIG,"serviceos"));
  F.onSnapshot(F.doc(db,"rota","main"),snap=>{try{if(snap.exists()){useLive(snap.data().json);done()}}catch(e){rotaStatus="The live rota could not be read.";done()}},
    ()=>{rotaStatus="Cannot reach the live rota.";done()});
}catch(e){rotaStatus="Cannot reach the live rota.";done()}}
