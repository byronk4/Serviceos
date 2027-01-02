// Complaints log, and weekly or monthly summaries for supervisors and managers
let CP,SUM,REPVIEW="summary";
function resetSummary(){CP={rows:null,at:0,msg:"",busy:false,form:{day:"",place:"",details:"",action:""},act:{}};
  SUM={span:"week",date:"",filter:"",data:null,key:"",at:0,msg:""};REPVIEW="summary"}
resetSummary();

// Complaints
async function loadComplaints(){const o=CP;o.at=Date.now();
  try{o.rows=await rows("complaints?select=*&order=id.desc&limit=200");o.msg=""}catch(e){o.rows=o.rows||[];o.msg=why(e)}
  redraw()}
function complaintItem(c){const open=c.status=="open";
  return `<div class="card"><b>${nice(c.day)}${c.place?" · "+esc(c.place):""}</b><p>${esc(c.details)}</p><small>${open?"Open":"Resolved by "+esc(who(c.resolved_by||""))} · logged by ${esc(who(c.logged_by))}</small><label><small>Action taken</small><textarea id="ca_${c.id}" rows="2" maxlength="800">${esc(CP.act[c.id]??c.action)}</textarea></label><button data-csave="${c.id}" data-status="${c.status}">Save note</button> <button data-csave="${c.id}" data-status="${open?"resolved":"open"}">${open?"Mark resolved":"Reopen"}</button></div>`}
function complaintsView(){const boss=lead();if(boss&&stale(CP))loadComplaints();
  const f=CP.form,now=today(),list=CP.rows||[],open=list.filter(c=>c.status=="open"),done=list.filter(c=>c.status!="open");
  return card("Log a complaint",`<form data-complaintform="1"><label><small>Date</small><input type="date" id="cp_day" max="${now}" value="${f.day||now}" required></label><label><small>Table or guest</small><input type="text" id="cp_place" maxlength="80" value="${esc(f.place)}"></label><label><small>What happened</small><textarea id="cp_details" rows="3" maxlength="800">${esc(f.details)}</textarea></label><label><small>What you did about it</small><textarea id="cp_action" rows="2" maxlength="800">${esc(f.action)}</textarea></label><button class="go" ${CP.busy?"disabled":""}>Save complaint</button></form><p><small>Stick to the facts. Only supervisors and managers can read the log.</small></p>`)+
    (CP.msg?`<p class="w" role="status">${CP.msg}</p>`:"")+
    (boss?card("Open",open.length?"":`<small>${CP.rows?"No open complaints.":"Loading…"}</small>`)+open.map(complaintItem).join("")+(done.length?card("Resolved","")+done.map(complaintItem).join(""):""):"")}
async function sendComplaint(){const f=CP.form;if(CP.busy)return;if(!f.details.trim()){CP.msg="Write what happened first.";return draw()}
  CP.busy=true;let msg="Complaint saved.";
  try{await post("rpc/log_complaint",{p_day:f.day||today(),p_place:f.place,p_details:f.details,p_action:f.action});CP.form={day:"",place:"",details:"",action:""}}catch(e){msg="Not saved. Check the date and your connection."}
  CP.busy=false;document.activeElement?.blur();if(lead())await loadComplaints();CP.msg=msg;SUM.key="";draw()}
async function updateComplaint(id,status){const c=CP.rows.find(x=>x.id==id);if(!c)return;let msg="Saved.";
  try{await post("rpc/update_complaint",{p_id:+id,p_action:CP.act[id]??c.action,p_status:status});delete CP.act[id]}catch(e){msg="Not saved. Check your connection and permission."}
  document.activeElement?.blur();await loadComplaints();CP.msg=msg;SUM.key="";draw()}

// Summary
function period(){const d=SUM.date||today();
  if(SUM.span=="week"){const from=monday(d);return{from,to:addD(from,7),label:`${nice(from)} to ${nice(addD(from,6))}`}}
  const y=+d.slice(0,4),m=+d.slice(5,7),from=d.slice(0,7)+"-01";
  return{from,to:iso(new Date(y,m,1)),label:pd(from).toLocaleDateString("en-GB",{month:"long",year:"numeric"})}}
