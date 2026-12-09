/* Room-admin actions are validated again by the hosting ship. */
function createRoomAdmin({getState,perform,notify,hasCreatedRooms=()=>false,externalAdmin=()=>false}){
  const $=id=>document.getElementById(id);let signature='',busy=false;
  const connectionKey='ursketch.connection-log.v1';let connectionEvents=[];
  try{const saved=JSON.parse(UrSketchStore.getItem(connectionKey)||'[]');if(Array.isArray(saved))connectionEvents=saved.filter(e=>Number.isFinite(e.at)&&typeof e.event==='string').slice(-50);}catch{}
  function connectionLog(){const list=$('admin-connection-log');if(!list)return;list.replaceChildren(...connectionEvents.slice().reverse().map(e=>{const li=document.createElement('li');li.textContent=new Date(e.at).toLocaleString()+' — '+e.event+(e.host?' · '+e.host:'')+(e.room?' / '+e.room:'')+(e.detail?' · '+e.detail:'');return li;}));$('admin-connection-empty').hidden=!!connectionEvents.length;}
  function recordConnection(entry){connectionEvents.push({at:Date.now(),event:String(entry.event).slice(0,80),host:String(entry.host||'').slice(0,100),room:String(entry.room||'').slice(0,80),detail:String(entry.detail||'').slice(0,180)});connectionEvents=connectionEvents.slice(-50);try{UrSketchStore.setItem(connectionKey,JSON.stringify(connectionEvents));}catch{}connectionLog();}
  if($('admin-connection-clear'))$('admin-connection-clear').onclick=()=>{connectionEvents=[];try{UrSketchStore.removeItem(connectionKey);}catch{}connectionLog();};connectionLog();
  const choices=[['default','Default'],['easy','Easy'],['hard','Hard'],['urbit','Urbit Words'],['milady','Milady Words']];
  const lorem='Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae erat at neque interdum facilisis. Sed posuere, arcu quis commodo tincidunt, justo urna consequat velit, vitae aliquet nisl augue quis ipsum.';
  function row(id,label,disabled=false){const item=document.createElement('div');item.className='word-list-row';const check=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=id;input.disabled=disabled;check.append(input,document.createTextNode(label+(disabled?' (unavailable)':'')));const info=document.createElement('details'),summary=document.createElement('summary'),text=document.createElement('p');summary.textContent='i';summary.setAttribute('aria-label','About '+label);text.textContent=lorem;info.append(summary,text);item.append(check,info);return item;}
  for(const [id,label] of choices)$('admin-word-lists').append(row(id,label,id!=='default'));
  $('admin-word-lists').append(row('custom','Custom word list'));
  $('admin-grant-player').onchange=()=>{$('admin-ship').value=$('admin-grant-player').value;};
  $('admin-grant').onclick=()=>{const player=$('admin-ship').value.trim();if(!/^~[a-z]+(?:-+[a-z]+)*$/.test(player)){$('admin-status').textContent='Enter a valid Urbit ID, including ~.';return;}void act('admin-access',{player,revoked:false});};
  $('admin-length').onchange=()=>{const value=$('admin-length').value;$('admin-custom-length').hidden=value!=='custom';if(getState()?.mode==='unveil')void act('unveil-length',{seconds:Number(value)});};
  $('admin-reset-timer').onclick=()=>act('reset-timer');
  $('admin-extend-rounds').onclick=()=>{const state=getState(),rounds=Number($('admin-round-count').value);if(!Number.isInteger(rounds)||rounds<Math.max(10,state?.rounds||10,(state?.turn||0)+1)||rounds>1000){$('admin-status').textContent='Choose a whole number at least as large as the current game, up to 1,000 rounds.';return;}void act('round-count',{rounds,reset:false});};
  $('admin-reset-rounds').onclick=()=>act('round-count',{rounds:10,reset:true});
  let resetTarget=null;
  $('admin-end-game').onclick=()=>{const state=getState();if(!state?.admin||busy)return;resetTarget=JSON.stringify([state.host,state.id,state.title,state.token]);$('admin-reset-confirm').showModal();};
  $('admin-reset-no').onclick=()=>{$('admin-reset-confirm').close();resetTarget=null;};
  $('admin-reset-yes').onclick=()=>{const state=getState();$('admin-reset-confirm').close();if(state?.admin&&resetTarget===JSON.stringify([state.host,state.id,state.title,state.token]))void act('end-game');resetTarget=null;};
  async function act(action,data={}){if(busy)return;busy=true;$('admin-length').disabled=true;$('admin-status').textContent='Applying…';try{await perform(action,data);$('admin-status').textContent=action==='end-game'?'Game ended. Free Draw is open.':action==='round-count'?'Current game round count updated.':action==='unveil-length'?'Unveil time limit updated.':action==='reset-timer'?'Timer reset to the full round length.':action==='admin-access'?'Room-admin access updated.':'Room settings saved.';}catch(e){$('admin-status').textContent=e.message;}finally{busy=false;$('admin-length').disabled=false;render(getState());}}
  $('admin-form').onsubmit=event=>{
    event.preventDefault();const state=getState();if(!state?.admin||busy)return;
    const seconds=Number($('admin-length').value==='custom'?$('admin-seconds').value:$('admin-length').value);
    if(!Number.isInteger(seconds)||seconds<10||seconds>600){$('admin-status').textContent='Choose a round length from 10 to 600 seconds.';return;}
    const enabled=[...$('admin-word-lists').querySelectorAll('input:checked:not(:disabled)')].map(e=>e.value==='custom'?$('admin-custom-list').value:e.value).filter(Boolean);
    if(!enabled.length){$('admin-status').textContent='Select at least one available word list.';return;}
    act('admin',{seconds,enabled});
  };
  $('admin-word-file').onchange=async event=>{
    const file=event.target.files[0];if(!file||busy)return;
    try{
      if(!/\.md$/i.test(file.name)||file.size>256*1024)throw new Error('Choose a Markdown (.md) file up to 256 KB.');
      const words=parseWordList(await file.text());if(words.length<101||words.length>5000)throw new Error('Use 101–5,000 unique words so the last 100 words can stay excluded.');
      const id='custom-'+(file.name.replace(/\.md$/i,'').toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,30)||'words');
      await act('custom-words',{list:id,words});
    }catch(e){$('admin-status').textContent=e.message;}finally{event.target.value='';}
  };
  function render(state){
    const allowed=!!state?.admin;const visible=allowed||hasCreatedRooms()||externalAdmin();$('tab-admin').hidden=!visible;if(!visible&&$('tab-admin').getAttribute('aria-selected')==='true')$('tab-general').click();$('admin-controls').hidden=!allowed;$('admin-unavailable').hidden=allowed;document.body.classList.toggle('room-owner',allowed);
    if(!allowed){signature='';return;}
    $('admin-access-section').hidden=!state.gameAdmin;
    $('admin-end-game').disabled=busy||state.phase==='waiting'&&!state.started;$('admin-reset-timer').disabled=state.phase!=='drawing'||busy;
    const roundControls=['waiting','drawing','reveal'].includes(state.phase);$('admin-extend-rounds').disabled=$('admin-reset-rounds').disabled=busy||!roundControls;$('admin-round-count').min=Math.max(10,state.rounds||10,(state.turn||0)+1);if(document.activeElement!==$('admin-round-count'))$('admin-round-count').value=Math.max(10,state.rounds||10,(state.turn||0)+1);
    const next=JSON.stringify([state.admin,state.gameAdmin,state.phase,busy,state.players.map(p=>[p.ship,p.name])]);if(next===signature)return;signature=next;
    $('admin-access-list').replaceChildren(...(state.admin.access||[]).map(p=>{const row=document.createElement('div');row.className='admin-access-row';const name=document.createElement('span');name.textContent=p.name||p.ship;name.title=p.ship;const button=document.createElement('button');button.type='button';button.textContent=p.protected?'Game admin (permanent)':p.revoked?'Restore room admin':'Revoke room admin';button.disabled=busy||p.protected;button.onclick=()=>act('admin-access',{player:p.ship,revoked:!p.revoked});row.append(name,button);return row;}));
    const unveil=state.mode==='unveil';$('admin-length').replaceChildren(...(unveil?[[30,'30 seconds'],[60,'1 minute'],[120,'2 minutes (default)'],[180,'3 minutes']]:[[120,'120 seconds (default)'],[150,'150 seconds'],[180,'180 seconds'],['custom','Custom length']]).map(([v,label])=>new Option(label,String(v))));$('admin-length-label').textContent=unveil?'Unveil timer':'Round length';$('admin-timer-note').textContent=unveil?'Selecting a time limit saves it immediately and restarts the current round timer. Everyone then has a fixed 20 seconds to guess after the unveil.':'Round length applies to new rounds. Reset timer applies it to the current round.';
    const a=state.admin,standard=(unveil?[30,60,120,180]:[120,150,180]).includes(a.seconds);$('admin-length').value=standard?String(a.seconds):'custom';$('admin-seconds').value=a.seconds;$('admin-custom-length').hidden=standard;
    for(const input of $('admin-word-lists').querySelectorAll('input'))input.checked=!input.disabled&&(a.enabled.includes(input.value)||input.value==='custom'&&a.enabled.some(id=>id.startsWith('custom-')));
    const playerSelect=$('admin-grant-player'),prior=playerSelect.value;playerSelect.replaceChildren(new Option('Select a player…',''),...state.players.map(p=>new Option(`${p.name||p.ship} (${p.ship})`,p.ship)));if(state.players.some(p=>p.ship===prior))playerSelect.value=prior;$('admin-grant').disabled=playerSelect.disabled=busy;
    const select=$('admin-custom-list');select.replaceChildren(...(a.custom||[]).map(list=>new Option(`${list.id.slice(7)} (${list.count} words)`,list.id)));select.disabled=!select.options.length;
    const selected=a.enabled.find(id=>id.startsWith('custom-'));if(selected)select.value=selected;
    const customCheck=document.querySelector('#admin-word-lists input[value=custom]');customCheck.disabled=!select.options.length;customCheck.checked=!!select.options.length&&a.enabled.some(id=>id.startsWith('custom-'));

  }
  return {render,recordConnection};
}
function parseWordList(markdown){
  const words=[];let fenced=false;
  for(let line of markdown.replace(/^\uFEFF/,'').split(/\r?\n/)){
    if(/^\s*```/.test(line)){fenced=!fenced;continue;}if(fenced||/^\s*(#|>|<!--|---|\|)/.test(line)||!line.trim())continue;
    line=line.trim().replace(/^(?:[-*+]\s+(?:\[[ xX]\]\s*)?|\d+[.)]\s+)/,'').replace(/^`(.+)`$/,'$1').toLowerCase();
    if(line.length>64||/[^\x20-\x7e]/.test(line))throw new Error('Each word must be 1–64 plain-text characters, one word or phrase per line.');
    if(line)words.push(line);
  }
  return [...new Set(words)];
}
