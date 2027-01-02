// Clock in and out. The server records the time.
let ATT={day:"",leave:[],rows:[],at:0,msg:"",busy:false};
const START={A:420,M:720,P:840}; // 7:00, 12:00, 2:00pm
const GRACE=10; // minutes allowed before someone counts as late
const clockTime=t=>new Date(t).toLocaleTimeString("en-GB",{timeZone:"Africa/Nairobi",hour:"2-digit",minute:"2-digit"});
const lateBy=(t,shift)=>{if(!(shift in START))return 0;const[h,m]=clockTime(t).split(":");const n=+h*60+ +m-START[shift];return n>GRACE?n:0};
const lateText=(row,shift)=>{const n=lateBy(row.clock_in,shift);return n?` · <span class="w">${n>=60?Math.floor(n/60)+" h "+n%60:n} min late</span>`:""};
async function loadAtt(day){ATT.at=Date.now();
  try{const r=await rest("attendance?select=*&day=eq."+day);
    if(!r.ok)throw new Error(r.status);const rows=await r.json();let leave=[];
    // Approved leave for this date (skipped if leave is not set up)
    try{const l=await rest(`leave_requests?select=email&status=eq.approved&from_day=lte.${day}&to_day=gte.${day}`);if(l.ok)leave=(await l.json()).map(x=>x.email)}catch(e){}
    ATT={...ATT,day,rows,leave,msg:""}
  }catch(e){ATT={...ATT,day,rows:[],leave:[],msg:e.message=="404"?"Attendance is not set up yet.":"Attendance needs an internet connection."}}
  draw()}
// Refresh when the date changes or the list is 20 seconds old
function freshAtt(){if(EDIT&&EDIT.day==S.date)return;EDIT=null;if(ATT.day!=S.date){ATT.day=S.date;ATT.rows=[];ATT.msg="Loading…";loadAtt(S.date)}else if(Date.now()-ATT.at>20000)loadAtt(S.date)}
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
const away=({s,c})=>c=="V"||ATT.leave.includes(staffEmail(s[0]));
function attView(){if(!lead())return card("Attendance","<small>For supervisors and managers.</small>");freshAtt();
  const past=S.date<iso(new Date()),list=STAFF.map(s=>({s,c:s[2][S.day],row:ATT.rows.find(x=>x.email==staffEmail(s[0]))})).filter(x=>x.row||"AMPV".includes(x.c)||ATT.leave.includes(staffEmail(x.s[0])));
  return card("Attendance · "+nice(S.date),(ATT.msg?`<p class="w">${ATT.msg}</p>`:`<small>${list.filter(x=>x.row).length} of ${list.filter(x=>x.row||!away(x)).length} clocked in</small>`)+
    list.map(({s,c,row})=>`<div class="row"><span>${s[0]} <span class="pill">${SH[c][0]}</span></span><small>${row?`In ${clockTime(row.clock_in)}${row.clock_out?" · Out "+clockTime(row.clock_out):""}${lateText(row,c)}`:ATT.msg?"":away({s,c})?"On leave":past?"No record":"Not in yet"}${row?.corrected_by?" · corrected":""}</small>${canFix(s[0])&&S.date<=iso(new Date())?`<button data-fix="${s[0]}">Edit</button>`:""}</div>${EDIT?.name==s[0]?fixForm():""}`).join(""))}
// Corrections
let EDIT=null;
const canFix=name=>lead()&&(me()[1]=="Manager"||name!=SESSION.name);
function editRow(name){if(EDIT?.name==name){EDIT=null;return draw()}const row=ATT.rows.find(x=>x.email==staffEmail(name));
  EDIT={name,day:S.date,in:row?clockTime(row.clock_in):"",out:row?.clock_out?clockTime(row.clock_out):"",msg:""};draw()}
const fixForm=()=>`<form data-fixform="1"><label><small>Clocked in</small><input type="time" id="fix_in" value="${EDIT.in}" required></label><label><small>Clocked out (leave empty if still working)</small><input type="time" id="fix_out" value="${EDIT.out}"></label>${EDIT.msg?`<p class="w" role="alert">${EDIT.msg}</p>`:""}<button class="go">Save</button></form>`;
document.addEventListener("input",e=>{if(EDIT&&e.target.id=="fix_in")EDIT.in=e.target.value;if(EDIT&&e.target.id=="fix_out")EDIT.out=e.target.value});
async function saveFix(){const E=EDIT;if(!E.in||(E.out&&E.out<=E.in)){E.msg="Clock out must be after clock in.";return draw()}
  try{const r=await rest("rpc/fix_attendance",{method:"POST",body:JSON.stringify({p_day:E.day,p_email:staffEmail(E.name),p_in:E.in,p_out:E.out||null})});
    if(!r.ok)throw new Error(r.status)}catch(e){E.msg=e.message=="404"?"Run the corrections file in Supabase first.":"Not saved. Check your connection and permission.";return draw()}
  EDIT=null;await loadAtt(S.date)}
