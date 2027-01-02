// Leave requests. The rota site is not changed: update it by hand after approving.
let LV={rows:null,msg:"",at:0,form:{from:"",to:"",note:""},busy:false};
const resetLeave=()=>LV={rows:null,msg:"",at:0,form:{from:"",to:"",note:""},busy:false};
async function loadLeave(){LV.at=Date.now();
  try{const r=await rest(`leave_requests?select=*&to_day=gte.${addD(iso(new Date()),-60)}&order=from_day.asc`);if(!r.ok)throw new Error(r.status);LV.rows=await r.json();LV.msg=""
  }catch(e){LV.rows=LV.rows||[];LV.msg=e.message=="404"?"Leave is not set up yet.":"Leave needs an internet connection."}
  if(!typing())draw()}
const who=email=>STAFF.find(s=>staffEmail(s[0])==email)?.[0]||email.split("@")[0];
const span=q=>q.from_day==q.to_day?nice(q.from_day):`${nice(q.from_day)} to ${nice(q.to_day)}`;
function leaveView(){if(Date.now()-LV.at>20000)loadLeave();
  const mine=staffEmail(SESSION.name),rows=LV.rows||[],boss=lead();
  const canDecide=q=>boss&&(me()[1]=="Manager"||q.email!=mine);
  const item=q=>`<div class="row"><span><b>${esc(who(q.email))}</b><br><small>${span(q)}${q.note?" · "+esc(q.note):""}<br>${q.status[0].toUpperCase()+q.status.slice(1)}</small></span><span>${q.status=="pending"&&canDecide(q)?`<button data-leave="approved" data-id="${q.id}">Approve</button> <button data-leave="declined" data-id="${q.id}">Decline</button>`:q.status=="pending"&&q.email==mine?`<button data-leave="cancelled" data-id="${q.id}">Cancel</button>`:""}</span></div>`;
  const f=LV.form,today=iso(new Date()),waiting=rows.filter(q=>q.status=="pending"),done=rows.filter(q=>q.status!="pending"&&q.status!="cancelled");
  return card("Request leave",`<form data-leaveform="1"><label><small>First day</small><input type="date" id="lv_from" min="${today}" value="${f.from}" required></label><label><small>Last day</small><input type="date" id="lv_to" min="${f.from||today}" value="${f.to}" required></label><label><small>Note (optional, no medical details)</small><input type="text" id="lv_note" maxlength="200" value="${esc(f.note)}"></label><button class="go" ${LV.busy?"disabled":""}>Send request</button></form>`)+
    (LV.msg?`<p class="w" role="status">${LV.msg}</p>`:"")+
    card(boss?"Waiting for approval":"Waiting",waiting.map(item).join("")||`<small>${LV.rows?"Nothing waiting.":"Loading…"}</small>`)+
    card("Decided",done.map(item).join("")||"<small>Nothing yet.</small>")}
async function sendLeave(){const f=LV.form;if(LV.busy)return;if(!f.from||!f.to||f.to<f.from){LV.msg="The last day must be on or after the first day.";return draw()}
  LV.busy=true;draw();let msg="Request sent.";
  try{const r=await rest("rpc/request_leave",{method:"POST",body:JSON.stringify({p_from:f.from,p_to:f.to,p_note:f.note})});if(!r.ok)throw 0;LV.form={from:"",to:"",note:""}}catch(e){msg="Not sent. Check the dates and your connection."}
  LV.busy=false;document.activeElement?.blur();await loadLeave();LV.msg=msg;draw()}
async function decideLeave(id,status){let msg="";
  try{const r=await rest("rpc/decide_leave",{method:"POST",body:JSON.stringify({p_id:+id,p_status:status})});if(!r.ok)throw 0}catch(e){msg="Not saved. It may already be decided, or you lack permission."}
  ATT.at=0;await loadLeave();if(msg){LV.msg=msg;draw()}}
document.addEventListener("input",e=>{const k={lv_from:"from",lv_to:"to",lv_note:"note"}[e.target.id];if(k)LV.form[k]=e.target.value});
