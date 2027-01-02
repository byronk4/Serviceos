// Reusable pieces and the floor plan
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const card=(h,b)=>`<div class="card"><h2>${h}</h2>${b}</div>`;
const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const person=()=>STAFF.find(s=>s[0]==S.who)||STAFF[0];
const role=()=>person()[1], boss=()=>["Supervisor","Manager"].includes(role());
// id: [x, y, shape(s square, b big square, r round, l lounge, h high), seats (assumed)]
const TB={};
const add=(ids,pts,sh,seats)=>ids.forEach((id,i)=>TB[id]=[pts[i][0],pts[i][1],sh,seats]);
add(["1","2","3","4"],[[418,545],[592,558],[916,531],[1094,510]],"s",2);
add(["5","6","7","8","9","10"],[[560,688],[753,692],[555,828],[749,833],[556,1003],[743,1009]],"r",4);
add(["L11","L12","L13"],[[1074,613],[1074,718],[1073,827]],"l",4);
add(["H14","H15","H16","H17","H18","H19"],[[1201,985],[1201,1038],[1201,1090],[1201,1157],[1120,1152],[1032,1150]],"h",2);
add(["20","21","22","23","24","25","26","27"],[[320,1551],[412,1553],[502,1556],[591,1558],[834,1567],[910,1570],[988,1573],[1071,1576]],"s",2);
add(["28","29","30"],[[465,1656],[880,1671],[1001,1670]],"r",4);
add(["31","32","33","34"],[[361,1791],[556,1795],[880,1812],[1002,1825]],"b",6);
add(["35","36","37","38","39","40"],[[1172,1303],[1172,1360],[1173,1417],[1174,1474],[1175,1532],[1250,1310]],"r",2);
add(["41","42","43","44","45"],[[1252,1384],[1252,1467],[1256,1693],[1258,1791],[1260,1889]],"s",2);
const JOIN=[["31","32"],["33","34"],["29","30"],["20","21"],["22","23"],["24","25"],["26","27"],["1","2"],["3","4"],["41","42"],["43","44"]];
const inside=id=>TB[id][1]<1225;
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
const tablesOf=b=>b.tb?b.tb.split("+"):[];
const taken=(day,time)=>new Set(S.book.filter(b=>b.d==day&&!b.x&&!b.ns&&Math.abs(mins(b.t)-mins(time))<120).flatMap(tablesOf));
const seatsOf=k=>k.split("+").reduce((n,i)=>n+TB[i][3],0);
function suggest(){const t=taken(bookDay(),F.time),p=+F.size||2;
const ok=k=>k.split("+").every(i=>!t.has(i)&&(F.area=="Any"||(F.area=="Inside"&&inside(i))||(F.area=="Outside"&&!inside(i))||(F.area=="Lounge"&&TB[i][2]=="l")||(F.area=="High table"&&TB[i][2]=="h")));
return[...Object.keys(TB),...JOIN.map(j=>j.join("+"))].filter(k=>ok(k)&&seatsOf(k)>=p).sort((a,b)=>a.split("+").length-b.split("+").length||seatsOf(a)-seatsOf(b)).slice(0,6)}
function floor(look){const ln=d=>`<path class="wall" d="${d}"/>`,ids=Object.keys(TB);
const one=id=>{const[x,y,s]=TB[id],z=s=="b"?38:30,k=look(id);
const shape=s=="r"||s=="l"?`<circle style="${k.fill||""}" cx="${x}" cy="${y}" r="${s=="l"?32:28}"/>`:`<rect style="${k.fill||""}" x="${x-z}" y="${y-(s=="h"?24:z)}" width="${z*2}" height="${s=="h"?48:z*2}" rx="8"/>`;
return`<g class="tb ${k.cls||""}" ${k.attr||""}>${shape}<text x="${x}" y="${y+9}">${id}</text></g>`};
return card("Inside",`<svg class="plan" viewBox="340 440 910 750">${ln("M388 475L665 492M870 480Q1000 432 1145 445M660 636L643 1110M460 749L847 757M416 888L877 898M1229 960V1195H975")}${ids.filter(inside).map(one).join("")}</svg>`)+card("Outside",`<svg class="plan" viewBox="265 1265 1035 665">${ln("M687 1345h110M673 1381h135M659 1417h161M645 1454h187M290 1514h372M801 1530h330V1275")}<text class="lbl" x="738" y="1498">Stairs</text>${ids.filter(i=>!inside(i)).map(one).join("")}</svg>`)}
function plan(edit){const t=taken(S.date,F.time),sel=F.tb.split("+");
return floor(id=>({cls:`${t.has(id)?"busy":""} ${sel.includes(id)?"sel":""}`,attr:edit?`data-t="${id}" tabindex="0" role="button" aria-label="Table ${id}"`:""}))}
// Allocation: each table has one waiter per shift
const COLOURS=["#cfe0c3","#f4d3bd","#c9dbee","#ecdf9f","#e3cbe4","#bfe3df","#f2c6cc","#d8d2c4","#d6e6a8","#cdd0ee","#f0d0a0"];
const waiters=shift=>STAFF.filter(s=>s[1]=="Service"&&(s[2][S.day]==shift||s[2][S.day]=="M"));
const slot=shift=>S.date+"|"+shift;
const mapFor=shift=>S.assign[slot(shift)]||{};
const tablesFor=(shift,name)=>Object.keys(TB).filter(id=>mapFor(shift)[id]==name);
// Inside and outside are split separately so one waiter is not covering both
function split(shift){const w=waiters(shift).map(s=>s[0]),ids=Object.keys(TB),m={},give=(t,p)=>t.forEach((id,i)=>m[id]=p[Math.floor(i*p.length/t.length)]);
const num=id=>+id.replace(/\D/g,""),zone=f=>ids.filter(f).sort((a,b)=>num(a)-num(b)),ins=zone(inside),out=zone(id=>!inside(id));
if(w.length==1)give(ids,w);else if(w.length){const k=Math.min(w.length-1,Math.max(1,Math.round(w.length*ins.length/ids.length)));give(ins,w.slice(0,k));give(out,w.slice(k))}
S.assign[slot(shift)]=m}
function allocView(){const on=waiters(SHIFT).map(s=>s[0]),m=mapFor(SHIFT);if(!on.includes(BRUSH))BRUSH=on[0]||"";
const free=Object.keys(TB).filter(id=>!on.includes(m[id])).length,col=n=>COLOURS[on.indexOf(n)%COLOURS.length];
return `<div class="roles">${[["A","Morning"],["P","Evening"]].map(([k,l])=>`<button data-shift="${k}" class="${SHIFT==k?"on":""}">${l}</button>`).join("")}</div>`+
card("Waiters · "+nice(S.date),(on.length?"<small>Choose a waiter, then tap their tables. MID staff appear in both shifts.</small>":"<small>No waiters on this shift.</small>")+on.map(n=>`<div class="row"><button data-brush="${n}" aria-pressed="${n==BRUSH}" style="background:${col(n)};${n==BRUSH?"outline:3px solid var(--acc)":""}">${n}</button><small>${tablesFor(SHIFT,n).join(", ")||"No tables"}</small></div>`).join("")+`<p><button class="go" data-split="1">Split evenly</button> <button data-clear="1">Clear</button></p><p class="${free?"w":""}">${free?free+" tables have no waiter.":"Every table has a waiter."}</p>`)+
floor(id=>({fill:on.includes(m[id])?"fill:"+col(m[id]):"",attr:`data-al="${id}" tabindex="0" role="button" aria-label="Table ${id}, ${on.includes(m[id])?m[id]:"no waiter"}"`}))}
function myTables(name){return ["A","P"].map(k=>{const t=waiters(k).some(s=>s[0]==name)?tablesFor(k,name):[];return t.length?card((k=="A"?"Morning":"Evening")+" tables",`<b>${t.join(", ")}</b>`)+floor(id=>({cls:t.includes(id)?"sel":""})):""}).join("")}
const F={date:"",time:"12:30",name:"",size:"2",area:"Any",note:"",tb:""};
// Reservations page: the list first; the form and floor plan open only when wanted
const BOOK={form:false,plan:false};
const bookDay=()=>F.date||(S.date>today()?S.date:today());
const nowMins=()=>mins(clockTime(Date.now()));
const waiting=b=>!b.a&&!b.ns&&!b.x;
const isLate=b=>b.d==today()&&waiting(b)&&nowMins()-mins(b.t)>15;
const nextBooking=()=>S.book.filter(b=>b.d==today()&&waiting(b)).sort((a,b)=>a.t.localeCompare(b.t))[0];
const guests=l=>{const n=l.reduce((s,b)=>s+(b.p||0),0);return`${l.length} booking${l.length==1?"":"s"} · ${n} guest${n==1?"":"s"}`};
const bookInfo=b=>`${b.p?b.p+" guests · ":""}${b.tb?"Table "+b.tb:"No table yet"}${b.r?" · "+esc(b.r):""}`;
function planView(day,edit){const t=taken(day,F.time),sel=edit?F.tb.split("+"):[];
return`<p><small>Shaded tables are booked within 2 hours of ${F.time} on ${nice(day)}. Seat numbers are estimates.</small></p><div class="plans">${floor(id=>({cls:`${t.has(id)?"busy":""} ${sel.includes(id)?"sel":""}`,attr:edit?`data-t="${id}" tabindex="0" role="button" aria-label="Table ${id}"`:""}))}</div>`}
const planButton=()=>`<button data-bplan="1" aria-expanded="${BOOK.plan}">${BOOK.plan?"Hide":"Show"} floor plan</button>`;
function bookForm(){const d=bookDay(),sug=suggest();
const fld=(k,label,type,val=F[k],extra="")=>`<label><small>${label}</small><input type="${type}" id="f_${k}" data-f="${k}" value="${esc(val)}" ${extra}></label>`;
return card("New reservation",`<div class="fg">`+fld("date","Date","date",d,`min="${today()}"`).replace("<label>",'<label class="wide">')+fld("time","Arrival time","time")+fld("size","Party size","number",F.size,'min="1"')+fld("name","Guest name","text").replace("<label>",'<label class="wide">')+`<label><small>Seating preference</small><select id="f_area" data-f="area">${["Any","Inside","Outside","Lounge","High table"].map(a=>`<option ${F.area==a?"selected":""}>${a}</option>`).join("")}</select></label>`+fld("note","Special requests","text")+`</div><p><small>Free tables that fit</small></p><div class="roles">${sug.map(k=>`<button data-sug="${k}" class="${F.tb==k?"on":""}">${k} · ${seatsOf(k)} seats</button>`).join("")||"<small>None fit. Try another time or area, or choose on the plan.</small>"}</div><p>${F.tb?`Chosen: <b>${F.tb}</b> (${seatsOf(F.tb)} seats)${seatsOf(F.tb)<+F.size?' <span class="w">Too few seats</span>':""}`:"Pick a table above or on the plan."}</p><p>${planButton()}</p>${BOOK.plan?planView(d,true):""}<button class="go" data-save="1">Save reservation</button>`)}
function bookView(edit){const now=today(),browsing=S.date!=now;
const row=({b,i},next)=>`<div class="row bk${next?" next":""}${b.a||b.ns?" seen":""}"><span><b>${esc(b.t)}</b> ${esc(b.n)}${isLate(b)?' <span class="tag late">Late</span>':next?' <span class="tag">Next</span>':""}<br><small>${bookInfo(b)}</small></span>${edit?`<span class="acts">${b.d<=now?`<button data-a="${i}" class="${b.a?"on":""}">${b.a?"Arrived":"Arrive"}</button>`:""}${b.ns||(!b.a&&b.d<=now)?`<button data-ns="${i}" class="${b.ns?"on":""}">No-show</button>`:""}<button data-x="${i}">Cancel</button></span>`:""}</div>`;
// A past or other date picked at the top shows that day only; otherwise today and everything ahead
const list=S.book.map((b,i)=>({b,i})).filter(({b})=>!b.x&&(browsing?b.d==S.date:b.d>=now)).sort((p,q)=>p.b.d.localeCompare(q.b.d)||!waiting(p.b)-!waiting(q.b)||p.b.t.localeCompare(q.b.t));
const days=[...new Set(list.map(x=>x.b.d))],next=nextBooking(),first=list.filter(x=>x.b.d==now),coming=first.filter(x=>!x.b.ns);
const title=d=>d==now?"Today · "+nice(d):d==addD(now,1)?"Tomorrow · "+nice(d):nice(d);
let h=edit?`<p class="bookbar"><button class="${BOOK.form?"":"go"}" data-bnew="1" aria-expanded="${BOOK.form}">${BOOK.form?"Close form":"+ New reservation"}</button></p>${BOOK.form?bookForm():""}`:"";
if(!browsing)h+=`<p class="booksum">${first.length?"Today: "+guests(coming.map(x=>x.b))+(next?" · next at "+esc(next.t):""):"No bookings today."}</p>`;
h+=days.map(d=>card(title(d),list.filter(x=>x.b.d==d).map(x=>row(x,!!next&&x.b===next)).join(""))).join("")||(browsing?card("Reservations · "+nice(S.date),"<small>No reservations on this day.</small>"):card("Reservations","<small>Nothing booked yet.</small>"));
if(!(edit&&BOOK.form))h+=`<p>${planButton()}</p>`+(BOOK.plan?planView(browsing?S.date:now,false):"");
return h}
// Short line for the Overview page
function nextBookingCard(){const b=nextBooking();return b?card("Next booking",`<div class="row"><span><b>${esc(b.t)}</b> ${esc(b.n)}${isLate(b)?' <span class="tag late">Late</span>':""}<br><small>${bookInfo(b)}</small></span><button data-tab="Bookings">Open</button></div>`):""}