const pages1000=async path=>{let all=[];for(let at=0;;at+=1000){const part=await rows(`${path}&limit=1000&offset=${at}`);all=all.concat(part);if(part.length<1000)return all}};
async function loadSummary(){const p=period(),key=p.from+p.to;SUM.key=key;SUM.at=Date.now();
  try{const[books,ticks,complaints]=await Promise.all([
      pages1000(`records?select=id,data&kind=eq.book&data->>d=gte.${p.from}&data->>d=lt.${p.to}&order=id.asc`),
      pages1000(`records?select=kind,id,data&kind=in.(tick,verify)&id=gte.${p.from}&id=lt.${p.to}&order=kind.asc,id.asc`),
      pages1000(`complaints?select=*&day=gte.${p.from}&day=lt.${p.to}&order=day.asc,id.asc`).catch(e=>{if(e.message=="404")return null;throw e})]);
    if(SUM.key!=key)return;SUM.data={key,books:books.map(b=>b.data),ticks,complaints};SUM.msg=""
  }catch(e){if(SUM.key!=key)return;SUM.msg="The summary needs an internet connection."}
  redraw()}
function bookingStats(list){const n=a=>a.reduce((s,b)=>s+(+b.p||0),0),live=list.filter(b=>!b.x);
  const arrived=live.filter(b=>b.a),noshow=live.filter(b=>b.ns&&!b.a),unmarked=live.filter(b=>!b.a&&!b.ns&&b.d<today());
  return{booked:live.length,guests:n(live),arrived:arrived.length,arrivedGuests:n(arrived),noshow:noshow.length,noshowGuests:n(noshow),cancelled:list.length-live.length,unmarked:unmarked.length,coming:live.filter(b=>!b.a&&!b.ns&&b.d>=today()).length}}
// Checklist items due come from the rota: only people on shift, on days the app was used
function taskStats(p,ticks){const done=new Set(ticks.filter(t=>t.kind=="tick"&&t.data.v).map(t=>t.id)),ok=new Set(ticks.filter(t=>t.kind=="verify"&&t.data.v).map(t=>t.id));
  const used=new Set([...done].map(id=>id.slice(0,10))),people={};let noRota=0,counted=0;
  for(let day=p.from;day<p.to&&day<=today();day=addD(day,1)){const list=rosterFor(day),w=weekday(day);
    if(list.every(s=>s[2][w]=="N")){noRota++;continue}
    if(!used.has(day))continue;counted++;
    for(const[name,r,shifts]of list){if(!"AMP".includes(shifts[w])||!TABS[r].includes("Checklist"))continue;
      const t=people[name]||(people[name]={name,role:r,done:0,due:0,shifts:0,verified:0});
      for(const ph of["Opening","During shift","Closing"])(D[r]?.[ph]||[]).forEach((_,i)=>{t.due++;if(done.has([day,name,ph,i].join("|")))t.done++});
      t.shifts++;if(ok.has(day+"|"+name))t.verified++}}
  return{people:Object.values(people).filter(t=>t.due).sort((a,b)=>a.role.localeCompare(b.role)||a.name.localeCompare(b.name)),noRota,counted}}
