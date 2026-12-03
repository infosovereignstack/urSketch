/* One-to-one WebRTC audio over the same %trunk protocol as Telurphone/Talon. */
function createVoiceChat({self,subscribe,unsubscribe,nativePoke,notify,getPrefs=()=>({})}){
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;},panel=node('section'),label=node('strong','Voice chat'),status=node('p'),answer=node('button','Answer'),hang=node('button','End call'),mute=node('button','Mute microphone'),close=node('button','×'),audio=node('audio');
 panel.className='voice-panel';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-label','Voice chat');close.setAttribute('aria-label','Close voice chat');audio.autoplay=true;audio.setAttribute('playsinline','');panel.append(label,status,answer,hang,mute,close,audio);document.body.append(panel);
 const inputLabel=node('label','Microphone'),input=node('select'),retry=node('button','Retry call');input.id='voice-microphone';inputLabel.htmlFor=input.id;input.setAttribute('aria-label','Microphone');panel.insertBefore(inputLabel,answer);panel.insertBefore(input,answer);panel.append(retry);let lastPeer=null;retry.hidden=true;
 let sub=null,opening=null,current=null,stopped=false;
 const active=c=>c&&current===c;
 function show(message){const modal=document.activeElement?.closest?.('dialog[open]')||[...document.querySelectorAll('dialog[open]')].at(-1);if(modal&&panel.parentElement!==modal){modal.append(panel);modal.addEventListener('close',()=>{if(panel.parentElement===modal)document.body.append(panel);if(current&&audio.srcObject)void audio.play().catch(()=>{});},{once:true});}else if(!modal&&panel.parentElement!==document.body)document.body.append(panel);panel.hidden=false;status.textContent=message;retry.hidden=!!current||!lastPeer;input.disabled=!!current?.mic;panel.dataset.phase=current?.phase||'idle';answer.hidden=current?.phase!=='incoming';answer.disabled=!current?.offer;hang.hidden=!current;mute.hidden=!current?.mic;mute.textContent=current?.muted?'Unmute microphone':'Mute microphone';}
 function cleanup(c,message){if(!active(c))return;current=null;clearTimeout(c.timer);clearTimeout(c.disconnect);c.pc?.close();c.mic?.getTracks().forEach(t=>t.stop());audio.srcObject=null;show(message);}
 function signal(c,type,extra={}){return nativePoke('trunk','trunk-action',{send:{ship:c.peer,sig:{[type]:{id:c.id,...extra}}}});}
 async function end(message='Call ended.',type='hangup',reason='declined'){const c=current;if(!c)return;const sending=c.signaled?signal(c,type,type==='reject'?{reason}:{}):null;cleanup(c,message);await sending?.catch(()=>{});}
 function phase(c,value,message,seconds=0){if(!active(c))return;c.phase=value;clearTimeout(c.timer);if(seconds)c.timer=setTimeout(()=>void end('The call timed out.'),seconds*1000);show(message);}
 const fingerprint=sdp=>sdp?.match(/^a=fingerprint:(.+)$/m)?.[1].trim()||'';
 function verified(type,desc){if(typeof desc?.sdp!=='string'||!desc.fpr||fingerprint(desc.sdp)!==desc.fpr)throw Error('The call fingerprint did not match.');return{type,sdp:desc.sdp};}
 async function local(pc,desc){await pc.setLocalDescription(desc);if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',changed);resolve();},changed=()=>{if(pc.iceGatheringState==='complete')done();},timer=setTimeout(done,7500);pc.addEventListener('icegatheringstatechange',changed);});const sdp=pc.localDescription?.sdp,fpr=fingerprint(sdp);if(!fpr)throw Error('Could not prepare secure call audio.');return{sdp,fpr};}
 async function microphones(){
  const selected=input.value;let devices=[];try{devices=(await navigator.mediaDevices?.enumerateDevices?.()||[]).filter(d=>d.kind==='audioinput');}catch{}
  input.replaceChildren();const system=node('option','System default');system.value='';input.append(system);for(const [i,d]of devices.entries()){if(!d.deviceId||d.deviceId==='default')continue;const option=node('option',d.label||'Microphone '+(i+1));option.value=d.deviceId;input.append(option);}input.value=[...input.options].some(o=>o.value===selected)?selected:'';return devices;
 }
 function mediaError(e){
  if(['NotFoundError','OverconstrainedError','DevicesNotFoundError'].includes(e.name))return Error('No microphone was found for that selection. Connect or select a microphone below, then retry the call.');
  if(['NotAllowedError','PermissionDeniedError','SecurityError'].includes(e.name))return Error('Microphone access is blocked. Allow microphone access for this ship in your browser, then retry the call.');
  if(['NotReadableError','TrackStartError'].includes(e.name))return Error('The microphone could not be opened. Close other apps using it or select another microphone, then retry.');
  return Error('Could not open the microphone. '+(e.message||'Try another microphone.'));
 }
 async function microphone(c){
  c.step='microphone';panel.dataset.stage='microphone';const selected=input.value;
  try{return await navigator.mediaDevices.getUserMedia({audio:selected?{deviceId:{exact:selected}}:true});}
  catch(e){panel.dataset.errorName=e.name||'Error';if(!['NotFoundError','OverconstrainedError','DevicesNotFoundError'].includes(e.name))throw mediaError(e);
   const devices=await microphones();if(!active(c))return null;
   const alternatives=[...(selected?['']:[]),...devices.map(d=>d.deviceId).filter(id=>id&&id!==selected&&!['default','communications'].includes(id))].slice(0,3);
   for(const id of alternatives){if(!active(c))return null;try{const mic=await navigator.mediaDevices.getUserMedia({audio:id?{deviceId:{exact:id}}:true});input.value=id;return mic;}catch(next){e=next;if(!['NotFoundError','OverconstrainedError','DevicesNotFoundError'].includes(next.name))break;}}
   throw mediaError(e);
  }
 }
 async function connection(c){
  if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('Voice chat needs HTTPS or localhost and microphone access.');
  const mic=await microphone(c);if(!mic)return null;if(!active(c)){mic.getTracks().forEach(t=>t.stop());return null;}c.mic=mic;void microphones();c.step='connection';panel.dataset.stage='connection';let iceServers=[];c.iceLoaded=false;
  try{const r=await fetch('/~/scry/trunk/ice.json',{signal:AbortSignal.timeout(3000)});if(r.ok){c.iceLoaded=true;iceServers=(await r.json()).flatMap(({url,user,cred})=>typeof url==='string'&&/^(stun|stuns|turn|turns):/i.test(url)?[{urls:url,...(user&&cred?{username:user,credential:cred}:{})}]:[]);}}catch{}
  c.iceServers=iceServers.length;panel.dataset.iceServers=String(iceServers.length);if(!active(c))return null;const pc=c.pc=new RTCPeerConnection({iceServers});mic.getTracks().forEach(t=>pc.addTrack(t,mic));
  pc.ontrack=e=>{if(!active(c))return;audio.srcObject=e.streams[0]||new MediaStream([e.track]);const output=getPrefs().output;if(output&&audio.setSinkId)void audio.setSinkId(output).catch(()=>{});void audio.play().catch(()=>show('Audio is ready. Click Answer to enable playback.'));};
  pc.onconnectionstatechange=()=>{if(!active(c))return;clearTimeout(c.disconnect);if(pc.connectionState==='connected')phase(c,'live','Talking with '+c.name);if(pc.connectionState==='failed')void end(c.iceLoaded&&!c.iceServers?'The audio connection failed. Trunk has no STUN/TURN servers configured on this ship. Check its network settings.':'Audio connection failed. Check your network and Trunk relay settings.');if(pc.connectionState==='disconnected')c.disconnect=setTimeout(()=>void end('Audio connection lost.'),12000);};show('Opening audio for '+c.name);return pc;
 }
 async function acceptOffer(c){const pc=c.pc;if(!pc||!c.offer||!active(c))return;await pc.setRemoteDescription(verified('offer',c.offer));const desc=await local(pc,await pc.createAnswer());if(active(c))await signal(c,'accept',desc);}
 async function receive(packet){
  const c=current;if(c?.phase==='incoming'&&packet?.handled===c.id){cleanup(c,'Call answered on another device.');return;}
  const recv=packet?.recv;if(typeof recv?.from!=='string'||!recv.sig)return;const peer='~'+recv.from.replace(/^~/,''),{ring,offer,accept,reject,hangup}=recv.sig;
  if(ring?.id&&peer!==self){if(current){if(current.peer!==peer||current.phase!=='dialing'||self>=peer)return;await end('');}lastPeer={ship:peer,name:peer};void microphones();const incoming=current={peer,name:peer,id:ring.id,signaled:true};phase(incoming,'incoming','Incoming call from '+peer,45);return;}
  const call=current;if(!call||call.peer!==peer)return;
  try{if(hangup?.id===call.id)cleanup(call,'Call ended.');else if(reject?.id===call.id||reject?.id==='unknown')cleanup(call,'Call declined or unavailable.');else if(offer?.id===call.id&&!call.outgoing){call.offer=offer;show('Incoming call from '+call.name);if(call.pc)await acceptOffer(call);}else if(accept?.id===call.id&&call.outgoing){phase(call,'connecting','Connecting audio…',35);await call.pc.setRemoteDescription(verified('answer',accept));}}catch(e){if(active(call))await end(e.message);}
 }
 async function start(){if(sub!==null||stopped)return;if(opening)return opening;opening=(async()=>{const r=await fetch('/~/scry/trunk/version.json',{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Install %trunk on your ship to use voice chat: |install ~ricsul-bilwyt %trunk');sub=await subscribe(packet=>{void receive(packet);},()=>{sub=null;if(current)cleanup(current,'The voice connection closed. Retry the call.');});})().finally(()=>opening=null);return opening;}
 async function call(peer){
  if(current){show('A call is already open with '+current.name);return;}if(peer.ship===self||!/^~[a-z-]+$/.test(peer.ship))return;
  for(const d of document.querySelectorAll('#friends-dialog[open],#player-profile-dialog[open]'))d.close();
  lastPeer={...peer};retry.hidden=true;delete panel.dataset.errorName;void microphones();
  try{await start();const c=current={peer:peer.ship,name:peer.name||peer.ship,id:crypto.randomUUID(),outgoing:true};phase(c,'preparing','Opening microphone for '+c.name,35);const pc=await connection(c);if(!pc||!active(c))return;phase(c,'dialing','Calling '+c.name+'…',35);c.signaled=true;c.step='ring';panel.dataset.stage='ring';await signal(c,'ring');if(!active(c))return;c.step='offer';panel.dataset.stage='offer';const offer=await local(pc,await pc.createOffer());if(active(c))await signal(c,'offer',offer);}catch(e){if(current)await end(e.message);else show(e.message);}
 }
 answer.onclick=async()=>{const c=current;if(c?.phase!=='incoming'){void audio.play().catch(()=>{});return;}phase(c,'connecting','Connecting audio…',35);try{await connection(c);await acceptOffer(c);}catch(e){if(active(c))await end(e.message,'reject','media error');}};
 retry.onclick=()=>{if(lastPeer)void call(lastPeer);};
 hang.onclick=()=>void end('Call ended.',current?.phase==='incoming'?'reject':'hangup');mute.onclick=()=>{if(!current?.mic)return;current.muted=!current.muted;current.mic.getAudioTracks().forEach(t=>t.enabled=!current.muted);show('Talking with '+current.name);};close.onclick=()=>{if(current)void end();panel.hidden=true;};
 window.addEventListener('pagehide',()=>{if(current)cleanup(current,'Call ended.');});
 return{call,start:()=>start().catch(()=>{}),reconnect(){const old=sub;sub=null;if(old!==null)void unsubscribe(old).catch(()=>{});if(current)cleanup(current,'Reconnecting. Start a new call.');return start().catch(()=>{});},stop(){stopped=true;if(current)void end();if(sub!==null)void unsubscribe(sub).catch(()=>{});panel.remove();}};
}
