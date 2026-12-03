/* Versioned, private background drawing cache. No pixels appear before a reveal. */
function createTelurphoneAssets({command,changed}){
  const records=new Map();let generation=0;
  const order=value=>value?BigInt(String(value).replaceAll('.','')):0n;
  function get(desc){const r=desc&&records.get(desc.key);return r&&r.complete&&r.hash===desc.hash&&r.lines.length===desc.count?r:null;}
  function ready(desc){const r=get(desc);return !!r&&r.renderedHash===desc.hash&&r.width===desc.width&&r.height===desc.height;}
  function want(desc,revision=0,fetch=true){
    if(!desc||!Number.isInteger(desc.count)||desc.count<0||desc.count>40000)return null;
    let r=records.get(desc.key);if(!r){r={lines:[],hash:null,complete:false,order:0n,fetching:false,awaiting:false,retryAt:0,sentHash:null};records.set(desc.key,r);}
    const stamp=order(revision);if(stamp<r.order&&r.desired?.hash!==desc.hash)return r;
    if(r.desired&&r.desired.hash!==desc.hash){r.awaiting=false;r.partialHash=null;r.retryAt=0;}
    r.order=stamp>r.order?stamp:r.order;r.desired=desc;r.wanted=true;
    if(desc.count===0){r.lines=[];r.hash=desc.hash;r.complete=true;}
    prepare(r);if(fetch)pull(r);return r;
  }
  function pull(r){
    const d=r.desired;if(!r.wanted||!d||r.fetching||r.awaiting||Date.now()<r.retryAt||get(d))return;
    if([...records.values()].filter(v=>v.fetching||v.awaiting).length>=2)return;
    const version=generation,hash=d.hash,from=r.partialHash===hash?r.lines.length:0;
    r.fetching=true;r.awaiting=true;r.retryAt=Date.now()+10000;
    void command('asset',{album:d.album,step:d.step,hash,from}).catch(()=>{if(version===generation)r.retryAt=Date.now()+2000;}).finally(()=>{if(version!==generation)return;r.fetching=false;pump();});
  }
  function prepare(r){
    const d=r.desired;if(!r.wanted||!d?.sealed||!get(d))return;
    if(ready(d)){ack(r);return;}if(r.preparing||[...records.values()].some(v=>v.preparing))return;
    const version=generation,hash=d.hash,width=d.width,height=d.height;
    r.preparing=true;
    void UrSketchArchive.snapshot({lines:r.lines,width,height}).then(async source=>{
      const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'})),image=new Image();image.src=url;
      try{await image.decode();}catch(e){URL.revokeObjectURL(url);throw e;}
      if(version!==generation||!r.wanted||r.desired.hash!==hash||r.desired.width!==width||r.desired.height!==height){URL.revokeObjectURL(url);return;}
      if(r.url)URL.revokeObjectURL(r.url);r.svg=source;r.url=url;r.width=width;r.height=height;r.renderedHash=hash;ack(r);changed();
    }).catch(()=>{r.retryAt=Date.now()+2000;}).finally(()=>{r.preparing=false;pump();});
  }
  function ack(r){
    const d=r.desired;if(!r.wanted||!ready(d)||r.sentHash===d.hash||r.acking||Date.now()<r.ackRetryAt)return;
    const version=generation,hash=d.hash;r.acking=true;
    void command('asset-ready',{album:d.album,step:d.step,hash,count:d.count}).then(()=>{if(version===generation&&r.desired.hash===hash)r.sentHash=hash;}).catch(()=>{if(version===generation)r.ackRetryAt=Date.now()+2000;}).finally(()=>{if(version===generation)r.acking=false;});
  }
  function receive(packet){
    const d=packet.asset;if(!d||records.get(d.key)?.wanted===false)return;const r=want(d,packet.revision,false);if(!r||r.desired.hash!==d.hash)return;
    if(packet.invalidate){r.complete=false;r.partialHash=null;r.awaiting=false;r.retryAt=0;pull(r);return;}
    const lines=packet.lines||[],from=packet.from;
    if(!Number.isInteger(from)||from<0||from+lines.length>d.count)return;
    if(!packet.snapshot){
      if(from===0){r.lines=[];r.complete=false;}
      else if(!r.complete||r.hash!==packet.base||r.lines.length!==from){r.awaiting=false;r.retryAt=0;pull(r);return;}
      r.lines.push(...lines);r.partialHash=d.hash;
    }else{
      if(from===0){r.lines=[];r.partialHash=d.hash;r.complete=false;}
      if(r.partialHash!==d.hash||r.lines.length!==from){r.awaiting=false;r.retryAt=0;pull(r);return;}
      r.lines.push(...lines);
    }
    r.awaiting=false;r.retryAt=0;r.complete=r.lines.length===d.count;if(r.complete)r.hash=d.hash;
    prepare(r);pump();changed();
  }
  function pump(){queueMicrotask(()=>{for(const r of records.values()){prepare(r);pull(r);}});}
  function clear(){generation++;for(const r of records.values())if(r.url)URL.revokeObjectURL(r.url);records.clear();}
  const timer=setInterval(()=>{for(const r of records.values()){if(r.awaiting&&!r.fetching&&Date.now()>=r.retryAt)r.awaiting=false;prepare(r);pull(r);}},1000);
  return{want,get,ready,receive,clear,update(descriptors,revision){
    for(const r of records.values())r.wanted=false;
    for(const d of descriptors)want(d,revision);
    if(records.size>24)for(const [key,r]of records){if(records.size<=24)break;if(!r.wanted&&!r.fetching&&!r.preparing){if(r.url)URL.revokeObjectURL(r.url);records.delete(key);}}
  },reconfirm(){for(const r of records.values()){r.sentHash=null;r.ackRetryAt=0;ack(r);}},snapshot(entry){if(!entry.asset)return UrSketchArchive.snapshot(entry);const r=get(entry.asset);if(!r?.svg)throw Error('This drawing is still arriving.');return Promise.resolve(r.svg);},stop(){clear();clearInterval(timer);}};
}

