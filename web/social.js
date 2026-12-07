/* Friend requests survive closed tabs; native urSketch/Pals own their state. */
const URSKETCH_LOUNGE_GROUP='~sarhut/v1ptuanl';
const URSKETCH_LOUNGE_ROUTE='/apps/groups/group/'+encodeURIComponent(URSKETCH_LOUNGE_GROUP);
async function openGroupsLounge(join){
  const tab=window.open('/apps/groups/','_blank');if(!tab)throw new Error('Allow pop-ups for your ship to open the Lounge.');tab.opener=null;
  const deadline=Date.now()+120000;
  async function member(){
    const r=await fetch('/~/scry/groups/v3/groups.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw new Error('Open Groups on your ship, then try the Lounge again.');
    return Object.hasOwn(await r.json(),URSKETCH_LOUNGE_GROUP);
  }
  if(!await member()){
    await join();
    while(!await member()){
      if(tab.closed)throw new Error('The Groups tab closed before the Lounge opened.');
      if(Date.now()>deadline)throw new Error('The Lounge is still joining. Check Groups before retrying.');
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
  }
  if(tab.closed)throw new Error('The Groups tab was closed. Open the Lounge again.');
  tab.location.replace(URSKETCH_LOUNGE_ROUTE);return tab;
}
function createSocial({self,externalNotifications=()=>0,perform,subscribe,unsubscribe,profile,inspect,notify,join,getPrefs=()=>({}),watchDms=null,onFriendsChange=()=>{},chat=null,voice=null,inviteRoom=null,studio=()=>null,currentRoom=()=>null,joinLounge=async()=>{throw new Error('Lounge joining is unavailable.');}}){
  const $=id=>document.getElementById(id);
  let data={peers:[]},sub=null,opening=null,inspected=null,signature='',presenceAt=0,presenceKey='';
  const alertKey='ursketch.social-alerts.v1';
  let alerts=[],seenDms=[],presenceBaseline=false,dmSub=null,dmOpening=null,dmEpoch=0,dmRetry=null,dmRetryAt=0;
  function loadAlerts(){try{const saved=JSON.parse(UrSketchStore.getItem(alertKey)||'null');alerts=(saved?.alerts||[]).filter(a=>a&&['start','dm'].includes(a.kind)&&typeof a.ship==='string').slice(-50);seenDms=(saved?.seen||[]).filter(x=>typeof x==='string').slice(-128);}catch{alerts=[];seenDms=[];}}
  function saveAlerts(){try{UrSketchStore.setItem(alertKey,JSON.stringify({alerts,seen:seenDms}));}catch{}}
  function tagged(p){return p?.stage==='friend'&&p.tags?.includes('urSketch');}
  function enabled(kind){return getPrefs()[kind==='start'?'notifyFriendStart':'notifyFriendDm']===true;}
  function visibleAlerts(){return alerts.filter(a=>enabled(a.kind)&&tagged(peer(a.ship)));}
  function addAlert(kind,p){
    if(!enabled(kind)||!tagged(p)||kind==='dm'&&chat?.viewing?.(p.ship))return;
    const prior=alerts.find(a=>a.kind===kind&&a.ship===p.ship);alerts=alerts.filter(a=>a.kind!==kind||a.ship!==p.ship);alerts.push({count:kind==='dm'?(prior?.unread?(prior.count||1)+1:1):1,kind,ship:p.ship,name:p.name||p.ship,at:Date.now(),unread:kind==='dm'||!$('friends-dialog').open});alerts=alerts.slice(-50);saveAlerts();
  }
  function receiveDm(packet){
    chat?.receive(packet);
    const p=peer(packet?.whom),reply=packet?.response?.reply,add=packet?.response?.add||reply?.delta?.add,essay=add?.essay||add?.['reply-essay'],author=typeof essay?.author==='string'?essay.author:essay?.author?.ship;
    if(!enabled('dm')||!tagged(p)||author!==p.ship||packet.id==null||!add)return;
    const id=p.ship+'/'+String(packet.id).replaceAll('.','')+(reply?.id!=null?'/'+String(reply.id).replaceAll('.',''):'');if(seenDms.includes(id))return;
    seenDms.push(id);seenDms=seenDms.slice(-128);addAlert('dm',p);render();
  }
  function syncDmWatch(){
    const wanted=!!watchDms&&(!!chat||enabled('dm')&&data.peers.some(tagged));
    if(!wanted){dmEpoch++;clearTimeout(dmRetry);dmRetry=null;dmRetryAt=0;if(dmSub!==null)void unsubscribe(dmSub).catch(()=>{});dmSub=null;if($('social-notification-status'))$('social-notification-status').textContent='';return;}
    if(dmSub!==null||dmOpening||Date.now()<dmRetryAt)return;
    const generation=dmEpoch;dmOpening=Promise.resolve().then(()=>watchDms(receiveDm,id=>{if(generation!==dmEpoch)return;dmEpoch++;void unsubscribe(id).catch(()=>{});retryDm();})).then(id=>{if(generation!==dmEpoch){void unsubscribe(id).catch(()=>{});return;}dmSub=id;if($('social-notification-status'))$('social-notification-status').textContent='';}).catch(()=>{if(generation===dmEpoch)retryDm();}).finally(()=>{dmOpening=null;if(generation!==dmEpoch)syncDmWatch();});
  }
  function retryDm(){
    dmSub=null;dmRetryAt=Date.now()+60000;clearTimeout(dmRetry);dmRetry=setTimeout(()=>{dmRetry=null;syncDmWatch();},60000);
    if($('social-notification-status'))$('social-notification-status').textContent='DM notifications are unavailable. Open Groups on your ship; urSketch will retry quietly.';
  }
  loadAlerts();
  window.addEventListener('ursketch:ship-sync',()=>{loadAlerts();render();});
  const busy=p=>['checking','installing','pals','delivering','confirming'].includes(p?.stage);
  const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const peer=ship=>data.peers.find(p=>p.ship===ship);
  let friendsFilter='ursketch';
  const openingDms=new Set(),joiningFriends=new Set(),invitingFriends=new Set();
  const arrow=()=>{const el=node('span','external-arrow');el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 11 11 1M2 1h9v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="miter"/></svg>';return el;};
  function dmButton(p){
    const b=node('button','friend-dm','DM');b.type='button';if(!chat)b.append(' ',arrow());b.setAttribute('aria-label',`DM ${p.name||p.ship}${chat?'':' in Groups'}`);
    b.onclick=()=>{clearDm(p.ship);if(openingDms.has(p.ship))return;openingDms.add(p.ship);void (chat?chat.open(p):openGroupsDm(p.ship)).catch(error=>notify(error.message)).finally(()=>openingDms.delete(p.ship));};
    return b;
  }
  function portrait(p){const wrap=node('span','friend-avatar');if(typeof createCharacter==='function')wrap.append(createCharacter(p.avatar));else wrap.textContent=(p.name||p.ship).slice(0,1);return wrap;}
  function profileButton(p){const b=node('button','friend-name');b.append(portrait(p),node('span','friend-display-name',p.name||p.ship));b.type='button';b.title='View profile: '+(p.name||p.ship);b.setAttribute('aria-label','View profile: '+(p.name||p.ship));b.onclick=()=>{$('friends-dialog').close();inspect(p);};return b;}
  function actionButton(text,action,p){const b=node('button','',text);b.type='button';b.disabled=busy(p);if(busy(p)){b.classList.add('friend-pulse');b.setAttribute('aria-busy','true');}b.onclick=()=>act(action,p);return b;}
  async function act(action,p){
    if(busy(peer(p.ship)))return;
    const optimistic={...p,stage:'checking',outgoing:action!=='deny',mode:action==='accept'?'accept':'request',error:''};data.peers=data.peers.filter(v=>v.ship!==p.ship).concat(optimistic);render();
    try{await perform(action,{ship:p.ship,peerName:p.name||p.ship,peerAvatar:p.avatar||null,...profile()});}
    catch(error){optimistic.stage='error';optimistic.error=error.message;render();notify(error.message);}
  }
  async function cancelRequest(p,button){button.disabled=true;try{await perform('cancel',{ship:p.ship});data.peers=data.peers.filter(q=>q.ship!==p.ship);signature='';render();}catch(error){button.disabled=false;notify(error.message);}}
  const shipInput=$('friend-add-ship'),shipSubmit=$('friend-add-submit'),shipStatus=$('friend-add-status');
  function enteredShip(){const value=shipInput.value.trim().toLowerCase();return value.startsWith('~')?value:'~'+value;}
  function renderAddFriend(){
    const p=peer(enteredShip()),working=busy(p);
    shipSubmit.disabled=working||p?.stage==='pending'||p?.stage==='friend';
    shipSubmit.classList.toggle('friend-pulse',working);shipSubmit.setAttribute('aria-busy',String(working));
    shipSubmit.textContent=working?'Requesting friendship…':p?.stage==='friend'?'Friends':p?.stage==='pending'?'Friendship requested. Pending their approval':'Request friendship';
    shipStatus.textContent=p?.error||'';
  }
  shipInput.addEventListener('input',()=>{shipInput.setCustomValidity('');renderAddFriend();});
  $('friend-add-form').onsubmit=event=>{
    event.preventDefault();const ship=enteredShip();
    if(!/^~(?:[a-z]{3}|[a-z]{6}(?:-{1,2}[a-z]{6}){0,7})$/.test(ship)||ship.length>57){
      shipInput.setCustomValidity('Enter an Urbit ID such as ~sampel-palnet.');shipInput.reportValidity();return;
    }
    if(ship===self){shipInput.setCustomValidity('Enter another player’s Urbit ID.');shipInput.reportValidity();return;}
    const p=peer(ship);if(busy(p)||p?.stage==='pending'||p?.stage==='friend')return;
    shipInput.value=ship;void act('request',p||{ship,name:ship});
  };
  function renderProfile(){
    const dm=$('player-profile-dm');dm.replaceChildren();if(inspected&&inspected.ship!==self)dm.append(dmButton(inspected));
    const b=$('request-friendship');b.hidden=!inspected||inspected.ship===self;if(b.hidden)return;
    const p=peer(inspected.ship);b.disabled=busy(p)||p?.stage==='pending'||p?.stage==='friend';
    b.classList.toggle('friend-pulse',busy(p));b.setAttribute('aria-busy',String(busy(p)));
    b.textContent=busy(p)?'Requesting friendship…':p?.stage==='friend'?'Friends':p?.stage==='pending'?'Friendship requested. Pending their approval':'Request friendship';
    b.title=p?.error||'';b.onclick=()=>act('request',inspected);
  }
  const context=node('div','friend-context');context.setAttribute('role','menu');context.hidden=true;$('friends-dialog').append(context);
  function hideContext(){context.hidden=true;}
  function roomLabel(p){const room=p?.room||'',mode=p?.mode==='voicemail'||room.startsWith('vm-')?'Voicemail':p?.mode==='telurphone'||room.startsWith('phone-')?'telurphone':p?.mode==='free-draw'||room.startsWith('free-draw-')?'Free Draw':p?.mode==='unveil'?'Unveil':'urSketch';return mode===p.title?mode:mode+' - '+p.title;}
  function group(p){return livePresence(p.presence)?0:p.presence?.expires>Date.now()?1:2;}
  async function invite(p){if(studio()?.canInvite)return studio().invite(p.ship);if(inviteRoom&&currentRoom())return inviteRoom(p);throw Error('Join a room before inviting a friend.');}
  function openContext(p,anchor,event){
    event?.preventDefault();context.replaceChildren();
    for(const [label,run,disabled] of [['DM',()=>{clearDm(p.ship);return chat?chat.open(p):openGroupsDm(p.ship);},false],['Start voice chat',()=>voice?voice.call(p):Promise.reject(Error('Voice chat is unavailable.')),!voice],['View profile',()=>{$('friends-dialog').close();inspect(p);},false],['Invite to my room',()=>invite(p),!currentRoom()]]){
      const b=node('button','',label);b.type='button';b.setAttribute('role','menuitem');b.disabled=disabled;b.onclick=()=>{hideContext();void Promise.resolve().then(run).catch(e=>notify(e.message));};context.append(b);
    }
    context.hidden=false;const r=anchor.getBoundingClientRect(),x=event?.clientX||r.right,y=event?.clientY||r.bottom;context.style.left=Math.max(8,Math.min(x,innerWidth-context.offsetWidth-8))+'px';context.style.top=Math.max(8,Math.min(y,innerHeight-context.offsetHeight-8))+'px';context.querySelector('button').focus();
  }
  $('friends-dialog').addEventListener('click',e=>{if(!context.contains(e.target)&&!e.target.closest('.friend-more'))hideContext();});
  $('friends-dialog').addEventListener('keydown',e=>{if(e.key==='Escape'&&!context.hidden){e.preventDefault();hideContext();}if(!context.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const buttons=[...context.querySelectorAll('button:not(:disabled)')],at=buttons.indexOf(document.activeElement);buttons[(at+(e.key==='ArrowDown'?1:buttons.length-1))%buttons.length].focus();}});
  $('friends-dialog').addEventListener('close',hideContext);
  let selfSignature='';
  function renderSelf(){const me=profile(),room=currentRoom(),signature=JSON.stringify(me);if(signature!==selfSignature){selfSignature=signature;$('friends-self-name').textContent=me.name||self;$('friends-self-avatar').replaceChildren(portrait(me));}$('friends-self-status').textContent=room?roomLabel(room):'Online - browsing rooms';}
  function clearDm(ship){for(const a of alerts)if(a.kind==='dm'&&a.ship===ship){a.unread=false;a.count=0;}saveAlerts();}
  let offlineExpanded=true;
  function render(){
    renderProfile();renderAddFriend();renderSelf();const pending=data.peers.filter(p=>p.incoming&&p.stage!=='friend'&&p.stage!=='denied');
    for(const link of document.querySelectorAll('.pals-open'))link.parentElement.hidden=data.palsReady!==true;
    for(const note of document.querySelectorAll('.pals-install-note'))note.hidden=data.palsReady===true;
    const unseen=visibleAlerts().filter(a=>a.unread);
    for(const dot of document.querySelectorAll('.friend-dot'))dot.hidden=!pending.length&&!unseen.length&&!externalNotifications();
    for(const id of ['friends-open','browser-friends'])$(id).setAttribute('aria-label',pending.length||unseen.length?`Friends — ${pending.length} friend requests, ${unseen.length} new notifications`:'Friends');
    if(!$('friends-dialog').open)return;
    const noticeList=$('friend-alerts');if(noticeList){const notices=visibleAlerts().filter(a=>a.kind==='start');$('friend-alerts-section').hidden=!notices.length;noticeList.replaceChildren();for(const a of notices.slice().reverse()){const row=node('div','friend-alert'),p=peer(a.ship);row.append(node('span','',`${p.name||a.name} opened urSketch.`));noticeList.append(row);}}

    const next=JSON.stringify([friendsFilter,data.peers.map(p=>group(p)),currentRoom()?.room,studio()?.canInvite,studio()?.room?.session,data.peers.map(p=>({...p,presence:undefined}))]);if(signature!==next){
      signature=next;$('incoming-section').hidden=!pending.length;const requests=$('friend-requests');requests.replaceChildren();
      for(const p of pending){const row=node('div','friend-request');row.append(profileButton(p));const controls=node('div','friend-request-actions');controls.append(actionButton(busy(p)?'Friendship…':'Become Friends','accept',p),actionButton('Deny Friendship','deny',p));row.append(controls);if(p.error)row.append(node('p','friend-error',p.error));requests.append(row);}
      if(!pending.length)requests.append(node('p','friends-empty','No friend requests.'));
      const list=$('friend-list');list.replaceChildren();
      let lastGroup=-1,groupList=list;
      for(const p of data.peers.filter(p=>p.stage==='friend'&&(friendsFilter==='all'||p.tags?.includes('urSketch'))).sort((a,b)=>group(a)-group(b)||(a.name||a.ship).localeCompare(b.name||b.ship))){
        const section=group(p);if(section!==lastGroup){lastGroup=section;const count=data.peers.filter(q=>q.stage==='friend'&&(friendsFilter==='all'||q.tags?.includes('urSketch'))&&group(q)===section).length;groupList=list;if(section===2){const offline=node('details','offline-friends'),summary=node('summary','friend-group-heading','Offline friends ('+count+')');offline.open=offlineExpanded;offline.ontoggle=()=>offlineExpanded=offline.open;offline.append(summary);list.append(offline);groupList=offline;}else list.append(node('h3','friend-group-heading',['In rooms','Online friends'][section]+' ('+count+')'));}
        const row=node('div','friend-row');row.dataset.ship=p.ship;row.dataset.presence=['room','online','offline'][section];const status=node('span','friend-presence');status.dataset.peer=p.ship;
        const enter=node('button','friend-join','Join game');enter.type='button';enter.dataset.joinPeer=p.ship;
        enter.onclick=async()=>{
          const current=peer(p.ship)?.presence;if(sameRoom(p.ship,current)||!livePresence(current)||joiningFriends.has(p.ship))return;
          joiningFriends.add(p.ship);enter.disabled=true;enter.textContent='Joining…';enter.classList.add('friend-pulse');
          try{await join({host:current.host,room:current.room,title:current.title});$('friends-dialog').close();}catch(error){notify(error.message);}finally{joiningFriends.delete(p.ship);enter.textContent='Join game';enter.disabled=false;enter.classList.remove('friend-pulse');render();}
        };
        const invite=node('button','friend-invite','Invite');invite.type='button';invite.hidden=!studio()?.canInvite;invite.disabled=invitingFriends.has(p.ship)||studio()?.isInvited(p.ship);invite.textContent=studio()?.isInvited(p.ship)?'Invited':'Invite';invite.onclick=async()=>{if(invitingFriends.has(p.ship))return;invitingFriends.add(p.ship);invite.disabled=true;invite.textContent='Inviting…';invite.classList.add('friend-pulse');try{await studio().invite(p.ship);invite.textContent='Invited';}catch(e){notify(e.message);invite.textContent='Invite';invite.disabled=false;}finally{invitingFriends.delete(p.ship);invite.classList.remove('friend-pulse');}};
        const person=node('div','friend-person');const heading=node('div','friend-heading'),badge=node('button','friend-unread');badge.type='button';badge.dataset.unreadPeer=p.ship;badge.hidden=true;badge.onclick=()=>{clearDm(p.ship);void (chat?chat.open(p):openGroupsDm(p.ship)).catch(e=>notify(e.message));};heading.append(profileButton(p),badge);person.append(heading,status);const more=node('button','friend-more','⋯');more.type='button';more.setAttribute('aria-label','Actions for '+(p.name||p.ship));more.onclick=e=>{e.stopPropagation();openContext(p,more);};row.oncontextmenu=e=>openContext(p,row,e);row.append(person,enter,invite,dmButton(p),more);groupList.append(row);
      }
      if(!list.children.length)list.append(node('p','friends-empty',friendsFilter==='ursketch'?'No urSketch friends yet. Select All Friends to see your other pals.':'Your friends will appear here.'));
      const outgoing=data.peers.filter(p=>p.outgoing&&p.stage!=='friend'&&!p.incoming&&p.stage!=='denied'&&p.stage!=='cancelled');$('outgoing-section').hidden=!outgoing.length;$('friend-outgoing').replaceChildren(...outgoing.map(p=>{const row=node('div','friend-request');row.append(profileButton(p),node('span',busy(p)?'friend-pulse':'',p.stage==='pending'?'Friendship requested. Pending their approval':busy(p)?'Requesting friendship…':p.error||'Request not completed.'));if(p.stage==='error')row.append(actionButton('Retry','request',p));const cancel=node('button','friend-cancel','Cancel');cancel.type='button';cancel.disabled=p.stage==='canceling';cancel.onclick=()=>cancelRequest(p,cancel);row.append(cancel);return row;}));
    }
    for(const badge of $('friend-list').querySelectorAll('[data-unread-peer]')){const ship=badge.dataset.unreadPeer,a=visibleAlerts().find(a=>a.kind==='dm'&&a.ship===ship&&a.unread),count=Math.max(chat?.unread?.(ship)||0,a?.count||Number(!!a));badge.hidden=!count;badge.textContent=count>99?'99+':String(count);badge.setAttribute('aria-label',`${count} unread DM${count===1?'':'s'} from ${peer(ship)?.name||ship}`);}
    for(const e of $('friend-list').querySelectorAll('[data-peer]')){const present=peer(e.dataset.peer)?.presence;e.textContent=present?.expires>Date.now()?livePresence(present)?roomLabel(present):'Online':'Offline';e.title=e.textContent;}
    for(const e of $('friend-list').querySelectorAll('[data-join-peer]')){const ship=e.dataset.joinPeer,present=peer(ship)?.presence,same=sameRoom(ship,present);e.hidden=!same&&(!livePresence(present)||present.room.startsWith('free-draw-private-'));e.disabled=same||joiningFriends.has(ship);e.textContent=joiningFriends.has(ship)?'Joining…':same?'In your room':'Join game';}
  }
  function sameRoom(ship,present){const current=currentRoom();return !!current&&(current.players?.includes(ship)||livePresence(present)&&current.host===present.host&&current.room===present.room);}
  function livePresence(p){return p?.title&&p?.host&&p?.room&&p.expires>Date.now();}
  for(const [id,filter] of [['friends-ursketch','ursketch'],['friends-all','all']])$(id).onclick=()=>{
    friendsFilter=filter;for(const [id,value] of [['friends-ursketch','ursketch'],['friends-all','all']])$(id).setAttribute('aria-pressed',String(filter===value));render();
  };
  async function receive(next){
    if(next.kind!=='friends')return;
    const before=new Map(data.peers.map(p=>[p.ship,p]));data={...next,peers:next.peers||[]};
    if(presenceBaseline)for(const p of data.peers){const old=before.get(p.ship)?.presence;if(tagged(p)&&p.presence?.expires>Date.now()&&!(old?.expires>Date.now()))addAlert('start',p);}
    presenceBaseline=true;syncDmWatch();chat?.peersChanged();onFriendsChange(data.peers);render();

  }
  async function start(){
    if(sub!==null)return;if(opening)return opening;
    opening=(async()=>{try{sub=await subscribe(next=>{void receive(next);});$('friends-status').textContent='';await perform('profile',profile());}catch(error){$('friends-status').textContent='Friends are unavailable. Close and reopen this menu to retry.';throw error;}finally{opening=null;}})();return opening;
  }
  async function reconnect(){chat?.reconnect();void voice?.reconnect();dmEpoch++;if(dmSub!==null)void unsubscribe(dmSub).catch(()=>{});dmSub=null;dmRetryAt=0;presenceBaseline=false;const old=sub;sub=null;if(old!==null)void unsubscribe(old).catch(()=>{});try{await start();}catch{}}
  async function open(){signature='';$('friends-dialog').showModal();for(const a of alerts)if(a.kind!=='dm')a.unread=false;saveAlerts();render();try{await start();}catch{}}
  for(const id of ['friends-open','browser-friends'])$(id).onclick=open;
  let loungeOpening=false;
  $('ursketch-lounge').onclick=async event=>{
    event.preventDefault();if(loungeOpening)return;loungeOpening=true;const b=$('ursketch-lounge'),content=[...b.childNodes];b.textContent='Joining Lounge…';b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true');b.classList.add('friend-pulse');
    try{await openGroupsLounge(joinLounge);}catch(error){notify(error.message);}finally{loungeOpening=false;b.replaceChildren(...content);b.removeAttribute('aria-busy');b.removeAttribute('aria-disabled');b.classList.remove('friend-pulse');}
  };
  $('friends-close').onclick=()=>$('friends-dialog').close();
  $('player-profile-close').onclick=()=>$('player-profile-dialog').close();

  setInterval(()=>{if($('friends-dialog').open)render();},10000);
  return{unreadChanged(ship,count){if(!count)clearDm(ship);render();},settings(){syncDmWatch();render();},subscriptionLost(id){if(id===dmSub){dmSub=null;retryDm();}},start:()=>start().catch(()=>{}),reconnect,inspect:p=>{inspected=p;renderProfile();},presence:async room=>{render();const key=JSON.stringify([room,profile()]);if(key===presenceKey&&Date.now()-presenceAt<30000)return;presenceKey=key;presenceAt=Date.now();try{await perform('presence',{...profile(),...(room||{title:'Playing urSketch, not in a room.',room:'',host:self})});}catch{presenceAt=0;}},joinRoom:target=>join(target),get state(){return data;}};
}
