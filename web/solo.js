/* A solo canvas persisted by the player's own ship; saving is always explicit. */
function createSoloStudio({self,subscribe,unsubscribe,perform,archive,profile,drawing,audio,notify,fit,onLeave,onPresence}){
 const $=id=>document.getElementById(id);let active=false,ready=false,sub=null,opening=null,data=null,expanded=false,banner=false,epoch=0;
 const lines=()=>(data?.lines||[]).map(line=>UrSketchWire.unpack(line));
 function log(text){const p=document.createElement('p');p.textContent=text;$('messages').append(p);$('messages').scrollTop=$('messages').scrollHeight;}
 function render(){
  if(!active||!data)return;
  $('players').querySelector('.player-name').textContent=profile().name;
  $('classic-round').textContent='Free Draw by '+profile().name;$('round').textContent=$('classic-round').textContent;
  $('solo-prompt').textContent=data.prompt||'Generate a prompt.';$('solo-prompt').disabled=!ready;
  $('solo-banner-word').textContent=data.prompt||'';$('artist-banner').hidden=!banner||!data.prompt;
  $('solo-banner-word').hidden=!banner||!data.prompt;
  drawing().render(lines(),`solo/${self}`,[]);fit();
 }
 function toggle(){expanded=!expanded;document.body.classList.toggle('solo-expanded',expanded);$('solo-expand').setAttribute('aria-expanded',String(expanded));$('solo-expand').textContent='Users & Chat '+(expanded?'▾':'▸');if(expanded)$('guess').focus({preventScroll:true});}
 async function open(){
  if(active)return;const request=++epoch;active=true;ready=false;expanded=false;banner=false;data=null;
  document.body.classList.add('playing','is-artist','solo');document.body.classList.remove('solo-expanded');
  $('lobby').hidden=true;$('game').hidden=false;$('studio-toolbar').hidden=$('tools').hidden=false;
  $('solo-controls').hidden=$('solo-save-panel').hidden=$('solo-prompt').hidden=false;
  for(const id of ['game-finale','artist-secret','round-controls','hint-display','host-start','guest-wait','auto-wait','free-draw-note','artist-instructions'])$(id).hidden=true;
  $('artist-banner').hidden=true;$('messages').replaceChildren();$('chat-messages').replaceChildren();
  $('solo-expand').setAttribute('aria-expanded','false');$('solo-expand').textContent='Users & Chat ▸';
  const me=profile(),row=document.createElement('li');row.className='me';row.dataset.ship=self;
  const picture=document.createElement('span');picture.className='player-avatar';picture.append(createCharacter(me.avatar));const name=document.createElement('span');name.className='player-name';name.textContent=me.name;row.append(picture,name);$('players').replaceChildren(row);
  $('guess').value='';$('guess').disabled=false;$('guess').dataset.sendLocked='false';$('guess').placeholder='Chat on your canvas…';$('guess-form').querySelector('button').disabled=false;
  $('game-status').textContent='';$('classic-player-count').textContent='1';$('player-count').textContent='1';$('select-game-chat').textContent='Chat';$('drawing-status').textContent='Your canvas is kept on your Urbit. Use Save to keep a screenshot.';
  audio()?.park();audio()?.activate();void onPresence();
  try{opening=subscribe(packet=>{if(!active||request!==epoch||packet.kind!=='solo')return;data=packet;ready=true;render();});const id=await opening;if(!active||request!==epoch){await unsubscribe(id);return;}sub=id;log('Free Draw stays on your ship. Generate a prompt, or draw anything you like.');}
  catch(e){if(!active||request!==epoch)return;ready=false;notify('Could not open your ship’s canvas: '+e.message);await leave();onLeave();}
  finally{opening=null;}
 }
 async function leave(){if(!active)return;await drawing().flushAll();epoch++;active=ready=false;banner=false;if(sub!==null)void unsubscribe(sub).catch(()=>{});sub=null;data=null;document.body.classList.remove('solo','solo-expanded');$('select-game-chat').textContent='Game';$('players').replaceChildren();$('messages').replaceChildren();$('chat-messages').replaceChildren();for(const id of ['solo-controls','solo-save-panel','solo-prompt','solo-banner-word'])$(id).hidden=true;drawing().cancel();}
 async function save(){
  const button=$('solo-save');if(!ready||button.disabled)return;button.disabled=true;
  try{await drawing().flushAll();const record=structuredClone(data),me=profile(),frozen=UrSketchArchive.freeze(),screen=await frozen.render(),id='solo-'+crypto.randomUUID();
   const entry={id,host:self,room:'solo',title:'Free Draw',round:0,rounds:0,token:record.revision,at:Date.now(),artist:self,name:me.name,answer:record.prompt||'Free Draw',kind:'solo-free-draw',localOnly:true,captureVersion:2,lines:record.lines.map(l=>UrSketchWire.pack(UrSketchWire.unpack(l))),players:[{ship:self,name:me.name,score:0,avatar:me.avatar}],guesses:[],snapshot:screen.png,thumbnail:screen.thumbnail,theme:screen.theme,width:screen.width,height:screen.height};
   await archive(entry);notify('Drawing saved on your Urbit. Find it in Settings → Social.');
  }catch(e){notify('Could not save your drawing: '+e.message);}finally{button.disabled=false;}
 }
 $('solo-expand').onclick=toggle;$('solo-save').onclick=()=>void save();
 $('solo-prompt').onclick=async()=>{if(!ready)return;$('solo-prompt').disabled=true;try{await perform('prompt');banner=true;render();void audio()?.play('YourTurnToDraw');log('Your prompt: '+data.prompt);}catch(e){notify(e.message);}finally{$('solo-prompt').disabled=!ready;}};
 return{open,leave,toggle,save,get active(){return active;},get ready(){return ready;},get data(){return data;},send:async(action,packet)=>{if(!active||!ready)throw Error('Your solo canvas is not connected.');await perform(action,{...packet,lines:packet?.lines?.map(l=>UrSketchWire.pack(l))});},drew(){banner=false;$('artist-banner').hidden=true;},chat(text){log(profile().name+': '+text);},reconnect:async()=>{if(!active)return;const request=++epoch;ready=false;try{const id=await subscribe(packet=>{if(active&&request===epoch&&packet.kind==='solo'){data=packet;ready=true;render();}});if(!active||request!==epoch)void unsubscribe(id).catch(()=>{});else sub=id;}catch(e){if(active&&request===epoch)notify('Solo canvas reconnecting: '+e.message);}},refresh(){if(active)render();}};
}
