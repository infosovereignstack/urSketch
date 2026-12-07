/* Tlon %chat conversations: ship-backed history, one shared live subscription.
   Wire shapes follow Talon's TlonChatRepo/WireShapes; no room-host relay. */
function createSocialChat({self,nativePoke,subscribe=null,unsubscribe=async()=>{},peers=()=>[],voice=()=>null,onJoinInvite=null,onUnreadChange=()=>{},notify}){
 const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;},rooms=new Map(),dock=node('div','social-chat-dock');document.body.append(dock);
 const normalize=id=>String(id).replaceAll('.',''),dot=id=>String(id).replace(/\B(?=(\d{3})+(?!\d))/g,'.');let lastStamp=0n,selected=null,draftTimer=null,top=1200;
 let inviteSub=null,inviteWork=null,inviteRetry=null,pendingInvites=[];
 const draftKey='ursketch.dm-drafts.v1';let drafts={};try{drafts=JSON.parse(UrSketchStore.getItem(draftKey)||'{}');}catch{}
 const inline=value=>typeof value==='string'?value:Array.isArray(value)?value.map(inline).join(''):value&&typeof value==='object'?inline(value.inline||value.bold||value.italics||value.strike||value.code||value.link?.content||value.content||value.ship||''):'';
 function content(essay){return (essay?.content||[]).map(v=>v.inline?inline(v.inline):v.block?.image?'[Image]':v.block?.file?'[File]':'').filter(Boolean).join('\n');}
 const author=e=>typeof e?.author==='string'?e.author:e?.author?.ship;
 function appendText(holder,text){for(const part of text.split(/(https?:\/\/[^\s]+)/g)){let url;try{url=new URL(part);}catch{}if(!url||!['https:','http:'].includes(url.protocol)){holder.append(document.createTextNode(part));continue;}const host=url.searchParams.get('ship'),room=url.searchParams.get('room');if(onJoinInvite&&url.pathname==='/apps/ursketch/play'&&/^~[a-z-]+$/.test(host||'')&&/^[a-z0-9-]{1,80}$/.test(room||'')){const join=node('button','chat-room-invite','Join room');join.type='button';join.onclick=()=>void onJoinInvite({host,room,mode:url.searchParams.get('mode')}).catch(e=>notify(e.message));holder.append(join);}else{const a=node('a','',part);a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';holder.append(a);}}}
 function render(r){
  const scroll=r.log.scrollTop,near=r.log.scrollHeight-scroll-r.log.clientHeight<60;r.log.replaceChildren();
  for(const m of [...r.messages.values()].sort((a,b)=>a.at-b.at)){
   const line=node('div','social-chat-message'),name=node('b','',m.author===self?'You':r.peer.name||m.author);line.append(name);appendText(line,m.text);
   if(m.state){line.append(node('span','chat-message-status',' · '+m.state));if(m.state==='Not sent'){const retry=node('button','','Retry');retry.type='button';retry.onclick=()=>void send(r,m);line.append(retry);}}
   r.log.append(line);
  }
  r.log.scrollTop=near?r.log.scrollHeight:scroll;markRead(r);r.tab.textContent=(r.peer.name||r.peer.ship)+(r.unread?' ('+r.unread+')':'');r.tab.setAttribute('aria-pressed',String(selected===r.peer.ship&&!r.panel.hidden));emitUnread(r);
 }
 function emitUnread(r){if(r.notifiedUnread===r.unread)return;r.notifiedUnread=r.unread;onUnreadChange(r.peer.ship,r.unread);}
 function ingest(r,id,essay,historical=false){if(!essay)return;const key=normalize(id),existing=r.messages.get(key);r.messages.set(key,{id:String(id),author:author(essay),at:essay.sent||0,text:content(essay)});if(!historical&&!existing&&author(essay)!==self&&(r.panel.hidden||document.hidden||!!document.querySelector('dialog[open]')||r.log.scrollHeight-r.log.scrollTop-r.log.clientHeight>60))r.unread++;if(r.messages.size>300)r.messages.delete([...r.messages.entries()].sort((a,b)=>a[1].at-b[1].at)[0][0]);}
 async function history(r,older=false){
  if(r.loading)return;r.loading=true;r.status.textContent='Loading messages…';const generation=r.generation;
  try{let value=null;const cursor=[...r.messages.values()].sort((a,b)=>a.at-b.at)[0]?.id?.split('/').at(-1);for(const version of ['v4','v3']){const path=older&&cursor?'older/'+dot(cursor)+'/30':'newest/30';const response=await fetch('/~/scry/chat/'+version+'/dm/'+encodeURIComponent(r.peer.ship)+'/writs/'+path+'/heavy.json',{signal:AbortSignal.timeout(12000),cache:'no-store'});if(response.ok){value=await response.json();break;}if(![400,404].includes(response.status))throw Error('Messages are unavailable. Open Groups on your ship or retry.');}
   if(!rooms.has(r.peer.ship)||generation!==r.generation)return;
   for(const [id,post] of Object.entries(value?.writs||{}))ingest(r,post?.seal?.id||id,post?.essay||post?.memo,true);
   if(!r.panel.hidden)r.unread=0;r.status.textContent='';render(r);
  }catch(e){r.status.textContent=e.message||'Could not load messages.';}finally{r.loading=false;}
 }
 function markRead(r){if(r.panel.hidden||document.hidden||!!document.querySelector('dialog[open]')||r.log.scrollHeight-r.log.scrollTop-r.log.clientHeight>60)return;const upto=Math.max(0,...[...r.messages.values()].filter(m=>!m.state).map(m=>m.at));if(!upto||upto<=r.readAt)return;clearTimeout(r.readTimer);r.readTimer=setTimeout(()=>{if(r.panel.hidden||document.hidden||document.querySelector('dialog[open]'))return;const time=dot(170141184475152167957503069145530368000n+BigInt(upto)*(1n<<64n)/1000n);void nativePoke('activity','activity-action-2',{read:{source:{dm:{ship:r.peer.ship}},action:{all:{time,deep:false}}}}).then(()=>r.readAt=upto).catch(()=>{});},500);}
 function show(r){r.panel.style.zIndex=String(++top);r.panel.hidden=false;selected=r.peer.ship;r.unread=0;for(const other of rooms.values())render(other);r.input.focus();}
 function remember(r){delete drafts[r.peer.ship];if(r.input.value)drafts[r.peer.ship]=r.input.value;while(JSON.stringify(drafts).length>24000||Object.keys(drafts).length>12)delete drafts[Object.keys(drafts)[0]];clearTimeout(draftTimer);draftTimer=setTimeout(()=>{try{UrSketchStore.setItem(draftKey,JSON.stringify(drafts));}catch{}},500);}
 async function send(r,m){
  if(m.sending)return;m.sending=true;m.state='Sending';r.messages.set(normalize(m.id),m);render(r);
  const essay={content:[{inline:[m.text]}],author:self,sent:m.at,kind:'/chat',meta:null,blob:null};
  try{await nativePoke('chat','chat-dm-action-2',{ship:r.peer.ship,diff:{id:m.id,delta:{add:{essay,time:null}}}});const row=r.messages.get(normalize(m.id));if(row===m)m.state='';}
  catch(e){if(r.messages.get(normalize(m.id))===m){m.state='Not sent';r.status.textContent=e.message||'Your ship did not confirm this message.';}}
  finally{m.sending=false;render(r);}
 }
 async function open(peer,{background=false,forCall=false}={}){
  if(!/^~[a-z-]+$/.test(peer.ship)||peer.ship===self)return;void start();
  let r=rooms.get(peer.ship);if(r){r.peer={...r.peer,...peer};if(!background)show(r);return;}
  if(rooms.size>=8&&!forCall){if(!background)notify('Close a chat before opening another.');return;}
  const panel=node('section','social-chat');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Chat with '+(peer.name||peer.ship));
  panel.style.right=(16+rooms.size%3*24)+'px';
  const heading=node('header'),name=node('strong','',peer.name||peer.ship),call=node('button','chat-call','Call'),min=node('button','','−'),close=node('button','','×');min.setAttribute('aria-label','Minimize chat');close.setAttribute('aria-label','Close chat');heading.append(name,call,min,close);
  const log=node('div','social-chat-log'),status=node('p','social-chat-status'),form=node('form','social-chat-form'),input=node('textarea'),submit=node('button','','Send');input.rows=2;input.maxLength=2000;input.setAttribute('aria-label','Message '+(peer.name||peer.ship));log.setAttribute('role','log');submit.type='submit';form.append(input,submit);
  const invite=node('div','chat-invite'),accept=node('button','','Accept DM request'),deny=node('button','','Decline');invite.hidden=true;invite.append(accept,deny);const callArea=node('div','chat-call-area');panel.append(heading,callArea,log,status,invite,form);document.body.append(panel);
  const dockItem=node('div','chat-dock-item'),tab=node('button','',peer.name||peer.ship),dockMute=node('button','chat-dock-mute');tab.type=dockMute.type='button';dockMute.hidden=true;dockItem.append(tab,dockMute);dock.append(dockItem);r={peer,panel,log,status,input,invite,tab,dockItem,dockMute,callArea,messages:new Map(),unread:0,generation:0,loading:false,readAt:0};rooms.set(peer.ship,r);input.value=drafts[peer.ship]||'';
  let dragging=null;heading.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;const b=panel.getBoundingClientRect();dragging={x:e.clientX,y:e.clientY,left:b.left,top:b.top};heading.setPointerCapture(e.pointerId);panel.style.zIndex=String(++top);});heading.addEventListener('pointermove',e=>{if(!dragging)return;panel.style.right='auto';panel.style.bottom='auto';panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,dragging.left+e.clientX-dragging.x))+'px';panel.style.top=Math.max(0,Math.min(innerHeight-panel.offsetHeight,dragging.top+e.clientY-dragging.y))+'px';});for(const event of ['pointerup','pointercancel','lostpointercapture'])heading.addEventListener(event,()=>dragging=null);
  call.onclick=()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();void voice()?.call(r.peer);};min.onclick=()=>{panel.hidden=true;selected=null;render(r);};close.onclick=()=>{if(voice()?.isCalling?.(r.peer.ship)){min.click();return;}voice()?.detach?.(r.callArea);clearTimeout(r.readTimer);r.generation++;r.unread=0;emitUnread(r);remember(r);rooms.delete(peer.ship);panel.remove();dockItem.remove();};tab.onclick=()=>show(r);log.addEventListener('scroll',()=>{if(!panel.hidden&&log.scrollHeight-log.scrollTop-log.clientHeight<60){r.unread=0;tab.textContent=r.peer.name||r.peer.ship;markRead(r);emitUnread(r);}});input.oninput=()=>remember(r);
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit();}};
  form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;const raw=170141184475152167957503069145530368000n+BigInt(Date.now())*(1n<<64n)/1000n;lastStamp=raw>lastStamp?raw:lastStamp+1n;const m={id:self+'/'+dot(lastStamp),author:self,at:Date.now(),text,state:'Sending'};input.value='';remember(r);void send(r,m);};
  for(const [button,ok] of [[accept,true],[deny,false]])button.onclick=async()=>{button.disabled=true;try{await nativePoke('chat','chat-dm-rsvp',{ship:peer.ship,ok});invite.hidden=true;if(ok)await history(r);else close.click();}catch(e){status.textContent=e.message;}finally{button.disabled=false;}};
  if(background){panel.hidden=true;r.notifiedUnread=0;render(r);}else{for(const d of document.querySelectorAll('dialog[open]'))d.close();show(r);}await history(r);
  try{const response=await fetch('/~/scry/chat/dm/invited.json',{signal:AbortSignal.timeout(8000),cache:'no-store'});if(response.ok)invite.hidden=!(await response.json()).includes(peer.ship);}catch{}
 }
 function receive(packet){
  const ship=packet?.whom;if(!/^~[a-z-]+$/.test(ship||'')||!packet.response)return;
  let r=rooms.get(ship);const add=packet.response.add,del=Object.hasOwn(packet.response,'del');if(!r){if(!add?.essay||author(add.essay)===self)return;const p=peers().find(p=>p.ship===ship);if(!p)return;void open(p,{background:true});r=rooms.get(ship);}
  if(!r)return;if(add?.essay)ingest(r,packet.id,add.essay);if(del)r.messages.delete(normalize(packet.id));render(r);
 }
 function fitWindows(){for(const r of rooms.values())if(r.panel.style.left){const b=r.panel.getBoundingClientRect();r.panel.style.left=Math.max(0,Math.min(innerWidth-r.panel.offsetWidth,b.left))+'px';r.panel.style.top=Math.max(0,Math.min(innerHeight-r.panel.offsetHeight,b.top))+'px';}}
 window.addEventListener('resize',fitWindows);
 async function requests(ships){if(!Array.isArray(ships))return;pendingInvites=ships.filter(s=>typeof s==='string');for(const ship of pendingInvites){const friend=peers().find(p=>p.ship===ship&&p.stage==='friend');if(!friend)continue;if(!rooms.has(ship))await open(friend,{background:true});const r=rooms.get(ship);if(r){r.invite.hidden=false;if(r.panel.hidden)r.unread=Math.max(1,r.unread);render(r);}}}
 async function start(){if(!subscribe||inviteSub!==null||inviteWork)return inviteWork;inviteWork=subscribe(ships=>{void requests(ships);},()=>{inviteSub=null;clearTimeout(inviteRetry);inviteRetry=setTimeout(()=>void start(),60000);}).then(id=>inviteSub=id).catch(()=>{clearTimeout(inviteRetry);inviteRetry=setTimeout(()=>void start(),60000);}).finally(()=>inviteWork=null);return inviteWork;}

 const unwatchVoice=voice()?.watch?.(info=>{
  if(!info.peer)return;let r=rooms.get(info.peer);
  if(!r){void open(peers().find(p=>p.ship===info.peer)||{ship:info.peer,name:info.name||info.peer},{forCall:true});r=rooms.get(info.peer);}
  if(!r)return;if(info.id&&r.callId!==info.id){r.callId=info.id;for(const d of document.querySelectorAll('dialog[open]'))d.close();show(r);}
  voice()?.attach(info.peer,r.callArea);r.dockMute.hidden=!info.active;
  if(info.active)voice()?.muteButton(r.dockMute,true);
 });

 return{open,receive,requests,start,unread:ship=>rooms.get(ship)?.unread||0,viewing(ship){const r=rooms.get(ship);return !!r&&!r.panel.hidden&&!document.hidden&&!document.querySelector('dialog[open]')&&r.log.scrollHeight-r.log.scrollTop-r.log.clientHeight<60;},peersChanged(){void requests(pendingInvites);},async sendText(peer,text){await open(peer);const r=rooms.get(peer.ship);if(!r)throw Error('Close a chat before inviting another friend.');const raw=170141184475152167957503069145530368000n+BigInt(Date.now())*(1n<<64n)/1000n;lastStamp=raw>lastStamp?raw:lastStamp+1n;return send(r,{id:self+'/'+dot(lastStamp),author:self,at:Date.now(),text,state:'Sending'});},get size(){return rooms.size;},reconnect(){const old=inviteSub;inviteSub=null;if(old!==null)void unsubscribe(old).catch(()=>{});void start();for(const r of rooms.values())void history(r);},stop(){unwatchVoice?.();clearTimeout(inviteRetry);if(inviteSub!==null)void unsubscribe(inviteSub).catch(()=>{});window.removeEventListener('resize',fitWindows);clearTimeout(draftTimer);for(const r of rooms.values()){clearTimeout(r.readTimer);voice()?.detach?.(r.callArea);r.panel.remove();}rooms.clear();dock.remove();}};
}
