// Shares bookings, notices, ticks, allocations, 86'd items and handovers through Supabase.
// The phone keeps a copy, so changes made offline are sent later.
let syncMsg="",syncing=false,syncTimer,syncedWeek="",again=false;
let BASE=null;try{BASE=JSON.parse(localStorage.serviceos_base)}catch(e){}
const canon=o=>JSON.stringify(o,Object.keys(o).sort());
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const clean=s=>String(s).replace(/[<>&"]/g,"");
// The app's data as one flat list: "kind\nid" -> value
function flat(){const f={},put=(k,id,v)=>f[k+"\n"+id]=canon(v);
  for(const[k,v]of Object.entries(S.done))put("tick",k,{v:!!v});
  for(const k in S.ok)if(S.ok[k])put("verify",k,{v:true});
  for(const[slot,m]of Object.entries(S.assign))for(const[t,w]of Object.entries(m))put("assign",slot+"|"+t,{w});
  S.book.forEach(b=>{b.id=b.id||uid();const{id,...v}=b;put("book",id,v)});
  S.notes.forEach(n=>{n.id=n.id||uid();put("notice",n.id,n.del?{x:n.x,del:true}:{x:n.x});for(const who in n.read)put("read",n.id+"|"+who,{v:true})});
  S.out.forEach(x=>put("out",x.toLowerCase(),{v:true,x}));
  S.hand.forEach(x=>put("hand",x,{x}));
  return f}
// Changes made on this phone that the server does not have yet
function pending(){if(!BASE)return[];const now=flat(),rows=[],row=(key,v)=>{const i=key.indexOf("\n");rows.push({key,v,restaurant:"maison",kind:key.slice(0,i),id:key.slice(i+1),data:JSON.parse(v)})};
  for(const k in now)if(now[k]!==BASE[k])row(k,now[k]);
  for(const k in BASE)if(!(k in now)){const kind=k.split("\n")[0],old=JSON.parse(BASE[k]);
    const gone=kind=="verify"?{v:false}:kind=="assign"?{w:""}:kind=="out"?{v:false,x:old.x}:null;
    if(gone&&canon(gone)!==BASE[k])row(k,canon(gone))}
  return rows}
function apply({kind,id,data:d}){const p=id.split("|");
  if(kind=="tick")S.done[id]=!!d.v;
  if(kind=="verify")d.v?S.ok[id]=true:delete S.ok[id];
  if(kind=="assign"){const slot=p[0]+"|"+p[1],m=S.assign[slot]||(S.assign[slot]={});d.w?m[p[2]]=d.w:delete m[p[2]]}
  if(kind=="book"){const b={id,d:String(d.d),t:String(d.t),n:String(d.n),r:d.r?String(d.r):"",p:+d.p||0,a:d.a?1:0,x:d.x?1:0,tb:String(d.tb||"").replace(/[^A-Z0-9+]/g,"")},i=S.book.findIndex(x=>x.id==id);if(d.ns!==undefined)b.ns=d.ns?1:0;i<0?S.book.push(b):S.book[i]=b}
  if(kind=="notice"){let n=S.notes.find(n=>n.id==id);if(!n)S.notes.unshift(n={id,x:String(d.x),read:{}});if(d.del)n.del=true}
  if(kind=="read"){const n=S.notes.find(n=>n.id==p[0]);if(n)n.read[clean(p[1])]=true}
  if(kind=="out"){S.out=S.out.filter(x=>x.toLowerCase()!=id);if(d.v)S.out.push(String(d.x))}
  if(kind=="hand"&&!S.hand.includes(d.x))S.hand.unshift(String(d.x))}
async function rest(path,opt={}){if(Date.now()>SESSION.until-60000)await checkSession(()=>{});if(!SESSION)throw new Error("signed out");
  return fetch(SB_URL+"/rest/v1/"+path,{...opt,headers:{apikey:SB_KEY,Authorization:"Bearer "+SESSION.access,"Content-Type":"application/json",...opt.headers}})}
const send=rows=>rest("records?on_conflict=restaurant,kind,id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(rows.map(({key,v,...r})=>r))});
async function push(){const rows=pending();let refused=0;
  for(let i=0;i<rows.length;i+=200){const part=rows.slice(i,i+200);let r=await send(part);
    if(r.ok){part.forEach(x=>BASE[x.key]=x.v);continue}
    if(r.status!=400&&r.status!=403&&r.status!=401)throw new Error(r.status);
    for(const x of part){r=await send([x]);if(r.ok)BASE[x.key]=x.v;else if(r.status<500)refused++;else throw new Error(r.status)}}
  return refused}
async function pull(week){let out=[];
  for(let at=0;;at+=1000){const r=await rest(`records?select=kind,id,data&order=updated_at.asc&limit=1000&offset=${at}&or=(kind.in.(book,notice,read,out,hand),and(id.gte.${week},id.lt.${addD(week,7)}))`);
    if(!r.ok)throw new Error(r.status);const part=await r.json();out=out.concat(part);if(part.length<1000)return out}}
const typing=()=>{const e=document.activeElement;return!!e&&!!e.closest("#app")&&(e.tagName=="SELECT"||e.tagName=="TEXTAREA"||(e.tagName=="INPUT"&&e.type!="checkbox"&&!!e.value))};
async function sync(){if(!SESSION||!S.date)return;if(syncing){again=true;return}syncing=true;
  const before=JSON.stringify([S.done,S.ok,S.assign,S.book,S.notes,S.out,S.hand]),was=syncMsg;
  try{const refused=BASE?await push():0,week=monday(S.date),rows=await pull(week);
    if(!typing()){
      // First time on this phone: start from the shared copy, dropping sample and test entries
      if(!BASE){Object.assign(S,{done:{},ok:{},assign:{},book:[],notes:[],out:[],hand:[]});BASE={}}
      const busy=new Set(pending().map(x=>x.key)),order={notice:0,read:1};
      rows.sort((a,b)=>(order[a.kind]??2)-(order[b.kind]??2)).forEach(x=>{const k=x.kind+"\n"+x.id;if(busy.has(k))return;apply(x);BASE[k]=canon(x.data)});
      S.book.sort((a,b)=>a.t.localeCompare(b.t));syncedWeek=week}
    syncMsg=refused?"Some changes were not allowed":"Shared"
  }catch(e){syncMsg=e.message=="404"?"Sharing not set up yet":"Offline: saved on this phone"}
  try{localStorage.serviceos_base=JSON.stringify(BASE)}catch(e){}
  syncing=false;
  const changed=before!=JSON.stringify([S.done,S.ok,S.assign,S.book,S.notes,S.out,S.hand]);
  if((changed||was!=syncMsg)&&!typing())draw();
  if(again){again=false;queueSync()}}
// Called after every screen update
function queueSync(){clearTimeout(syncTimer);syncTimer=setTimeout(()=>{if(SESSION&&S.date&&(!BASE||monday(S.date)!=syncedWeek||pending().length))sync()},600)}
setInterval(()=>{if(!document.hidden)sync()},15000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync()});
