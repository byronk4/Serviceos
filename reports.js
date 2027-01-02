// Monthly attendance report for supervisors and managers
let REP={month:"",rows:null,msg:""};
const thisMonth=()=>iso(new Date()).slice(0,7);
async function loadRep(month){REP={month,rows:null,msg:"Loading…"};
  const next=iso(new Date(+month.slice(0,4),+month.slice(5),1));
  try{let rows=[];for(let at=0;;at+=1000){const r=await rest(`attendance?select=*&day=gte.${month}-01&day=lt.${next}&order=day.asc,email.asc&limit=1000&offset=${at}`);
      if(!r.ok)throw new Error(r.status);const part=await r.json();rows=rows.concat(part);if(part.length<1000)break}
    if(REP.month==month)REP={month,rows,msg:""}
  }catch(e){if(REP.month==month)REP={month,rows:null,msg:e.message=="404"?"Attendance is not set up yet.":"The report needs an internet connection."}}
  draw()}
const shiftOn=(name,day)=>rosterFor(day).find(s=>s[0]==name)?.[2][weekday(day)]||"N";
function totals(){return STAFF.map(([name])=>{const mine=REP.rows.filter(x=>x.email==staffEmail(name)),t={name,days:mine.length,late:0,lateMin:0,mins:0,noOut:0};
  for(const x of mine){const n=lateBy(x.clock_in,shiftOn(name,x.day));if(n){t.late++;t.lateMin+=n}
    if(x.clock_out)t.mins+=Math.round((new Date(x.clock_out)-new Date(x.clock_in))/60000);else if(x.day<iso(new Date()))t.noOut++}
  return t}).filter(t=>t.days)}
const hours=m=>`${Math.floor(m/60)} h ${m%60} min`;
function repView(){if(!lead())return card("Reports","<small>For supervisors and managers.</small>");
  if(!REP.month)loadRep(thisMonth());
  const list=REP.rows?totals():[];
  return card("Attendance report",`<label><small>Month</small><input type="month" id="repmonth" value="${REP.month}" max="${thisMonth()}"></label>${REP.msg?`<p>${REP.msg}</p>`:list.length?`<p><button class="go" data-csv="1">Download spreadsheet</button> <button data-reload="1">Refresh</button></p>`:`<p><small>No attendance recorded this month.</small></p><button data-reload="1">Refresh</button>`}`)+
    list.map(t=>card(t.name,`<small>${t.days} ${t.days==1?"day":"days"} · ${hours(t.mins)} worked<br>Late ${t.late} ${t.late==1?"time":"times"}${t.late?` (${hours(t.lateMin)} in total)`:""}${t.noOut?`<br><span class="w">${t.noOut} missing clock-outs</span>`:""}</small>`)).join("")}
function downloadCsv(){const rows=[["Date","Name","Shift","Clock in","Clock out","Minutes late","Corrected by"]];
  for(const x of REP.rows){const name=STAFF.find(s=>staffEmail(s[0])==x.email)?.[0]||x.email.split("@")[0],c=shiftOn(name,x.day);
    rows.push([x.day,name,SH[c][0],clockTime(x.clock_in),x.clock_out?clockTime(x.clock_out):"",lateBy(x.clock_in,c),x.corrected_by?.split("@")[0]||""])}
  const csv=rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""').replace(/^[=+\-@]/,"'$&")}"`).join(",")).join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`attendance-${REP.month}.csv`;document.body.append(a);a.click();a.remove()}
document.addEventListener("change",e=>{if(e.target.id=="repmonth")loadRep(e.target.value||thisMonth())});
