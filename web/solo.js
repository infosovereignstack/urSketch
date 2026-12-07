/* Host-owned Free Draw; canvas privacy and invitation checks also run in Gall. */
function createSoloStudio({self,coordinator,subscribe,unsubscribe,perform,archive,profile,drawing,audio,notify,fit,onLeave,onPresence,beforeOpen=async()=>{},onDirectory=()=>{},onRecovery=()=>{},inspect=()=>{}}){
 const $=id=>document.getElementById(id);let active=false,ready=false,sub=null,data=null,expanded=false,banner=false,epoch=0,target={host:self,session:0},service=null,eventsSub=null,invitationsSub=null,recoverySub=null,directorySub=null,directoryRetry=null,directoryWork=null,serviceEpoch=0,recovery=null,invites=[],rooms=[];
 const pending=new Map(),invited=new Set(),friendListings=new Map();let friendPeers=[];
 const own=()=>target.host===self;
 const lines=()=>(data?.lines||[]).map(l=>UrSketchWire.unpack(l));
 const presence=()=>active&&data?{host:target.host,room:`free-draw-${data.access}-${data.session}`,title:'Free Draw'}:null;
 const roomInfo=()=>active&&data?{...presence(),mode:'free-draw',session:data.session,access:data.access,players:(data.players||[]).map(p=>p.ship)}:null;
 function log(text){const p=document.createElement('p');p.textContent=text;$('messages').append(p);$('messages').scrollTop=$('messages').scrollHeight;}
 function renderInvites(){
  const holder=$('studio-invitations');if(!holder)return;holder.replaceChildren();$('studio-invitations-section').hidden=!invites.length;
  for(const invite of invites){const row=document.createElement('div');row.className='studio-invitation';const name=document.createElement('span');name.textContent=`${invite.name} invited you to Free Draw.`;const join=document.createElement('button');join.type='button';join.textContent='Join Free Draw';join.onclick=async()=>{join.disabled=true;try{await open({host:invite.host,session:invite.session});$('friends-dialog').close();await raw('dismiss-invite',{ship:invite.host});}catch(e){notify(e.message);}finally{join.disabled=false;}};const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='Dismiss';dismiss.onclick=()=>void raw('dismiss-invite',{ship:invite.host}).catch(e=>notify(e.message));row.append(name,join,dismiss);holder.append(row);}
  for(const dot of document.querySelectorAll('.studio-invite-dot'))dot.hidden=!invites.length;
 }
 async function raw(action,packet={}){return perform(action,{...packet,host:packet.host||self});}
 async function start(){
  if(service)return service;const generation=++serviceEpoch;
  async function watch(path,handler,destination=self){const id=await subscribe(path,packet=>{if(generation===serviceEpoch)handler(packet);},destination);if(generation!==serviceEpoch){void unsubscribe(id).catch(()=>{});return null;}return id;}
  service=(async()=>{
   const eventId=await watch('/events',packet=>{if(packet.kind==='studio-ack'){const p=pending.get(packet.request);if(p){clearTimeout(p.timer);pending.delete(packet.request);packet.ok?p.resolve():p.reject(Error('The Free Draw host did not allow this action. Its access setting or session may have changed.'));}}});
   if(generation!==serviceEpoch)return;eventsSub=eventId;
   const invitationId=await watch('/invitations',packet=>{if(packet.kind==='studio-invitations'){invites=packet.entries||[];renderInvites();}});
   if(generation!==serviceEpoch)return;invitationsSub=invitationId;
   const recoveryId=await watch('/studio',packet=>{if(!['studio','solo'].includes(packet.kind))return;recovery=packet.until>Date.now()?{host:self,session:packet.session,until:packet.until}:null;onRecovery();});
   if(generation!==serviceEpoch)return;recoverySub=recoveryId;
   // Remote discovery never delays opening a local canvas.
   void discoverDirectory(generation);
  })().catch(error=>{if(generation===serviceEpoch)service=null;throw error;});return service;
 }
 function discoverDirectory(generation=serviceEpoch){
  if(generation!==serviceEpoch||directorySub!==null)return Promise.resolve();
  if(directoryWork?.generation===generation)return directoryWork.promise;
  clearTimeout(directoryRetry);directoryRetry=null;
  const job={generation,promise:null};directoryWork=job;
  job.promise=(async()=>{
   try{const id=await subscribe('/directory',packet=>{if(generation===serviceEpoch&&packet.kind==='studio-directory'){rooms=packet.rooms||[];onDirectory(rooms);}},coordinator);if(generation!==serviceEpoch){void unsubscribe(id).catch(()=>{});return;}directorySub=id;}
   catch{if(generation===serviceEpoch)directoryRetry=setTimeout(()=>void discoverDirectory(generation),30000);}
   finally{if(directoryWork===job)directoryWork=null;}
  })();return job.promise;
 }
 function setFriends(peers){
  friendPeers=peers||[];const wanted=new Set(friendPeers.filter(p=>p.stage==='friend'&&p.ship!==self&&(p.presence?.expires>Date.now()||friendListings.get(p.ship)?.room?.expires>Date.now())).map(p=>p.ship));
  for(const [ship,entry] of friendListings)if(!wanted.has(ship)){friendListings.delete(ship);if(entry.id!==null)void unsubscribe(entry.id).catch(()=>{});}
  for(const ship of wanted){if(friendListings.has(ship))continue;const entry={id:null,room:null};friendListings.set(ship,entry);void subscribe(`/listing/${self}`,packet=>{if(friendListings.get(ship)!==entry||packet.kind!=='studio-listing')return;const r=packet.room;entry.room=r?.host===ship&&r.access==='friends'&&r.expires>Date.now()?r:null;onDirectory();},ship).then(id=>{if(friendListings.get(ship)===entry)entry.id=id;else void unsubscribe(id).catch(()=>{});}).catch(()=>{if(friendListings.get(ship)===entry)friendListings.delete(ship);onDirectory();});}
  onDirectory();
 }
 async function command(action,packet={},destination=target){
  const request=crypto.randomUUID(),body={...profile(),...packet,host:destination.host,session:destination.session||0,request};
  if(destination.host===self)return perform(action,body);
  await start();const work=new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(request);reject(Error('The Free Draw host has not confirmed the action. Check the connection before retrying.'));},60000);pending.set(request,{resolve,reject,timer});});
  try{await Promise.all([work,perform(action,body)]);}catch(e){const p=pending.get(request);if(p){clearTimeout(p.timer);pending.delete(request);p.reject(e);}throw e;}

 }
 // Canvas protocol 2 sends draw batches and canvas-free updates; hosts that
 // refuse the /v2 path send the full canvas every time (protocol 1).
 async function watchCanvas(request){
  const base=own()?'/studio':`/studio/${self}/${target.session}`,handler=packet=>receive(packet,request);
  try{return await subscribe(base+'/v2',handler,target.host);}
  catch(e){if(!/host could not open|host stopped sending/.test(e.message))throw e;return subscribe(base,handler,target.host);}
 }
 function resync(){if(!active||!ready)return;void command('sync').catch(()=>{});}
 function receive(packet,request){
  if(!active||request!==epoch)return;
  if(packet.kind==='studio-chat'){log(packet.name+': '+packet.text);return;}
  if(packet.kind==='studio-draw'){
   if(data&&packet.session===data.session&&packet.revision<=data.revision)return;
   if(!data||packet.session!==data.session||packet.from!==(data.lines||[]).length){resync();return;}
   data={...data,lines:[...(data.lines||[]),...packet.lines],authors:{...(data.authors||{}),...(packet.authors||{})},revision:packet.revision};render();return;
  }
  if(packet.kind==='studio-meta'){
   if(!data||packet.session!==data.session||packet.count!==(data.lines||[]).length){resync();if(!data)return;}
   packet={...packet,kind:'studio',lines:data.lines,authors:data.authors};
  }
  if(!['studio','solo'].includes(packet.kind))return;
  if(!own()&&packet.session!==target.session){void closeExpired('This Free Draw session has ended.');return;}
  if(packet.until===0&&packet.kind==='studio'){void closeExpired('Your Free Draw expired. Start a new canvas or continue a saved drawing.');return;}
  data=packet;target.session=packet.session||target.session;ready=true;render();
 }
 function render(){
  if(!active||!data)return;
  const players=data.players?.length?data.players:[{ship:self,...profile()}],holder=$('players');holder.replaceChildren(...players.map(p=>{const row=document.createElement('li');row.className=p.ship===self?'me':'';row.dataset.ship=p.ship;row.tabIndex=0;row.onclick=()=>inspect(p);row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect(p);}};const picture=document.createElement('span');picture.className='player-avatar';picture.append(createCharacter(p.avatar));const name=document.createElement('span');name.className='player-name';name.textContent=p.name||p.ship;row.append(picture,name);return row;}));
  const owner=players.find(p=>p.ship===target.host),label=owner?.name||(!own()?target.host:profile().name);$('classic-round').textContent='Free Draw by '+label;$('round').textContent=$('classic-round').textContent;
  $('classic-player-count').textContent=players.length;$('player-count').textContent=players.length;
  $('solo-prompt').hidden=!!data.prompt;$('solo-word').hidden=!data.prompt;$('solo-word').textContent=data.prompt||'';$('solo-regenerate').hidden=!data.prompt;$('solo-prompt').disabled=$('solo-regenerate').disabled=!ready;
  for(const radio of $('solo-visibility').querySelectorAll('input')){radio.checked=radio.value===(data.access||'private');radio.disabled=!own();}
  $('solo-banner-word').textContent=data.prompt||'';$('artist-banner').hidden=!banner||!data.prompt;$('solo-banner-word').hidden=!banner||!data.prompt;
  drawing().render(lines(),`free-draw/${target.host}/${target.session}`,Object.entries(data.authors||{}).filter(([,ship])=>ship===self).map(([id])=>id));fit();void onPresence(presence());
 }
 function toggle(){expanded=!expanded;document.body.classList.toggle('solo-expanded',expanded);$('solo-expand').setAttribute('aria-expanded',String(expanded));$('solo-expand').textContent=(expanded?'▾':'▸')+' Users & Chat';if(expanded)$('guess').focus({preventScroll:true});}
 async function open(destination={host:self}){
  if(active)await leave();const request=++epoch;await beforeOpen();await start();if(request!==epoch)return;
  target={host:destination.host||self,session:destination.session||0};active=true;ready=false;expanded=false;banner=false;data=null;invited.clear();
  document.body.classList.add('playing','is-artist','solo');document.body.classList.remove('solo-expanded');$('lobby').hidden=true;$('game').hidden=false;$('studio-toolbar').hidden=$('tools').hidden=false;
  for(const id of ['solo-controls','solo-save-panel','solo-word-area'])$(id).hidden=false;
  for(const id of ['game-finale','artist-secret','round-controls','hint-display','host-start','guest-wait','auto-wait','free-draw-note','artist-instructions'])$(id).hidden=true;
  $('artist-banner').hidden=true;$('messages').replaceChildren();$('chat-messages').replaceChildren();$('solo-expand').setAttribute('aria-expanded','false');$('solo-expand').textContent='▸ Users & Chat';
  $('guess').value='';$('guess').disabled=false;$('guess').dataset.sendLocked='false';$('guess').placeholder='Chat in Free Draw…';$('guess-form').querySelector('button').disabled=false;$('game-status').textContent='';$('select-game-chat').textContent='Chat';$('drawing-status').textContent='Save keeps a screenshot on your Urbit.';
  audio()?.park();audio()?.activate();
  try{await command(own()?'open':'join');if(!active||epoch!==request)return;const id=await watchCanvas(request);if(!active||epoch!==request){void unsubscribe(id);return;}sub=id;log('Free Draw. Use Save to keep a screenshot.');}
  catch(e){if(!active||epoch!==request)return;notify('Could not open Free Draw: '+e.message);await cleanup();onLeave();throw e;}
 }
 async function cleanup(){epoch++;active=ready=false;banner=false;if(sub!==null)void unsubscribe(sub).catch(()=>{});sub=null;data=null;document.body.classList.remove('solo','solo-expanded');$('select-game-chat').textContent='Game';for(const id of ['players','messages','chat-messages'])$(id).replaceChildren();for(const id of ['solo-controls','solo-save-panel','solo-word-area','solo-banner-word'])$(id).hidden=true;drawing().cancel();onRecovery();}
 async function leave(){if(!active){epoch++;return;}await drawing().flushAll();try{if(data)await command('leave');}catch(e){notify(e.message);}finally{await cleanup();}}
 async function closeExpired(message){if(!active)return;notify(message);await cleanup();onLeave();}
 async function save(){const button=$('solo-save');if(!ready||button.disabled)return;button.disabled=true;try{await drawing().flushAll();const record=structuredClone(data),me=profile(),id='solo-'+crypto.randomUUID();const entry={id,host:self,room:'solo',title:'Free Draw',round:0,rounds:0,token:record.revision,at:Date.now(),artist:self,name:me.name,answer:record.prompt||'Free Draw',kind:'solo-free-draw',localOnly:true,captureVersion:3,lines:record.lines.map(l=>UrSketchWire.pack(UrSketchWire.unpack(l))),players:record.players||[{ship:self,...me,score:0}],guesses:[],theme:document.body.dataset.theme||'classic',width:Math.round($('canvas').getBoundingClientRect().width),height:Math.round($('canvas').getBoundingClientRect().height)};await archive(entry);notify('Drawing saved on your Urbit. Find it in Settings → Social.');}catch(e){notify('Could not save your drawing: '+e.message);}finally{button.disabled=false;}}
 async function regenerate(){if(!ready)return;$('solo-prompt').disabled=$('solo-regenerate').disabled=true;try{await command('prompt');banner=true;render();void audio()?.play('YourTurnToDraw');}catch(e){notify(e.message);}finally{$('solo-prompt').disabled=$('solo-regenerate').disabled=!ready;}}
 async function continueFrom(entry){await open({host:self});await drawing().flushAll();const id='restored-'+crypto.randomUUID(),imported=(entry.lines||[]).map((raw,i)=>({...UrSketchWire.unpack(raw),id:`${id}:${i}`}));await command('import',{lines:imported.map(l=>UrSketchWire.pack(l)),prompt:entry.answer==='Free Draw'?'':entry.answer||''});}
 $('solo-expand').onclick=toggle;$('solo-save').onclick=()=>void save();$('solo-prompt').onclick=$('solo-regenerate').onclick=()=>void regenerate();
 for(const radio of $('solo-visibility').querySelectorAll('input'))radio.onchange=async()=>{if(!own()||!data)return;try{await command('visibility',{access:radio.value});}catch(e){notify(e.message);render();}};
 setInterval(()=>{if(active&&ready)void command('heartbeat').then(()=>onPresence(presence())).catch(e=>notify(e.message));if(recovery&&recovery.until<=Date.now()){recovery=null;onRecovery();}else if(recovery&&!active)onRecovery();setFriends(friendPeers);},15000);
 return{start,open,leave,toggle,save,continueFrom,renderInvites,setFriends,get active(){return active;},get ready(){return ready;},get data(){return data;},get rooms(){const combined=new Map(rooms.map(r=>[r.host,r]));for(const [ship,entry] of friendListings)if(entry.room?.expires>Date.now())combined.set(ship,entry.room);return [...combined.values()];},get recovery(){return recovery;},get presence(){return presence();},get room(){return roomInfo();},get canInvite(){return active&&ready&&own();},isInvited:ship=>invited.has(ship),async invite(ship){if(!active||!own())throw Error('Open your own Free Draw to invite a friend.');await command('invite',{ship});invited.add(ship);},send:(action,packet)=>{if(!active||!ready)throw Error('Free Draw is not connected.');return command(action,{...packet,lines:packet?.lines?.map(l=>UrSketchWire.pack(l))});},drew(){banner=false;$('artist-banner').hidden=true;},chat:text=>command('chat',{text}).catch(e=>notify(e.message)),async reconnect(){clearTimeout(directoryRetry);directoryRetry=null;directoryWork=null;for(const id of [eventsSub,invitationsSub,recoverySub,directorySub,sub])if(id!==null)void unsubscribe(id).catch(()=>{});eventsSub=invitationsSub=recoverySub=directorySub=sub=null;service=null;for(const entry of friendListings.values())if(entry.id!==null)void unsubscribe(entry.id).catch(()=>{});friendListings.clear();await start();setFriends(friendPeers);if(!active)return;const request=++epoch;ready=false;try{await command(own()?'open':'join');sub=await watchCanvas(request);}catch(e){if(active&&request===epoch)notify(e.message);}},subscriptionLost(id){for(const [ship,entry] of friendListings)if(entry.id===id){friendListings.delete(ship);onDirectory();}if(id===directorySub){directorySub=null;rooms=[];onDirectory(rooms);clearTimeout(directoryRetry);directoryRetry=setTimeout(()=>void discoverDirectory(),10000);}if(id===sub)void closeExpired('This Free Draw closed or its access changed.');},refresh(){if(active)render();},pagehidePayload(){return active&&data?{...profile(),action:'leave',host:target.host,session:target.session,request:crypto.randomUUID()}:null;}};
}
