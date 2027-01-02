// Training progress, staff records (managers) and events
let TR,SN,EV,OPEN=new Set();
const blankEvent=()=>({id:null,day:"",time:"",title:"",guests:"",area:"",contact:"",notes:"",status:"enquiry"});
function resetFeatures(){TR={rows:null,at:0,msg:""};SN={rows:null,at:0,msg:"",about:"",kind:"note",body:"",busy:false};EV={rows:null,contacts:{},at:0,msg:"",form:blankEvent(),busy:false};OPEN=new Set()}
resetFeatures();
const managing=()=>me()?.[1]=="Manager";
const planner=()=>["Supervisor","Manager","Hostess"].includes(me()?.[1]);
const why=e=>e.message=="404"?"Not set up yet. Run the new SQL file in Supabase.":"Needs an internet connection.";
const post=async(path,body)=>{const r=await rest(path,{method:"POST",body:JSON.stringify(body)});if(!r.ok)throw new Error(r.status);return r};
const rows=async path=>{const r=await rest(path);if(!r.ok)throw new Error(r.status);return r.json()};
const redraw=()=>{if(SESSION&&!typing())draw()};
const stale=o=>Date.now()-o.at>20000;

// Training
async function loadTraining(){const o=TR;o.at=Date.now();
  try{o.rows=await everything("training_log","email,item");o.msg=""}catch(e){o.rows=o.rows||[];o.msg="Progress could not load. Check your connection and that the new SQL has been run."}
  redraw()}
function progress(email){const mine=(TR.rows||[]).filter(r=>r.email==email),titles=new Set(P.map(s=>"sop:"+s[0]));
  return{read:new Set(mine.filter(r=>titles.has(r.item)).map(r=>r.item)),quiz:mine.find(r=>r.item=="quiz")}}
const score=q=>q?`${q.score} of ${q.total} correct (${Math.round(q.score/q.total*100)}%)`:"Not tried yet";
function sopView(){if(stale(TR))loadTraining();const done=progress(staffEmail(SESSION.name)).read;
  return card("Front of house SOPs",`<small>Read a section, then tap “I have read this”. ${TR.rows?`${done.size} of ${P.length} read.`:""}</small>`)+
    P.map((s,i)=>`<details class="card" data-sop="${i}" ${OPEN.has(i)?"open":""}><summary><b>${s[0]}</b>${done.has("sop:"+s[0])?" ✓":""}</summary>${s[1].map(l=>`<p>${l}</p>`).join("")}<p>${done.has("sop:"+s[0])?"<small>Marked as read.</small>":`<button class="go" data-read="${i}">I have read this</button>`}</p></details>`).join("")}
async function markRead(i){try{await post("rpc/mark_read",{p_item:"sop:"+P[i][0]});await loadTraining()}catch(e){alertMsg="Not saved. Check your connection."}draw()}
async function quizMark(ok){try{await post("rpc/quiz_answer",{p_ok:ok});TR.at=0}catch(e){alertMsg="This answer was not recorded."}}
function progressView(){if(stale(TR))loadTraining();
  if(!TR.rows)return card("Training progress","<small>Loading…</small>");
  const m=progress(staffEmail(SESSION.name));
  let h=(TR.msg?`<p class="w" role="status">${TR.msg}</p>`:"")+card("My training",`<div class="row"><span>SOP sections read</span><b>${m.read.size} of ${P.length}</b></div><div class="row"><span>Menu quiz</span><b>${score(m.quiz)}</b></div><p><button data-tab="SOPs">Open training</button> <button data-tab="Menu">Open menu quiz</button></p>`);
  if(lead())h+=card("Team",STAFF.map(s=>{const p=progress(staffEmail(s[0]));return `<div class="row"><span>${esc(s[0])}<br><small>${s[1]} · Quiz: ${score(p.quiz)}</small></span><b>${p.read.size}/${P.length}</b></div>`}).join(""));
  return h}

