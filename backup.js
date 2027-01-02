// Download a copy of everything stored in Supabase (supervisors and managers)
let backupMsg="";
const backupCard=()=>lead()?card("Backup",`<p><small>Saves your menu, recipes, checklists, bookings, notices, attendance, leave, training, events, complaints and staff records (managers only) into one file. It contains staff details, so keep it private and never upload it to GitHub.</small></p>${backupMsg?`<p role="status">${backupMsg}</p>`:""}<button class="go" data-backup="1">Download backup</button>`):"";
async function everything(table,order){let all=[];
  for(let at=0;;at+=1000){const r=await rest(`${table}?select=*&order=${order}&limit=1000&offset=${at}`);
    if(!r.ok)throw new Error(table);const part=await r.json();all=all.concat(part);if(part.length<1000)return all}}
async function downloadBackup(){backupMsg="Preparing…";draw();
  try{const out={made:new Date().toISOString()};
    for(const[t,o]of[["content","key"],["records","kind,id"],["attendance","day,email"],["leave_requests","id"],["training_log","email,item"],["staff_notes","id"],["events","id"],["event_contacts","event_id"],["complaints","id"],["challenge_scores","day,email,kind"]])out[t]=await everything(t,o);
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:"application/json"}));
    a.download=`serviceos-backup-${iso(new Date())}.json`;document.body.append(a);a.click();a.remove();backupMsg="Backup downloaded. Check the Files app."
  }catch(e){backupMsg="Backup failed on "+(e.message||"connection")+". Try again."}
  draw()}
