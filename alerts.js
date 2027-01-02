// Alerts on the home page. Shown only when you are viewing yourself.
const seenLeave=()=>{try{return JSON.parse(localStorage.serviceos_seen_leave)||[]}catch(e){return[]}};
const decidedMine=()=>(LV.rows||[]).filter(q=>q.email==staffEmail(SESSION.name)&&(q.status=="approved"||q.status=="declined"));
// Opening the Leave page counts as having seen the decisions
function markLeaveSeen(){if(!LV.rows)return;try{localStorage.serviceos_seen_leave=JSON.stringify([...new Set([...seenLeave(),...decidedMine().map(q=>q.id)])])}catch(e){}}
function alertsCard(){if(!SESSION||S.who!=SESSION.name)return"";if(Date.now()-LV.at>30000)loadLeave();
  const out=[],add=(tab,text)=>out.push(`<div class="row"><span>${text}</span><button data-tab="${tab}">Open</button></div>`);
  const unread=S.notes.filter(n=>!n.del&&!n.read[SESSION.name]).length;
  if(unread)add("Notices",`${unread} announcement${unread>1?"s":""} to read`);
  const seen=seenLeave();decidedMine().filter(q=>!seen.includes(q.id)).forEach(q=>add("Leave",`Your leave for ${span(q)} was ${q.status}`));
  const waiting=lead()?(LV.rows||[]).filter(q=>q.status=="pending"&&(me()[1]=="Manager"||q.email!=staffEmail(SESSION.name))).length:0;
  if(waiting)add("Leave",`${waiting} leave request${waiting>1?"s":""} waiting for you`);
  return out.length?card("Alerts",out.join("")):""}