// Staff records
async function loadNotes(){const o=SN;o.at=Date.now();
  try{o.rows=await rows("staff_notes?select=*&order=created_at.desc&limit=200");o.msg=""}catch(e){o.rows=o.rows||[];o.msg=why(e)}
  redraw()}
function recordsView(){if(!managing())return "";if(stale(SN))loadNotes();
  const list=(SN.rows||[]).filter(r=>!SN.about||r.email==SN.about);
  return card("Add a record",`<form data-noteform="1"><label><small>Staff member</small><select id="sn_about"><option value="">Choose a name</option>${STAFF.map(s=>`<option value="${staffEmail(s[0])}" ${SN.about==staffEmail(s[0])?"selected":""}>${esc(s[0])}</option>`).join("")}</select></label><label><small>Type</small><select id="sn_kind">${["note","praise","warning"].map(k=>`<option value="${k}" ${SN.kind==k?"selected":""}>${k[0].toUpperCase()+k.slice(1)}</option>`).join("")}</select></label><label><small>What happened (facts only, no health details)</small><textarea id="sn_body" rows="3" maxlength="500">${esc(SN.body)}</textarea></label><button class="go" ${SN.busy?"disabled":""}>Save record</button></form><p><small>Only managers can open these. A staff member may still have a legal right to ask for what is written about them.</small></p>`)+
    (SN.msg?`<p class="w" role="status">${SN.msg}</p>`:"")+
    card(SN.about?"Records for "+esc(who(SN.about)):"All records",list.map(r=>`<div class="row"><span><b>${esc(who(r.email))}</b> · ${r.kind[0].toUpperCase()+r.kind.slice(1)}<br>${esc(r.body)}<br><small>${nice(r.created_at.slice(0,10))} · by ${esc(who(r.created_by))}</small></span><button data-delnote="${r.id}">Delete</button></div>`).join("")||`<small>${SN.rows?"Nothing recorded.":"Loading…"}</small>`)}
async function saveNote(){if(SN.busy)return;const body=SN.body.trim();if(!SN.about||!body){SN.msg="Choose a name and write the record.";return draw()}
  SN.busy=true;let msg="Record saved.";
  try{await post("staff_notes",{email:SN.about,kind:SN.kind,body});SN.body=""}catch(e){msg="Not saved. Managers only, and check your connection."}
  SN.busy=false;document.activeElement?.blur();await loadNotes();SN.msg=msg;draw()}
async function deleteNote(id){if(!confirm("Delete this record for good?"))return;let msg="Record deleted.";
  try{const r=await rest("staff_notes?id=eq."+ +id,{method:"DELETE"});if(!r.ok)throw 0}catch(e){msg="Not deleted. Check your connection."}
  await loadNotes();SN.msg=msg;draw()}

// Events
async function loadEvents(){const o=EV;o.at=Date.now();
  try{o.rows=await rows(`events?select=*&day=gte.${addD(today(),-30)}&order=day.asc,at_time.asc`);
    o.contacts=planner()?Object.fromEntries((await rows("event_contacts?select=*&order=event_id.desc&limit=500")).map(c=>[c.event_id,c.contact])):{};o.msg=""
  }catch(e){o.rows=o.rows||[];o.msg=why(e)}
  redraw()}
const cap=s=>s[0].toUpperCase()+s.slice(1);
const eventRow=(e,edit)=>`<div class="row"><span><b>${esc(e.title)}</b><br>${nice(e.day)} · ${e.at_time.slice(0,5)} · ${e.guests} guests${e.area?" · "+esc(e.area):""}<br><small>${cap(e.status)}${e.notes?" · "+esc(e.notes):""}${edit&&EV.contacts[e.id]?"<br>Contact: "+esc(EV.contacts[e.id]):""}</small></span>${edit?`<button data-editev="${e.id}">Edit</button>`:""}</div>`;
// Short list for Overview and Reservations
function eventsCard(from,to,title){if(stale(EV))loadEvents();
  const l=(EV.rows||[]).filter(e=>e.day>=from&&e.day<=to&&(e.status=="enquiry"||e.status=="confirmed"));
  return l.length?card(title,l.map(e=>eventRow(e)).join("")):""}
