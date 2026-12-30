// The only place state is read or saved. Connect Supabase here later.
const DataService={
  load(fresh){try{return JSON.parse(localStorage.serviceos2)||fresh}catch(e){return fresh}},
  save(state){try{localStorage.serviceos2=JSON.stringify(state)}catch(e){}}
};
