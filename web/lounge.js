/* The browser chat is the native Groups Lounge channel on this player's ship. */
const URSKETCH_LOUNGE_CHANNEL='chat/~sarhut/vjf1fsu';
function createLoungeChat({self,perform,ensureGroups,onMessages,onStatus,active=()=>true}){
  const group='~sarhut/v1ptuanl',postsPath='/~/scry/channels/v1/chat/~sarhut/vjf1fsu/posts/newest/30/post.json';
  let opening=null,ready=false,timer=null,lastSent=0,stopped=false,installRequested=false,lastRefresh=0,refreshing=null;
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function get(path){const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
  function inline(value){
    if(typeof value==='string')return value;if(Array.isArray(value))return value.map(inline).join('');if(!value||typeof value!=='object')return '';
    for(const key of ['bold','italics','italic','strike','code','inline','content'])if(Object.hasOwn(value,key))return inline(value[key]);
    if(value.link)return inline(value.link.content||value.link.text||value.link);if(value.ship)return value.ship;
    return '';
  }
  function story(content){return (Array.isArray(content)?content:[]).map(v=>v.inline?inline(v.inline):v.block?'[Attachment]':'').filter(Boolean).join('\n');}
  function parse(data){return Object.entries(data.posts||{}).filter(([,p])=>p?.essay).map(([id,p])=>({id,ship:typeof p.essay.author==='string'?p.essay.author:p.essay.author?.ship,text:story(p.essay.content),at:p.essay.sent})).filter(p=>/^~[a-z-]+$/.test(p.ship||'')).sort((a,b)=>(a.at||0)-(b.at||0));}
  function refresh(){if(refreshing)return refreshing;refreshing=(async()=>{const messages=parse(await get(postsPath));ready=true;lastRefresh=Date.now();onMessages(messages);return messages;})().finally(()=>refreshing=null);return refreshing;}
  function schedule(){clearTimeout(timer);if(stopped)return;timer=setTimeout(async()=>{try{if(active())await refresh();}catch{ready=false;onStatus('Lounge unavailable. Retry.',true);}finally{schedule();}},5000);}
  async function connect(){
    if(opening)return opening;if(stopped)return;if(ready&&Date.now()-lastRefresh<30000){schedule();return;}
    opening=(async()=>{
      try{await refresh();onStatus('');schedule();return;}catch{}
      onStatus('Connecting to the Lounge…');const deadline=Date.now()+600000;let groups;
      for(;;){
        try{groups=await get('/~/scry/groups/v3/groups.json');break;}
        catch(e){if(!installRequested){installRequested=true;onStatus('Preparing Groups on your ship…');await ensureGroups();}if(Date.now()>=deadline)throw new Error('Groups is still preparing. Retry when it is ready.');await pause(2500);}
      }
      if(!groups[group]?.seats?.[self]){
        onStatus('Joining the urSketch Lounge…');await perform('groups','group-join',{flag:group,'join-all':true});
        while(!groups[group]?.seats?.[self]){if(Date.now()>=deadline)throw new Error('The Lounge has not confirmed membership yet. Retry.');await pause(2000);groups=await get('/~/scry/groups/v3/groups.json');}
      }
      // This channel is not configured for automatic joining in Groups.
      let joined=false;try{await refresh();joined=true;}catch{}
      if(!joined){await perform('channels','channel-action',{channel:{nest:URSKETCH_LOUNGE_CHANNEL,action:{join:group}}});
        for(;;){try{await refresh();break;}catch(e){if(Date.now()>=deadline)throw new Error('The Lounge channel is still syncing. Retry.');await pause(2000);}}
      }
      onStatus('');schedule();
    })().catch(e=>{ready=false;onStatus(e.message||'Lounge unavailable. Retry.',true);throw e;}).finally(()=>{opening=null;});
    return opening;
  }
  async function send(text){
    if(!ready)throw new Error('Wait for the Lounge to connect.');
    if(!text.trim()||new TextEncoder().encode(text).length>240||/[\u0000-\u001f\u007f]/.test(text))throw new Error('Use at most 240 bytes of plain text.');
    const sent=Math.max(Date.now(),lastSent+1);lastSent=sent;
    await perform('channels','channel-action',{channel:{nest:URSKETCH_LOUNGE_CHANNEL,action:{post:{add:{content:[{inline:[text]}],author:self,sent,'kind-data':{chat:null}}}}}});
    void refresh().catch(()=>{});
  }
  return{connect,refresh,send,stop(){stopped=true;clearTimeout(timer);},get ready(){return ready;}};
}
