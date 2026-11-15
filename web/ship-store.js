/* Private preferences live on this ship. Browser storage is read only for migration. */
const UrSketchStore=(()=>{
  const boot=window.URSKETCH_SAVED_DATA||{},cache={...(boot.data||{})},pending=new Map();
  let timer=null,inflight=null,retry=0,revision=0,profileSaving=false,status='Saved on your ship.';
  function announce(text){status=text;window.dispatchEvent(new CustomEvent('ursketch:save-status',{detail:text}));}
  function canonical(snapshot){
    const ship=snapshot.ship;if(!ship)return;
    if(snapshot.name){const key=`ursketch.players.${ship}`;let names=[];try{names=JSON.parse(cache[key]||'{}').names||[];}catch{}if(!Array.isArray(names))names=[];cache[key]=JSON.stringify({active:snapshot.name,names:[...new Set([...names,snapshot.name])].slice(-20)});}
    let draft=false;try{draft=JSON.parse(cache[`ursketch.character.${ship}`]||'null')?.pending===true;}catch{}
    if(snapshot.avatar&&!draft)cache[`ursketch.character.${ship}`]=JSON.stringify({value:snapshot.avatar,pending:false});
  }
  canonical(boot);
  const legacyKeys=[];try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith('ursketch.'))legacyKeys.push(key);}}catch{}
  function clearLegacy(){if(!boot.ship)return;try{for(const key of legacyKeys)localStorage.removeItem(key);legacyKeys.length=0;}catch{}}
  function schedule(){clearTimeout(timer);timer=setTimeout(()=>void flush().catch(()=>{}),450);}
  function write(key,value){if(!key.startsWith('ursketch.'))throw new Error('Invalid preference key');if((cache[key]??null)===value)return;revision++;if(value===null)delete cache[key];else cache[key]=value;pending.set(key,value);announce('Saving to your ship…');schedule();}
  async function flush(){
    clearTimeout(timer);if(inflight){await inflight;if(pending.size)return flush();return;}
    if(!pending.size)return;
    inflight=(async()=>{
      while(pending.size){
        const batch={};let bytes=2;
        for(const [key,value] of pending){const size=new TextEncoder().encode(JSON.stringify({[key]:value})).length;if(Object.keys(batch).length&&(bytes+size>58000||Object.keys(batch).length>=48))break;batch[key]=value;bytes+=size;}
        const response=await fetch('/apps/ursketch/preferences',{method:'POST',headers:{'Content-Type':'application/json','X-UrSketch-Preferences':'1'},body:JSON.stringify(batch),keepalive:true,signal:AbortSignal.timeout(30000)});
        if(!response.ok)throw new Error('Ship returned HTTP '+response.status);
        for(const [key,value] of Object.entries(batch))if(pending.get(key)===value)pending.delete(key);
      }
      retry=0;clearLegacy();announce('Saved on your ship.');
    })().catch(error=>{announce('Could not save to your ship yet. Retrying…');clearTimeout(timer);timer=setTimeout(()=>void flush().catch(()=>{}),Math.min(30000,2000*2**Math.min(retry++,4)));throw error;}).finally(()=>{inflight=null;});
    return inflight;
  }
  async function refresh(){
    if(document.hidden||profileSaving)return;
    try{await flush();const started=revision;const response=await fetch('/apps/ursketch/preferences',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)return;const snapshot=await response.json();if(started!==revision||profileSaving)return;
      for(const key of Object.keys(cache))if(!pending.has(key)&&!Object.hasOwn(snapshot.data||{},key))delete cache[key];
      for(const [key,value] of Object.entries(snapshot.data||{}))if(!pending.has(key))cache[key]=value;
      canonical(snapshot);window.dispatchEvent(new CustomEvent('ursketch:ship-sync',{detail:snapshot}));
    }catch{}
  }
  if(!cache['ursketch.shipMigration.v1']){
    const before=pending.size;try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith('ursketch.')&&!Object.hasOwn(cache,key))write(key,localStorage.getItem(key));}}catch{}
    if(pending.size>before)write('ursketch.shipMigration.v1','true');
  }
  if(!pending.size)clearLegacy();
  window.addEventListener('pagehide',()=>void flush().catch(()=>{}));
  window.addEventListener('focus',()=>void refresh());
  async function rename(name){
    if(typeof name!=='string'||!name.trim()||new TextEncoder().encode(name).length>96||/[\x00-\x1f\x7f]/.test(name))throw new Error('Enter a name without control characters, using at most 96 bytes.');
    profileSaving=true;revision++;
    let response;try{response=await fetch('/apps/ursketch/profile',{method:'POST',headers:{'Content-Type':'application/json','X-UrSketch-Preferences':'1'},body:JSON.stringify({name}),signal:AbortSignal.timeout(30000)});}finally{profileSaving=false;revision++;}
    if(!response.ok)throw new Error('Your ship could not save the name. Please retry.');await refresh();
  }
  return{rename,getItem:key=>cache[key]??null,setItem:(key,value)=>write(key,String(value)),removeItem:key=>write(key,null),flush,refresh,get status(){return status;},get ship(){return boot.ship;}};
})();
