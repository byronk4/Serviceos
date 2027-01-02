// My Shift: briefing stories, the next thing to do and the quick button. Uses data the app already has.
const msPhases=c=>({A:["Opening","During shift"],M:["During shift"],P:["During shift","Closing"]})[c]||[];
const msMine=()=>SESSION&&me()&&S.who==SESSION.name&&S.date==today();
function msTasks(){const p=me(),out=[];for(const ph of msPhases(p[2][S.day]))(D[p[1]]?.[ph]||[]).forEach((text,i)=>out.push({ph,text,done:!!S.done[key(p[0],ph,i)]}));return out}
function msStories(){const day=today(),mine=me(),out=[];
  const on=STAFF.filter(working);
  out.push({id:"team",e:"👥",label:"Team",h:`${on.length} on today`,lines:on.map(s=>`${esc(s[0])} · ${s[1]} · ${SH[s[2][S.day]][0]}`),go:"Rota"});
  if(pages(mine[1]).includes("Bookings")){const l=S.book.filter(b=>b.d==day&&!b.x&&!b.ns),n=l.reduce((s,b)=>s+(b.p||0),0);
    out.push({id:"book",e:"🍽️",label:"Bookings",h:l.length?`${l.length} booking${l.length>1?"s":""}${n?`, ${n} guests`:""}`:"No bookings yet",lines:l.map(b=>`${esc(b.t)} · ${esc(b.n)}${b.p?` · ${b.p} guests`:""}${b.tb?` · ${esc(b.tb)}`:""}${b.r?`<br><small>${esc(b.r)}</small>`:""}`),go:"Bookings"})}
  out.push({id:"out",e:"🚫",label:"Sold out",h:S.out.length?`${S.out.length} item${S.out.length>1?"s are":" is"} off`:"Everything is available",lines:S.out.map(esc),foot:S.out.length?"Offer the guest an alternative.":""});
  const news=S.notes.filter(n=>!n.del&&!n.read[SESSION.name]);
  out.push({id:"news",e:"📣",label:"News",h:news.length?`${news.length} new announcement${news.length>1?"s":""}`:"You're up to date",lines:news.map(n=>esc(n.x)),go:"Notices"});
  let pool=(X.M||[]).filter(m=>m.a&&(mine[1]!="Barista"||m.s=="Drinks"));if(!pool.length)pool=(X.M||[]).filter(m=>m.a);
  if(pool.length){const m=pool[Math.round((pd(day)-pd("2026-01-01"))/864e5)%pool.length];
    out.push({id:"learn",e:"⭐",label:"Learn",h:m.n,img:m.i,lines:[m.d||"",`<b>Allergens:</b> ${m.a}`,WARN[m.n]||""].filter(Boolean),go:"Menu"})}
  return out}
const msSeen=()=>{try{const s=JSON.parse(localStorage.serviceos_stories);return s.k==today()+SESSION.name?s.ids:[]}catch(e){return[]}};
const msSee=id=>{try{localStorage.serviceos_stories=JSON.stringify({k:today()+SESSION.name,ids:[...new Set([...msSeen(),id])]})}catch(e){}};
function storiesRow(){if(!msMine())return"";const seen=msSeen();
  return `<div class="stories">${msStories().map((s,i)=>`<button data-story="${i}" class="${seen.includes(s.id)?"seen":""}"><i>${s.e}</i>${s.label}</button>`).join("")}</div>`}
function nextUp(){if(!msMine())return"";if(stale(PL))loadPlay();
  const tasks=working(me())?msTasks():[],left=tasks.filter(t=>!t.done),five=!!doneToday("trio"),loaded=!!PL.rows;
  const got=tasks.length-left.length+(five?1:0),of=tasks.length+1;
  const [kind,head,title,sub]=left.length?["task","Next up",left[0].text,`${left.length} task${left.length>1?"s":""} left · ${left[0].ph}`]:
    !loaded?["wait","Next up","Checking your Daily five…",""]:!five?["five","Next up","Play your Daily five","About 2 minutes"]:
    tasks.length?["party","All done","Shift complete 🎉","Tap to celebrate"]:["party","All done","Daily five played ✓","Tap to see your streak"];
  return `<button class="nextup" data-ms="${kind}"><small>${head}</small><b>${title}</b><small>${sub}</small><span class="bar"><i style="width:${got/of*100}%"></i></span></button>`}

// Overlays live outside the page so background updates do not close them
function msClose(){document.getElementById("msover")?.remove();document.body.classList.remove("msopen")}
function msOver(cls,html){msClose();const o=document.createElement("div");o.id="msover";o.className=cls;o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.innerHTML=html;document.body.append(o);document.body.classList.add("msopen")}
let MSI=0;
function msStory(i){const all=msStories();if(i>=all.length){msClose();draw();return}MSI=Math.max(0,i);const s=all[MSI];msSee(s.id);
  msOver("story",`<div class="segs">${all.map((x,k)=>`<i class="${k<=MSI?"f":""}"></i>`).join("")}</div><button class="sx" data-ms="close">Close ✕</button><div class="stext"><div><div class="e">${s.e}</div><h3>${s.h}</h3>${s.img?`<img src="${s.img}" alt="">`:""}${s.lines.map(l=>`<p>${l}</p>`).join("")}${s.foot?`<p>${s.foot}</p>`:""}${s.go&&pages(me()[1]).includes(s.go)?`<button data-ms="go" data-to="${s.go}">Open ${(LABEL[s.go]||s.go).toLowerCase()}</button>`:""}</div></div><div class="nb"><button data-ms="prev">Back</button><button data-ms="next">${MSI==all.length-1?"I'm ready":"Next"}</button></div>`)}