function eventsView(){if(stale(EV))loadEvents();
  const f=EV.form,now=today(),all=EV.rows||[],live=e=>e.status=="enquiry"||e.status=="confirmed";
  const next=all.filter(e=>e.day>=now&&live(e)),other=all.filter(e=>!(e.day>=now&&live(e))).reverse();
  const inp=(id,label,type,val,extra="")=>`<label><small>${label}</small><input type="${type}" id="ev_${id}" value="${esc(val)}" ${extra}></label>`;
  return (EV.msg?`<p class="w" role="status">${EV.msg}</p>`:"")+
    card("Coming up",next.map(e=>eventRow(e,planner())).join("")||`<small>${EV.rows?"No events planned.":"Loading…"}</small>`)+
    (planner()?card(f.id?"Edit event":"Plan an event",`<form data-eventform="1">${inp("title","Event name","text",f.title,'maxlength="100" required')}${inp("day","Date","date",f.day,"required")}${inp("time","Start time","time",f.time,"required")}${inp("guests","Number of guests","number",f.guests,'min="1" max="1000" inputmode="numeric" required')}${inp("area","Area (inside, terrace, lounge)","text",f.area,'maxlength="60"')}${inp("contact","Client name and phone (planners only)","text",f.contact,'maxlength="100"')}<label><small>Plan notes (all staff can read)</small><textarea id="ev_notes" rows="3" maxlength="500">${esc(f.notes)}</textarea></label><label><small>Status</small><select id="ev_status">${["enquiry","confirmed","done","cancelled"].map(s=>`<option value="${s}" ${f.status==s?"selected":""}>${cap(s)}</option>`).join("")}</select></label><button class="go" ${EV.busy?"disabled":""}>Save event</button> ${f.id?'<button type="button" data-newev="1">Stop editing</button>':""}</form><p><small>Events do not block tables. Also add a reservation if tables must be held.</small></p>`):"")+
    (other.length?card("Past and cancelled",other.map(e=>eventRow(e,planner())).join("")):"")}
function editEvent(id){const e=EV.rows.find(x=>x.id==id);if(!e)return;
  EV.form={id:e.id,day:e.day,time:e.at_time.slice(0,5),title:e.title,guests:String(e.guests),area:e.area,contact:EV.contacts[e.id]||"",notes:e.notes,status:e.status};EV.msg="";draw();$("ev_title")?.scrollIntoView({block:"center"})}
async function saveEvent(){const f=EV.form;if(EV.busy)return;if(!f.title.trim()||!f.day||!f.time||!(+f.guests>0)){EV.msg="Add a name, date, time and number of guests.";return draw()}
  EV.busy=true;let msg="Event saved.";
  try{await post("rpc/save_event",{p_id:f.id,p_day:f.day,p_time:f.time,p_title:f.title,p_guests:Math.round(+f.guests),p_area:f.area,p_contact:f.contact,p_notes:f.notes,p_status:f.status});EV.form=blankEvent()}catch(e){msg="Not saved. Check the details and your connection."}
  EV.busy=false;document.activeElement?.blur();await loadEvents();EV.msg=msg;draw()}

// Keep half-typed forms when the screen refreshes
const draft=e=>{const[p,k]=e.target.id.split("_");if(p=="ev"&&k in EV.form)EV.form[k]=e.target.value;else if(p=="sn"&&k in SN){SN[k]=e.target.value;if(k=="about"&&e.type=="change"){e.target.blur();draw()}}};
document.addEventListener("input",draft);document.addEventListener("change",draft);
document.addEventListener("toggle",e=>{const i=e.target.dataset?.sop;if(i!==undefined)e.target.open?OPEN.add(+i):OPEN.delete(+i)},true);
