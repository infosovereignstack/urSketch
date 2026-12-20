/* urSketch: native Eyre channels, no JavaScript dependencies. */
'use strict';
const $ = id => document.getElementById(id);
const SELF = window.URSKETCH_SHIP;
const DISCOVERY_HOST=URSKETCH_DISCOVERY_HOST;
const OFFICIAL_ROOMS=URSKETCH_SERVER_CATALOG;
const TELURPHONE_SERVERS=URSKETCH_TELURPHONE_SERVERS;
const connectPage = document.documentElement.classList.contains('connect-route');
$('connect-page').hidden=!connectPage;
if(connectPage)document.title='urSketch · Connect';else document.body.classList.add('browsing');
let activeName = SELF, profiles = [], hasLocalProfile=false, hasLocalCharacter=false;
const profileKey = `ursketch.players.${SELF}`;
const characterKey=`ursketch.character.${SELF}`;
let activeCharacter=normalizeCharacter(null),characterReady=Promise.resolve(),characterBuilder=null,characterDraft=false;
try{const saved=JSON.parse(UrSketchStore.getItem(characterKey)||'null');if(saved){hasLocalCharacter=true;activeCharacter=normalizeCharacter(saved.value||saved);characterDraft=saved.pending===true;}}catch{}
function rememberCharacter(value,pending=false){activeCharacter=normalizeCharacter(value);characterDraft=pending;try{UrSketchStore.setItem(characterKey,JSON.stringify({value:activeCharacter,pending}));}catch{}}
let host = SELF, roomId = '', state = null, lobbySub = null, roomSub = null;
let drawing,roomAdmin,social,sketchbook,solo,phone;let ownsRooms=window.URSKETCH_SAVED_DATA?.ownsRooms===true;let selectedMode='ursketch';let nameDraft=false;let rosterSignature='';const messageSignatures=new Map();
let rosterOrder=[];
const PENCIL_URL='URSKETCH_PENCIL_URL';
let voicemail=null;
const telephoneMode=()=>voicemail?.active?voicemail:phone;
const telephoneCreation=createTelephoneCreation({voicemailHost:URSKETCH_VOICEMAIL_HOST});
let finale=null,gameAudio=null,roomTimeline=[],serverMessages=[],feedbackSeen=new Set(),selectedChat='game',lastTheme='',bannerDismissed=null;
let clockAt = 0, clockSeconds = 0, connectionReady = false;
let unveilClock={key:'',offset:0,bestRtt:Infinity,lastProbe:0},unveilRevealTimer=null,unveilPaintKey='',unveilRevealedKey='';const unveilProbes=new Map();
const ctx = $('canvas').getContext('2d');
// Swatch centers sampled from the supplied palette reference; black/white are exact.
const colors = [
  ['#0b02f1','Blue'],['#20712c','Dark green'],['#f5bb1c','Gold'],['#f50c08','Red'],['#6c1dd1','Violet'],['#7e043f','Maroon'],['#490007','Dark brown'],['#000000','Black'],
  ['#139cec','Azure'],['#02a005','Green'],['#f5f229','Yellow'],['#e53f29','Orange-red'],['#cb0069','Magenta'],['#e0ba96','Peach'],['#883e31','Brown'],['#828280','Gray'],
  ['#8cbaee','Light blue'],['#02f102','Lime'],['#fffa85','Light yellow'],['#fe9c3b','Orange'],['#e67287','Pink'],['#f3ccbd','Light peach'],['#ba7b58','Tan'],['#ffffff','White']
];
function toast(message) { $('toast').textContent = message; $('toast').hidden = false; clearTimeout(toast.timer); toast.timer = setTimeout(() => $('toast').hidden = true, 4500); }
function connection(text, good) { $('status').textContent = text; $('status-dot').classList.toggle('connected', good); connectionReady = good; drawing?.syncControls(); renderPlayerTotal(); chatControls(); busyControls(); roomInputControls(); }
function element(tag, className, text) { const el = document.createElement(tag); if (className) el.className = className; if (text != null) el.textContent = text; return el; }
function rejectedAction(action){
  const detail={dm:'Your ship could not accept the DM. Check that Groups is installed and retry the message.',voice:'Trunk could not accept the voice signal. Check that %trunk is installed on your ship.', 'activity-read':'The chat read marker could not be saved.', 'set-away':'Your room membership may have expired. Rejoin the room to change Away status.','round-count':'A room admin can extend the current game or reset it to 10 rounds.',voicemail:'The Voicemail thread or claim may have changed. Refresh its status and retry.',telephone:'The room or turn may have changed. Check your connection and current task before retrying.','unveil-length':'Only a room admin can change the Unveil timer. Choose 30 seconds, 1 minute, 2 minutes or 3 minutes.',undo:'Only the current artist can undo an action in the active drawing turn.',admin:'Room-admin access is required to change settings. Choose 10–600 seconds and available word lists.', 'end-game':'Room-admin access is required to end the game and return to Free Draw.','reset-timer':'Room-admin access is required to reset an active drawing round.', 'admin-access':'Only game admins can revoke or restore room-admin access.', 'custom-words':'A room admin can upload up to five lists with 101–5,000 unique plain-text entries each.',join:'The room may be full or no longer available.',guess:'The drawing turn may have changed, or you have already guessed correctly.',hint:'Only the artist can give hints, before the first correct guess and up to three times.',draw:'The drawing turn may have changed or its command limit was reached.',start:'Room admins can start the first game when at least two players are present. Later games start automatically.',skip:'Only the current artist can end this drawing turn.',chat:'The message may contain the secret word.',heartbeat:'Your membership may have expired. Use Rejoin to return.',warn:'Both players must still be in the room.',kick:'Room admins can remove players in this room. Game admins are protected from lower-level removal.', 'join-lounge':'Groups could not join the Lounge. Open Groups on your ship and try again.', 'global-chat':'Messages must be at most 240 bytes and at least one second apart.'};
  return new Error('The host could not accept this action. '+(detail[action]||'Check your room connection and try again.'));
}
class Eyre {
  constructor(){this.uid=`${Date.now()}-${crypto.randomUUID()}`;this.next=1;this.handlers=new Map();this.subscriptions=new Map();this.waiters=new Map();this.requests=new Map();this.url=`/~/channel/ursketch-${this.uid}`;this.opening=null;this.reconnectTimer=null;this.reconnectAttempt=0;this.closed=false;}
  async send(action,{timeoutMs=30000}={}){
    const id=this.next++;let response;
    try{response=await fetch(this.url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify([{id,...action}]),signal:AbortSignal.timeout(timeoutMs)});}
    catch(error){if(error.name==='TimeoutError'||error.name==='AbortError')throw new Error(action.json?.action==='create'?'Your ship is still not responding to this local room request. Retry to check the same room.':'Your ship did not respond within 30 seconds. Check the connection and room before retrying; the action may still have arrived.');throw error;}
    if(!response.ok)throw new Error(response.status===403?'Log into your ship, then reload this page.':`Your ship returned HTTP ${response.status}.`);return id;
  }
  ensure(){if(this.events&&this.events.readyState!==EventSource.CLOSED)return Promise.resolve();if(this.opening)return this.opening;if(this.events?.readyState===EventSource.CLOSED)this.url=`/~/channel/ursketch-${this.uid}-${crypto.randomUUID()}`;this.opening=this.open().finally(()=>this.opening=null);return this.opening;}
  retryChannel(){
    if(this.closed||this.reconnectTimer!==null||this.events?.readyState!==EventSource.CLOSED)return;
    const delay=Math.min(30000,1000*2**Math.min(this.reconnectAttempt++,5))+Math.random()*1000;
    this.reconnectTimer=setTimeout(()=>{this.reconnectTimer=null;if(this.closed)return;void this.ensure().then(()=>this.retryChannel()).catch(()=>this.retryChannel());},delay);
  }
  async open(){
    await this.send({action:'poke',ship:SELF.slice(1),app:'hood',mark:'helm-hi',json:'urSketch connected'});
    this.events=new EventSource(this.url);
    const stream=this.events;let streamOpened=false;
    this.events.onopen=()=>{
      if(this.events!==stream)return;const replay=streamOpened;streamOpened=true;const restored=this.connectedOnce;this.connectedOnce=true;this.reconnectAttempt=0;clearTimeout(this.reconnectTimer);this.reconnectTimer=null;connection(`Connected as ${SELF}`,true);
      if(restored&&!replay){
        recoveryTarget='';recoverySub=null;if(savedRoom)void watchRecovery();
        if(state)restartRoomUpdates();
        if(globalChatSub!==null){const old=globalChatSub;globalChatSub=null;globalChatReady=false;chatControls();void this.unsubscribe(old).catch(()=>{});}
        void connectLoungeAfterRooms();void social?.reconnect();sketchbook?.reconnect();void solo?.reconnect();void phone?.reconnect();void voicemail?.reconnect();
        for(const [ship,entry] of knownHosts){if(entry.id===null)continue;const old=entry.id;entry.id=null;void this.unsubscribe(old).catch(()=>{});void watchHost(ship).catch(()=>{});}
      }
    };
    this.events.onerror=()=>{if(this.events!==stream)return;connection('Reconnecting to your ship…',false);this.retryChannel();};
    this.events.onmessage=event=>{
      if(this.events!==stream)return;const data=JSON.parse(event.data);
      this.send({action:'ack','event-id':Number(event.lastEventId)}).catch(()=>{});
      const subscription=this.subscriptions.get(data.id);
      if(data.response==='diff'){
        try{const ready=this.handlers.get(data.id)?.(data.json);if(ready!==false)subscription?.ready();}catch(e){subscription?.fail(e);}
      }
      if((data.response==='subscribe'&&data.err)||data.response==='quit'){
        const message=new Error(data.err?'The host could not open that room or room list.':'The host stopped sending updates.');
        subscription?.fail(message);
        if(subscription?.settled&&data.response==='quit')subscriptionLost(data.id,message);
        subscription?.onLost?.(data.id);
      }
      const waiter=this.waiters.get(data.id);
      if(waiter&&data.response==='poke'){
        if(waiter.remote&&!data.err)return;
        this.finish(waiter,data.err?rejectedAction(waiter.action):null);
      }
    };
    if(this.relaySub!=null)await this.unsubscribe(this.relaySub).catch(()=>{});
    this.relaySub=await this.subscribe('/relay',data=>{const waiter=this.requests.get(data.request);if(waiter)this.finish(waiter,data.ok?null:rejectedAction(waiter.action));},false,SELF);
  }
  finish(waiter,error){clearTimeout(waiter.timer);this.waiters.delete(waiter.id);this.requests.delete(waiter.request);error?waiter.reject(error):waiter.resolve();}
  async poke(action,data={},target={host,room:roomId},app='ursketch'){
    if(action==='create'&&(target.host!==SELF||data.host&&data.host!==SELF))throw new Error('Create Room must be hosted on your own ship.');
    const turnToken=state?.token||0;
    await characterReady;
    const id=this.next,request=`${this.uid}-${id}`;
    const result=new Promise((resolve,reject)=>{
      const waiter={id,request,action,resolve,reject,remote:target.host!==SELF};
      waiter.timer=setTimeout(()=>this.finish(waiter,new Error(action==='create'?'Your ship has not confirmed the local room yet. Retry to check the same room.':'The host has not acknowledged this action yet. It may still arrive; check the room before repeating it.')),action==='create'?240000:60000);
      this.waiters.set(id,waiter);if(waiter.remote)this.requests.set(request,waiter);
      this.send({action:'poke',ship:SELF.slice(1),app,mark:'json',json:{action,room:target.room,host:target.host,request,name:activeName,avatar:activeCharacter,token:turnToken,...data}},{timeoutMs:action==='create'?180000:30000}).catch(e=>this.finish(waiter,e));
    });
    return result;
  }
  async nativePoke(app,mark,json){
    await this.ensure();const id=this.next,request=`${this.uid}-${id}`;
    return new Promise((resolve,reject)=>{
      const waiter={id,request,action:app==='ursketch-studio'?'studio':app==='ursketch-telurphone'?'telephone':app==='ursketch-voicemail'?'voicemail':app==='chat'?'dm':app==='trunk'?'voice':app==='activity'?'activity-read':'join-lounge',remote:false,resolve,reject};
      waiter.timer=setTimeout(()=>this.finish(waiter,new Error(app==='ursketch-studio'?'Your ship has not confirmed Free Draw yet. Check the connection before retrying.':app==='chat'?'Your ship has not confirmed this DM yet. It may still arrive; use Retry to check the same message.':app==='trunk'?'Your ship has not confirmed the voice signal. Check the connection.':app==='activity'?'The chat read marker has not been confirmed.':'Groups has not confirmed the Lounge join yet. Open Groups and check before retrying.')),60000);
      this.waiters.set(id,waiter);this.send({action:'poke',ship:SELF.slice(1),app,mark,json}).catch(e=>this.finish(waiter,e));
    });
  }
  subscribe(path,handler,initial=false,targetHost=host,app='ursketch',onLost=null){
    const id=this.next,localPath=targetHost===SELF?path:`/proxy/${targetHost}${path}`;
    let resolve,reject;
    const first=initial?new Promise((yes,no)=>{resolve=yes;reject=no;}):null;
    const meta={settled:!initial,onLost,ready:()=>{if(meta.settled)return;meta.settled=true;clearTimeout(meta.timer);resolve(id);},fail:e=>{if(meta.settled)return;meta.settled=true;clearTimeout(meta.timer);this.handlers.delete(id);this.subscriptions.delete(id);this.send({action:'unsubscribe',subscription:id}).catch(()=>{});reject(e);}};
    if(initial)meta.timer=setTimeout(()=>meta.fail(new Error('No room data arrived from the host. Please try again.')),60000);
    this.handlers.set(id,handler);this.subscriptions.set(id,meta);
    const sent=this.send({action:'subscribe',ship:SELF.slice(1),app,path:localPath});
    if(initial){sent.catch(meta.fail);return first;}
    return sent.then(()=>id).catch(e=>{this.handlers.delete(id);this.subscriptions.delete(id);throw e;});
  }
  async unsubscribe(id){if(id==null)return;const sub=this.subscriptions.get(id);if(sub&&!sub.settled)sub.fail(new Error('Search cancelled.'));this.handlers.delete(id);this.subscriptions.delete(id);await this.send({action:'unsubscribe',subscription:id});}
}
// A restored lobby must recreate subscriptions after pagehide closes its channel.
window.addEventListener('pageshow',event=>{if(event.persisted&&!connectPage)location.reload();});
const api=new Eyre();
const recoveryKey=`ursketch.room.${SELF}`,GRACE_MS=120000;
let savedRoom=null,browsing=false,joining=false,searchEpoch=0,roomEpoch=0;
let heartbeatInFlight=null,hostPresenceUntil=0,heartbeatWarning=false;
let roomStream=false,roomStreamPath='',snapshotRequest=null,roomReceiver=null,roomRecovering=false,roomRecoveryTimer=null,roomRecoveryAttempt=0,roomRecoveryInFlight=null;
function operation(id,text,busy=false){const el=$(id);el.textContent=text;el.classList.toggle('is-busy',busy);el.setAttribute('aria-label',text+(busy?'…':''));}
function busyControls(){const busy=browsing||joining;$('host-search').disabled=busy;$('host').disabled=joining;$('create-open').disabled=busy||!connectionReady||!['ursketch','unveil','telurphone','voicemail'].includes(selectedMode);for(const b of $('room-list').querySelectorAll('button'))b.disabled=busy||b.dataset.full==='true';for(const id of ['rejoin-room','leave-saved-room'])if($(id))$(id).disabled=busy;}
const roomRecovery=createRoomRecovery({save:record=>{try{record?UrSketchStore.setItem(recoveryKey,JSON.stringify(record)):UrSketchStore.removeItem(recoveryKey);}catch{}},changed:record=>{savedRoom=record;renderRecovery();}});
function saveRecovery(record){roomRecovery.set(record);}
let recoverySub=null,recoveryTarget='';
function recoveryRecord(title){return {host,id:roomId,title:title||state?.title||roomId,count:state?.players?.length||0,capacity:state?.capacity||10};}
function rememberRoom(title){if(roomId)roomRecovery.remember(recoveryRecord(title));}
function renderRecovery(){if(!savedRoom&&recoverySub!==null){const old=recoverySub;recoverySub=null;recoveryTarget='';void api.unsubscribe(old).catch(()=>{});}if(!state)renderRoomList();}
function updateRecoveryDial(){const dial=$('recovery-dial');if(!dial)return;const ms=roomRecovery.remaining;dial.style.setProperty('--sweep',`${Math.min(1,ms/120000)*360}deg`);dial.classList.toggle('urgent',ms<=20000);dial.setAttribute('aria-label',`${Math.ceil(ms/1000)} seconds to reconnect`);$('rejoin-room')?.setAttribute('title',`${Math.ceil(ms/1000)} seconds remaining`);}
function restoreRecovery(){let value=null;try{value=JSON.parse(UrSketchStore.getItem(recoveryKey)||'null');}catch{}roomRecovery.restore(value);if(savedRoom&&!connectPage)void watchRecovery();}
setInterval(()=>{roomRecovery.tick();updateRecoveryDial();},250);
async function watchRecovery(){
  const record=savedRoom;if(!record||connectPage)return;const target=`${record.host}/${record.id}`;if(target===recoveryTarget)return;recoveryTarget=target;
  const old=recoverySub;recoverySub=null;if(old!==null)void api.unsubscribe(old).catch(()=>{});
  try{const id=await lobbySubscribe(record.host,data=>{if(target!==recoveryTarget||!savedRoom||savedRoom.host!==record.host||savedRoom.id!==record.id)return;const room=data.rooms?.find(r=>r.id===record.id);if(!room){if(!state)saveRecovery(null);return;}roomRecovery.update({host:record.host,id:record.id,title:room.title,count:room.count,capacity:room.capacity});});if(target===recoveryTarget)recoverySub=id;else void api.unsubscribe(id);}catch{if(target===recoveryTarget)recoveryTarget='';}
}
function showLobby({keepRoom=true}={}){voicemail?.hideBrowser();rosterSignature='';clearTimeout(unveilRevealTimer);unveilRevealTimer=null;unveilPaintKey='';unveilRevealedKey='';unveilProbes.clear();unveilClock={key:'',offset:0,bestRtt:Infinity,lastProbe:0};sketchbook?.leaveRoom();roomRecovery.leaving();void social?.presence(null);const old=roomSub;roomEpoch++;clearTimeout(roomRecoveryTimer);roomRecoveryTimer=null;roomReceiver=null;roomRecovering=false;roomRecoveryAttempt=0;roomRecoveryInFlight=null;if(snapshotRequest){clearTimeout(snapshotRequest.timer);snapshotRequest=null;}roomId='';state=null;roomSub=null;rosterOrder=[];finale?.stop();gameAudio?.park();roomAdmin?.render(null);roomTimeline=[];serverMessages=[];messageSignatures.clear();feedbackSeen.clear();if(old!=null)api.unsubscribe(old).catch(()=>{});drawing?.cancel();$('game').hidden=true;$('lobby').hidden=false;document.body.classList.remove('playing','is-artist','is-guesser');document.body.classList.add('browsing');syncThemeLayout();history.replaceState(null,'',location.pathname);if(!keepRoom)saveRecovery(null);renderRecovery();if(savedRoom)void watchRecovery();void connectLoungeAfterRooms();}
const knownHostsKey=`ursketch.hosts.${SELF}`,knownHosts=new Map();
let hideFull=false,hideEmpty=false;
try{const saved=JSON.parse(UrSketchStore.getItem('ursketch.roomFilters')||'{}');hideFull=saved.full===true;hideEmpty=saved.empty===true;}catch{}
$('hide-full-rooms').checked=hideFull;$('hide-empty-rooms').checked=hideEmpty;
function saveRoomFilters(){hideFull=$('hide-full-rooms').checked;hideEmpty=$('hide-empty-rooms').checked;try{UrSketchStore.setItem('ursketch.roomFilters',JSON.stringify({full:hideFull,empty:hideEmpty}));}catch{}renderRoomList();}
$('hide-full-rooms').onchange=$('hide-empty-rooms').onchange=saveRoomFilters;
function rememberHost(ship){
  if(!knownHosts.has(ship)){if(knownHosts.size>=20){const removable=[...knownHosts].find(([key])=>key!==SELF&&key!==host&&!OFFICIAL_ROOMS.some(r=>r.host===key));if(removable){clearTimeout(removable[1].retry);api.unsubscribe(removable[1].id).catch(()=>{});knownHosts.delete(removable[0]);phone?.forgetHost(removable[0]);}}knownHosts.set(ship,{id:null,data:null,pending:null,retry:null,attempt:0});}
  try{UrSketchStore.setItem(knownHostsKey,JSON.stringify([...knownHosts.keys()]));}catch{}
  return knownHosts.get(ship);
}
function renderPlayerTotal(){
  const ships=new Set();let reachable=0,legacy=0;
  for(const entry of knownHosts.values()){
    if(!entry.data)continue;reachable++;
    for(const room of entry.data.rooms){if(Array.isArray(room.players)){for(const player of room.players)ships.add(player.ship);}else legacy=Math.max(legacy,room.count);}
  }
  for(const room of telephoneMode()?.rooms||[])for(const player of room.players||[])ships.add(player.ship);
  const total=Math.max(ships.size,legacy),label=$('browser-player-total');
  label.textContent=connectionReady&&reachable?`Rooms (${legacy?'≥':''}${total} players)`:'Rooms (… players)';
  label.title=`Distinct players across ${reachable} reachable known host ship${reachable===1?'':'s'} (${knownHosts.size} known).`+(legacy?' Some hosts do not provide player IDs, so this is a minimum.':'');
}
// Lobby protocol 2 sends the full list once, then one changed room at a time;
// hosts without it refuse the path and the full-list protocol is used.
function lobbySubscribe(ship,handler){
  let rooms=null;
  const apply=data=>{
    if(data.kind==='lobby'&&Array.isArray(data.rooms)){rooms=data.rooms;return handler(data);}
    if(data.kind==='lobby-room'&&rooms){
      const id=data.room?.id??data.id,next=rooms.slice(),at=next.findIndex(r=>r.id===id);
      if(data.room){if(at>=0)next[at]=data.room;else next.push(data.room);}else if(at>=0)next.splice(at,1);
      rooms=next;return handler({kind:'lobby',rooms});
    }
    return handler(data);
  };
  return api.subscribe('/lobby/v2',apply,true,ship).catch(e=>{
    if(!/host could not open|host stopped sending/.test(e.message))throw e;
    return api.subscribe('/lobby',handler,true,ship);
  });
}
async function watchHost(ship){
  const entry=rememberHost(ship);if(entry.id!==null)return entry.id;if(entry.pending)return entry.pending;
  clearTimeout(entry.retry);entry.retry=null;
  entry.pending=lobbySubscribe(ship,data=>{if(knownHosts.get(ship)!==entry)return;if(data.kind!=='lobby'||!Array.isArray(data.rooms))throw new Error('The host did not return a room list.');entry.data=data;entry.attempt=0;renderPlayerTotal();renderLobby(data);})
    .then(id=>{if(knownHosts.get(ship)!==entry){void api.unsubscribe(id);return id;}entry.id=id;return id;}).catch(error=>{entry.data=null;renderPlayerTotal();renderRoomList();retryHost(ship,entry);throw error;}).finally(()=>entry.pending=null);
  void phone?.watchHost(ship);return entry.pending;
}
function retryHost(ship,entry){
  if(connectPage||knownHosts.get(ship)!==entry||entry.retry!==null)return;
  const delay=Math.min(60000,2000*2**Math.min(entry.attempt++,5))+Math.random()*1000;
  entry.retry=setTimeout(()=>{entry.retry=null;void watchHost(ship).catch(()=>{});},delay);
}
function restoreKnownHosts(){
  let saved=[];try{saved=JSON.parse(UrSketchStore.getItem(knownHostsKey)||'[]');}catch{}
  for(const ship of Array.isArray(saved)?saved.slice(-19):[])if(/^~[a-z-]+$/.test(ship))rememberHost(ship);
  rememberHost(SELF);
  for(const room of OFFICIAL_ROOMS)rememberHost(room.host);
}
async function watchOtherHosts(){await Promise.allSettled([...knownHosts.keys()].filter(ship=>ship!==host).map(watchHost));}