const pct=(a,b)=>b?Math.round(a/b*100):0;
const line=(label,value)=>`<div class="row"><span>${label}</span><b>${value}</b></div>`;
const wanted=t=>!SUM.filter||t.role==SUM.filter||t.name==SUM.filter;
function summaryView(){const p=period(),key=p.from+p.to;
  if(SUM.key!=key||stale(SUM))loadSummary();
  const d=SUM.data?.key==key?SUM.data:null;
  let h=`<div class="roles noprint">${[["week","Week"],["month","Month"]].map(([k,l])=>`<button data-span="${k}" class="${SUM.span==k?"on":""}">${l}</button>`).join("")}</div>`+
    card("Summary · "+p.label,`<label class="noprint"><small>Pick any date in the ${SUM.span}</small><input type="date" id="sum_date" value="${SUM.date||today()}"></label>${SUM.msg?`<p class="w" role="status">${SUM.msg}</p>`:""}${d?`<p class="noprint"><button class="go" data-sumcsv="1">Download spreadsheet</button> <button data-print="1">Print or save PDF</button></p>`:SUM.msg?"":"<small>Loading…</small>"}`);
  if(!d)return h;
  const b=bookingStats(d.books),t=taskStats(p,d.ticks),shown=t.people.filter(wanted),sum=k=>shown.reduce((s,x)=>s+x[k],0),c=d.complaints;
  h+=card("Reservations and guests",line("Reservations",b.booked)+line("Guests booked",b.guests)+line("Arrived",`${b.arrived} · ${b.arrivedGuests} guests`)+line("No-shows",`${b.noshow} · ${b.noshowGuests} guests`)+line("Cancelled",b.cancelled)+(b.coming?line("Still to come",b.coming):"")+(b.unmarked?`<p class="w">${b.unmarked} past ${b.unmarked==1?"reservation is":"reservations are"} not marked as arrived or no-show.</p>`:""));
  h+=card("Complaints",c?line("Logged",c.length)+line("Resolved",c.filter(x=>x.status=="resolved").length)+line("Still open",c.filter(x=>x.status=="open").length)+c.map(x=>`<div class="row"><span>${nice(x.day)}${x.place?" · "+esc(x.place):""}<br><small>${esc(x.details)}</small></span><small>${x.status=="open"?"Open":"Resolved"}</small></div>`).join("")+'<p class="noprint"><button data-tab="Complaints">Open complaints</button></p>':'<small class="w">Run the complaints SQL file in Supabase first.</small>');
  const roles=[...new Set(t.people.map(x=>x.role))];
  h+=card("Task completion",`<label class="noprint"><small>Show</small><select id="sum_filter"><option value="">Everyone</option><optgroup label="Role">${roles.map(r=>`<option ${SUM.filter==r?"selected":""}>${r}</option>`).join("")}</optgroup><optgroup label="Person">${t.people.map(x=>`<option ${SUM.filter==x.name?"selected":""}>${esc(x.name)}</option>`).join("")}</optgroup></select></label>`+(shown.length?line("Overall",`${pct(sum("done"),sum("due"))}% · ${sum("done")} of ${sum("due")}`)+shown.map(x=>`<div class="row"><span>${esc(x.name)}<br><small>${x.role} · ${x.done} of ${x.due} · ${x.verified} of ${x.shifts} shifts verified</small></span><b>${pct(x.done,x.due)}%</b></div>`).join(""):"<small>No checklist activity in this period.</small>")+`<p><small>${t.counted} ${t.counted==1?"day":"days"} counted. Days with no ticks at all are left out.${t.noRota?` The rota was not available for ${t.noRota} ${t.noRota==1?"day":"days"}.`:""}</small></p>`);
  return h}
function summaryCsv(){const d=SUM.data,p=period();if(!d||d.key!=p.from+p.to)return;
  const b=bookingStats(d.books),t=taskStats(p,d.ticks);
  const out=[["Maison summary",p.label],[],["Reservations",b.booked],["Guests booked",b.guests],["Arrived reservations",b.arrived],["Arrived guests",b.arrivedGuests],["No-shows",b.noshow],["No-show guests",b.noshowGuests],["Cancelled",b.cancelled],["Not marked",b.unmarked],
    [],["Date","Time","Guest","Party","Table","Outcome"],...d.books.slice().sort((a,c)=>(a.d+a.t).localeCompare(c.d+c.t)).map(x=>[x.d,x.t,x.n,x.p||"",x.tb||"",x.x?"Cancelled":x.a?"Arrived":x.ns?"No-show":x.d<today()?"Not marked":"Expected"]),
    [],["Name","Role","Tasks done","Tasks due","Percent","Shifts verified","Shifts"],...t.people.filter(wanted).map(x=>[x.name,x.role,x.done,x.due,pct(x.done,x.due),x.verified,x.shifts]),
    [],["Date","Table or guest","Complaint","Action taken","Status","Logged by"],...(d.complaints||[]).map(x=>[x.day,x.place,x.details,x.action,x.status,who(x.logged_by)])];
  saveCsv(`summary-${SUM.span}-${p.from}.csv`,out)}
function saveCsv(file,list){const csv=list.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""').replace(/^[=+\-@]/,"'$&")}"`).join(",")).join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"}));a.download=file;document.body.append(a);a.click();a.remove()}
function reportsView(){if(!lead())return repView();
  if(!CLOCK)return summaryView();
  return `<div class="roles noprint">${[["summary","Summary"],["attendance","Attendance"]].map(([k,l])=>`<button data-rv="${k}" class="${REPVIEW==k?"on":""}">${l}</button>`).join("")}</div>`+(REPVIEW=="summary"?summaryView():repView())}

// Keep half-typed text when the screen refreshes
const keepSummary=e=>{const[p,k]=e.target.id.split("_");
  if(p=="cp"&&k in CP.form)CP.form[k]=e.target.value;
  else if(p=="ca")CP.act[k]=e.target.value;
  else if(p=="sum"&&e.type=="change"){SUM[k]=e.target.value;e.target.blur();draw()}};
document.addEventListener("input",keepSummary);document.addEventListener("change",keepSummary);