function msActions(){const r=me()[1],has=t=>pages(r).includes(t),a=[];
  if(has("Bookings")&&(boss()||r=="Hostess"))a.push(["booking","📅 Add booking"]);
  if(boss())a.push(["notices","📣 Announce or sold out"]);
  if(has("Complaints"))a.push(["complaint","📝 Log complaint"]);
  if(has("Checklist"))a.push(["handover","🤝 Handover note"]);
  if(has("Recipes"))a.push(["recipes","📖 Recipes"]);
  a.push(["five","⚡ Daily five"]);return a}
function msFind(text){const v=fold(text.trim());if(v.length<2)return"";
  const menu=(X.M||[]).filter(m=>fold(m.n+" "+m.d+" "+m.a).includes(v)),rec=(X.R||[]).filter(x=>fold(x[0]+" "+x[1].join(" ")).includes(v));
  const out=menu.slice(0,8).map(m=>`<details><summary><b>${m.n}</b> <small>${m.p||""}</small></summary><p>${m.d||""}</p><p class="w">${m.a?"Allergens: "+m.a:"Allergens not in the training guide. Ask the kitchen or bar."}</p>${WARN[m.n]?`<p class="w">${WARN[m.n]}</p>`:""}</details>`)
    .concat(rec.slice(0,6).map(x=>`<details><summary><b>${x[0]}</b> <small>Recipe</small></summary>${WARN[x[0]]?`<p class="w">${WARN[x[0]]}</p>`:""}<ul>${x[1].map(l=>`<li>${l}</li>`).join("")}</ul></details>`));
  const more=menu.length-8+rec.length-6;
  return (out.join("")||"<p><small>Nothing found.</small></p>")+(menu.length>8||rec.length>6?`<p><small>More results: type a little more.</small></p>`:"")+`<p><small>Search only covers allergens written in the guide. Confirm any allergy with the kitchen.</small></p>`}
function msSheet(){msOver("sheet",`<div class="panel"><input type="search" id="msq" placeholder="Search dish, allergen or recipe" aria-label="Search dish, allergen or recipe"><div id="msfound"></div><div class="acts">${msActions().map(([k,l])=>`<button data-ms="${k}">${l}</button>`).join("")}</div><button class="shut" data-ms="close">Close</button></div>`)}
function msParty(){const s=PL.rows?streak(staffEmail(SESSION.name)):0;
  msOver("party",`<div><div class="e">🏆</div><h2>Well done, ${esc(SESSION.name)}</h2><p><b>🔥 ${s}-day streak</b></p><button class="go" data-ms="close">Done</button></div>`);burst()}
const msGo=(tab,then)=>{msClose();quiz=null;S.tab=tab;open=false;then?.();draw();scrollTo(0,0)};
function msChrome(){let f=document.getElementById("fab");
  if(!SESSION||!me()){f?.remove();msClose();return}
  if(!f){f=document.createElement("button");f.id="fab";f.dataset.ms="sheet";f.setAttribute("aria-label","Quick actions and search");f.textContent="＋";document.body.append(f)}}
document.addEventListener("click",e=>{if(e.target.id=="msover"&&e.target.className=="sheet"){msClose();return}
  const b=e.target.closest("[data-story],[data-ms]");if(!b||!SESSION||!me())return;
  if(b.dataset.story!==undefined)return msStory(+b.dataset.story);
  const k=b.dataset.ms;
  if(k=="sheet")msSheet();else if(k=="close"){msClose();draw()}else if(k=="next")msStory(MSI+1);else if(k=="prev")msStory(MSI-1);else if(k=="go")msGo(b.dataset.to);
  else if(k=="task"){const t=msTasks().find(t=>!t.done);msGo("Checklist",()=>{if(t)S.phase=t.ph})}
  else if(k=="five")msGo("Challenge",()=>{PL.game="trio";PL.msg=""});
  else if(k=="party")msParty();
  else if(k=="booking")msGo("Bookings",()=>{BOOK.form=true;BOOK.plan=false;F.tb=F.date=""});
  else if(k=="notices")msGo("Notices");else if(k=="complaint")msGo("Complaints");else if(k=="handover")msGo("Checklist");else if(k=="recipes")msGo("Recipes")});
document.addEventListener("input",e=>{if(e.target.id=="msq")document.getElementById("msfound").innerHTML=msFind(e.target.value)});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&document.getElementById("msover")){msClose();draw()}});
