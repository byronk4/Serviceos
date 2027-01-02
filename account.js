// Change your own PIN. The current PIN is checked first.
let PIN={msg:"",busy:false};
const weakPin=p=>/^(\d)\1{5}$/.test(p)||"01234567890".includes(p)||"09876543210".includes(p);
const pinCard=()=>card("Change your PIN",`<form data-pinform="1">${[["pin_old","Current PIN","current-password"],["pin_new","New 6-digit PIN","new-password"],["pin_again","New PIN again","new-password"]].map(([id,l,a])=>`<label><small>${l}</small><input id="${id}" type="password" inputmode="numeric" maxlength="6" autocomplete="${a}" ${PIN.busy?"disabled":""}></label>`).join("")}${PIN.msg?`<p role="status">${PIN.msg}</p>`:""}<button class="go" ${PIN.busy?"disabled":""}>Change PIN</button></form>`);
async function changePin(){const old=$("pin_old").value,pin=$("pin_new").value,again=$("pin_again").value;
  const problem=!/^\d{6}$/.test(pin)?"The new PIN must be 6 digits.":pin!=again?"The new PINs do not match.":pin==old?"Choose a different PIN.":weakPin(pin)?"That PIN is too easy to guess.":"";
  const done=m=>{PIN={msg:m,busy:false};document.activeElement?.blur();draw()};
  if(problem)return done(problem);
  PIN={msg:"Checking…",busy:true};document.activeElement?.blur();draw();
  const wrong=await signIn(SESSION.name,old);if(wrong)return done(wrong.startsWith("Name or PIN")?"Current PIN is not correct.":wrong);
  try{const r=await fetch(SB_URL+"/auth/v1/user",{method:"PUT",headers:{apikey:SB_KEY,Authorization:"Bearer "+SESSION.access,"Content-Type":"application/json"},body:JSON.stringify({password:pin,current_password:old})});
    done(r.ok?"Your PIN is changed.":"PIN not changed. Try a different one.")}catch(e){done("Could not connect. Your PIN was not changed.")}}
