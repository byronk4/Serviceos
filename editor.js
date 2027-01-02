// Supervisors and managers edit checklists, menu items and recipes. Saved to Supabase.
const newEditor=()=>({what:"check",role:"Service",phase:"Opening",item:"",draft:null,msg:"",busy:false});
let ED=newEditor();
const tidy=s=>String(s||"").replace(/[<>]/g,"").trim();
const lines=s=>String(s||"").split("\n").map(tidy).filter(Boolean);
function startDraft(){const m=X.M.find(x=>x.n==ED.item),r=X.R.find(x=>x[0]==ED.item);
  ED.draft=ED.what=="check"?{text:(D[ED.role]?.[ED.phase]||[]).join("\n")}
    :ED.what=="menu"?{n:m?.n||"",s:m?.s||X.M[0].s,p:m?.p||"",d:m?.d||"",a:m?.a||"",t:m?.t||"",i:m?.i||""}
    :{n:r?.[0]||"",text:(r?.[1]||[]).join("\n")}}
function editorView(){if(!lead())return card("Settings","<small>For supervisors and managers.</small>");
  if(!hasContent())return card("Edit content","<small>Content has not loaded. Check your connection and reopen ServiceOS.</small>");
  if(!ED.draft)startDraft();const d=ED.draft,off=ED.busy?"disabled":"";
  const pick=(id,label,opts,val)=>`<label class="f-${id}"><small>${label}</small><select id="${id}">${opts.map(([v,t])=>`<option value="${esc(v)}" ${v==val?"selected":""}>${esc(t)}</option>`).join("")}</select></label>`;
  const box=(id,label,val,extra="")=>`<label class="f-${id}"><small>${label}</small><input type="text" id="${id}" value="${esc(val)}" ${extra}></label>`;
  const area=(id,label,val,rows)=>`<label class="f-${id}"><small>${label}</small><textarea id="${id}" rows="${rows}">${esc(val)}</textarea></label>`;
  let body=pick("ed_what","What do you want to edit?",[["check","Checklist"],["menu","Menu item"],["recipe","Drink recipe"]],ED.what);
  if(ED.what=="check")body+=pick("ed_role","Role",Object.keys(D).map(x=>[x,x]),ED.role)+pick("ed_phase","Part of the shift",Object.keys(D[ED.role]||{}).map(x=>[x,x]),ED.phase)+area("ed_text","One task per line",d.text,8);
  if(ED.what=="menu")body+=pick("ed_item","Item",[["","➕ New item"],...X.M.map(m=>[m.n,m.n])],ED.item)+box("ed_n","Name",d.n,ED.item?"readonly":"")+pick("ed_s","Section",[...new Set(X.M.map(m=>m.s))].map(x=>[x,x]),d.s)+box("ed_p","Price",d.p)+area("ed_d","Description",d.d,2)+box("ed_a","Allergens (separate with commas)",d.a)+box("ed_t","Label, such as Vegetarian",d.t)+`<div class="photo">${d.i?`<img src="${esc(d.i)}" alt="Current photo">`:""}<label><small>${d.i?"Replace photo":"Add a photo"}</small><input type="file" id="ed_photo" accept="image/*"></label>${d.i?`<button data-edphoto="1" ${off}>Remove photo</button>`:""}</div>`;
  if(ED.what=="recipe")body+=pick("ed_item","Recipe",[["","➕ New recipe"],...X.R.map(r=>[r[0],r[0]])],ED.item)+box("ed_n","Name",d.n,ED.item?"readonly":"")+area("ed_text","One step or ingredient per line",d.text,8);
  body+=`${ED.msg?`<p role="status">${esc(ED.msg)}</p>`:""}<button class="go" data-edsave="1" ${off}>Save</button>`;
  if(ED.what!="check"&&ED.item)body+=` <button data-edremove="1" ${off}>Remove</button>`;
  return card("Edit content",`<div class="ed ed-${ED.what}">${body.replace(/<button class="go" data-edsave[\s\S]*$/,"")}</div>`+body.match(/<button class="go" data-edsave[\s\S]*$/)[0])}
// Change the latest copy on the server, so someone else's edit is not undone
async function saveContent(remove){if(ED.busy)return;const d=ED.draft,what=ED.what;
  const stop=m=>{ED.msg=m;ED.busy=false;document.activeElement?.blur();draw()};
  if(what!="check"&&!remove){if(!tidy(d.n))return stop("Give it a name.");
    if(!ED.item&&(what=="menu"?X.M.some(m=>m.n.toLowerCase()==tidy(d.n).toLowerCase()):X.R.some(r=>r[0].toLowerCase()==tidy(d.n).toLowerCase())))return stop("That name already exists. Choose it from the list to edit it.")}
  if(what=="check"&&!lines(d.text).length)return stop("Add at least one task.");
  if(what=="recipe"&&!remove&&!lines(d.text).length)return stop("Add at least one line.");
  if(remove&&!confirm(`Remove ${ED.item}? This cannot be undone.`))return;
  ED.busy=true;stop("Saving…");ED.busy=true;const key=what=="check"?"D":"X";
  try{const got=await rest("content?select=data&key=eq."+key);if(!got.ok)throw new Error(got.status);
    const data=(await got.json())[0]?.data;if(!data)throw new Error("empty");
    if(what=="check")data[ED.role][ED.phase]=lines(d.text);
    else{const list=what=="menu"?data.M:data.R,i=list.findIndex(x=>(what=="menu"?x.n:x[0])==ED.item);
      if(remove){if(i>=0)list.splice(i,1)}
      else{const item=what=="menu"?{...list[i],i:d.i,n:tidy(d.n),s:d.s,p:tidy(d.p),d:tidy(d.d),a:tidy(d.a),t:tidy(d.t)}:[tidy(d.n),lines(d.text)];
        i<0?list.push(item):list[i]=item}}
    const version=new Date().toISOString();
    const r=await rest("content?on_conflict=restaurant,key",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify([{restaurant:"maison",key,data,version}])});
    if(!r.ok)throw new Error(r.status);
    fillContent({[key]:data});localStorage.removeItem("serviceos_content");
    if(what!="check"){ED.item=remove?"":tidy(d.n);ED.draft=null}
    loadContent();stop(remove?"Removed.":"Saved. Others see it when they reopen the app.")
  }catch(e){stop(e.message=="403"||e.message=="401"?"Not allowed for your account.":"Not saved. Check your connection and try again.")}}
document.addEventListener("input",e=>{if(ED.draft&&/^ed_(n|s|p|d|a|t|text)$/.test(e.target.id))ED.draft[e.target.id.slice(3)]=e.target.value});
document.addEventListener("change",e=>{const k={ed_what:"what",ed_role:"role",ed_phase:"phase",ed_item:"item"}[e.target.id];if(!k)return;
  ED[k]=e.target.value;if(k=="what")ED.item="";ED.draft=null;ED.msg="";e.target.blur();draw()});
// Photos are shrunk on the phone before saving
async function setPhoto(file){const draft=ED.draft,done=m=>{ED.msg=m;draw()};
  try{const url=URL.createObjectURL(file),img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});
    const k=Math.min(1,700/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
    if(ED.draft!=draft)return;draft.i=c.toDataURL("image/jpeg",.75);done("Photo ready. Tap Save to keep it.")
  }catch(e){done("That photo could not be read. Try another one.")}}
document.addEventListener("change",e=>{if(e.target.id=="ed_photo"&&e.target.files[0]){const file=e.target.files[0];e.target.blur();setPhoto(file)}});
