// Menu, recipes, SOPs and checklists come from Supabase, only for signed-in staff.
let contentMsg="",contentBusy=false;
const BANK=[];
const hasContent=()=>P.length>0&&X.M.length>0&&Object.keys(D).length>0;
function fillContent(c){if(c.P)P.splice(0,P.length,...c.P);if(c.X)Object.assign(X,c.X);if(c.D)Object.assign(D,c.D);if(c.B)BANK.splice(0,BANK.length,...c.B)}
// Saved copy on this phone, so it opens quickly and works offline
function cachedContent(){try{return JSON.parse(localStorage.serviceos_content)}catch(e){}}
async function loadContent(){if(!SESSION||contentBusy)return;contentBusy=true;
  try{const saved=cachedContent();if(saved)fillContent(saved.data);
    const v=await rest("content?select=key,version&order=key");if(!v.ok)throw 0;
    const version=JSON.stringify(await v.json());
    if(version!="[]"&&version!=saved?.version){const r=await rest("content?select=key,data");if(!r.ok)throw 0;
      const data=Object.fromEntries((await r.json()).map(x=>[x.key,x.data]));fillContent(data);
      try{localStorage.serviceos_content=JSON.stringify({version,data})}catch(e){}}
    contentMsg=version=="[]"?"":"Private copy is saved in Supabase."
  }catch(e){}
  contentBusy=false;draw()}
// One-time copy of the content in this site's files into Supabase (manager or supervisor)
async function publishContent(){if(!hasContent()){contentMsg="Nothing to copy: the site files are already empty.";draw();return}
  contentMsg="Copying… keep this page open.";draw();
  try{const version=new Date().toISOString();
    const r=await rest("content?on_conflict=restaurant,key",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify([["P",P],["X",X],["D",D]].map(([key,data])=>({restaurant:"maison",key,data,version})))});
    contentMsg=r.ok?`Done. Copied ${X.M.length} menu items, ${X.R.length} recipes, ${P.length} SOP sections and ${Object.keys(D).length} checklists.`:r.status==404?"Run the content setup file in Supabase first.":"Not allowed. Sign in as a manager or supervisor."
  }catch(e){contentMsg="Could not connect. Try again."}
  draw()}