function subscriptionLost(id,error){
  solo?.subscriptionLost(id);phone?.subscriptionLost(id);voicemail?.subscriptionLost(id);social?.subscriptionLost(id);
  if(id===globalChatSub){globalChatSub=null;globalChatReady=false;chatStatus('Chat disconnected. Retry.',true);chatControls();}
  if(id===roomSub)restartRoomUpdates();
  for(const [ship,entry] of knownHosts){if(entry.id!==id)continue;entry.id=null;entry.data=null;renderPlayerTotal();renderRoomList();retryHost(ship,entry);if(ship===host)operation('browse-status','Room search disconnected. Retrying…');}
}
function logRoomConnection(event,detail=''){roomAdmin?.recordConnection?.({event,host,room:roomId,detail});}
function restartRoomUpdates(){
  if(!state||!roomId||!roomReceiver||roomRecovering)return;
  const old=roomSub;roomSub=null;roomRecovering=true;
  if(old!==null)void api.unsubscribe(old).catch(()=>{});
  logRoomConnection('Room updates interrupted');roomInputControls();scheduleRoomRecovery();
}
// Rewatch the existing membership; never send join during recovery.
function scheduleRoomRecovery(){
  if(!state||!roomId||!roomReceiver||roomRecoveryTimer!==null||roomRecoveryInFlight?.epoch===roomEpoch)return;
  const epoch=roomEpoch,receive=roomReceiver,target=host,path=roomStreamPath||`/${roomStream?'stream':'room'}/${roomId}/${SELF}`;
  const delay=Math.min(15000,1000*2**Math.min(roomRecoveryAttempt++,4))+Math.random()*500;
  roomRecoveryTimer=setTimeout(async()=>{
    roomRecoveryTimer=null;if(epoch!==roomEpoch)return;
    const attempt={epoch};roomRecoveryInFlight=attempt;let failed=false;
    try{
      await api.ensure();if(epoch!==roomEpoch)return;const id=await api.subscribe(path,receive,true,target);
      if(epoch!==roomEpoch){void api.unsubscribe(id).catch(()=>{});return;}
      roomSub=id;roomRecovering=false;roomRecoveryAttempt=0;logRoomConnection('Room updates restored');roomInputControls();drawing?.syncControls();void maintainPresence();
    }catch{failed=true;}finally{if(roomRecoveryInFlight===attempt)roomRecoveryInFlight=null;if(failed&&epoch===roomEpoch)scheduleRoomRecovery();}
  },delay);
}
async function browse(ship){
  if(!/^~[a-z-]+$/.test(ship))throw new Error('Enter an Urbit ship name beginning with ~.');
  if(roomId)throw new Error('Leave your current room before searching another host.');
  const epoch=++searchEpoch;browsing=true;host=ship;
  operation('browse-status','Searching',true);operation('join-status','');listedRooms=[];renderRoomList();busyControls();
  try{
    await api.ensure();const id=await watchHost(ship);
    if(epoch!==searchEpoch)return;lobbySub=id;renderLobby(knownHosts.get(ship).data);void watchOtherHosts();$('host').value='';
  }catch(e){if(epoch===searchEpoch)operation('browse-status','Search failed. Please try again.');throw e;}
  finally{if(epoch===searchEpoch){browsing=false;busyControls();renderRoomList();}}
}
let listedRooms=[];
function renderRoomList(){
  if(selectedMode==='voicemail'){const button=element('button','room-name','Open Voicemail Browser');button.type='button';button.onclick=()=>run(()=>voicemail.showBrowser());const row=element('article','room-row voicemail-open-row');row.append(button);$('room-list').replaceChildren(row);return;}
  if(selectedMode==='free-draw'){renderFreeDrawRooms();return;}
  if(selectedMode==='telurphone'){renderRoomCards(telephoneMode()?.rooms||[]);return;}
  const rows=new Map();
  for(const room of OFFICIAL_ROOMS){
    const live=knownHosts.get(room.host)?.data?.rooms.find(r=>r.id===room.id);
    rows.set(`${room.host}/${room.id}`,{...room,...live,unavailable:!live,count:live?.count??0,capacity:live?.capacity||room.capacity||10});
  }
  for(const [ship,entry] of knownHosts)for(const room of entry.data?.rooms||[])
    rows.set(`${ship}/${room.id}`,{...room,host:ship});
  if(savedRoom&&!rows.has(`${savedRoom.host}/${savedRoom.id}`))rows.set(`${savedRoom.host}/${savedRoom.id}`,{...savedRoom,unavailable:true});
  listedRooms=[...rows.values()].filter(room=>(room.mode||'ursketch')===selectedMode);renderRoomCards(listedRooms);
}
function renderFreeDrawRooms(){
  renderRoomCards((solo?.rooms||[]).filter(r=>r.host!==SELF&&r.expires>Date.now()));
  const list=$('room-list'),recovery=solo?.recovery,row=element('article','room-row own-studio'+(recovery?' recovery-room':'')),button=element('button','room-name',recovery?'Rejoin Free Draw':'Start Free Draw');
  if(list.querySelector('.browser-empty'))list.replaceChildren();
  button.type='button';button.onclick=()=>run(()=>solo.open());row.append(button,element('small','recovery-host',SELF));
  if(recovery){const remaining=Math.max(0,Math.ceil((recovery.until-Date.now())/1000));row.append(element('span','studio-recovery-time',`Rejoin within ${remaining} seconds`));}
  list.prepend(row);
}
function renderLobby(data){
  if(data?.kind!=='lobby')return;
  operation('browse-status','');
  $('browse-status').title=$('browse-status').textContent;renderRoomList();
}
function renderRoomCards(rooms){
  const list=$('room-list'),shown=rooms.filter(r=>savedRoom?.host===r.host&&savedRoom?.id===r.id||!(hideFull&&r.count>=(r.capacity||25))&&!(hideEmpty&&r.count===0));list.hidden=false;
  if(!shown.length){list.replaceChildren(element('p','browser-empty',browsing?'Searching…':rooms.length?'No rooms match your filters.':'None found'));return;}
  list.replaceChildren(...shown.map(r=>{
    const row=element('article',`room-row${r.count?' occupied':''}`),rejoin=savedRoom?.host===r.host&&savedRoom?.id===r.id,full=(r.count>=(r.capacity||25)&&!rejoin&&!(r.mode==='telurphone'&&r.seats?.includes(SELF)))||(r.mode==='telurphone'&&r.phase!=='lobby'&&r.phase!=='Rejoin'&&!r.seats?.includes(SELF));
    const button=element('button','room-name',r.title);button.dataset.full=String(full||!!r.unavailable);button.disabled=full||r.unavailable||browsing||joining;button.onclick=()=>run(async()=>{if(joining||roomId)return;if(r.mode==='telurphone'){await phone.open({host:r.host,room:r.id});return;}if(r.mode==='free-draw'){await solo.open({host:r.host,session:r.session});return;}host=r.host;await joinRoom(r.id,r.title);});button.title=`${r.title}\n${r.unavailable?'Connecting to server…':`${r.phase} · ${r.count}/${r.capacity||25} players`}\nHosted by ${r.host}`;
    const count=element('span','room-occupancy',r.unavailable?'…':`${r.count}/${r.capacity||25}`);count.tabIndex=0;count.title=r.unavailable?'Server unavailable. Retrying automatically.':Array.isArray(r.players)?r.players.map(p=>`${p.name||p.ship} (${p.ship})`).join('\n')||'No players yet':`${r.count} players`;
    const details=element('div','room-details');details.append(element('b','',r.title),element('p','',r.unavailable?'Connecting to server…':r.mode==='free-draw'?'Free Draw':`Round: ${r.round||1}/${r.rounds||10}`),element('p','',r.unavailable?'Retrying automatically.':`Players: ${r.count}/${r.capacity||25}`),element('p','',`Host: ${r.host}`));
    row.append(button,count,details);
    if(rejoin&&!state){
      row.classList.add('recovery-room');const hostName=element('small','recovery-host',r.host),actions=element('div','recovery-actions');
      const reconnect=element('button','', 'Reconnect');reconnect.id='rejoin-room';reconnect.type='button';reconnect.disabled=browsing||joining;const dial=element('span','recovery-dial');dial.id='recovery-dial';dial.setAttribute('role','img');reconnect.append(dial);reconnect.onclick=()=>run(async()=>{const record=savedRoom;if(!record||roomRecovery.remaining<=0)return;await browse(record.host);await joinRoom(record.id,record.title);});
      const forget=element('button','','Forget');forget.id='leave-saved-room';forget.type='button';forget.disabled=browsing||joining;forget.onclick=()=>saveRecovery(null);actions.append(forget,reconnect);row.append(hostName,actions);
    }
    return row;
  }));updateRecoveryDial();
}
for(const tab of $('mode-tabs').querySelectorAll('[data-mode]')){
  tab.onclick=()=>run(async()=>{
    if(tab.disabled||joining||browsing)return;voicemail?.hideBrowser();selectedMode=tab.dataset.mode;
    for(const button of $('mode-tabs').querySelectorAll('[data-mode]'))button.setAttribute('aria-selected',String(button===tab));
    $('create-open').disabled=!['ursketch','unveil','telurphone','voicemail'].includes(selectedMode);
    renderRoomList();
  });
}
setInterval(()=>{if(!connectPage&&!state&&connectionReady&&!api.closed)void social?.presence(telephoneMode()?.room||solo?.presence||null);},30000);
let globalChatSub=null,globalChatOpening=null,globalChatReady=false,globalChatSending=false,globalMessages=[];
function chatStatus(text,retry=false){$('global-chat-status').textContent=text;$('global-chat-retry').hidden=!retry;}
function chatControls(){const disabled=!globalChatReady||globalChatSending||!connectionReady;$('global-chat-input').disabled=disabled;$('global-chat-send').disabled=disabled;}
function renderGlobalChat(data){
  if(data.kind!=='global-chat'||!Array.isArray(data.messages))throw new Error('Chat data unavailable.');
  const guide=$('browser-guide'),atBottom=guide.scrollHeight-guide.scrollTop-guide.clientHeight<60,first=globalMessages.length===0;
  globalMessages=data.messages;globalChatReady=true;chatStatus('');chatControls();
  $('global-messages').replaceChildren(...globalMessages.map(message=>{
    const row=element('p','global-message'),name=element('button','global-chat-name',message.name||message.ship);name.type='button';name.title=message.ship;name.onclick=()=>inspectPlayer(message);
    row.append(name,document.createTextNode(': '+message.text));return row;
  }));
  if((atBottom||first&&globalMessages.length)&&sketchbook?.mode!=='gallery')requestAnimationFrame(()=>guide.scrollTop=guide.scrollHeight);
}
let loungeStart=null;
function connectLoungeAfterRooms(){
  if(loungeStart)return loungeStart;
  loungeStart=(async()=>{
    const primary=Promise.allSettled([...new Set(OFFICIAL_ROOMS.map(r=>r.host))].map(watchHost));
    let timer;await Promise.race([primary,new Promise(resolve=>timer=setTimeout(resolve,8000))]);clearTimeout(timer);
    if(!connectPage&&!state&&!telephoneMode()?.active&&!solo?.active&&preferences.values.showLoungeFeed)await connectGlobalChat();
  })().finally(()=>loungeStart=null);return loungeStart;
}
async function connectGlobalChat(){
  try{await api.ensure();await loungeChat.connect();}catch{}
}
$('global-chat-retry').onclick=()=>{void connectGlobalChat();};
$('global-chat-form').onsubmit=async event=>{
  event.preventDefault();const input=$('global-chat-input'),text=input.value.trim();if(!text||!globalChatReady||globalChatSending)return;
  if(new TextEncoder().encode(text).length>240||/[\u0000-\u001f\u007f]/.test(text)){chatStatus('Please shorten your message.');return;}
  globalChatSending=true;chatControls();
  try{await loungeChat.send(text);if(input.value.trim()===text)input.value='';chatStatus('');}
  catch{chatStatus('Message not sent. Please try again.');}
  finally{globalChatSending=false;chatControls();if(!input.disabled)input.focus();}
};
function requestDrawingSnapshot(){
  if(snapshotRequest?.epoch===roomEpoch)return;
  const epoch=roomEpoch;
  const request={epoch,timer:setTimeout(()=>{if(snapshotRequest===request){snapshotRequest=null;logRoomConnection('Drawing snapshot delayed');}},20000)};
  snapshotRequest=request;
  api.poke('sync').catch(e=>{if(snapshotRequest===request){clearTimeout(request.timer);snapshotRequest=null;logRoomConnection('Drawing snapshot failed',e.message);}});
}
// A protocol-2 update holds every visible entry above messageFrom, or the
// whole log when messageComplete is set. A gap means a missed update: keep
// the current log and request a snapshot.
function expandRoomMessages(data){
  if(data.messageComplete)return data.messages;
  const prior=serverMessages||[],last=prior.length?prior[prior.length-1].id:null;
  if(!Number.isSafeInteger(last)||last<data.messageFrom){requestDrawingSnapshot();return null;}
  return prior.filter(m=>Number.isSafeInteger(m.id)&&m.id<=data.messageFrom).concat(data.messages).slice(-160);
}
function roomEvent(data){
  if(data.kind==='clock'){receiveUnveilClock(data);return null;}
  if(state&&Number.isInteger(data.token)&&data.token<state.token)return null;
  if(data.kind==='feedback'){
    if(data.feedback==='close'&&state?.phase==='drawing'&&data.room===roomId&&data.token===state.token&&!feedbackSeen.has(data.id)){
      feedbackSeen.add(data.id);if(feedbackSeen.size>100)feedbackSeen.delete(feedbackSeen.values().next().value);
      roomTimeline.push({who:'',text:data.text,kind:data.channel==='chat'?'chat-close':'close',at:Date.now()});roomTimeline=roomTimeline.slice(-160);renderRoomMessages();void gameAudio?.play('CloseGuess');
    }
    return null;
  }
  if(data.kind==='draw'){
    if(!state){requestDrawingSnapshot();return null;}
    if(data.token<state.token)return null;
    if(data.token!==state.token){requestDrawingSnapshot();return null;}
    if(state.phase!=='drawing'&&!freeDraw())return null;
    if(data.count<=state.lines.length)return null;
    if(data.from!==state.lines.length||data.count!==data.from+data.lines.length){requestDrawingSnapshot();return null;}
    if(Array.isArray(data.mosaic))state.mosaic=data.mosaic;
    if(Array.isArray(data.freeDrawArtists))state.freeDrawArtists=data.freeDrawArtists;
    state.lines.push(...data.lines.map(l=>UrSketchWire.unpack(l)));state.count=data.count;state.seconds=data.seconds;state.remainingMs=data.remainingMs;
    clockSeconds=(data.remainingMs??data.seconds*1000)/1000;clockAt=performance.now();
    syncRoomCountdown();
    if(data.actor===SELF)state.ownActions=[...new Set([...(state.ownActions||[]),...data.lines.map(l=>String(UrSketchWire.unpack(l).id||'').split(':')[0]).filter(Boolean)])];
    paintRoomCanvas();updateDial();
    return null;
  }
  if(data.kind==='state'&&Number.isInteger(data.messageFrom)){
    // Protocol 2 carries only the newest log entries; rebuild the full list.
    const full=expandRoomMessages(data);
    data={...data,messages:full??serverMessages,logVersion:1};
  }
  if(data.kind==='state'){
    if(state&&data.token===state.token&&data.count===state.lines.length)return {...data,kind:'room',lines:state.lines};
    if(data.count===0)return {...data,kind:'room',lines:[]};
    requestDrawingSnapshot();return null;
  }
  if(data.kind==='room'){
    if(snapshotRequest){clearTimeout(snapshotRequest.timer);snapshotRequest=null;}
    return {...data,lines:data.encoding===1?data.lines.map(l=>UrSketchWire.unpack(l)):data.lines};
  }
  return data;
}
async function joinRoom(id,title='',{alreadyMember=false}={}){
  if(joining)throw new Error('A room is already opening.');
  const recovering=savedRoom?.id===id&&savedRoom?.host===host;
  const epoch=++roomEpoch;let firstView=true;
  finale?.stop();gameAudio?.park();gameAudio?.activate();roomTimeline=[];serverMessages=[];feedbackSeen.clear();
  for(const reader of roomLogScroll.values()){reader.activity=0;reader.held=false;}
  joining=true;roomId=id;state=null;rosterOrder=[];rosterSignature='';messageSignatures.clear();operation('join-status',`Joining ${title||id}`,true);busyControls();
  let accepted=false;
  try{
    await api.ensure();if(!alreadyMember)await api.poke('join');accepted=true;hostPresenceUntil=Date.now()+GRACE_MS;heartbeatWarning=false;
    await api.unsubscribe(roomSub);roomSub=null;
    const receive=data=>{
      if(epoch!==roomEpoch)return false;
      // Membership is authoritative even if drawing history needs repair.
      if(data.kind==='removed'||(['state','room'].includes(data.kind)&&Array.isArray(data.players)&&!data.players.some(p=>p.ship===SELF))){if(firstView&&data.kind!=='removed')return false;const kicked=data.messages?.some(m=>m.kind==='kick'&&m.ship===SELF);if(data.kind==='removed'&&savedRoom?.host===host&&savedRoom?.id===id)saveRecovery(null);sketchbook?.beforeLeave();if(kicked)toast('A room admin removed you. You can join again when you choose.');if(firstView)throw new Error('That room is no longer available.');localLeave();operation('join-status','Your place in that room has ended.');return false;}
      data=roomEvent(data);if(!data)return false;
      if(data.kind!=='room')throw new Error('The host did not return a room.');
      if(firstView)roomRecovery.entered({host,id,title:data.title||title,count:data.players.length,capacity:data.capacity||10});
      firstView=false;renderRoom(data);return true;
    };
    roomReceiver=receive;roomStream=true;
    // Protocol 2 (compact draw batches, recent-log updates), then 1, then legacy.
    const refused=e=>/host could not open|host stopped sending/.test(e.message);
    roomStreamPath=`/stream/${id}/${SELF}/v2`;
    try{roomSub=await api.subscribe(roomStreamPath,receive,true);}
    catch(e){
      if(!refused(e))throw e;
      roomStreamPath=`/stream/${id}/${SELF}`;
      try{roomSub=await api.subscribe(roomStreamPath,receive,true);}
      catch(e2){
        if(!refused(e2))throw e2;
        roomStream=false;roomStreamPath=`/room/${id}/${SELF}`;
        roomSub=await api.subscribe(roomStreamPath,receive,true);
      }
    }
    $('lobby').hidden=true;$('game').hidden=false;$('room-host').textContent=`HOSTED BY ${host.toUpperCase()}`;
    document.body.classList.add('playing');requestAnimationFrame(fitCanvas);history.replaceState(null,'',`?host=${encodeURIComponent(host)}&room=${id}`);
    rememberRoom(state.title);operation('join-status','');requestAnimationFrame(focusGuess);
    if(!recovering)void gameAudio?.play('JoinRoom');
  }catch(e){showLobby({keepRoom:accepted||!!savedRoom});operation('join-status',`Could not join: ${e.message}`);throw e;}
  finally{joining=false;busyControls();}
}
setInterval(()=>{if(!state&&savedRoom)void watchRecovery();},15000);
// Only the host expires membership. A stale lobby tab must never evict an active tab.
window.addEventListener('storage',event=>{if(event.key===recoveryKey&&!state){restoreRecovery();renderRoomList();}});
async function maintainPresence(){
  if(!state||!roomId||!connectionReady||heartbeatInFlight?.epoch===roomEpoch)return;
  const current={host,room:roomId},epoch=roomEpoch;
  heartbeatInFlight={epoch};
  try{
    await api.poke('heartbeat',{},current);
    if(epoch!==roomEpoch)return;
    hostPresenceUntil=Date.now()+GRACE_MS;rememberRoom(state.title);void social?.presence({host,room:roomId,title:state.title});
    if(heartbeatWarning)logRoomConnection('Host heartbeat restored');
    heartbeatWarning=false;
  }catch(e){
    if(epoch!==roomEpoch)return;
    if(!heartbeatWarning){heartbeatWarning=true;logRoomConnection('Host heartbeat delayed',e.message);}
    if(Date.now()>=hostPresenceUntil)restartRoomUpdates();
  }finally{if(heartbeatInFlight?.epoch===epoch)heartbeatInFlight=null;}
}
setInterval(()=>{void maintainPresence();},10000);
window.addEventListener('online',()=>{void api.ensure().then(()=>maintainPresence()).catch(()=>{});if(roomRecovering)scheduleRoomRecovery();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkUnveilDeadline();void maintainPresence();}});
window.addEventListener('pagehide',()=>{api.closed=true;clearTimeout(api.reconnectTimer);clearTimeout(roomRecoveryTimer);if(!api.events&&!api.opening)return;const actions=[];actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch-social',mark:'json',json:{action:'presence',name:activeName,avatar:activeCharacter,title:'',room:'',host:SELF}});if(state&&roomId){rememberRoom(state.title);roomRecovery.leaving();void UrSketchStore.flush().catch(()=>{});actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch',mark:'json',json:{action:'leave',host,room:roomId,request:`leave-${api.uid}`,name:activeName}});}const voicemailSave=voicemail?.pagehidePayload?.();if(voicemailSave)actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch-voicemail',mark:'json',json:voicemailSave});const phoneLeave=phone?.pagehidePayload();if(phoneLeave)actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch-telurphone',mark:'json',json:phoneLeave});const studioLeave=solo?.pagehidePayload();if(studioLeave)actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch-studio',mark:'json',json:studioLeave});actions.push({id:api.next++,action:'delete'});api.events?.close();fetch(api.url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(actions),keepalive:true}).catch(()=>{});});

