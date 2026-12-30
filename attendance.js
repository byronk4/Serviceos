// Clock in and out. The server records the time.
let ATT={day:"",rows:[],at:0,msg:"",busy:false};
const START={A:420,M:720,P:840}; // 7:00, 12:00, 2:00pm
const clockTime=t=>new Date(t).toLocaleTimeString("en-GB",{timeZone:"Africa/Nairobi",hour:"2-digit",minute:"2-digit"});
const lateBy=(t,shift)=>{if(!(shift in START))return 0;const[h,m]=clockTime(t).split(":");return Math.max(0,+h*60+ +m-START[shift])};
const lateText=(row,shift)=>{const n=lateBy(row.clock_in,shift);return n?` · <span class="w">${n>=60?Math.floor(n/60)+" h "+n%60:n} min late</span>`:""};
async function loadAtt(day){ATT.at=Date.now();
  try{const r=await rest("attendance?select=email,clock_in,clock_out&day=eq."+day);
    if(!r.ok)throw new Error(r.status);ATT={...ATT,day,rows:await r.json(),msg:""}
  }catch(e){ATT={...ATT,day,rows:[],msg:e.message=="404"?"Attendance is not set up yet.":"Attendance needs an internet connection."}}
  draw()}
// Refresh when the date changes or the list is 20 seconds old
function freshAtt(){if(ATT.day!=S.date){ATT.day=S.date;ATT.rows=[];ATT.msg="Loading…";loadAtt(S.date)}else if(Date.now()-ATT.at>20000)loadAtt(S.date)}
async function punch(action){if(ATT.busy)return;ATT.busy=true;draw();let failed="";
  try{const r=await rest("rpc/clock",{method:"POST",body:JSON.stringify({action})});if(!r.ok)throw 0}catch(e){failed="Not recorded. Check your connection and try again."}
  ATT.busy=false;await loadAtt(S.date);if(failed){ATT.msg=failed;draw()}}
// Own card on the Today page
function clockCard(shift){if(!SESSION||S.who!=SESSION.name||S.date!=iso(new Date()))return"";freshAtt();
  const row=ATT.rows.find(x=>x.email==staffEmail(SESSION.name)),off=ATT.busy?"disabled":"";
  const body=!row?`<button class="go" data-clock="in" ${off}>Clock in</button>`
    :row.clock_out?`<b>In ${clockTime(row.clock_in)} · Out ${clockTime(row.clock_out)}</b>${lateText(row,shift)}`
    :`<p><b>Clocked in ${clockTime(row.clock_in)}</b>${lateText(row,shift)}</p><button class="go" data-clock="out" ${off}>Clock out</button>`;
  return card("Attendance",(ATT.msg?`<p class="w">${ATT.msg}</p>`:"")+body)}
// Whole team, for supervisors and managers
function attView(){if(!lead())return card("Attendance","<small>For supervisors and managers.</small>");freshAtt();
  const past=S.date<iso(new Date()),list=STAFF.map(s=>({s,c:s[2][S.day],row:ATT.rows.find(x=>x.email==staffEmail(s[0]))})).filter(x=>x.row||"AMP".includes(x.c));
  return card("Attendance · "+nice(S.date),(ATT.msg?`<p class="w">${ATT.msg}</p>`:`<small>${list.filter(x=>x.row).length} of ${list.length} clocked in</small>`)+
    list.map(({s,c,row})=>`<div class="row"><span>${s[0]} <span class="pill">${SH[c][0]}</span></span><small>${row?`In ${clockTime(row.clock_in)}${row.clock_out?" · Out "+clockTime(row.clock_out):""}${lateText(row,c)}`:ATT.msg?"":past?"No record":"Not in yet"}</small></div>`).join(""))}
