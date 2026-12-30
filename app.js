const SH={A:["AM","7:00am–3:00pm"],M:["MID","12:00–8:00pm"],P:["PM","2:00–10:00pm"],O:["OFF","Day off"],N:["—","Not published"],V:["LEAVE","On leave"],H:["PH","Public holiday"]};
const TABS={Manager:["Today","Team","Menu","Rota","Notices","Bookings","Recipes","SOPs"],Supervisor:["Today","Checklist","Menu","Rota","Notices","Team","Bookings","Recipes","SOPs"],Hostess:["Today","Checklist","Bookings","Menu","Rota","Notices","SOPs"],Service:["Today","Checklist","Menu","Rota","Notices","Bookings","SOPs"],Barista:["Today","Checklist","Recipes","Rota","Notices","Menu","SOPs"],Cashier:["Today","Checklist","Menu","Rota","Notices","SOPs"]};
let alertMsg="";
let SEC="Breakfast",Q="",quiz=null;
const SECS=["Breakfast","Bites","Sandwiches","Mains","Sides","Drinks"];
const chips=()=>"";
const fold=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const dish=m=>`<div class="card">${m.i?`<img src="${m.i}" alt="${esc(m.n)}" loading="lazy">`:""}<div class="row" style="border:0;padding:0"><b>${m.n}</b><span>${m.p}</span></div><small>${m.d}</small><br>${m.a?`<span class="w">Allergens: ${m.a}</span>`:`<span class="w">Allergens not in the training guide. Ask the kitchen or bar.</span>`}${WARN[m.n]?`<p class="w">${WARN[m.n]}</p>`:""}${m.t?`<br><small>${m.t}</small>`:""}</div>`;
const found=()=>Q?X.M.filter(m=>fold(m.n+" "+m.d+" "+m.a).includes(fold(Q))):X.M.filter(m=>m.s==SEC);
function ask(){const P=X.M.filter(m=>m.i);if(P.length<4)return;const m=P[Math.random()*P.length|0];const o=[m.n];while(o.length<4){const n=P[Math.random()*P.length|0].n;if(!o.includes(n))o.push(n)}quiz={m,o:o.sort(()=>Math.random()-.5),pick:null,n:quiz?.n||0,ok:quiz?.ok||0}}
const WARN={"Mineappe":"This looks like the menu's Mango, Ginger & Pineapple. The recipe uses coconut milk and coconut yogurt.","Toasted Pecan Banana Bread Smoothie":"Contains pecans and almond milk (tree nuts).","Framboise Spritz":"One recipe ingredient is still to be confirmed."};
const IC={Today:"M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6",Team:"M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-8 14-8 14 0M17 4a3.5 3.5 0 010 7M18 14c3 1 4 3 4 7",Rota:"M4 5h16v15H4zM4 10h16M10 10v10M16 10v10M4 15h16",Bookings:"M4 6h16v15H4zM4 10h16M8 3v5M16 3v5",Checklist:"M4 6l2 2 3-4M12 6h8M4 13l2 2 3-4M12 13h8M4 20h.1M12 20h8",SOPs:"M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7",Staff:"M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-8 16-8 16 0",Attendance:"M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",Reports:"M4 4v16h16M8 16v-4M12 16V8M16 16v-6",Settings:"M4 7h16M4 17h16M8 4v6M16 14v6",More:"M4 7h16M4 12h16M4 17h16",Menu:"M5 4h14v16H5zM9 9h6M9 13h6",Notices:"M6 17V10a6 6 0 0112 0v7l2 2H4zM10 22h4",Recipes:"M4 8h13v6a6 6 0 01-13 0zM17 10h2a2.5 2.5 0 010 5h-2M8 2v3M12 2v3M4 22h14"};
const fresh={who:"Byron",day:0,tab:"Today",done:{},ok:{},alloc:{},phase:"Opening",out:[],notes:[],hand:[],book:[{d:0,t:"12:30",n:"Sample guest A",r:"4 guests, window table",a:0},{d:0,t:"19:00",n:"Sample guest B",r:"2 guests, birthday",a:0}]};
const S=DataService.load(fresh);
let SHIFT="A",BRUSH="",PICK="",WANT=S.who;
S.assign=S.assign||{};
S.book.forEach(b=>{if(typeof b.d=="number")b.d=addD(BUILTIN,b.d)});
const today=()=>iso(new Date());
function setDate(){S.date=PICK||today();S.day=weekday(S.date);STAFF.splice(0,STAFF.length,...rosterFor(S.date));if(STAFF.some(s=>s[0]==WANT))S.who=WANT;else if(STAFF.length&&!STAFF.some(s=>s[0]==S.who))S.who=(STAFF.find(s=>s[1]=="Supervisor")||STAFF[0])[0]}
const me=()=>SESSION&&STAFF.find(s=>s[0]==SESSION.name);
// Supervisors and managers can view other staff; everyone else sees only themselves
const lead=()=>!!me()&&["Supervisor","Manager"].includes(me()[1]);
function loginView(){if($("pin")&&$("loginmsg").textContent==loginMsg&&$("pin").disabled==loginBusy)return;
const name=$("loginname")?.value||"",pin=$("pin")?.value||"";
$("app").innerHTML=card("Staff sign in",`<form data-login="1"><label><small>Your name</small><select id="loginname"><option value="">Choose your name</option>${STAFF.map(s=>`<option ${s[0]==name?"selected":""}>${esc(s[0])}</option>`).join("")}</select></label><label><small>6-digit PIN</small><input id="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" value="${esc(pin)}" ${loginBusy?"disabled":""}></label><p class="w" id="loginmsg" role="alert">${loginMsg}</p><button class="go" ${loginBusy?"disabled":""}>${loginBusy?"Signing in…":"Sign in"}</button></form>`)}
function fillPickers(){const list=lead()?STAFF:STAFF.filter(s=>SESSION&&s[0]==SESSION.name);$("who").innerHTML=[...new Set(list.map(s=>s[1]))].map(r=>`<optgroup label="${r}">${list.filter(s=>s[1]==r).map(s=>`<option value="${s[0]}">${s[0]} · ${r}</option>`).join("")}</optgroup>`).join("");}
const working=p=>"AMP".includes(p[2][S.day]);
const pill=c=>`<span class="pill ${c}">${SH[c][0]}</span>`;
const key=(n,ph,i)=>[S.date,n,ph,i].join("|");
function count(p){let d=0,t=0;for(const ph of ["Opening","During shift","Closing"])(D[p[1]]?.[ph]||[]).forEach((_,i)=>{t++;if(S.done[key(p[0],ph,i)])d++});return[d,t]}
const form=(f,ph,btn)=>`<form data-f="${f}">${ph.map(([p,t],i)=>`<input id="${f}${i}" type="${t||"text"}" aria-label="${p}" placeholder="${p}" required>`).join("")}<button class="go">${btn}</button></form>`;
function list(){const f=found();return (Q?`<p class="w">Search only covers allergens written in the guide. Items without them may still contain it.</p>`:"")+(f.map(dish).join("")||"<small>Nothing found.</small>")}
function view(){const p=person(),[name,r]=p,c=p[2][S.day],t=S.tab,d=S.day;
if(!hasContent()&&["Checklist","Menu","Recipes","SOPs"].includes(t))return card("Not loaded yet","<small>Check your connection, then reopen ServiceOS.</small>");
if(t=="Checklist"){const ph=S.phase,l=D[r]?.[ph]||[];return `<div class="roles">${["Opening","During shift","Closing","Standards"].map(x=>`<button data-ph="${x}" class="${x==ph?"on":""}">${x}</button>`).join("")}</div>`+(working(p)?"":card("Not on shift",`${name} is ${SH[c][0]} on ${nice(S.date)}.`))+card(r+" · "+ph,l.map((x,i)=>ph=="Standards"?`<div class="row">${x}</div>`:`<label class="row"><input type="checkbox" data-c="${key(name,ph,i)}" ${S.done[key(name,ph,i)]?"checked":""} ${working(p)?"":"disabled"}><span class="${S.done[key(name,ph,i)]?"done":""}">${x}</span></label>`).join(""))+card("Handover or issue to report",form("hand",[["What should the next shift know?"]],"Send to supervisor"))}
if(t=="Team"){const on=STAFF.filter(working);return allocView()+card("Checklist progress",on.filter(s=>D[s[1]]&&s[0]!=name).map(s=>{const[a,b]=count(s),k=S.date+"|"+s[0];return `<div class="row"><span>${s[0]}<br><small>${s[1]} · ${a} of ${b}</small></span>${S.ok[k]?"<span>✓ Verified</span>":`<button data-v="${k}" ${a<b?"disabled":""}>Verify</button>`}</div>`}).join(""))}
if(t=="Rota")return `<p><a href="https://maison254.github.io/Maison-weekly-rota/">Open the online rota</a></p>`+card("My week",[0,1,2,3,4,5,6].map(i=>addD(monday(S.date),i)).map((x,i)=>`<div class="row"><span>${nice(x)}<br><small>${SH[p[2][i]][1]}</small></span>${pill(p[2][i])}</div>`).join(""))+card("Team on "+nice(S.date),STAFF.map(s=>`<div class="row"><span>${s[0]}<br><small>${s[1]}</small></span>${pill(s[2][d])}</div>`).join(""));
if(t=="Bookings")return bookView(boss()||r=="Hostess");
if(t=="Staff")return [...new Set(STAFF.map(s=>s[1]))].map(g=>card(g,STAFF.filter(s=>s[1]==g).map(s=>`<div class="row"><span>${s[0]}</span>${pill(s[2][d])}</div>`).join(""))).join("");
if(t=="Settings")return card("Private content",`<p><small>Copies the menu, recipes, SOPs and checklists into Supabase so only signed-in staff can read them.</small></p>${contentMsg?`<p role="status">${contentMsg}</p>`:""}<button class="go" data-publish="1">Copy to Supabase</button>`);
if(t=="Attendance")return attView();
if(["Attendance","Reports","Settings"].includes(t))return card(t,"<small>Planned for a later stage.</small>");
if(t=="SOPs")return card("Front of house SOPs","<small>Tap a section to open it.</small>")+P.map(s=>`<details class="card"><summary><b>${s[0]}</b></summary>${s[1].map(l=>`<p>${l}</p>`).join("")}</details>`).join("");
if(t=="Recipes")return card("Drink recipes","<small>Tap a drink to open it.</small>")+X.R.map(x=>`<details class="card"><summary><b>${x[0]}</b></summary>${WARN[x[0]]?`<p class="w">${WARN[x[0]]}</p>`:""}<ul>${x[1].map(l=>`<li>${l}</li>`).join("")}</ul></details>`).join("");
if(t=="Menu"){if(quiz){const q=quiz;return card(`Name this item · ${q.ok} of ${q.n}`,`<img src="${q.m.i}" alt="Menu item to identify">`+q.o.map(n=>`<button class="opt ${q.pick&&n==q.m.n?"on":""}" data-q="${esc(n)}">${n}</button>`).join("")+(q.pick?`<p>${q.pick==q.m.n?"Correct.":"Not quite: it is "+q.m.n+"."}<br><span class="w">Allergens: ${q.m.a}</span></p><button class="go" data-qn="1">Next</button> `:"")+`<button data-qx="1">Back to menu</button>`)}
return `<input type="text" id="find" aria-label="Search the menu" placeholder="Search dish or allergen" value="${esc(Q)}"><div class="roles">${SECS.map(x=>`<button data-sec="${x}" class="${!Q&&x==SEC?"on":""}">${x}</button>`).join("")}</div><p><button class="go" data-qn="1">Quiz me</button></p><div id="list">${list()}</div>`}
if(t=="Notices")return card("Noticeboard",S.notes.map((n,i)=>`<div class="row"><span>${esc(n.x)}${boss()?`<br><small>Read by: ${Object.keys(n.read).join(", ")||"no one yet"}</small>`:""}</span>${boss()?"":`<button data-n="${i}" class="${n.read[name]?"on":""}">${n.read[name]?"Read ✓":"I've read this"}</button>`}</div>`).join("")||"<small>No notices yet.</small>")+(boss()?card("Post a notice",form("note",[["Message to all staff"]],"Publish"))+card("Mark an item unavailable",form("out",[["Item name"]],"86 it")):"");
const[a,b]=count(p),pc=b?Math.round(a/b*100):0;
let h=card("Hello, "+name,`<div class="row" style="border:0;padding:0"><span><b>${SH[c][0]} · ${SH[c][1]}</b><br><small>${r}${""}</small></span>${b?`<span class="ring" style="--p:${pc}%" role="img" aria-label="${pc}% done">${pc}%</span>`:""}</div>`);
h+=clockCard(c);
h+=`<div class="grid">${TABS[r].slice(1).map(x=>`<button class="tile" data-tab="${x}"><i>${icon(x)}</i>${x}</button>`).join("")}</div>`;
if(r=="Service")h+=myTables(name)||card("Your tables","<small>Not allocated yet.</small>");
h+=card("Unavailable (86'd)",S.out.map((x,i)=>`<div class="row"><span class="w">${esc(x)}</span>${boss()?`<button data-r="${i}">Back on</button>`:""}</div>`).join("")||"<small>Nothing marked.</small>");
if(boss())h+=card("Handovers and issues",S.hand.map(x=>`<div class="row">${esc(x)}</div>`).join("")||"<small>Nothing reported.</small>");
return h}
const LABEL={Today:"Overview",Checklist:"Daily Operations",Team:"Team allocation",Bookings:"Reservations",Notices:"Announcements",Menu:"Menu",SOPs:"Training",Recipes:"Recipes"};
const SHORT={Today:"Overview",Checklist:"Tasks",Team:"Team",Bookings:"Bookings",Notices:"Notices",SOPs:"Training"};
const ORDER=["Today","Staff","Checklist","Team","Rota","Bookings","Notices","SOPs","Menu","Recipes","Attendance","Reports","Settings"];
const pages=r=>{const own=[...TABS[r],"Staff",...(["Supervisor","Manager"].includes(r)?["Attendance","Reports","Settings"]:[])];return ORDER.filter(x=>own.includes(x))};
let open=false,SHOWN="";
function navButton(x,short){return `<button data-tab="${x}" class="${S.tab==x?"on":""}">${icon(x)}<span>${(short?SHORT[x]:LABEL[x])||x}</span></button>`}
function draw(){setDate();fillPickers();$("status").textContent=rotaStatus+(SESSION&&syncMsg?" · "+syncMsg:"");$("day").value=S.date;
if(!STAFF.length){$("sidebar").innerHTML=$("tabs").innerHTML="";$("app").innerHTML=card("Live rota",`<p>${rotaStatus}</p>${rotaStatus.startsWith("Connecting")?"":'<p><button class="go" data-retry="1">Try again</button></p>'}`);return}
if(SESSION&&!me()){signOut();loginMsg="Your name is not on the rota. Ask your manager."}
document.body.classList.toggle("locked",!SESSION);$("signout").hidden=!SESSION;
if(!SESSION){$("sidebar").innerHTML=$("tabs").innerHTML="";document.body.classList.remove("open");loginView();return}
if(!lead())S.who=SESSION.name;$("who").disabled=!lead();
const r=role(),P_=pages(r);if(!P_.includes(S.tab))S.tab="Today";$("who").value=S.who;$("day").value=S.date;
$("sidebar").innerHTML=`<h1>ServiceOS</h1>`+P_.map(x=>navButton(x)).join("");
$("tabs").innerHTML=TABS[r].slice(0,4).map(x=>navButton(x,1)).join("")+`<button data-more="1" class="${TABS[r].slice(0,4).includes(S.tab)?"":"on"}" aria-expanded="${open}">${icon("More")}<span>More</span></button>`;
document.body.classList.toggle("open",open);
$("app").dataset.page=S.tab;$("app").innerHTML=view()+(alertMsg?`<p class="toast" role="status">${alertMsg}</p>`:"");if(alertMsg)setTimeout(()=>document.querySelector(".toast")?.remove(),3000);alertMsg="";if(SHOWN&&SHOWN!=S.tab)scrollTo(0,0);SHOWN=S.tab;DataService.save(S);queueSync()}
document.onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
if(d.logout){signOut();ATT={day:"",rows:[],at:0,msg:"",busy:false};localStorage.removeItem("serviceos_content");open=false;S.tab="Today";F.name=F.note=F.tb="";draw();return}if(d.clock){punch(d.clock);return}if(d.publish){publishContent();return}if(d.retry){location.reload();return}if(d.today){PICK="";draw();return}if(d.shift){SHIFT=d.shift;draw();return}if(d.brush){BRUSH=d.brush;draw();return}if(d.split){split(SHIFT);draw();return}if(d.clear){delete S.assign[slot(SHIFT)];draw();return}if(d.more){open=!open;draw();return}open=false;if(d.sug)F.tb=d.sug;else if(d.x)S.book[d.x].x=1;else if(d.save){const bad=!F.name.trim()||!F.time||!(+F.size>0)||!F.tb||tablesOf({tb:F.tb}).some(i=>taken(S.date,F.time).has(i));if(bad){alertMsg="Add a name, time, party size and a free table.";draw();return}S.book.push({d:S.date,t:F.time,n:F.name.trim(),p:+F.size,r:F.note.trim(),tb:F.tb,a:0});S.book.sort((a,b)=>a.t.localeCompare(b.t));F.name=F.note=F.tb="";alertMsg="Reservation saved."}else if(d.sec){SEC=d.sec;Q=""}else if(d.qn)ask();else if(d.qx)quiz=null;else if(d.q){if(quiz.pick)return;quiz.pick=d.q;quiz.n++;if(d.q==quiz.m.n)quiz.ok++}else if(d.tab){quiz=null;S.tab=d.tab;scrollTo(0,0)}else if(d.ph)S.phase=d.ph;else if(d.a)S.book[d.a].a^=1;else if(d.v)S.ok[d.v]=1;else if(d.r)S.out.splice(d.r,1);else if(d.n)S.notes[d.n].read[S.who]=1;else return;draw()};
document.onchange=e=>{const x=e.target,d=x.dataset;if(x.id.startsWith("f_"))return;if(x.id=="who"){S.who=WANT=x.value;S.tab="Today";S.phase="Opening"}else if(x.id=="day")PICK=x.value==today()?"":x.value;else if(d.c){S.done[d.c]=x.checked;const[a,n]=d.c.split("|");delete S.ok[a+"|"+n]}else return;draw()};
document.onsubmit=e=>{e.preventDefault();if(e.target.dataset.login){const name=$("loginname").value,pin=$("pin").value;loginBusy=true;loginMsg="";draw();signIn(name,pin).then(m=>{loginBusy=false;loginMsg=m;if(!m){WANT=S.who=name;S.tab="Today";S.phase="Opening"}draw();if(!m)loadContent();if(m&&$("pin"))$("pin").value=""});return}
const f=e.target.dataset.f,v=[...e.target.querySelectorAll("input")].map(i=>i.value.trim());if(v.some(x=>!x))return;
if(f=="book"){S.book.push({d:S.date,t:v[0],n:v[1],r:v[2],a:0});S.book.sort((a,b)=>a.t.localeCompare(b.t))}
if(f=="note")S.notes.unshift({x:v[0],read:{}});if(f=="out")S.out.push(v[0]);if(f=="hand"){S.hand.unshift(`${nice(S.date)}, ${S.who}: ${v[0]}`);e.target.reset()}draw()};
document.oninput=e=>{if(e.target.id=="find"){Q=e.target.value.trim();$("list").innerHTML=list()}};
document.addEventListener("change",e=>{const k=e.target.dataset.f;if(k&&k in F&&e.target.id.startsWith("f_")){F[k]=e.target.value;if(k!="name"&&k!="note"){F.tb="";draw()}}});
document.addEventListener("input",e=>{const k=e.target.dataset.f;if(e.target.id.startsWith("f_"))F[k]=e.target.value});
const pick=e=>{const g=e.target.closest("[data-t]");if(!g)return;const id=g.dataset.t;if(taken(S.date,F.time).has(id)){alertMsg="Table "+id+" is already booked around then."}else{let s=F.tb?F.tb.split("+"):[];s=s.includes(id)?s.filter(x=>x!=id):[...s,id];F.tb=s.join("+")}draw()};
document.addEventListener("click",pick);
document.addEventListener("keydown",e=>{if(e.key=="Enter")pick(e)});
const give=e=>{const g=e.target.closest("[data-al]");if(!g||!BRUSH)return;const id=g.dataset.al,m=S.assign[slot(SHIFT)]||(S.assign[slot(SHIFT)]={});if(m[id]==BRUSH)delete m[id];else m[id]=BRUSH;draw()};
document.addEventListener("click",give);
document.addEventListener("keydown",e=>{if(e.key=="Enter")give(e)});
draw();
connectRota(draw);
if(SESSION){WANT=S.who=SESSION.name;checkSession(draw).then(loadContent)}
// Move to the new day by itself if the app is left open
let SEEN=today();const tick=()=>{if(today()!=SEEN){SEEN=today();PICK="";draw()}};
setInterval(tick,60000);document.addEventListener("visibilitychange",tick);