function updatePlayerPortrait(row,player){
  const portrait=row.querySelector('.player-avatar'),avatar=normalizeCharacter(viewAvatar(player)),key=JSON.stringify(avatar);
  if(portrait.dataset.avatar===key)return;
  portrait.dataset.avatar=key;portrait.replaceChildren(createCharacter(avatar));
}
function viewAvatar(player){return player.ship!==SELF&&document.body.dataset.theme==='garfield'?{body:'orange',face:'garfield',hat:'none'}:player.avatar;}
function isArtist() { return state?.players[0]?.ship === SELF; }
function freeDraw(){return state?.freeDraw===true&&state.phase==='waiting'&&!state.started;}
function canDraw() { if(voicemail?.active)return voicemail.canDraw;if(telephoneMode()?.active)return telephoneMode().canDraw;if(solo?.active)return solo.ready;return freeDraw()||state?.phase === 'drawing' && isArtist(); }
function inRoomChat(m){return ['chat','chat-close','warning','kick','rename','team'].includes(m.kind)||(m.kind==='system'&&/^(joined the room|left the room|disconnected\b)/.test(m.text));}
function pruneRoomChat(){const now=Date.now();roomTimeline=roomTimeline.filter(m=>!inRoomChat(m)||!Number.isFinite(m.at)||now-m.at<3600000);}
function appendRoomMessages(messages,{initial=false,scoped=true}={}){
  const key=m=>Number.isSafeInteger(m.id)?'id:'+m.id:JSON.stringify([m.who,m.kind,m.text]);
  // Treat the first snapshot as a baseline, including cached proxy snapshots.
  if(initial){serverMessages=messages;return [];}
  let fresh;
  if(scoped&&messages.every(m=>Number.isSafeInteger(m.id))){
    const before=new Set(serverMessages.map(key)),current=new Set(messages.map(key));
    fresh=messages.filter(m=>!before.has(key(m)));
    roomTimeline=roomTimeline.filter(m=>!m.serverLog||current.has(key(m)));
  }else{
    let overlap=Math.min(serverMessages.length,messages.length);
    while(overlap&&!serverMessages.slice(-overlap).every((m,i)=>key(m)===key(messages[i])))overlap--;
    fresh=messages.slice(overlap);
  }
  fresh=fresh.map(m=>({...m,at:Number.isFinite(m.at)?m.at:Date.now(),serverLog:scoped&&Number.isSafeInteger(m.id)}));
  roomTimeline.push(...fresh);roomTimeline=roomTimeline.slice(-160);serverMessages=messages;pruneRoomChat();
  return fresh;
}
function renderRoomMessages(){
  renderMessages('messages',roomTimeline.filter(m=>!inRoomChat(m)));
  renderMessages('chat-messages',roomTimeline.filter(inRoomChat));
}
setInterval(()=>{if(!state)return;const count=roomTimeline.length;pruneRoomChat();if(count!==roomTimeline.length)renderRoomMessages();},1000);
const roomDrafts={game:'',chat:''};
function roomInputControls(){
  if(solo?.active)return;
  const input=$('guess'),game=selectedChat==='game',me=state?.players.find(p=>p.ship===SELF);
  const locked=game&&(state?.phase!=='drawing'||isArtist()||me?.solved);
  input.disabled=!state;
  input.dataset.sendLocked=String(!!locked);
  input.maxLength=game?160:240;
  input.placeholder=!game?'Type a chat message…':state?.phase!=='drawing'?'Guesses open when a round starts':isArtist()?'You’re drawing this turn':me?.solved?'You guessed it!':'Type your guess…';
  $('guess-form').querySelector('label').textContent=game?'Your guess':'Chat message';
  const button=$('guess-form').querySelector('button');button.disabled=input.disabled||locked||!connectionReady||roomRecovering;button.setAttribute('aria-label',game?'Send guess':'Send chat');
}
function selectChat(which,focus=false,sound=false){
  if(document.body.dataset.mobile==='true')which='game';
  if(which!==selectedChat){if(sound)void buttonClick.play();roomDrafts[selectedChat]=$('guess').value;$('guess').value=roomDrafts[which];}
  selectedChat=which;document.body.dataset.activeChat=which;
  for(const name of ['game','chat']){
    document.querySelector(`[data-chat="${name}"]`).classList.toggle('chat-selected',which===name);
    $('select-'+name+'-chat').setAttribute('aria-pressed',String(which===name));
  }
  roomInputControls();
  if(focus)($('guess').disabled?$(which==='game'?'messages':'chat-messages'):$('guess')).focus({preventScroll:true});
}
for(const name of ['game','chat']){
  $('select-'+name+'-chat').onclick=()=>selectChat(name,true,true);
  const pane=document.querySelector(`[data-chat="${name}"]`);
  pane.addEventListener('pointerdown',event=>{if(!event.target.closest('#guess-form'))selectChat(name,false,true);});
  pane.addEventListener('focusin',event=>{if(!event.target.closest('#guess-form'))selectChat(name,false,true);});
  pane.addEventListener('click',event=>{if(!event.target.closest('button,a,#guess-form')&&!getSelection()?.toString())selectChat(name,true,true);});
}
selectChat('game');
function roomSounds(before,after,fresh){
  if(before){
    if(after.players.some(p=>!before.players.some(old=>old.ship===p.ship)))void gameAudio?.play('JoinRoom');
    if(fresh.some(m=>m.kind==='found-word'))void gameAudio?.play('YouGotTheWord');
    if(fresh.some(m=>m.kind==='correct'&&m.ship!==SELF))void gameAudio?.play('SomeoneElseGotTheWord');
    if(after.phase==='reveal'&&before.phase==='drawing'||after.phase==='drawing'&&['waiting','finished'].includes(before.phase))void gameAudio?.play('NewRound');
    if(after.phase==='drawing'&&(before.phase!=='drawing'||before.token!==after.token)&&after.players[0]?.ship===SELF)void gameAudio?.play('YourTurnToDraw');
    if(after.phase==='drawing'&&before.phase==='drawing'&&before.token===after.token&&after.hintCount>before.hintCount)void gameAudio?.play('HintNoise');
    if(fresh.some(m=>m.kind==='warning'))void gameAudio?.play('RemindsRules');
  }
  syncRoomCountdown();
}
function focusGuess(){if(!document.querySelector('dialog[open]')&&!$('game').hidden&&!$('guess').disabled){selectChat('game');$('guess').focus({preventScroll:true});}}
function dismissBanner(){if(freeDraw())return;if(state)bannerDismissed=state.token;$('artist-banner').hidden=true;}
function renderRoom(data) {
  if (data.kind === 'removed') { localLeave(); return; }
  if (data.kind !== 'room') return;
  if (!data.players.some(p => p.ship === SELF)) { sketchbook?.beforeUpdate(state,data,host,roomId);localLeave(); return; }
  const changedTurn=state?.token!==data.token,toolsWereHidden=$('tools').hidden;
  sketchbook?.beforeUpdate(state,data,host,roomId);
  const before=state,fresh=appendRoomMessages(data.messages,{initial:!state,scoped:data.logVersion===1});
  UrSketchFeedback.observe(data,before?fresh:[],{host,room:roomId,title:data.title});
  state=data;clockSeconds=(data.remainingMs??data.seconds*1000)/1000;clockAt=performance.now();
  prepareUnveilClock(data);
  roomSounds(before,data,fresh);
  if(changedTurn||before?.phase==='drawing'&&data.phase!=='drawing')drawing?.cancel();
  if(data.players[0]?.ship===SELF&&data.phase==='drawing'&&(!before||before.phase!=='drawing'||before.token!==data.token||before.players[0]?.ship!==SELF))drawing?.beginTurn();
  $('room-title').textContent=data.title;
  document.body.classList.toggle('is-artist',freeDraw()||isArtist()&&data.phase==='drawing');
  document.body.classList.toggle('is-guesser',!isArtist()&&data.phase==='drawing');
  $('round').textContent=`Round ${Math.min(data.rounds||10,data.turn+1)} / ${data.rounds||10}`;
  const artist=data.players.find(p=>p.ship===(data.artist||data.players[0]?.ship)), name=data.artistName||artist?.name||artist?.ship||'The artist';
  const labels={waiting:'Waiting for players',choosing:`${name} is choosing a word`,drawing:`${name} is drawing`,reveal:'Artwork pause — next round in 3 seconds',finished:'Game over'};
  const round=Math.min(data.rounds||10,data.turn+1);
  const roundPrefix=`Round ${round} of ${data.rounds||10} in ${data.title} by `,roundText=roundPrefix+name,roundLabel=$('classic-round');
  if(roundLabel.textContent!==roundText){roundLabel.replaceChildren(document.createTextNode(roundPrefix),element('b','',name));roundLabel.title=roundText;}
  $('classic-player-count').textContent=data.players.length;
  $('phase-label').textContent=labels[data.phase];$('game-status').textContent=data.phase;
  $('artist-secret').hidden=!(isArtist()&&data.phase==='drawing');
  $('word').textContent=isArtist()?data.answer:'';$('word-value').textContent=data.artistValue??10;
  const away=data.players.find(p=>p.ship===SELF)?.away===true;$('away-toggle').setAttribute('aria-pressed',String(away));$('away-toggle').title=away?'Return to the drawing rotation':'Stay in the room and skip your drawing turns';
  $('player-count').textContent=`${data.players.length}/${data.capacity||25}`;
  rosterOrder=rosterOrder.filter(ship=>data.players.some(p=>p.ship===ship));
  for(const p of data.players)if(!rosterOrder.includes(p.ship))rosterOrder.push(p.ship);
  const roster=rosterOrder.map(ship=>data.players.find(p=>p.ship===ship)).sort((a,b)=>b.score-a.score);
  const nextRoster=JSON.stringify([document.body.dataset.theme,data.phase,roster,data.players[0]?.ship]);
  // Keep decoded portrait layers and unchanged rows attached across room updates.
  if(rosterSignature!==nextRoster){
    rosterSignature=nextRoster;
    const holder=$('players'),existing=new Map([...holder.children].map(row=>[row.dataset.ship,row])),wanted=new Set(roster.map(p=>p.ship));
    for(const row of [...holder.children])if(!wanted.has(row.dataset.ship))row.remove();
    let cursor=holder.firstElementChild;
    for(const p of roster){
      let row=existing.get(p.ship);
      if(!row){
        row=element('li');row.dataset.ship=p.ship;row.tabIndex=0;row.setAttribute('role','button');
        const portrait=element('div','player-avatar');portrait.setAttribute('aria-hidden','true');
        row.append(portrait,element('div','player-name'),element('span','player-score'),element('span','player-drawing-marker'));
        row.onclick=()=>inspectPlayer(row.player);row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspectPlayer(row.player);}};
      }
      row.player=p;
      const classes=[p.ship===SELF?'me':'',data.phase==='drawing'&&p.solved?'solved':'',p.away?'away':''].filter(Boolean).join(' ');
      if(row.className!==classes)row.className=classes;
      updatePlayerPortrait(row,p);
      const label=row.querySelector('.player-name'),name=p.name||p.ship,nameKey=JSON.stringify([name,p.team||'']);
      if(label.dataset.nameKey!==nameKey){
        label.dataset.nameKey=nameKey;label.replaceChildren(document.createTextNode(name));label.title=p.ship;
        if(p.team){const team=element('span','player-team',p.team);team.title='Team '+p.team;label.append(team);}
        row.setAttribute('aria-label',`Inspect ${name}`);
      }
      const score=row.querySelector('.player-score'),points=`${p.score} Points`;
      if(score.textContent!==points)score.textContent=points;
      const marker=row.querySelector('.player-drawing-marker'),drawingNow=data.phase==='drawing'&&p.ship===data.players[0]?.ship;
      if(marker.dataset.drawing!==String(drawingNow)){
        marker.dataset.drawing=String(drawingNow);marker.replaceChildren();
        if(drawingNow){const pencil=element('img','artist-pencil');pencil.src=PENCIL_URL;pencil.alt='Drawing';pencil.title='Currently drawing';marker.append(pencil);}
      }
      if(row===cursor)cursor=cursor.nextElementSibling;else holder.insertBefore(row,cursor);
    }
  }
  paintRoomCanvas();rememberRoom(data.title);void social?.presence({host,room:roomId,title:data.title});roomAdmin?.render(data);
  const waiting=['waiting','finished'].includes(data.phase)&&!data.celebrating;
  const canStart=data.canStart??data.owner===SELF;
  const hostStart=canStart&&waiting&&!data.started;
  const artistPrompt=isArtist()&&data.phase==='drawing'&&bannerDismissed!==data.token&&!data.lines.some(l=>l.kind!=='clear');
  const guestWait=waiting&&!data.started&&!canStart,autoWait=waiting&&data.started;
  $('guest-wait').hidden=!guestWait;$('auto-wait').hidden=!autoWait;
  $('waiting-host').textContent=data.players.find(p=>p.ship===data.owner)?.name||data.owner;
  $('host-start').hidden=!hostStart;$('start').disabled=data.players.length<2;
  $('artist-instructions').hidden=!artistPrompt;
  $('banner-word').textContent=isArtist()?data.answer:'';
  $('artist-banner').hidden=!(hostStart||guestWait||autoWait||artistPrompt);
  $('tools').hidden=!canDraw();$('free-draw-note').hidden=!freeDraw();
  $('round-controls').hidden=!(isArtist()&&data.phase==='drawing');
  const hintCount=data.hintCount||0,solved=data.finishing||data.players.some(p=>p.solved);
  $('hints-used').textContent=`${hintCount}/3`;
  $('give-hint').hidden=data.mode==='unveil';$('hints-used').hidden=data.mode==='unveil';
  $('give-hint').disabled=!canDraw()||hintCount>=3||solved||data.hintCount==null;
  $('give-hint').title=solved?'Hints close after the first correct guess':hintCount>=3?'All three hints have been used':`Give hint — artist reward becomes ${8-hintCount*2} points`;
  const mask=data.hint||'';$('hint-display').hidden=!mask||data.phase!=='drawing';
  $('hint-letters').textContent=mask.split(' ').map(word=>Array.from(word).join(' ')).join('   ');
  $('studio-toolbar').hidden=!freeDraw()&&(data.phase!=='drawing'||(!isArtist()&&!mask));
  $('hint-length').textContent=mask?`${Array.from(mask).filter(c=>c!==' ').length} letters`:'';
  drawing.syncControls();
  $('skip').disabled=!canDraw();
  $('drawing-status').textContent=freeDraw()?'Free draw together until the host starts.':canDraw()?'Draw the word. No letters or numbers.':data.phase==='drawing'?'Watch the drawing. Enter guesses in Game.':'Everyone has an artist in them.';
  roomInputControls();
  finale?.update(data,`${host}/${roomId}/${data.token}`);
  void sketchbook?.followRoom(data,host,roomId);
  renderRoomMessages();
  $('skip').textContent=solved?'Done':'Skip';
  $('round-controls').dataset.done=String(solved);
  if(changedTurn){roomDrafts.game='';if(selectedChat==='game')$('guess').value='';}
  const doneDrawing=before?.players[0]?.ship===SELF&&before.phase==='drawing'&&(data.players[0]?.ship!==SELF||data.phase!=='drawing');
  updateDial();
  if(changedTurn||before?.phase!==data.phase||toolsWereHidden!==$('tools').hidden)requestAnimationFrame(fitCanvas);
  if(doneDrawing||changedTurn&&data.phase==='drawing'&&!isArtist())requestAnimationFrame(focusGuess);
}
function renderMessages(id,messages){
  const signature=JSON.stringify(messages);if(messageSignatures.get(id)===signature)return;messageSignatures.set(id,signature);
  const list=$(id),reader=roomLogScroll.get(id),oldTop=list.scrollTop,atBottom=list.scrollHeight-oldTop-list.clientHeight<50&&(!reader||!reader.held&&Date.now()-reader.activity>=10000);
  list.replaceChildren(...messages.map(m=>{
    const row=element('div',`message ${m.kind}`);if(m.who)row.append(element('b','',m.who+':'));
    if(m.kind==='game-result'){row.append(element('strong','',m.text));
    }else if(m.kind==='found-word'){
      const prefix='You found the word: ';row.append(document.createTextNode(prefix),element('strong','',m.text.slice(prefix.length)));
    }else if(m.kind==='round-result'){
      const match=m.text.match(/"([^"]+)"$/);
      if(match)row.append(document.createTextNode(m.text.slice(0,match.index+1)),element('strong','',match[1]),document.createTextNode('"'));
      else row.append(document.createTextNode(m.text));
    }else row.append(document.createTextNode(m.text));
    return row;
  }));list.scrollTop=atBottom?list.scrollHeight:oldTop;
}
const roomLogScroll=new Map(['messages','chat-messages'].map(id=>[id,{activity:0,held:false}]));
function readingRoomLog(id){const reader=roomLogScroll.get(id);if(reader)reader.activity=Date.now();}
for(const [id,reader] of roomLogScroll){
  const log=$(id);log.addEventListener('wheel',()=>readingRoomLog(id),{passive:true});log.addEventListener('touchmove',()=>readingRoomLog(id),{passive:true});
  log.addEventListener('pointerdown',()=>{reader.held=true;readingRoomLog(id);});
  log.addEventListener('pointermove',()=>{if(reader.held)readingRoomLog(id);});
  log.addEventListener('keydown',event=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))readingRoomLog(id);});
}
function finishRoomLogScroll(){for(const [id,reader] of roomLogScroll){if(reader.held)readingRoomLog(id);reader.held=false;}}
window.addEventListener('pointerup',finishRoomLogScroll);window.addEventListener('pointercancel',finishRoomLogScroll);window.addEventListener('blur',finishRoomLogScroll);
setInterval(()=>{
  if(!state||$('game').hidden)return;
  for(const [id,reader] of roomLogScroll){const log=$(id);if(reader.held||Date.now()-reader.activity<10000)continue;if(log.scrollHeight-log.scrollTop-log.clientHeight>1)log.scrollTop=log.scrollHeight;}
},500);
// Absolute host deadline survives slow snapshots, tab suspension and redraws.
function unveilHostNow(){return Date.now()+unveilClock.offset;}
function roomRemainingMs(){if(state?.mode==='unveil'&&state.phase==='drawing'&&state.unveilAt>0)return Math.max(0,state.unveilAt+20000-unveilHostNow());return Math.max(0,(clockSeconds-(performance.now()-clockAt)/1000)*1000);}
function unveilVisible(){if(state?.mode!=='unveil')return !!state?.unveiled;const key=`${host}/${roomId}/${state.token}/${state.unveilAt}`;if(state.unveiled||state.preloaded&&state.unveilAt>0&&unveilHostNow()>=state.unveilAt)unveilRevealedKey=key;return unveilRevealedKey===key;}
function paintRoomCanvas(){if(!state||!drawing)return;const mask=state.mode==='unveil'&&state.phase==='drawing'&&!unveilVisible()&&!isArtist()?(state.mosaic||Array(25).fill(0xffffff)):null;drawing.render(state.lines,`${host}/${roomId}/${state.token}`,state.ownActions,mask);unveilPaintKey=`${host}/${roomId}/${state.token}/${state.unveilAt}/${unveilVisible()}`;}
function checkUnveilDeadline(){if(!state||state.mode!=='unveil'||state.phase!=='drawing')return;const key=`${host}/${roomId}/${state.token}/${state.unveilAt}/${unveilVisible()}`;if(key!==unveilPaintKey)paintRoomCanvas();}
function scheduleUnveilReveal(){clearTimeout(unveilRevealTimer);unveilRevealTimer=null;if(!state||state.mode!=='unveil'||state.phase!=='drawing'||!state.unveilAt)return;const key=`${host}/${roomId}/${state.token}/${state.unveilAt}`,delay=state.unveilAt-unveilHostNow();if(delay<=0){checkUnveilDeadline();return;}unveilRevealTimer=setTimeout(()=>{unveilRevealTimer=null;if(!state||key!==`${host}/${roomId}/${state.token}/${state.unveilAt}`)return;checkUnveilDeadline();if(unveilHostNow()<state.unveilAt)scheduleUnveilReveal();},Math.min(2147483647,delay));}
function probeUnveilClock(){if(!state||state.mode!=='unveil'||!state.unveilAt||!connectionReady)return;const nonce=crypto.randomUUID(),probe={key:`${host}/${roomId}`,mono:performance.now(),wall:Date.now()};unveilProbes.set(nonce,probe);unveilClock.lastProbe=Date.now();void api.poke('clock',{nonce}).catch(()=>unveilProbes.delete(nonce));for(const [id,p] of unveilProbes)if(performance.now()-p.mono>15000)unveilProbes.delete(id);}
function receiveUnveilClock(packet){const probe=unveilProbes.get(packet.nonce);unveilProbes.delete(packet.nonce);if(!probe||!state||probe.key!==`${host}/${roomId}`||packet.room!==roomId||!Number.isFinite(packet.hostNow))return;const rtt=performance.now()-probe.mono;if(performance.now()-(unveilClock.measuredAt||0)>60000)unveilClock.bestRtt=Infinity;if(rtt<0||rtt>15000||rtt>unveilClock.bestRtt)return;unveilClock.measuredAt=performance.now();unveilClock.bestRtt=rtt;unveilClock.offset=packet.hostNow+rtt/2-Date.now();scheduleUnveilReveal();checkUnveilDeadline();}
function prepareUnveilClock(data){if(data.mode!=='unveil'||!data.unveilAt){clearTimeout(unveilRevealTimer);unveilRevealTimer=null;return;}const key=`${host}/${roomId}`;if(unveilClock.key!==key){unveilClock={key,offset:Number.isFinite(data.hostNow)?data.hostNow-Date.now():0,bestRtt:Infinity,lastProbe:0};unveilProbes.clear();for(const delay of [0,500,1500])setTimeout(()=>{if(key===`${host}/${roomId}`)probeUnveilClock();},delay);}else if(Date.now()-unveilClock.lastProbe>15000)probeUnveilClock();scheduleUnveilReveal();}
function syncRoomCountdown(){
  if(!state)return;const ms=roomRemainingMs(),unveil=state.mode==='unveil';
  const ticks=state.phase!=='drawing'?null:unveil?(!unveilVisible()&&ms>20000&&ms<=30000?ms-20000:null):state.finishing?ms:null;
  gameAudio?.countdown(ticks,`${host}/${roomId}/${state.token}`);
}
function updateDial() {
  if(telephoneMode()?.active){telephoneMode().updateClock();return;}
  const dial=$('timer-dial'), inactive=!state||['waiting','reveal','finished'].includes(state.phase);
  if(state?.mode==='unveil')checkUnveilDeadline();
  const veiled=state?.mode==='unveil'&&state.phase==='drawing'&&!unveilVisible()&&(!state.unveilAt||unveilHostNow()<state.unveilAt);
  if(state?.mode==='unveil')syncRoomCountdown();
  const duration=(state?.mode==='unveil'&&state.phase==='drawing'?(veiled?state.unveilSeconds:20):0)||state?.duration || ({choosing:15,drawing:120,reveal:7}[state?.phase] || 120);
  const remaining=inactive?0:Math.max(0,roomRemainingMs()/1000-(veiled?20:0));
  dial.style.setProperty('--sweep',`${Math.min(1,remaining/duration)*360}deg`);
  dial.classList.toggle('inactive',inactive);dial.classList.toggle('urgent',remaining<=(veiled?10:20)&&state?.phase==='drawing');
  dial.setAttribute('aria-valuemax',duration);dial.setAttribute('aria-valuenow',Math.ceil(remaining));
  const label=['reveal','finished'].includes(state?.phase)?'':inactive?'Waiting for players':`${Math.ceil(remaining)} seconds ${veiled?'until unveil':'remaining'}`;
  dial.classList.toggle('blank',['reveal','finished'].includes(state?.phase));
  dial.setAttribute('aria-valuetext',label);$('timer-label').textContent=label;
}
setInterval(updateDial,100);
async function run(fn) {try {await fn();} catch(e) {toast(e.message || 'Something went wrong. Please try again.');}}
$('start').onclick=()=>run(async()=>{await drawing?.flushAll();await api.poke('start');});
$('give-hint').onclick=()=>run(async()=>{const button=$('give-hint');button.disabled=true;try{await api.poke('hint');}catch(e){if(state)renderRoom(state);throw e;}});
$('skip').onclick=()=>run(async()=>{await drawing.flushAll();await api.poke('skip');});
$('guess-form').onsubmit=event=>{
  event.preventDefault();const input=$('guess'),text=input.value.trim(),channel=selectedChat,token=state?.token;
  if(solo?.active){if(text){solo.chat(text);input.value='';}return;}
  if(!text||input.disabled||input.dataset.sendLocked==='true'||!connectionReady||roomRecovering)return;
  input.value='';roomDrafts[channel]='';
  run(async()=>{try{if(/^\/team(?:\s|$)/i.test(text)){if(!state?.teamsEnabled)throw new Error('This host needs the latest urSketch update to use teams.');await api.poke('team',{team:text.slice(5).trim()});}else await api.poke(channel==='game'?'guess':'chat',{text});
    }catch(error){throw new Error(`${channel==='game'?'Guess':'Message'} “${text}” was not confirmed: ${error.message}`);}
  });
};
$('host-form').onsubmit=event=>{event.preventDefault();run(()=>browse($('host').value.trim().toLowerCase()));};
const creationKey=`ursketch.pending-create.${SELF}`;
let pendingCreation=null,creating=false;
try{const saved=JSON.parse(sessionStorage.getItem(creationKey)||'null');if(saved&&/^room-[a-f0-9]{8}$/.test(saved.id)&&typeof saved.title==='string')pendingCreation=saved;}catch{}
function saveCreation(value){pendingCreation=value;try{value?sessionStorage.setItem(creationKey,JSON.stringify(value)):sessionStorage.removeItem(creationKey);}catch{}}
$('away-toggle').onclick=()=>run(async()=>{if(!state||telephoneMode()?.active||solo?.active)return;const button=$('away-toggle');button.disabled=true;try{await api.poke('set-away',{away:button.getAttribute('aria-pressed')!=='true'});}finally{button.disabled=false;}});
$('create-open').onclick=()=>{telephoneCreation.configure(selectedMode);$('create-error').hidden=true;$('create-status').hidden=!pendingCreation;if(pendingCreation){$('title').value=pendingCreation.title;$('create-status').textContent='Retry will check your previous room request on your own ship.';}if(selectedMode==='voicemail'){void run(()=>voicemail.showCreate());return;}$('create-dialog').showModal();};$('cancel-create').onclick=()=>{if(voicemail?.creating)voicemail.closeCreate();else $('create-dialog').close();};
$('create-form').onsubmit=event=>{event.preventDefault();run(async()=>{
  if(creating)return;creating=true;
  const title=$('title').value.trim(),previous=host,button=$('create-form').querySelector('button.primary');
  if(!pendingCreation||pendingCreation.title!==title||(pendingCreation.mode||'ursketch')!==selectedMode)saveCreation({id:`room-${crypto.randomUUID().slice(0,8)}`,title,mode:selectedMode});
  const id=pendingCreation.id;button.disabled=true;button.textContent='Creating room…';$('create-error').hidden=true;$('create-status').hidden=false;$('create-status').textContent=selectedMode==='voicemail'?'Creating this thread on the Voicemail host…':'Creating this room on your own ship…';
  const slow=setTimeout(()=>{$('create-status').textContent=selectedMode==='voicemail'?'The Voicemail host is still processing your thread.':'Your ship is taking longer than usual. Still waiting for this local room; no other host is needed.';},30000);
  try{await api.ensure();if(selectedMode==='voicemail'){if(new TextEncoder().encode(title).length>96)throw Error('Use a thread name of at most 96 bytes.');const room=await voicemail.create(title,id.replace(/^room-/,'vm-'),telephoneCreation.values());if(!voicemail.creating&&!$('create-dialog').open)return;voicemail.closeCreate(false);if($('create-dialog').open)$('create-dialog').close();saveCreation(null);await voicemail.open(room,{claim:true});return;}if(selectedMode==='telurphone'){const room=await phone.create(title,id.replace(/^room-/,'phone-'),telephoneCreation.values());if(!$('create-dialog').open)return;await phone.open(room);saveCreation(null);$('create-dialog').close();return;}await api.poke('create',{title,mode:pendingCreation.mode||selectedMode},{host:SELF,room:id});ownsRooms=true;roomAdmin?.render(state);if(!$('create-dialog').open)return;host=SELF;await joinRoom(id,title,{alreadyMember:true});saveCreation(null);$('create-dialog').close();}
  catch(e){$('create-error').textContent=e.message;$('create-error').hidden=false;if(!state){roomId='';host=previous;renderLobby(knownHosts.get(previous)?.data||{kind:'lobby',rooms:[]});}throw e;}
  finally{clearTimeout(slow);creating=false;button.disabled=false;button.textContent=pendingCreation?'Retry / open room →':'Create room →';busyControls();}
});};
function localLeave(){showLobby({keepRoom:true});}
async function leaveCurrentRoom(){if(voicemail?.creating){voicemail.closeCreate();return;}if(telephoneMode()?.active){await telephoneMode().leave();return;}if(solo?.active){await solo.leave();syncThemeLayout();showLobby();return;}if(!roomId)return;const target={host,room:roomId};if(freeDraw())await drawing?.flushAll();sketchbook?.beforeLeave();finale?.stop();gameAudio?.park();const leaving=api.poke('leave',{},target);localLeave();await leaving;}
$('leave').onclick=()=>run(leaveCurrentRoom);
$('browser-help').onclick=()=>$('help-dialog').showModal();$('browser-settings').onclick=()=>$('settings-open').click();
$('help').onclick=()=>$('help-dialog').showModal();$('close-help').onclick=()=>$('help-dialog').close();
function renderProfiles(){}
function validPlayerName(name){return !!name&&!/[\u0000-\u001f\u007f]/.test(name)&&new TextEncoder().encode(name).length<=96;}
function rememberProfile(name){activeName=name;if(!profiles.includes(name))profiles.push(name);profiles=profiles.slice(-20);try{UrSketchStore.setItem(profileKey,JSON.stringify({names:profiles,active:name}));}catch{}renderProfiles();}
$('player-name').value=SELF||'';
$('player-name').oninput=()=>{nameDraft=true;$('player-name').setCustomValidity('');$('connect-error').textContent='';};
$('profile-form').onsubmit=async event=>{
  event.preventDefault();const name=$('player-name').value.trim(),button=$('connect-submit');
  if(!validPlayerName(name)){$('player-name').setCustomValidity('Enter a display name using at most 96 bytes, without control characters.');$('player-name').reportValidity();return;}
  const clicked=buttonClick.play();button.disabled=true;button.textContent='Connecting…';$('connect-error').textContent='';
  try{
    await characterReady;rememberCharacter(characterBuilder.value,true);
    await api.ensure();const previous=activeName;activeName=name;
    try{await api.poke('profile',{}, {host:SELF,room:''});}catch(error){activeName=previous;throw error;}
    rememberCharacter(characterBuilder.value,false);rememberProfile(name);await UrSketchStore.flush();await clicked;location.assign('/apps/ursketch/play');
  }catch(error){$('connect-error').textContent=error.message||'Could not connect. Please try again.';button.disabled=false;button.textContent='Connect';}
};
function fitProfileId(){
  const text=$('player-profile-ship');if(!text.getClientRects().length)return;
  const context=document.createElement('canvas').getContext('2d');context.font='13px monospace';
  const width=context.measureText(text.textContent).width,available=text.parentElement.clientWidth-$('copy-player-ship').getBoundingClientRect().width-10;
  text.style.fontSize=Math.min(13,13*Math.max(1,available)/Math.max(1,width))+'px';
}
new ResizeObserver(fitProfileId).observe($('player-profile-ship'));
$('copy-player-ship').onclick=async()=>{
  try{
  const text=$('player-profile-ship').textContent;
  try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');await navigator.clipboard.writeText(text);}
  catch{const field=document.createElement('textarea');field.value=text;field.readOnly=true;field.style.cssText='position:fixed;left:-9999px';$('player-profile-dialog').append(field);field.select();const copied=document.execCommand('copy');field.remove();if(!copied)throw new Error('Could not copy the Urbit ID. Select the ID to copy it.');}
  $('profile-copy-status').textContent='Urbit ID copied.';
  }catch(error){$('profile-copy-status').textContent=error.message||'Could not copy the Urbit ID. Select the ID to copy it.';}
};
function inspectPlayer(player){
  $('profile-copy-status').textContent='';
  social?.inspect(player);
  $('player-profile-avatar').replaceChildren(createCharacter(viewAvatar(player)));
  $('player-profile-name').textContent=player.name||player.ship;$('player-profile-ship').textContent=player.ship;
  const button=$('warn-player');button.hidden=!state||player.ship===SELF||!state.players.some(p=>p.ship===player.ship);button.disabled=false;
  button.onclick=()=>run(async()=>{button.disabled=true;try{await api.poke('warn',{player:player.ship});$('player-profile-dialog').close();}finally{button.disabled=false;}});
  const remove=$('remove-player');remove.hidden=!state||!state.admin||(!state.gameAdmin&&['~sarhut','~tansyr-tilbus'].includes(player.ship))||player.ship===SELF||!state.players.some(p=>p.ship===player.ship);remove.disabled=false;
  remove.onclick=()=>run(async()=>{remove.disabled=true;try{await api.poke('kick',{player:player.ship});$('player-profile-dialog').close();}finally{remove.disabled=false;}});
  $('player-profile-dialog').showModal();requestAnimationFrame(fitProfileId);
}
function installClassicScrollbars(){
  for(const id of ['players','messages','chat-messages','browser-guide','room-list']){
    const content=$(id),shell=element('div','classic-scroll-shell'),rail=element('div','classic-scrollbar');
    const up=element('button','scroll-up'),track=element('div','scroll-track'),thumb=element('div','scroll-thumb'),down=element('button','scroll-down');
    up.type=down.type='button';up.setAttribute('aria-label','Scroll up');down.setAttribute('aria-label','Scroll down');
    if(roomLogScroll.has(id)){const reader=roomLogScroll.get(id);shell.addEventListener('pointerdown',event=>{if(event.target.closest('.classic-scrollbar')){reader.held=true;readingRoomLog(id);}});shell.addEventListener('pointermove',()=>{if(reader.held)readingRoomLog(id);});shell.addEventListener('keydown',()=>readingRoomLog(id),{capture:true});}
    thumb.tabIndex=0;thumb.setAttribute('role','scrollbar');thumb.setAttribute('aria-orientation','vertical');thumb.setAttribute('aria-controls',id);thumb.setAttribute('aria-valuemin','0');
    content.before(shell);shell.append(content,rail);track.append(thumb);rail.append(up,track,down);
    function update(){
      if(!rail.offsetHeight)return;
      const max=Math.max(0,content.scrollHeight-content.clientHeight),size=Math.min(track.clientHeight,['browser-guide','room-list'].includes(id)?42:23);
      thumb.style.height=size+'px';thumb.style.top=(max?(track.clientHeight-size)*content.scrollTop/max:0)+'px';
      thumb.setAttribute('aria-valuemax',String(max));thumb.setAttribute('aria-valuenow',String(Math.round(content.scrollTop)));
    }
    let repeat=null;
    function stop(){clearInterval(repeat);repeat=null;}
    for(const [button,amount] of [[up,-17],[down,17]]){button.onclick=()=>{content.scrollTop+=amount;};button.onpointerdown=()=>{stop();repeat=setInterval(()=>{content.scrollTop+=amount;},80);};button.onpointerup=stop;button.onpointercancel=stop;button.onpointerleave=stop;}
    let drag=null;
    thumb.onpointerdown=e=>{e.preventDefault();thumb.focus({preventScroll:true});drag={y:e.clientY,top:content.scrollTop};thumb.setPointerCapture(e.pointerId);};
    thumb.onpointermove=e=>{if(!drag)return;const distance=Math.max(1,track.clientHeight-thumb.offsetHeight);content.scrollTop=drag.top+(e.clientY-drag.y)*(content.scrollHeight-content.clientHeight)/distance;};
    thumb.onpointerup=thumb.onpointercancel=thumb.onlostpointercapture=()=>{drag=null;};
    window.addEventListener('blur',()=>{stop();drag=null;});
    track.onpointerdown=e=>{if(e.target===track){content.scrollTop+=(e.clientY<thumb.getBoundingClientRect().top?-1:1)*content.clientHeight;}};
    thumb.onkeydown=e=>{const steps={ArrowUp:-17,ArrowDown:17,PageUp:-content.clientHeight,PageDown:content.clientHeight};if(e.key in steps){e.preventDefault();e.stopPropagation();content.scrollTop+=steps[e.key];}else if(e.key==='Home'||e.key==='End'){e.preventDefault();e.stopPropagation();content.scrollTop=e.key==='Home'?0:content.scrollHeight;}};
    let scrollbarFrame=null;const requestUpdate=()=>{if(scrollbarFrame!==null)return;scrollbarFrame=requestAnimationFrame(()=>{scrollbarFrame=null;update();});};
    content.addEventListener('scroll',requestUpdate,{passive:true});new ResizeObserver(requestUpdate).observe(content);new MutationObserver(requestUpdate).observe(content,{childList:true,subtree:true,characterData:true});
  }
}
function syncThemeLayout(){
  drawing?.syncControls();
  if(document.body.dataset.mobile==='true'&&selectedChat==='chat')selectChat('game');
  $('guess-form').querySelector('button').textContent=document.body.dataset.mobile==='true'?'Send':'↑';
  const classic=document.body.dataset.layout==='classic'&&!solo?.active;
  for(const [id,anchor] of [['guess-form','guess-form-home'],['round-controls','round-controls-home']]){
    const target=classic?$('classic-left-controls'):$(anchor).parentElement;
    if($(id).parentElement!==target){if(classic)target.append($(id));else $(anchor).after($(id));}
  }
}
function fitCanvas(){const wrap=$('canvas').parentElement;if(!wrap.clientWidth||!wrap.clientHeight)return;const width=wrap.clientWidth,height=wrap.clientHeight;$('canvas').style.width=`${width}px`;$('canvas').style.height=`${height}px`;const rect=wrap.getBoundingClientRect();document.body.style.setProperty('--solo-board-left',rect.left+'px');document.body.style.setProperty('--solo-board-top',rect.top+'px');wrap.style.setProperty('--board-left','0px');wrap.style.setProperty('--board-top','0px');wrap.style.setProperty('--board-width',`${width}px`);drawing?.resolution(solo?.active||telephoneMode()?.active?width:1000,solo?.active||telephoneMode()?.active?height:700,solo?.active||telephoneMode()?.active?(window.devicePixelRatio||1):1);drawing?.fit();}
new ResizeObserver(fitCanvas).observe($('canvas').parentElement);
try{const saved=JSON.parse(UrSketchStore.getItem(profileKey)||'null');if(saved){profiles=(saved.names||[]).filter(n=>typeof n==='string'&&validPlayerName(n));if(profiles.includes(saved.active)){activeName=saved.active;hasLocalProfile=true;}}}catch{}
$('player-name').value=activeName;
characterBuilder=createCharacterBuilder({initial:activeCharacter,onChange:value=>rememberCharacter(value,true)});
characterReady=(async()=>{
  try{
    const response=await fetch('/apps/ursketch/profile',{signal:AbortSignal.timeout(10000)});if(!response.ok)return;
    const saved=await response.json();ownsRooms=saved?.ownsRooms===true;roomAdmin?.render(state);
    if(saved?.name&&!nameDraft&&validPlayerName(saved.name)){rememberProfile(saved.name);$('player-name').value=saved.name;}
    if(saved?.avatar&&!characterDraft&&!characterBuilder.dirty){characterBuilder.restore(saved.avatar);rememberCharacter(saved.avatar,false);}
  }catch{}
})();
installClassicScrollbars();
const preferences=createSettings({notify:toast,onSocialOpen:connectPage?null:()=>void sketchbook?.refreshMine(),onNameChange:async name=>{await UrSketchStore.rename(name);rememberProfile(name);$('player-name').value=name;if(state&&host!==SELF)await api.poke(state.profileUpdates?'rename':'heartbeat',{name});await UrSketchStore.flush();},onResetDrawing:()=>drawing?.resetTools(),onStrokeWidth:value=>drawing?.setWidth(value),onChange:prefs=>{drawing?.configure(prefs);if(lastTheme!==prefs.theme){drawing?.resetView();lastTheme=prefs.theme;for(const row of $('players').children){const player=state?.players.find(p=>p.ship===row.dataset.ship);if(player)updatePlayerPortrait(row,player);}rosterSignature='';}gameAudio?.settings();social?.settings();sketchbook?.settings();solo?.refresh();phone?.refresh();voicemail?.refresh();syncThemeLayout();requestAnimationFrame(fitCanvas);}});
const buttonClick=createButtonClick({url:URSKETCH_CUE_URLS.ButtonClick,getPrefs:()=>preferences.values});
document.addEventListener('click',event=>{const button=event.target.closest('button');if(!button||button.disabled)return;if(button.matches('#tool-grid button,#lighter,#darker,#solo-save,#start,#skip,#away-toggle,.room-name,.friend-join,.chat-room-invite,.studio-invitation button:first-of-type,#rejoin-room,#telephone-continue,#telephone-done,#telephone-edit,#telephone-next,#voicemail-done,.voicemail-join,.voicemail-album-next,#solo-prompt,#solo-regenerate'))void buttonClick.play();},true);
if(!connectPage){gameAudio=createGameAudio({urls:URSKETCH_CUE_URLS,getPrefs:()=>preferences.values,notify:toast});gameAudio.park();}
if(!connectPage)finale=createFinale({surface:$('canvas').parentElement,layer:$('game-finale'),getAudio:()=>gameAudio,getPrefs:()=>preferences.values,onEnd:()=>{if(state?.phase==='finished'){state={...state,celebrating:false,remainingMs:0,seconds:0};renderRoom(state);}}});
roomAdmin=createRoomAdmin({getState:()=>state,hasCreatedRooms:()=>ownsRooms,externalAdmin:()=>voicemail?.adminVisible,perform:(action,data)=>api.poke(action,data),notify:toast});roomAdmin.render(state);window.UrSketchRoomDiagnostics=entry=>roomAdmin.recordConnection(entry);
const voiceChat=!connectPage?createVoiceChat({self:SELF,subscribe:(handler,lost)=>api.subscribe('/calls',handler,false,SELF,'trunk',lost),unsubscribe:id=>api.unsubscribe(id),nativePoke:(...args)=>api.nativePoke(...args),getPrefs:()=>preferences.values,notify:toast}):null;
const socialChat=!connectPage?createSocialChat({self:SELF,subscribe:(handler,lost)=>api.subscribe('/dm/invited',handler,false,SELF,'chat',lost),unsubscribe:id=>api.unsubscribe(id),nativePoke:(...args)=>api.nativePoke(...args),peers:()=>social?.state.peers||[],voice:()=>voiceChat,onJoinInvite:target=>social.joinRoom(target),onUnreadChange:(ship,count)=>social?.unreadChanged(ship,count),notify:toast}):null;
if(socialChat){window.UrSketchChat=socialChat;$('feedback-dm').textContent='DM ~sarhut';}
social=createSocial({self:SELF,chat:socialChat,voice:voiceChat,inviteRoom:async peer=>{const current=telephoneMode()?.room||solo?.room||(state&&roomId?{host,room:roomId,title:state.title,mode:state.mode||'ursketch'}:null);if(!current)throw Error('Join a room before inviting a friend.');const url=new URL('/apps/ursketch/play',location.origin);url.searchParams.set('ship',current.host);url.searchParams.set('room',current.room);url.searchParams.set('mode',current.mode||'ursketch');await socialChat.sendText(peer,'Join me in '+current.title+': '+url.href);},getPrefs:()=>preferences.values,watchDms:(handler,lost)=>api.subscribe('/v4',handler,false,SELF,'chat',lost),perform:(action,data)=>api.poke(action,data,{host:SELF,room:''},'ursketch-social'),subscribe:handler=>api.subscribe('/friends',handler,true,SELF,'ursketch-social'),unsubscribe:id=>api.unsubscribe(id),profile:()=>({name:activeName,avatar:activeCharacter}),inspect:inspectPlayer,notify:toast,onFriendsChange:peers=>solo?.setFriends(peers),studio:()=>solo,currentRoom:()=>telephoneMode()?.room||solo?.room||(state&&roomId?{host,room:roomId,title:state.title,players:state.players.map(p=>p.ship)}:null),joinLounge:()=>api.nativePoke('groups','group-join',{flag:URSKETCH_LOUNGE_GROUP,'join-all':true}),join:async target=>{if(target.room?.startsWith('vm-')){await voicemail.open(target);return;}if(target.room?.startsWith('phone-')){await phone.open(target);return;}if(target.room?.startsWith('free-draw-')){const session=Number(target.room.split('-').at(-1));await solo.open({host:target.host,session});return;}if(roomId&&host===target.host&&roomId===target.room)return;if(roomId||solo?.active||telephoneMode()?.active)await leaveCurrentRoom();await browse(target.host);await joinRoom(target.room,target.title||'Drawing room');}});
const loungeChat=createLoungeChat({self:SELF,perform:(app,mark,json)=>api.nativePoke(app,mark,json),ensureGroups:()=>api.poke('ensure-groups',{}, {host:SELF,room:''}),onStatus:(text,retry)=>{if(retry){globalChatReady=false;chatControls();}chatStatus(text,retry);},onMessages:messages=>renderGlobalChat({kind:'global-chat',messages}),active:()=>!state&&!solo?.active&&!telephoneMode()?.active&&!voicemail?.browserOpen&&!connectPage&&!document.hidden&&preferences.values.showLoungeFeed&&sketchbook?.mode!=='gallery'});
if(!connectPage)sketchbook=createSketchbook({self:SELF,subscribe:async(...args)=>{await api.ensure();return api.subscribe(...args);},unsubscribe:id=>api.unsubscribe(id),nativePoke:(...args)=>api.nativePoke(...args),connectLounge:()=>loungeChat.connect(),currentRoom:()=>state&&roomId?{host,id:roomId,data:state}:null,getPrefs:()=>preferences.values,continueDrawing:async entry=>{if($('settings-dialog').open)$('settings-dialog').close();await solo.continueFrom(entry);},notify:toast});
renderProfiles();drawing=createDrawing({canvas:$('canvas'),colors,canDraw,canSend:()=>telephoneMode()?.active?connectionReady&&telephoneMode().canSend:connectionReady&&!roomRecovering&&canDraw(),retryFailedDraw:()=>!!telephoneMode()?.active||!!roomId&&(roomRecovering||!connectionReady),batchLimit:()=>telephoneMode()?.batchLimit||80,drainOnAck:()=>!!telephoneMode()?.active&&telephoneMode().batchLimit>80,isShared:()=>solo?.active||freeDraw(),canTargetUndo:()=>telephoneMode()?.active||solo?.active||state?.undoTargets===true,send:(action,data)=>{if(telephoneMode()?.active)return telephoneMode().send(action,data);if(solo?.active)return solo.send(action,data);const mosaic=state?.mode==='unveil'&&state.phase==='drawing'&&!unveilVisible()&&isArtist()?drawing.mosaic():null;return api.poke(action,{...(action==='draw'&&roomStream?{encoding:1,lines:data.lines.map(l=>UrSketchWire.pack(l))}:data),...(mosaic?{mosaic}:{})});},error:e=>{if(telephoneMode()?.active){const mode=telephoneMode(),room=mode.room;roomAdmin?.recordConnection?.({event:voicemail?.active?'Voicemail drawing delivery delayed':'telurphone drawing delivery delayed',host:room?.host,room:room?.room,detail:e.message||String(e)});return;}if(roomId&&(!connectionReady||roomRecovering))logRoomConnection('Drawing delivery delayed',e.message||String(e));else toast(e.message||String(e));},onDraw:()=>telephoneMode()?.active?telephoneMode().drew():solo?.active?solo.drew():dismissBanner(),onSwitchChat:()=>solo?.active?solo.toggle():selectChat(selectedChat==='game'?'chat':'game',true,true),getPrefs:()=>preferences.values,onArrangementChange:value=>preferences.setToolArrangement(value),storageKey:`ursketch.palettes.${SELF}`});
if(!connectPage)solo=createSoloStudio({self:SELF,coordinator:DISCOVERY_HOST,inspect:inspectPlayer,subscribe:async(path,handler,target=SELF)=>{await api.ensure();return api.subscribe(path,handler,true,target,'ursketch-studio');},unsubscribe:id=>api.unsubscribe(id),perform:(action,data={})=>api.nativePoke('ursketch-studio','json',{action,...data}),archive:entry=>api.nativePoke('ursketch-gallery','json',{action:'local-capture',entry}),profile:()=>({name:activeName,avatar:activeCharacter}),drawing:()=>drawing,audio:()=>gameAudio,notify:toast,fit:()=>{syncThemeLayout();requestAnimationFrame(fitCanvas);},onLeave:()=>{syncThemeLayout();showLobby();},beforeOpen:async()=>{if(roomId||telephoneMode()?.active)await leaveCurrentRoom();},onDirectory:()=>{if(!state&&!solo?.active)renderRoomList();},onRecovery:()=>{if(!state&&!solo?.active)renderRoomList();},onPresence:room=>social.presence(room)});
if(!connectPage)phone=createTelurphone({self:SELF,coordinator:DISCOVERY_HOST,servers:TELURPHONE_SERVERS,subscribe:async(path,handler,ship=SELF,initial=true)=>{await api.ensure();return api.subscribe(path,handler,initial,ship,'ursketch-telurphone');},unsubscribe:id=>api.unsubscribe(id),perform:async json=>{await characterReady;return api.nativePoke('ursketch-telurphone','json',{...json,name:activeName,avatar:activeCharacter});},profile:()=>({name:activeName,avatar:activeCharacter}),drawing:()=>drawing,audio:()=>gameAudio,prefs:()=>preferences.values,inspect:inspectPlayer,fit:()=>{syncThemeLayout();requestAnimationFrame(fitCanvas);},notify:toast,beforeOpen:async()=>{if(roomId||solo?.active||telephoneMode()?.active)await leaveCurrentRoom();gameAudio?.park();finale?.stop();roomAdmin?.render(null);sketchbook?.leaveRoom();},onLeave:()=>showLobby(),onDirectory:()=>{if(!state&&!solo?.active&&!telephoneMode()?.active){renderRoomList();renderPlayerTotal();}},onPresence:room=>social.presence(room),archivePresentation:json=>api.nativePoke('ursketch-gallery','json',json)});
restoreRecovery();
if(!connectPage)voicemail=createVoicemail({creation:telephoneCreation,self:SELF,host:URSKETCH_VOICEMAIL_HOST,subscribe:async(path,handler,ship=SELF,initial=true)=>{await api.ensure();return api.subscribe(path,handler,initial,ship,'ursketch-voicemail');},unsubscribe:id=>api.unsubscribe(id),perform:async json=>{await characterReady;return api.nativePoke('ursketch-voicemail','json',json);},profile:()=>({name:activeName,avatar:activeCharacter}),drawing:()=>drawing,audio:()=>gameAudio,notify:toast,fit:()=>{syncThemeLayout();requestAnimationFrame(fitCanvas);},beforeOpen:async()=>{if(roomId||solo?.active||telephoneMode()?.active)await leaveCurrentRoom();gameAudio?.park();finale?.stop();roomAdmin?.render(null);sketchbook?.leaveRoom();},onLeave:()=>showLobby(),onPresence:room=>social.presence(room),archive:json=>api.nativePoke('ursketch-gallery','json',json),inspect:inspectPlayer});
if(voicemail)voicemail.setPrefs(()=>preferences.values);roomAdmin.render(state);
if(!connectPage)run(async()=>{if(!SELF)throw new Error('Open urSketch through your Urbit ship at /apps/ursketch.');restoreKnownHosts();await api.ensure();host=SELF;$('host').value='';history.replaceState(null,'',location.pathname);operation('browse-status','');renderRoomList();busyControls();for(const room of OFFICIAL_ROOMS)void watchHost(room.host).catch(()=>{});void watchHost(SELF).catch(()=>{});void watchOtherHosts();void social.start();void socialChat?.start();void voiceChat?.start();void phone.start().catch(e=>toast(e.message));void voicemail.start().catch(()=>{});void solo.start().catch(e=>toast(e.message));void social.presence(null);void connectLoungeAfterRooms();});

window.addEventListener('ursketch:ship-sync',event=>{const saved=event.detail;if(saved.name&&!nameDraft){activeName=saved.name;$('player-name').value=activeName;renderProfiles();}if(saved.avatar&&!characterDraft&&!characterBuilder.dirty){activeCharacter=normalizeCharacter(saved.avatar);characterBuilder.restore(activeCharacter);}});

window.addEventListener('pagehide',()=>{loungeChat.stop();sketchbook?.stop();phone?.stop();voicemail?.stop();});

window.addEventListener('ursketch:ship-sync',()=>{if(!state)restoreRecovery();});

if(!connectPage&&['social','drawings'].includes(new URLSearchParams(location.search).get('settings'))){$('browser-settings').click();$('tab-drawings').click();}
