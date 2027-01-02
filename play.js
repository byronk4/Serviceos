// Daily games, points, streaks, badges and a leaderboard
let PL;
const resetPlay=()=>PL={rows:null,at:0,msg:"",busy:false,span:"week",game:"quiz",state:{}};
resetPlay();
async function loadPlay(){const o=PL;o.at=Date.now();
  try{o.rows=await pages1000(`challenge_scores?select=email,day,kind,correct,points&day=gte.${addD(today(),-400)}&order=day.asc,email.asc,kind.asc`);o.msg=""}
  catch(e){o.rows=o.rows||[];o.msg=why(e)}
  // Separate, so the scores still show if the survival table is not there yet
  try{o.runs=await pages1000(`survival_runs?select=email,week,best&week=gte.${addD(today(),-400)}&order=week.asc,email.asc`)}catch(e){o.runs=o.runs||[]}
  redraw()}

// The same person gets the same questions all day, even after closing the app
function seeded(text){let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);
  return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}}
const mix=(list,rnd)=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// Questions follow the signed-in person's job on the rota
const group=()=>({Barista:"b",Hostess:"h",Cashier:"c",Supervisor:"l",Manager:"l"})[me()?.[1]]||"s";
function questions(seed){const rnd=seeded(seed),menu=X.M,g=group();
  // Baristas are asked about drinks, cashiers mostly about prices
  const drinks=menu.filter(m=>m.s=="Drinks"),own=g=="b"&&drinks.length>=5?drinks:menu,priced=menu.filter(m=>/^[\d,]+$/.test(m.p));
  const key=a=>a.split(",").map(x=>x.trim().toLowerCase()).sort().join();
  // Only allergen lines with no "if..." conditions, so there is one clear answer
  const plain=menu.filter(m=>m.a&&!/[;(]/.test(m.a)),pool={
    allergen:mix(plain.filter(m=>own.includes(m)),rnd),photo:mix(own.filter(m=>m.i),rnd),price:mix(priced,rnd),
    desc:mix(own.filter(m=>m.d&&!m.n.toLowerCase().split(/\W+/).some(w=>w.length>3&&m.d.toLowerCase().includes(w))),rnd)};
  const names=m=>mix([...new Set(menu.filter(x=>x.s==m.s&&x.n!=m.n).map(x=>x.n))],rnd).concat(mix(menu.map(x=>x.n),rnd));
  const build={
    price:m=>({ask:`What is the price of <b>${m.n}</b>?`,right:m.p,options:[m.p,...mix([...new Set(priced.map(x=>x.p))].filter(p=>p!=m.p),rnd).slice(0,3)]}),
    allergen:m=>{const wrong=new Map();for(const x of mix(plain,rnd))if(key(x.a)!=key(m.a))wrong.set(key(x.a),x.a);
      return{ask:`Which allergens does the guide list for <b>${m.n}</b>?`,right:m.a,options:[m.a,...[...wrong.values()].slice(0,3)]}},
    photo:m=>({ask:"Name this item",img:m.i,right:m.n,options:[...new Set([m.n,...names(m).filter(n=>n!=m.n)])].slice(0,4)}),
    desc:m=>({ask:`Which item is this? <i>${m.d}</i>`,right:m.n,options:[...new Set([m.n,...names(m).filter(n=>n!=m.n)])].slice(0,4)})};
  const out=[],seen=new Set();
  const order=["allergen","photo","desc","allergen","photo","desc","photo","desc","allergen","photo","desc"];
  for(const type of g=="c"?["price","photo","price","allergen","price",...order]:order){
    if(out.length==5)break;const m=pool[type].find(x=>!seen.has(x.n));if(!m)continue;
    const q=build[type](m);if(q.options.length<2)continue;seen.add(m.n);q.options=mix(q.options,rnd);q.kind=type;q.about=m;out.push(q)}
  return out}

// Two daily games: the 5-question menu quiz, and five from the bank
const GAMES={quiz:{n:5,title:"Menu quiz",rpc:"rpc/submit_challenge"},trio:{n:5,title:"Daily five",rpc:"rpc/submit_trio"}};
const LABELS={s:"Guest scenario",p:"House standards",r:"Recipe",j:"Your role"};
// People with the same job get the same five on a day, so they can talk about them
function trio(day){const n=Math.round((pd(day)-pd("2026-01-01"))/864e5),rnd=seeded(staffEmail(SESSION.name)+day+"trio"),g=group();
  const pick=k=>BANK.filter(x=>x.k==k&&(!x.g||x.g.includes(g)));
  // Two guest scenarios, a house standard, then two about the person's own job or recipes
  const own=pick("j").length?"j":"r",kinds=["s","s","p",own,own],used={};
  return kinds.map(k=>{const pool=mix(pick(k),seeded("maison-bank-"+k+g));if(!pool.length)return null;
    const o=used[k]=(used[k]??-1)+1,x=pool[(n*kinds.filter(y=>y==k).length+o)%pool.length];
    return{ask:x.q,right:x.o[0],options:mix(x.o,rnd),why:x.w,label:LABELS[k]}}).filter(Boolean)}

// Survival run: unlimited hard questions, three lives, no points
let PR=null;
const RANKS=[[35,"Maison Master"],[20,"Expert"],[10,"Skilled"],[0,"Trainee"]];
const rank=n=>RANKS.find(r=>n>=r[0])[1];
const words=t=>t.toLowerCase().split(/\W+/).filter(w=>w.length>3);
// Wrong answers are the closest ones, so there is something to think about
function hardMenu(rnd){const g=group(),menu=X.M,drinks=menu.filter(m=>m.s=="Drinks"),own=g=="b"&&drinks.length>=5?drinks:menu,out=[];
  const priced=menu.filter(m=>/^[\d,]+$/.test(m.p)),num=p=>+p.replace(/,/g,"");
  const plain=own.filter(m=>m.a&&!/[;(]/.test(m.a)),set=m=>m.a.split(",").map(x=>x.trim().toLowerCase()).filter(x=>x&&!x.startsWith("none"));
  const add=(ask,right,wrong,extra)=>{const options=[...new Set([right,...wrong])].slice(0,4);if(options.length>2)out.push({ask,right,options:mix(options,rnd),...extra})};
  // Names that share words, then items from the same section
  const near=m=>mix(menu.filter(x=>x.n!=m.n),rnd).map(x=>[x,words(x.n).filter(w=>words(m.n).includes(w)).length*2+(x.s==m.s)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0].n);
  for(const m of own){const a={about:m,label:"Menu"};
    if(m.i)add("Name this item",m.n,near(m),{...a,img:m.i});
    if(m.d&&!words(m.n).some(w=>m.d.toLowerCase().includes(w)))add(`Which item is this? <i>${m.d}</i>`,m.n,near(m),a);
    if("sc".includes(g)&&priced.includes(m))add(`What is the price of <b>${m.n}</b>?`,m.p,[...new Set(priced.map(x=>x.p))].filter(p=>p!=m.p).sort((x,y)=>Math.abs(num(x)-num(m.p))-Math.abs(num(y)-num(m.p))),{label:"Price"})}
  for(const m of plain){const mine=set(m),key=x=>set(x).sort().join(),gap=x=>{const o=set(x);return o.filter(t=>!mine.includes(t)).length+mine.filter(t=>!o.includes(t)).length};
    const seen=new Map();for(const x of mix(plain,rnd).sort((a,b)=>gap(a)-gap(b)))if(key(x)!=key(m)&&!seen.has(key(x)))seen.set(key(x),x.a);
    add(`Which allergens does the guide list for <b>${m.n}</b>?`,m.a,[...seen.values()],{label:"Allergens"})}
  for(const t of new Set(plain.flatMap(set))){const without=plain.filter(m=>!set(m).includes(t));
    if(without.length>=3)for(const m of plain.filter(m=>set(m).includes(t)))add(`Which of these does the guide list as containing <b>${t}</b>?`,m.n,mix(without,rnd).sort((a,b)=>(b.s==m.s)-(a.s==m.s)).map(x=>x.n),{label:"Allergens",why:`The guide lists for ${m.n}: ${m.a}`})}
  return out}
// Exact amounts, temperatures and ratios from the recipes
function hardRecipes(rnd){const out=[],seen=new Set();
  for(const [name,lines] of X.R||[])for(const line of lines){if(line.length>90||/original|\(new|\d\s?[–-]\s?\d/.test(line))continue;
    const ratio=line.match(/\b1:\d+(\.\d+)?\b/),m=ratio||line.match(/(\d+(?:\.\d+)?)\s?(g|ml|°C)(?![a-z])/);if(!m||seen.has(name+line))continue;seen.add(name+line);
    let right,wrong;if(ratio){right=m[0];wrong=["1:1","1:1.5","1:2","1:3","1:2.5"].filter(x=>x!=right)}
    else{const v=+m[1],u=m[2],step=u=="°C"?5:v<=5?1:v<=30?5:v<=100?10:20;right=v+" "+u;wrong=[-2,-1,1,2].map(k=>v+k*step).filter(x=>x>0).map(x=>x+" "+u)}
    out.push({ask:`<b>${esc(name)}</b>: what fills the gap?<br><i>${esc(line.replace(m[0],"____"))}</i>`,right,options:mix([right,...mix(wrong,rnd).slice(0,3)],rnd),label:"Recipe detail"})}
  return out}
// Every third question is a hard situation from the bank
function deck(){const rnd=Math.random,g=group();
  const hard=mix(BANK.filter(x=>x.k=="h"&&(!x.g||x.g.includes(g))).map(x=>({ask:x.q,right:x.o[0],options:mix(x.o,rnd),why:x.w,label:"Situation"})),rnd);
  const rest=mix([...hardMenu(rnd),..."bsl".includes(g)?hardRecipes(rnd):[]],rnd);
  const out=[];while(rest.length||hard.length){out.push(...rest.splice(0,2));if(hard.length)out.push(hard.shift())}return out}
const weekRuns=()=>(PL.runs||[]).filter(r=>r.week==monday(today()));
const record=(list=PL.runs||[])=>Math.max(0,...list.filter(r=>r.email==staffEmail(SESSION.name)).map(r=>r.best));
const newRun=()=>({who:SESSION.name,list:deck(),i:0,pick:null,lives:3,run:0,saved:0,result:false,msg:""});
async function saveRun(p=PR){if(!p||!p.run||p.run<=p.saved||p.run<=record(weekRuns()))return;const n=p.run;
  try{await post("rpc/submit_survival",{p_score:n});p.saved=n;p.msg="";await loadPlay()}
  catch(e){p.msg="Your best run is not saved yet. Check your connection.";redraw()}}
function practiceCard(){if(!PR||PR.who!=SESSION.name)PR=newRun();
  const q=PR.list[PR.i],pick=PR.pick,best=Math.max(record(),PR.run);
  if(!q)return card("Survival run","<small>Nothing to ask yet. The menu and question bank have not loaded.</small>");
  const status=`<div class="lives"><span aria-label="${PR.lives} lives left">${"❤️".repeat(PR.lives)}${"🤍".repeat(3-PR.lives)}</span><b>${PR.run} · ${rank(PR.run)}</b></div><p><small>Your record: ${best}. No points, play as long as you like.</small></p>`;
  const end=`<button data-pend="1">Done</button>`,note=PR.msg?`<p class="w" role="status">${PR.msg}</p>`:"";
  if(PR.result)return card("Run over",`<p class="score">${PR.run}</p><p>You reached <b>${rank(PR.run)}</b>. ${PR.run>=best&&PR.run?"That is your best run! 🎉":`Your record is ${best}. Beat it!`}</p>${note}<button class="go" data-pnext="1">Play again</button> ${end}`);
  return card(`Survival · ${q.label}`,`${status}<p>${q.ask}</p>${q.img?`<img src="${q.img}" alt="Menu item to identify">`:""}${q.options.map((o,k)=>`<button class="opt ${pick===null?"":o==q.right?"hit":o==pick?"miss":""}" data-prac="${k}">${o}</button>`).join("")}${pick===null?"":`<p role="status"><b>${pick==q.right?"✅ Correct!":"❌ Not quite. One life lost."}</b> ${pick==q.right?"":"The answer is: "+q.right+"."}${q.why?"<br>"+q.why:""}</p><button class="go" data-pnext="1">${PR.lives?"Next question":"See my run"}</button> `}${note}${end}`)}
function practise(k){if(!PR||PR.pick!==null)return;const q=PR.list[PR.i];PR.pick=q.options[k];
  if(PR.pick==q.right){PR.run++;if(RANKS.some(r=>r[0]&&r[0]==PR.run))burst()}else{PR.lives--;saveRun()}draw()}
function practiseNext(){if(!PR)return;if(PR.result){PR=newRun()}else if(!PR.lives)PR.result=true;else{PR.pick=null;if(++PR.i>=PR.list.length){PR.list=deck();PR.i=0}}draw();scrollTo(0,0)}
function endRun(){saveRun();PR=null}
function survivalBoard(){const list=weekRuns().map(r=>({name:who(r.email),best:r.best,email:r.email})).sort((a,b)=>b.best-a.best||a.name.localeCompare(b.name));
  return card("Survival: best runs this week",list.map(x=>{const n=list.findIndex(y=>y.best==x.best);return `<div class="row ${x.email==staffEmail(SESSION.name)?"me":""}"><span><b>${["🥇","🥈","🥉"][n]||n+1+"."} ${esc(x.name)}</b><br><small>${rank(x.best)}</small></span><b>${x.best}</b></div>`}).join("")||"<small>No runs yet. Set the first record!</small>")}
const asks=g=>g=="quiz"?questions(staffEmail(SESSION.name)+today()):trio(today());
const playKey=g=>"serviceos_play_"+(g=="quiz"?"":"five_")+group()+"_"+staffEmail(SESSION.name);
function state(g){let s=PL.state[g];if(s&&s.day==today()&&s.who==SESSION.name)return s;
  try{s=JSON.parse(localStorage[playKey(g)])}catch(e){s=null}
  return PL.state[g]=s&&s.day==today()?{...s,who:SESSION.name}:{day:today(),who:SESSION.name,picks:[],seen:0}}
const playSave=(g,s)=>{try{localStorage[playKey(g)]=JSON.stringify(s)}catch(e){}PL.state[g]=s};
const myScores=()=>(PL.rows||[]).filter(r=>r.email==staffEmail(SESSION.name));
const doneToday=g=>myScores().find(r=>r.day==today()&&(r.kind||"quiz")==g);
// Days off (from the rota) never break a streak
function streak(email){const played=new Set((PL.rows||[]).filter(r=>r.email==email).map(r=>r.day));let n=0;
  const name=who(email);
  for(let i=0;i<400;i++){const day=addD(today(),-i);
    if(played.has(day)){n++;continue}
    if(i==0)continue;
    if("AMP".includes(shiftOn(name,day)))break;
    if(shiftOn(name,day)=="N"&&i>14)break}
  return n}
const total=list=>list.reduce((s,r)=>s+r.points,0);
function badges(){const m=myScores(),s=streak(staffEmail(SESSION.name)),sops=progress(staffEmail(SESSION.name)).read.size;
  return[["🎯","First challenge",m.length>0],["⭐","Perfect five",m.some(r=>r.correct==5)],["🔥","3-day streak",s>=3],["🚀","7-day streak",s>=7],["🏆","500 points",total(m)>=500],["📚","All SOPs read",P.length>0&&sops==P.length]]}

const onShift=()=>STAFF.filter(s=>"AMP".includes(shiftOn(s[0],today())));
const playedToday=()=>new Set((PL.rows||[]).filter(r=>r.day==today()).map(r=>r.email));
const GOAL=.8;
function goalBar(){const on=onShift(),played=playedToday(),done=on.filter(s=>played.has(staffEmail(s[0]))).length,need=Math.ceil(on.length*GOAL);
  if(!PL.rows||!need)return"";
  return `<div class="goal"><small>Team goal today: ${done>=need?"reached! 🎉":`${done} played, ${need} needed`}</small><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${Math.min(done,need)}"><i style="width:${Math.min(100,done/need*100)}%"></i></div></div>`}
function winner(){const to=monday(today()),from=addD(to,-7),sum={};
  for(const r of PL.rows||[])if(r.day>=from&&r.day<to)sum[r.email]=(sum[r.email]||0)+r.points;
  const best=Math.max(0,...Object.values(sum));if(!best)return"";
  const names=Object.keys(sum).filter(e=>sum[e]==best).map(who);
  return `<div class="card winner"><h2>👑 Last week's winner${names.length>1?"s":""}</h2><b>${names.map(esc).join(" and ")}</b><br><small>${best} points</small></div>`}

function hero(){if(!SESSION||S.who!=SESSION.name)return"";if(stale(PL))loadPlay();
  const mine=myScores();
  const btn=g=>{const done=doneToday(g),G=GAMES[g];
    return `<button class="${done?"":"go"}" data-open="${g}">${done?`✓ ${done.correct} of ${G.n}`:`${g=="quiz"?"Menu quiz":"Daily five"} ▸`}</button>`};
  return `<div class="card hero"><div class="herotop"><h2>Today's ${me()?.[1]||""} challenge</h2><span><b>🔥 ${PL.rows?streak(staffEmail(SESSION.name)):"–"}</b> · <b>${PL.rows?total(mine):"–"}</b> pts</span></div><div class="games">${btn("quiz")}${btn("trio")}<button data-open="practice">Survival ∞</button></div>${goalBar()}</div>`}

function questionCard(g){const G=GAMES[g],st=state(g),qs=asks(g),i=st.seen,done=doneToday(g);
  if(done)return card(G.title,`<p class="score">${done.correct} of ${G.n}</p><p>+${done.points} points. Come back tomorrow.</p>`);
  if(qs.length<G.n)return card(G.title,`<small>${g=="trio"?"The question bank has not loaded. Run the bank SQL file in Supabase, then reopen ServiceOS.":"The menu needs more items with details before the quiz can start."}</small>`);
  if(i>=G.n){const right=qs.filter((q,k)=>st.picks[k]==q.right).length;
    return card("Finished!",`<p class="score">${right} of ${G.n}</p><p>${!PL.busy&&PL.msg?PL.msg:"Saving your score…"}</p><button class="go" data-playsend="${g}" ${PL.busy?"disabled":""}>Save score</button>`)}
  const q=qs[i],pick=st.picks[i];
  return card(`${q.label||"Question"} · ${i+1} of ${G.n}`,`<div class="dots">${qs.map((x,k)=>`<i class="${st.picks[k]===undefined?"":st.picks[k]==x.right?"hit":"miss"}"></i>`).join("")}</div><p>${q.ask}</p>${q.img?`<img src="${q.img}" alt="Menu item to identify">`:""}${q.options.map((o,k)=>`<button class="opt ${pick===undefined?"":o==q.right?"hit":o==pick?"miss":""}" data-play="${k}" data-g="${g}">${o}</button>`).join("")}${pick===undefined?"":`<p role="status"><b>${pick==q.right?"✅ Correct!":"❌ Not quite."}</b> ${pick==q.right?"":"The answer is: "+q.right+"."}${q.why?"<br>"+q.why:""}${q.about&&q.kind!="allergen"&&q.about.a?`<br><span class="w">Allergens: ${q.about.a}</span>`:""}</p><button class="go" data-playnext="${g}">${i==G.n-1?"See my score":"Next"}</button>`}`)}
function answer(g,k){const st=state(g);if(st.picks[st.seen]!==undefined)return;st.picks[st.seen]=asks(g)[st.seen].options[k];playSave(g,st);draw()}
function nextQuestion(g){const st=state(g);st.seen++;playSave(g,st);draw();if(st.seen>=GAMES[g].n)sendScore(g);else scrollTo(0,0)}
async function sendScore(g){if(PL.busy)return;const st=state(g),qs=asks(g);
  PL.busy=true;PL.msg="";draw();
  try{await post(GAMES[g].rpc,{p_correct:qs.filter((q,k)=>st.picks[k]==q.right).length});await loadPlay();
    PL.busy=false;if(!doneToday(g))throw 0;draw();burst()}
  catch(e){PL.busy=false;PL.msg="Score not saved yet. Check your connection.";draw()}}
function burst(){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  for(let i=0;i<24;i++){const e=document.createElement("span");e.className="confetti";e.textContent=["🎉","⭐","✨","🎊"][i%4];
    e.style.left=Math.random()*95+"vw";e.style.animationDelay=Math.random()*.5+"s";document.body.append(e);setTimeout(()=>e.remove(),2600)}}

function leaderboard(){const from=PL.span=="week"?monday(today()):today().slice(0,7)+"-01";
  const list=STAFF.map(([name,role])=>{const email=staffEmail(name);return{name,role,pts:total((PL.rows||[]).filter(r=>r.email==email&&r.day>=from)),streak:streak(email)}})
    .filter(x=>x.pts).sort((a,b)=>b.pts-a.pts||a.name.localeCompare(b.name));
  return card("Leaderboard",`<div class="roles">${[["week","This week"],["month","This month"]].map(([k,l])=>`<button data-board="${k}" class="${PL.span==k?"on":""}">${l}</button>`).join("")}</div>`+
    (list.map(x=>{const rank=list.findIndex(y=>y.pts==x.pts);return `<div class="row ${staffEmail(x.name)==staffEmail(SESSION.name)?"me":""}"><span><b>${["🥇","🥈","🥉"][rank]||rank+1+"."} ${esc(x.name)}</b><br><small>${x.role}${x.streak>1?` · 🔥 ${x.streak}`:""}</small></span><b>${x.pts}</b></div>`}).join("")||`<small>${PL.rows?"No scores yet. Be the first!":"Loading…"}</small>`))}
function teamToday(){const played=playedToday(),on=onShift(),yes=on.filter(s=>played.has(staffEmail(s[0]))),no=on.filter(s=>!played.has(staffEmail(s[0])));
  return card("Team today",`<div class="row"><span>Played, of those on shift</span><b>${yes.length} of ${on.length}</b></div>${no.length?`<p><small>Still to play: ${no.map(s=>esc(s[0])).join(", ")}</small></p>`:""}`)}
function playView(){if(stale(PL))loadPlay();if(!TR.rows&&stale(TR))loadTraining();
  return (PL.msg&&!PL.rows?.length?`<p class="w" role="status">${PL.msg}</p>`:"")+
    `<div class="roles">${Object.entries(GAMES).map(([g,G])=>`<button data-open="${g}" class="${PL.game==g?"on":""}">${G.title}${doneToday(g)?" ✓":""}</button>`).join("")}<button data-open="practice" class="${PL.game=="practice"?"on":""}">Survival ∞</button></div>`+
    (!PL.rows?card("Daily challenge","<small>Loading…</small>"):PL.game=="practice"?practiceCard():questionCard(PL.game))+goalBar()+winner()+
    (PL.game=="practice"?survivalBoard():"")+leaderboard()+
    card("My badges",`<div class="badges">${badges().map(([i,n,got])=>`<span class="${got?"got":""}"><i>${i}</i><small>${n}${got?" ✓":""}</small></span>`).join("")}</div>`)+
    (lead()?teamToday():"")}