/* urSketch's private, host-authoritative writing/drawing telephone mode. */
function createTelurphone({self,coordinator=self,servers=[],subscribe,unsubscribe,perform,profile,drawing,audio,prefs,inspect,fit,notify,beforeOpen,onLeave,onDirectory,onPresence,archivePresentation}){
  const $=id=>document.getElementById(id),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  let directorySub=null,directoryWork=null,directoryRetry=null,directoryGeneration=0,sharedRooms=[],editKey='',clockAnchor={host:0,mono:0},closingKey='',finishingKey='',roomPath='stream',lastGap='',roomWatch=0,busy=false,busyJob=null,latestRevision=0n,latestToken=0,bannerKey='',active=false,ready=false,data=null,target=null,sub=null,eventSub=null,lastSub=null,last=null,epoch=0,eventsWork=null,textTimer=null,textWork=null,textDirty=false,revealKey='',revealed=[],settingsSignature='',wordGeneration=0,recoveryPromise=null,heartbeatWork=null;
  const classicRosterLabel=$('classic-player-count').parentElement.firstChild.textContent;
  let exampleKey='',lastExample=-1;
  const examplePrompts=/* URSKETCH_TELEPHONE_EXAMPLES */null||['A sleepy cat riding a bicycle'];
  function example(){const key=`${target?.host}/${target?.room}/${data?.token}/${data?.phase}`;if(key===exampleKey)return;exampleKey=key;const choices=examplePrompts.map((_,i)=>i).filter(i=>i!==lastExample);const random=new Uint32Array(1);crypto.getRandomValues(random);lastExample=choices[random[0]%choices.length]??0;$('telephone-example').textContent='“'+examplePrompts[lastExample]+'”';}
  const pending=new Map(),directories=new Map(),directorySubs=new Map(),directoryEpochs=new Map(),directoryRetries=new Map(),wantedHosts=new Set(),initialInvite=new URLSearchParams(location.search);
  const stage=el('section','telephone-stage');stage.id='telephone-stage';stage.hidden=true;stage.innerHTML='<div class="telephone-title"><h2 id="telephone-heading">telurphone</h2><p id="telephone-instruction"></p></div><div id="telephone-lobby"><div class="telephone-tabs" role="tablist" aria-label="telurphone settings"><button type="button" role="tab" aria-selected="true" data-phone-tab="normal">Normal</button><button type="button" role="tab" aria-selected="false" data-phone-tab="custom">Custom settings</button></div><div id="telephone-normal"><div class="telephone-explanation"><p>You write a prompt for a drawing, e.g. <em id="telephone-example"></em></p><span class="telephone-flow-arrow" aria-hidden="true">↓</span><p>The next player receives that prompt, and draws it.</p><span class="telephone-flow-arrow" aria-hidden="true">↓</span><p>The next player receives that drawing, and needs to guess the prompt that inspired it.</p><span class="telephone-flow-arrow" aria-hidden="true">↓</span><p>The next player receives that guess of a prompt and must draw their guess.</p><span class="telephone-flow-arrow" aria-hidden="true">↓</span><p>And so on, for as many iterations as there are players in a game.</p></div><dl class="telephone-durations"><dt>Initial prompt:</dt><dd><span id="telephone-write-time">60</span> seconds</dd><dt>Drawing Time:</dt><dd><span id="telephone-draw-time">150</span> seconds</dd><dt>Prompt guessing:</dt><dd><span id="telephone-describe-time">60</span> seconds</dd></dl></div><form id="telephone-settings" hidden><label>Maximum players <input name="capacity" type="number" min="2" max="25" value="14"></label><label>Write a sentence (seconds) <input name="writing" type="number" min="10" max="600" value="60"></label><label>Draw (seconds) <input name="drawing" type="number" min="10" max="600" value="150"></label><label>Describe (seconds) <input name="describing" type="number" min="10" max="600" value="60"></label><button type="submit">Apply settings</button></form></div><div id="telephone-writing" hidden><img id="telephone-scene" alt="The drawing to describe" hidden><label for="telephone-text" id="telephone-text-label">Your sentence</label><textarea id="telephone-text" maxlength="300" rows="3" placeholder="A sleepy cat riding a bicycle" autocomplete="off"></textarea><p id="telephone-drawing-loading" hidden>Receiving the drawing…</p><small id="telephone-text-status">Your draft saves to the room host as you type.</small></div><div id="telephone-exhibit" hidden><form id="telephone-exhibit-settings"><label>Display <select name="automatic"><option value="true">Auto</option><option value="false">Manual</option></select></label><label>Voice-over <select name="voice"><option value="false">Off</option><option value="true">On</option></select></label><label>Exhibition flow <select name="reverse"><option value="false">Beginning</option><option value="true">End</option></select></label><button type="submit">Start album reveal</button></form><div id="telephone-thread" role="log" aria-label="Album entries"></div><p id="telephone-typing" hidden></p><p id="telephone-album-end" hidden></p></div>';
  $('canvas').parentElement.append(stage);
  const actions=el('div','telephone-actions');actions.hidden=true;actions.innerHTML='<span id="telephone-progress" aria-live="polite"></span><button id="telephone-roster-toggle" type="button" aria-expanded="false">Players ▸</button><div><button id="telephone-continue" type="button" hidden>Continue with ready players</button><button id="telephone-back" type="button" hidden>Back</button><button id="telephone-redo" type="button" title="Redo (Ctrl+Shift+Z)" aria-label="Redo last drawing action" hidden>↷</button><button id="telephone-download" type="button" hidden>Save drawing ↓</button><button id="telephone-edit" type="button" hidden>Edit drawing</button><button id="telephone-done" type="button">Start</button></div>';$('game').querySelector('.studio').append(actions);
  const command=(action,extra={})=>{
    if(!target)return Promise.reject(Error('Open a telurphone room first.'));
    const request=crypto.randomUUID(),destination={...target},token=data?.token||0;
    return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(request);reject(Error('The telurphone host has not acknowledged this action yet. Your work stays visible; check the connection before retrying.'));},60000);pending.set(request,{resolve,reject,timer,action,asset:action==='asset'?{album:extra.album,step:extra.step,hash:extra.hash,from:extra.from||0}:null,token:extra.token??token,host:destination.host,room:destination.room,text:action==='text'?extra.text:null,lineIds:action==='draw'?(extra.lines||[]).map(l=>Array.isArray(l)?l[10]:l.id):null});void perform({action,...destination,request,token,...profile(),...extra}).catch(e=>settle(request,e));});
  };
  const assets=createTelurphoneAssets({command,changed:()=>{if(active&&data)render();}});
  function settle(id,error){const job=pending.get(id);if(!job)return;pending.delete(id);clearTimeout(job.timer);error?job.reject(error):job.resolve();}
  // A private host echo is already proof of acceptance; do not wait for a
  // second delivery path's ACK before sending the next drawing batch.
  function confirmDraws(){
    if(!data?.lines?.length||!target)return;
    const ids=new Set(data.lines.map(l=>Array.isArray(l)?l[10]:l.id));
    for(const [id,job]of pending)if(job.action==='draw'&&job.host===target.host&&job.room===target.room&&job.token===data.token&&job.lineIds?.length&&job.lineIds.every(key=>key&&ids.has(key)))settle(id);
  }
  function attempt(fn){return Promise.resolve().then(fn).catch(e=>notify(e.message||String(e)));}
  async function events(){if(eventSub!==null)return;if(eventsWork)return eventsWork;eventsWork=(async()=>{eventSub=await subscribe('/events',packet=>{if(packet.kind==='telephone-ack')settle(packet.request,packet.ok?null:Error('The telurphone host could not accept this action. The round may have changed, or host access may be required.'));},self,true);})().finally(()=>eventsWork=null);return eventsWork;}
  async function create(title,room='phone-'+crypto.randomUUID().slice(0,8)){await events();target={host:self,room};await command('create',{title});return{...target};}
  function forgetHost(ship){wantedHosts.delete(ship);clearTimeout(directoryRetries.get(ship));directoryRetries.delete(ship);directoryEpochs.set(ship,(directoryEpochs.get(ship)||0)+1);const id=directorySubs.get(ship);if(id!=null)void unsubscribe(id).catch(()=>{});directorySubs.delete(ship);directories.delete(ship);}
  async function watchHost(ship){wantedHosts.add(ship);if(directorySubs.has(ship))return;clearTimeout(directoryRetries.get(ship));directoryRetries.delete(ship);const epoch=(directoryEpochs.get(ship)||0)+1;directoryEpochs.set(ship,epoch);directorySubs.set(ship,null);try{const id=await subscribe('/lobby',packet=>{if(packet.kind!=='lobby'||!wantedHosts.has(ship)||directoryEpochs.get(ship)!==epoch)return;directories.set(ship,(packet.rooms||[]).map(r=>({...r,host:ship})));onDirectory();},ship,true);if(!wantedHosts.has(ship)||directoryEpochs.get(ship)!==epoch){void unsubscribe(id).catch(()=>{});return;}directorySubs.set(ship,id);}catch{if(directoryEpochs.get(ship)!==epoch)return;directorySubs.delete(ship);directories.delete(ship);onDirectory();if(wantedHosts.has(ship))directoryRetries.set(ship,setTimeout(()=>void watchHost(ship),60000));}}
  function discover(){
    if(directorySub!==null)return Promise.resolve();if(directoryWork)return directoryWork;
    const generation=directoryGeneration;clearTimeout(directoryRetry);directoryRetry=null;
    const job=(async()=>{try{const id=await subscribe('/directory',packet=>{if(generation!==directoryGeneration||packet.kind!=='telephone-directory')return;sharedRooms=packet.rooms||[];onDirectory();},coordinator,true);if(generation!==directoryGeneration){void unsubscribe(id).catch(()=>{});return;}directorySub=id;}catch{if(generation===directoryGeneration)directoryRetry=setTimeout(()=>void discover(),30000);}finally{if(generation===directoryGeneration)directoryWork=null;}})();directoryWork=job;return job;
  }
  async function start(){void discover();for(const entry of servers)void watchHost(entry.host);await events();lastSub=await subscribe('/last',packet=>{last=packet.last;if(last?.host)void watchHost(last.host);onDirectory();},self,true);const invite=initialInvite;if(invite.get('mode')==='telurphone'&&/^~[a-z-]+$/.test(invite.get('ship')||'')&&/^phone-[a-f0-9]{8}$/.test(invite.get('room')||''))await open({host:invite.get('ship'),room:invite.get('room')});}
  async function open(room){if(active&&target?.host===room.host&&target?.room===room.room)return;await beforeOpen();await events();const generation=++epoch;target={host:room.host,room:room.room||room.id};assets.clear();editKey=closingKey=finishingKey='';clockAnchor={host:0,mono:performance.now()};lastGap='';data=null;latestRevision=0n;latestToken=0;ready=false;revealed=[];revealKey='';await command('join',{textFlush:true});roomPath='stream';let id;try{id=await watchRoom(generation);}catch{roomPath='room';id=await watchRoom(generation);}if(generation!==epoch){void unsubscribe(id).catch(()=>{});return;}sub=id;active=ready=true;audio()?.activate();document.body.classList.add('playing','telephone');document.body.classList.remove('browsing','solo');$('lobby').hidden=true;$('game').hidden=false;actions.hidden=false;render();void watchHost(target.host);void onPresence(presence());fit();}
  async function watchRoom(generation){const watch=++roomWatch;const id=await subscribe(`/${roomPath}/${target.room}/${self}`,packet=>{if(generation===epoch&&watch===roomWatch)return receive(packet);return false;},target.host,true);if(generation===epoch&&watch===roomWatch)assets.reconfirm();return id;}
  // Full snapshots, status updates and ink can cross while a watch recovers.
  // Never let an earlier host event roll the task or its drawing backwards.
  function receive(packet){
    if(packet.kind==='telephone-closed'&&packet.room===target?.room){
      last=null;for(const [id,job]of pending)settle(id,job.action==='leave'?null:Error('This telurphone room has closed.'));
      closeLocal();onDirectory();return true;
    }
    if(packet.kind==='telephone-text'){
      if(packet.token!==data?.token)return false;
      for(const [id,job]of pending)if(job.action==='text'&&job.host===target?.host&&job.room===target?.room&&job.token===packet.token&&job.text===packet.text)settle(id);
      return true;
    }
    if(packet.kind==='telephone-asset'){for(const [id,job]of pending)if(job.asset&&job.host===target?.host&&job.room===target?.room&&job.asset.album===packet.asset?.album&&job.asset.step===packet.asset?.step&&(packet.invalidate||job.asset.hash===packet.asset?.hash&&job.asset.from===packet.from))settle(id);assets.receive(packet);return true;}
    if(!['telephone-room','telephone-status','telephone-draw'].includes(packet.kind))return;
    const full=packet.kind==='telephone-room',ink=packet.kind==='telephone-draw';
    const revision=packet.revision?BigInt(String(packet.revision).replaceAll('.','')):null;
    if(packet.token<latestToken||revision!==null&&revision<latestRevision)return;
    if(ink){
      if(!data||packet.token!==data.token){void resubscribe();return;}
      const from=packet.from,lines=packet.lines||[],count=data.lines.length;
      if(from>count){void resubscribe();return;}
      // A retried/overlapping batch can contain a new tail. Keep it exactly once.
      const overlap=Math.min(count-from,lines.length);
      for(let i=0;i<overlap;i++)if(JSON.stringify(data.lines[from+i])!==JSON.stringify(lines[i])){void resubscribe();return;}
      data.lines.push(...lines.slice(overlap));confirmDraws();
      if(revision!==null)latestRevision=revision;
      drawing().render(data.lines.map(l=>UrSketchWire.unpack(l)),canvasKey());return;
    }
    const previous=data,phase=packet.phase??previous?.phase,changed=!previous||packet.token!==previous.token&&phase==='playing'||phase!==previous.phase;
    latestToken=Math.max(latestToken,packet.token);
    if(!full&&(changed||phase==='exhibit'&&packet.albumIndex!=null&&packet.albumIndex!==previous?.albumIndex)){
      // A status has no prompt/draft. Fetch the complete task before rendering it.
      void resubscribe();return;
    }
    if(full&&previous?.task==='draw'&&previous.phase==='playing'&&(packet.phase!=='playing'||packet.token!==previous.token))savePresentation(previous);
    if(revision!==null)latestRevision=revision;
    data={...data,...packet};data.lines=(data.lines||[]).slice();confirmDraws();
    // Rejoining an unfinished turn must let its final save replace a partial one.
    if(full&&data.phase==='playing'&&data.task==='draw')archivedTurns.delete(`${target.host}-${target.room}-telephone-${data.token}-${self}`);
    if(full&&changed){
      editKey=closingKey=finishingKey='';
      if(data.phase==='lobby')assets.clear();
      busy=false;busyJob=null;document.body.classList.remove('telephone-busy');
      for(const flash of $('canvas').parentElement.querySelectorAll('.telephone-transition'))flash.remove();
      clearTimeout(textTimer);textTimer=null;textDirty=false;textWork=null;wordGeneration++;
      $('telephone-text').value=packet.text||'';drawing().cancel();
      if(data.task==='draw'&&data.phase==='playing')drawing().beginTurn();
      if(previous&&data.phase==='playing')void audio()?.play(data.task==='draw'?'YourTurnToDraw':'NewRound');
      if(data.phase==='playing'){const flash=el('div','telephone-transition'+(previous?.phase==='lobby'?'':' quick'),previous?.phase==='lobby'?'☎  ✎  1':'');$('canvas').parentElement.append(flash);setTimeout(()=>flash.remove(),previous?.phase==='lobby'?1000:200);}
    }
    assets.update([data.prompt?.asset,data.preload,...(data.warm||[]),...(data.entries||[]).map(e=>e.asset),data.entry?.asset],packet.revision);
    if(Number.isFinite(packet.hostNow)&&packet.hostNow>0)clockAnchor={host:clockAnchor.host>0?Math.max(packet.hostNow,estimatedHostNow()):packet.hostNow,mono:performance.now()};
    if(!data.done)editKey='';
    if(data.done&&busyJob?.kind==='drawing-submit'&&busyJob.token===data.token){busy=false;busyJob=null;document.body.classList.remove('telephone-busy');}
    if(packet.entries)revealed=packet.entries.slice();if(packet.entry){const index=data.shown-1;revealed[index]=packet.entry;}
    render();if(changed&&data.phase==='playing'&&data.task!=='draw')requestAnimationFrame(()=>{if(active&&!$('telephone-text').disabled&&!document.querySelector('dialog[open]'))$('telephone-text').focus({preventScroll:true});});return true;
  }
  const estimatedHostNow=()=>clockAnchor.host+Math.max(0,performance.now()-clockAnchor.mono);
  const canvasKey=()=>`telurphone/${target?.host}/${target?.room}/${data?.token}`;
  function roster(){const holder=$('players');holder.replaceChildren();for(const player of data.players||[]){const row=el('li','telephone-player');row.dataset.ship=player.ship;row.classList.toggle('is-self',player.ship===self);row.classList.toggle('album-owner',data.phase==='exhibit'&&player.ship===data.albumOwner?.ship);const profileButton=el('button','telephone-profile');profileButton.type='button';profileButton.append(createCharacter(player.avatar,{label:player.name}),el('span','',player.name+(player.host?' ♛':'')));profileButton.onclick=()=>inspect({...player,score:0});row.append(profileButton);if(player.ready&&data.phase==='playing')row.append(el('span','telephone-ready','✓'));else if(!player.present)row.append(el('small','','Away'));holder.append(row);}if(data.phase==='lobby')for(let i=data.players.length;i<data.capacity;i++)holder.append(el('li','telephone-empty','EMPTY'));$('telephone-roster-toggle').textContent=`Players (${data.players.length}) ${document.body.classList.contains('telephone-roster-open')?'▾':'▸'}`;$('classic-player-count').parentElement.firstChild.textContent='Players (';$('classic-player-count').textContent=`${data.players.length}/${data.capacity}`;$('player-count').textContent=`${data.players.length}/${data.capacity}`;}
  function render(){if(!data)return;const isHost=data.host===self,playing=data.phase==='playing',draw=playing&&data.task==='draw',exhibit=data.phase==='exhibit';document.body.classList.toggle('is-artist',draw);document.body.classList.toggle('is-guesser',!draw);document.body.dataset.telephoneTask=data.phase==='lobby'?'lobby':exhibit?'exhibit':data.task;
    $('room-title').textContent=data.title;$('room-host').textContent='telurphone';$('round').textContent=playing?`Round ${data.round} / ${data.rounds}`:'telurphone';$('classic-round').textContent=playing?`telurphone · Round ${data.round} of ${data.rounds} in ${data.title}`:`telurphone · ${data.title}`;$('phase-label').textContent=playing?`${data.readyCount?'✓ ':''}${data.readyCount}/${data.rounds} ready`:exhibit?'Album reveal':'Waiting for the host';$('artist-secret').hidden=!draw;$('word').textContent=draw?(data.prompt?.text||'Draw anything you like'):'';$('word').title=$('word').textContent;$('studio-toolbar').hidden=!draw;document.body.classList.toggle('telephone-submitted',draw&&data.done);$('tools').hidden=!draw;$('round-controls').hidden=true;$('hint-display').hidden=true;$('game-finale').hidden=true;$('solo-controls').hidden=true;$('solo-word-area').hidden=true;
    stage.hidden=draw;$('telephone-lobby').hidden=data.phase!=='lobby';$('telephone-writing').hidden=!playing||draw;$('telephone-exhibit').hidden=!exhibit;
    $('telephone-heading').textContent=data.phase==='lobby'?'telurphone':exhibit?`${data.albumOwner?.name}’s album`:data.task==='write'?'Write a sentence':'Describe this scene';$('telephone-instruction').textContent=data.phase==='lobby'?'':exhibit?`Album ${data.albumIndex} of ${data.rounds}`:data.task==='write'?'Start your album with something fun to draw.':'Describe only the drawing you can see. The next artist will draw your words.';
    example();const ownImageReady=data.task!=='describe'||!data.prompt?.asset||assets.ready(data.prompt.asset);
    const input=$('telephone-text');input.disabled=!!data.done||busy||!!data.closing||!ownImageReady;input.placeholder=data.task==='write'?examplePrompts[lastExample]:'Type your description for this scene here…';$('telephone-text-label').textContent=data.task==='write'?'Your sentence':'Your description';$('telephone-text-status').textContent=data.done?'Submitted. Choose Edit to keep working.':'Your draft saves to the room host as you type.';
    if(playing&&data.task==='describe'&&data.prompt?.lines){const scene=$('telephone-scene'),signature=`${target.host}/${target.room}/${data.token}`;if(data.prompt.asset){const cached=assets.get(data.prompt.asset);scene.hidden=!assets.ready(data.prompt.asset);if(!scene.hidden&&scene.src!==cached.url)scene.src=cached.url;}else{if(scene.dataset.key!==signature){scene.dataset.key=signature;setVectorImage(scene,data.prompt);}scene.hidden=false;}}else $('telephone-scene').hidden=true;
    $('telephone-drawing-loading').hidden=!playing||data.task!=='describe'||!data.loading&&ownImageReady;
    $('telephone-drawing-loading').textContent=data.loading?(ownImageReady?'You can describe your drawing now. Waiting for drawings to load':'Waiting for drawings to load')+(data.waitingFor?.length?' for '+data.waitingFor.map(p=>p.name).join(', '):'')+'…':'Receiving the drawing…';
    $('artist-banner').hidden=!draw||data.done||bannerKey===canvasKey();$('host-start').hidden=$('guest-wait').hidden=$('auto-wait').hidden=$('free-draw-note').hidden=true;$('artist-instructions').hidden=!draw;$('banner-word').parentElement.firstChild.textContent='Your sentence is: ';$('banner-word').textContent=data.prompt?.text||'Draw anything you like';if(draw){$('artist-instructions').lastElementChild.textContent='Draw the sentence. Keep it a surprise!';drawing().render(data.lines.map(l=>UrSketchWire.unpack(l)),canvasKey());}
    $('telephone-continue').hidden=!(data.loading||data.closing)||!isHost;$('telephone-continue').disabled=busy&&!data.closing;$('telephone-continue').textContent=data.closing?(draw?'Continue with received drawings':'Continue with saved prompts'):'Continue with ready players';
    $('telephone-progress').textContent=data.closing||closingKey===canvasKey()?'Finishing drawing uploads…':data.loading?'Receiving drawings · the timer is paused':active&&!ready?'Reconnecting to the telurphone host…':playing?`${data.readyCount?`✓ ${data.readyCount}/${data.rounds} ready · `:''}${data.done?'Your work is submitted':draw?'Draw the sentence above':'Write your interpretation'}`:data.phase==='lobby'?'':data.albumComplete?'Album complete':data.running?'Passing the album along…':'The host will start the reveal.';
    $('telephone-redo').hidden=!draw;$('telephone-redo').disabled=data.done;$('telephone-download').hidden=!draw;$('telephone-back').hidden=!exhibit||data.albumIndex<=1||!isHost;
    const button=$('telephone-done');button.hidden=exhibit&&!isHost;button.disabled=busy||draw&&!!data.done||!!data.loading||!!data.closing||(active&&!ready)||(data.phase==='lobby'&&(!isHost||data.players.filter(p=>p.present).length<2))||(exhibit&&data.running&&data.automatic&&!data.albumComplete);button.textContent=data.phase==='lobby'?'Start':playing?(data.done&&!draw?'Edit':'Done'):!data.running?'Start reveal':!data.albumComplete?'Reveal next entry':data.albumIndex>=data.rounds?'New Turn':'Next album';
    const edit=$('telephone-edit');edit.hidden=!draw||!data.done||!!data.closing;edit.disabled=!!data.loading||editKey===canvasKey()||(active&&!ready);edit.textContent=editKey===canvasKey()?'Opening drawing…':'Edit drawing';
    const signature=JSON.stringify([data.capacity,data.writeSeconds,data.drawSeconds,data.describeSeconds,data.automatic,data.voice,data.reverse,isHost]);if(signature!==settingsSignature){settingsSignature=signature;const form=$('telephone-settings');for(const [key,value]of Object.entries({capacity:data.capacity,writing:data.writeSeconds,drawing:data.drawSeconds,describing:data.describeSeconds}))form.elements[key].value=value;for(const field of form.elements)field.disabled=!isHost;const reveal=$('telephone-exhibit-settings');for(const key of ['automatic','voice','reverse'])reveal.elements[key].value=String(data[key]);}
    $('telephone-write-time').textContent=data.writeSeconds;$('telephone-draw-time').textContent=data.drawSeconds;$('telephone-describe-time').textContent=data.describeSeconds;$('telephone-exhibit-settings').hidden=!exhibit||data.running||!isHost;
    if(exhibit)renderAlbum();else{revealKey='';revealed=[];$('telephone-thread').replaceChildren();}roster();if(active){fit();updateClock();}
  }
  function setVectorImage(image,entry){const generation=wordGeneration;void UrSketchArchive.snapshot(entry).then(source=>{if(generation!==wordGeneration)return;const old=image.dataset.url;if(old)URL.revokeObjectURL(old);const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));image.dataset.url=url;image.src=url;});}
  function renderAlbum(){
    const key=`${target.host}/${target.room}/${data.albumIndex}/${data.reverse}`,holder=$('telephone-thread');
    if(key!==revealKey){if(revealKey&&'speechSynthesis' in window)speechSynthesis.cancel();revealKey=key;holder.replaceChildren();}
    let appended=false;
    for(let i=0;i<data.shown;i++){
      const entry=revealed[i];let card=holder.querySelector(`[data-entry-index="${i}"]`);
      if(!entry){if(!card){card=el('article','telephone-entry','Receiving album entry…');card.dataset.entryIndex=i;holder.append(card);}continue;}
      const cached=entry.asset?assets.get(entry.asset):null,complete=!entry.asset||assets.ready(entry.asset),signature=JSON.stringify([entry.ship,entry.name,entry.kind,entry.text,entry.asset?.hash,complete]);
      if(card?.dataset.signature===signature)continue;
      if(!card){card=el('article');card.dataset.entryIndex=i;holder.append(card);appended=true;}
      card.className='telephone-entry '+entry.kind;card.dataset.signature=signature;card.replaceChildren();
      const author=el('div','telephone-entry-author');author.append(createCharacter(entry.avatar,{label:entry.name}),el('strong','',entry.name));card.append(author);
      if(entry.kind==='drawing'){
        if(!complete)card.append(el('p','','Receiving drawing…'));
        else{const canvas=el('canvas');canvas.width=1000;canvas.height=700;canvas.setAttribute('aria-label','Drawing by '+entry.name);const wrap=el('div','telephone-replay');wrap.style.aspectRatio=`${entry.width||1000} / ${entry.height||700}`;wrap.append(canvas);card.append(wrap);replay(canvas,cached?.lines||entry.lines,key);}
      }else card.append(el('p','',entry.text||'(No sentence submitted)'));
      if(i===data.shown-1&&data.voice&&entry.kind==='text')speak(entry.text);
    }
    const gap=Array.from({length:data.shown},(_,i)=>!revealed[i]).some(Boolean),gapKey=key+'/'+data.shown;
    if(gap&&lastGap!==gapKey){lastGap=gapKey;void resubscribe();}
    const typing=$('telephone-typing');typing.hidden=!data.running||data.albumComplete;typing.textContent=data.loading?'Receiving the next drawing…':(data.nextAuthor?.name||'Next player')+' •••';$('telephone-album-end').hidden=!data.albumComplete;$('telephone-album-end').textContent=`End of ${data.albumOwner?.name}’s album`;
    if(appended)requestAnimationFrame(()=>holder.lastElementChild?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
  }
  function replay(canvas,packed,key){const context=canvas.getContext('2d'),lines=(packed||[]).map(l=>UrSketchWire.unpack(l));context.fillStyle='#fff';context.fillRect(0,0,1000,700);let index=0;const start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;function frame(now){if(!canvas.isConnected||revealKey!==key)return;const end=reduced?lines.length:Math.min(lines.length,Math.ceil(lines.length*(now-start)/1800));for(;index<end;index++)UrSketchArt.paint(context,lines[index]);if(index<lines.length)requestAnimationFrame(frame);}requestAnimationFrame(frame);}
  function speak(text){if(!text||!('speechSynthesis' in window)||prefs().muted)return;const voice=new SpeechSynthesisUtterance(text);voice.volume=Math.max(0,Math.min(1,(Number(prefs().volume??100)/100)*(Number(prefs().eventsVolume??100)/100)));speechSynthesis.speak(voice);}
  function updateClock(){if(!active||!data)return;const dial=$('timer-dial'),playing=data.phase==='playing'&&!data.loading&&!data.closing,remaining=playing?Math.max(0,data.deadline-estimatedHostNow()):0;dial.classList.toggle('blank',!playing);dial.classList.toggle('inactive',!playing);dial.classList.toggle('urgent',playing&&remaining<=10000);dial.style.setProperty('--sweep',`${Math.min(1,remaining/(data.duration*1000))*360}deg`);dial.setAttribute('aria-valuemax',data.duration);dial.setAttribute('aria-valuenow',Math.ceil(remaining/1000));dial.setAttribute('aria-valuetext',playing?`${Math.ceil(remaining/1000)} seconds remaining`:'');$('timer-label').textContent=playing?`${Math.ceil(remaining/1000)} seconds remaining`:'';if(data.protocol===2&&data.phase==='playing'&&!data.done&&data.closing){if(closingKey!==canvasKey()){closingKey=canvasKey();render();}if(data.task==='draw')finishDrawing();else finishText();}}
  function finishDrawing(){
    const key=canvasKey(),token=data?.token;if(busy||!active||!ready||finishingKey===key)return;finishingKey=key;
    void attempt(()=>withBusy(async()=>{await drawing().flushAll();if(active&&data?.phase==='playing'&&data.task==='draw'&&data.token===token&&!data.done&&data.closing)await command('done',{token,...canvasDimensions()});})).finally(()=>{if(canvasKey()===key)finishingKey='';});
  }
  function saveText(){
    clearTimeout(textTimer);textTimer=null;
    if(textWork)return textWork;
    if(!textDirty||!data||data.phase!=='playing'||data.task==='draw'||data.done)return Promise.resolve();
    const generation=epoch,token=data.token;
    const work=(async()=>{
      while(textDirty&&epoch===generation&&data?.token===token&&data.phase==='playing'&&!data.done){
        const value=$('telephone-text').value;textDirty=false;
        try{await command('text',{text:value,token});}catch(e){if(epoch===generation&&data?.token===token)textDirty=true;throw e;}
      }
    })();textWork=work;
    void work.finally(()=>{if(textWork===work)textWork=null;}).catch(()=>{});return work;
  }
  function finishText(){
    const key=canvasKey(),token=data?.token;if(busy||!active||!ready||finishingKey===key)return;finishingKey=key;
    // The host holds this turn while the final draft (including an unfinished
    // sentence) is accepted. Only then is it marked complete automatically.
    textDirty=true;
    void attempt(()=>withBusy(async()=>{await saveText();if(active&&data?.phase==='playing'&&data.task!=='draw'&&data.token===token&&!data.done&&data.closing)await command('done',{token});})).finally(()=>{if(canvasKey()===key)finishingKey='';});
  }
  async function withBusy(work,details={}){if(busy)return;const job={...details};busyJob=job;busy=true;document.body.classList.add('telephone-busy');render();try{await work();}finally{if(busyJob===job){busy=false;busyJob=null;document.body.classList.remove('telephone-busy');render();if(active&&data?.phase==='playing'&&data.task!=='draw'&&!data.done&&!document.querySelector('dialog[open]'))$('telephone-text').focus({preventScroll:true});}}}
  function settingsPayload(){return{capacity:data.capacity,writing:data.writeSeconds,drawing:data.drawSeconds,describing:data.describeSeconds,automatic:data.automatic,voice:data.voice,reverse:data.reverse};}
  async function beginReveal(){const form=$('telephone-exhibit-settings');await command('settings',{...settingsPayload(),automatic:form.elements.automatic.value==='true',voice:form.elements.voice.value==='true',reverse:form.elements.reverse.value==='true'});await command('reveal-start');}
  for(const button of stage.querySelectorAll('[data-phone-tab]'))button.onclick=()=>{const custom=button.dataset.phoneTab==='custom';for(const tab of stage.querySelectorAll('[data-phone-tab]'))tab.setAttribute('aria-selected',String(tab===button));$('telephone-normal').hidden=custom;$('telephone-settings').hidden=!custom;};
  $('telephone-settings').onsubmit=event=>{event.preventDefault();const form=event.currentTarget;void attempt(()=>withBusy(async()=>{const payload=settingsPayload();for(const key of ['capacity','writing','drawing','describing'])payload[key]=Number(form.elements[key].value);await command('settings',payload);}));};
  $('telephone-exhibit-settings').onsubmit=event=>{event.preventDefault();void attempt(()=>withBusy(beginReveal));};
  $('telephone-done').onclick=()=>attempt(()=>withBusy(async()=>{
    if(data.phase==='lobby'){await command('start');return;}
    if(data.phase==='playing'){const token=data.token,action=data.done?'edit':'done';if(!data.done){await saveText();if(data.task==='draw')await drawing().flushAll();}if(!data||data.phase!=='playing'||data.token!==token)return;await command(action,{token,...(data.task==='draw'?canvasDimensions():{})});return;}
    if(!data.running)return beginReveal();
    if(!data.albumComplete)return command('reveal-step');
    return command(data.albumIndex>=data.rounds?'new-game':'album-next');
  },{kind:data?.phase==='playing'&&data.task==='draw'?'drawing-submit':'other',token:data?.token}));
  $('telephone-edit').onclick=()=>{
    if(!active||!ready||data?.phase!=='playing'||data.task!=='draw'||!data.done||data.closing||editKey===canvasKey())return;
    const key=canvasKey(),token=data.token;editKey=key;render();
    void command('edit',{token}).catch(e=>{if(canvasKey()===key&&data?.done)notify(e.message);}).finally(()=>{if(editKey===key){editKey='';render();}});
  };
  $('telephone-continue').onclick=()=>attempt(()=>data.closing?command('finish-uploads'):withBusy(()=>command('continue-loaded')));
  $('telephone-back').onclick=()=>attempt(()=>withBusy(()=>command('album-back')));
  $('telephone-redo').onclick=()=>attempt(()=>withBusy(async()=>{await drawing().flushAll();await command('redo');}));
  $('telephone-download').onclick=()=>attempt(async()=>{await drawing().flushAll();const source=await UrSketchArchive.snapshot({lines:data.lines,...canvasDimensions()});UrSketchArchive.download(await UrSketchArchive.raster(source),'telurphone-drawing.png');});
  $('telephone-roster-toggle').onclick=()=>{const expanded=document.body.classList.toggle('telephone-roster-open');$('telephone-roster-toggle').setAttribute('aria-expanded',String(expanded));roster();};
  $('telephone-text').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();if(!event.shiftKey&&!busy&&!data?.done)$('telephone-done').click();}});
  $('telephone-text').addEventListener('input',()=>{$('telephone-text').value=$('telephone-text').value.replace(/[\r\n\t]/g,' ');textDirty=true;if(textTimer===null&&!textWork)textTimer=setTimeout(()=>void attempt(saveText),500);});
  window.addEventListener('keydown',event=>{if(active&&data?.task==='draw'&&!data.done&&(event.ctrlKey||event.metaKey)&&event.shiftKey&&event.key.toLowerCase()==='z'&&!event.target.closest('input,textarea')){event.preventDefault();void attempt(async()=>{await drawing().flushAll();await command('redo');});}});
  function canvasDimensions(){const r=$('canvas').getBoundingClientRect();return{width:Math.max(1,Math.round(r.width)),height:Math.max(1,Math.round(r.height))};}
  const archivedTurns=new Set();
  function savePresentation(previous){
    if(!target||!Array.isArray(previous.lines))return;
    const id=`${target.host}-${target.room}-telephone-${previous.token}-${self}`;if(archivedTurns.has(id))return;
    const rect=$('canvas').getBoundingClientRect(),me=(previous.players||[]).find(p=>p.ship===self),entry={id,host:self,room:`${target.host}-${target.room}`,roomHost:target.host,sourceRoom:target.room,title:previous.title||'telurphone',at:Date.now(),round:previous.round||1,rounds:previous.rounds||1,artist:self,name:me?.name||profile().name||self,answer:previous.prompt?.text||'telurphone',kind:'telurphone',width:Math.round(rect.width)||1000,height:Math.round(rect.height)||700,theme:document.body.dataset.theme||'classic',lines:previous.lines.map(l=>UrSketchWire.pack(UrSketchWire.unpack(l))),players:previous.players||[],guesses:[],captureVersion:3};
    archivedTurns.add(id);void archivePresentation({action:'local-capture',entry}).catch(()=>{archivedTurns.delete(id);notify('Your ship could not save this drawing. Check your connection.');});
  }
  function resubscribe(){if(recoveryPromise)return recoveryPromise;recoveryPromise=recover().finally(()=>recoveryPromise=null);return recoveryPromise;}
  async function recover(){const generation=epoch;if(sub!==null)void unsubscribe(sub).catch(()=>{});ready=false;try{const id=await watchRoom(generation);if(generation!==epoch){void unsubscribe(id).catch(()=>{});return;}sub=id;ready=true;render();}catch(e){if(generation===epoch&&active){render();setTimeout(()=>{if(generation===epoch&&active&&!ready)void resubscribe();},3000);}}}
  function closeLocal(){if(!active&&!data)return;epoch++;roomWatch++;assets.clear();active=ready=false;if(sub!==null)void unsubscribe(sub).catch(()=>{});sub=null;data=null;actions.hidden=stage.hidden=true;document.body.classList.remove('telephone','telephone-submitted','telephone-roster-open','telephone-busy');$('telephone-roster-toggle').setAttribute('aria-expanded','false');delete document.body.dataset.telephoneTask;drawing().cancel();$('banner-word').parentElement.firstChild.textContent='Your word is: ';$('artist-instructions').lastElementChild.textContent='Remember: Letters are NOT allowed!';$('classic-player-count').parentElement.firstChild.textContent=classicRosterLabel;if('speechSynthesis' in window)speechSynthesis.cancel();onLeave();void onPresence(null);}
  async function leave(){if(!active)return;try{await saveText();if(ready&&data?.phase==='playing'&&data.task==='draw'&&estimatedHostNow()<data.deadline)await drawing().flushAll();if(data?.phase==='playing'&&data.task==='draw')savePresentation(data);if(active)await command('leave');}finally{closeLocal();}}
  function presence(){return active&&target?{host:target.host,room:target.room,title:data?.title||'telurphone',mode:'telurphone'}:null;}
  const timer=setInterval(()=>{if(active)updateClock();},100),heartbeat=setInterval(()=>{if(active&&ready&&!heartbeatWork)heartbeatWork=command('heartbeat',{textFlush:true,lineCount:data?.lines?.length||0,submitted:Number(!!data?.done)}).catch(()=>{}).finally(()=>heartbeatWork=null);},5000);
  return{start,create,open,watchHost,forgetHost,receive,command,leave,updateClock,refresh(){if(active)render();if(prefs().muted&&'speechSynthesis' in window)speechSynthesis.cancel();},pagehidePayload(){return active&&target?{action:'leave',...target,request:crypto.randomUUID(),token:data?.token||0,...profile()}:null;},get active(){return active;},get batchLimit(){return active&&data?.protocol===2?256:80;},get canSend(){return active&&ready&&data?.phase==='playing'&&data.task==='draw'&&!data.done;},get canDraw(){return active&&ready&&data?.phase==='playing'&&data.task==='draw'&&!data.done&&!busy&&!data.closing&&closingKey!==canvasKey();},get room(){return presence();},get rooms(){const rows=new Map(sharedRooms.map(r=>[r.host+'/'+r.id,r]));for(const r of servers){const key=r.host+'/'+r.id;if(!rows.has(key))rows.set(key,{...r,mode:'telurphone',count:0,capacity:14,phase:'lobby'});}for(const [host,list] of directories){for(const key of rows.keys())if(key.startsWith(host+'/'))rows.delete(key);for(const r of list)rows.set(host+'/'+r.id,r);}const rooms=[...rows.values()];if(last&&!directories.has(last.host)&&!rooms.some(r=>r.host===last.host&&r.id===last.room))rooms.unshift({id:last.room,host:last.host,title:'Rejoin telurphone',mode:'telurphone',phase:'Rejoin',count:0,capacity:25});return rooms;},send(action,body){if(!active)return Promise.reject(Error('No telurphone room is open.'));return command(action,action==='draw'?{lines:body.lines.map(l=>UrSketchWire.pack(l)),...canvasDimensions()}:body);},drew(){bannerKey=canvasKey();$('artist-banner').hidden=true;},subscriptionLost(id){if(id===directorySub){directorySub=null;sharedRooms=[];onDirectory();clearTimeout(directoryRetry);directoryRetry=setTimeout(()=>void discover(),3000);return;}if(id===sub&&active){ready=false;void resubscribe();return;}for(const [ship,value]of directorySubs)if(value===id){directorySubs.delete(ship);directories.delete(ship);onDirectory();setTimeout(()=>void watchHost(ship),3000);}},async reconnect(){directoryGeneration++;clearTimeout(directoryRetry);directoryRetry=null;directoryWork=null;if(directorySub!==null)void unsubscribe(directorySub).catch(()=>{});directorySub=null;void discover();for(const [id]of pending)settle(id,Error('Connection restored. Check your last action before retrying.'));eventSub=null;eventsWork=null;await events();if(lastSub!==null)void unsubscribe(lastSub).catch(()=>{});lastSub=await subscribe('/last',packet=>{last=packet.last;if(last?.host)void watchHost(last.host);onDirectory();},self,true);const ships=[...directorySubs.keys()];for(const [ship,id]of directorySubs){if(id!==null)void unsubscribe(id).catch(()=>{});}directorySubs.clear();for(const ship of ships)void watchHost(ship);if(active)await resubscribe();},stop(){directoryGeneration++;clearTimeout(directoryRetry);if(directorySub!==null)void unsubscribe(directorySub).catch(()=>{});directorySub=null;assets.stop();for(const timer of directoryRetries.values())clearTimeout(timer);directoryRetries.clear();wantedHosts.clear();if(active&&'speechSynthesis' in window)speechSynthesis.cancel();clearInterval(timer);clearInterval(heartbeat);clearTimeout(textTimer);for(const [id]of pending)settle(id,Error('telurphone closed.'));}};
}
