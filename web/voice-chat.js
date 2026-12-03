/* One-to-one WebRTC audio over the same %trunk protocol as Telurphone/Talon. */
function createVoiceChat({self,subscribe,unsubscribe,nativePoke,notify,getPrefs=()=>({})}){
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;},panel=node('section'),label=node('strong','Voice chat'),status=node('p'),answer=node('button','Answer'),hang=node('button','End call'),mute=node('button','Mute microphone'),close=node('button','×'),audio=node('audio');
 panel.className='voice-panel';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-label','Voice chat');close.setAttribute('aria-label','Close voice chat');audio.autoplay=true;audio.setAttribute('playsinline','');panel.append(label,status,answer,hang,mute,close,audio);document.body.append(panel);
 let sub=null,opening=null,current=null,stopped=false;
 const active=c=>c&&current===c;
 function show(message){panel.hidden=false;status.textContent=message;answer.hidden=current?.phase!=='incoming';answer.disabled=!current?.offer;hang.hidden=!current;mute.hidden=!current?.mic;mute.textContent=current?.muted?'Unmute microphone':'Mute microphone';}
 function cleanup(c,message){if(!active(c))return;current=null;clearTimeout(c.timer);clearTimeout(c.disconnect);c.pc?.close();c.mic?.getTracks().forEach(t=>t.stop());audio.srcObject=null;show(message);}
 function signal(c,type,extra={}){return nativePoke('trunk','trunk-action',{send:{ship:c.peer,sig:{[type]:{id:c.id,...extra}}}});}
 async function end(message='Call ended.',type='hangup'){const c=current;if(!c)return;const sending=c.signaled?signal(c,type,type==='reject'?{reason:'declined'}:{}):null;cleanup(c,message);await sending?.catch(()=>{});}
 function phase(c,value,message,seconds=0){if(!active(c))return;c.phase=value;clearTimeout(c.timer);if(seconds)c.timer=setTimeout(()=>void end('The call timed out.'),seconds*1000);show(message);}
 const fingerprint=sdp=>sdp?.match(/^a=fingerprint:(.+)$/m)?.[1].trim()||'';
 function verified(type,desc){if(typeof desc?.sdp!=='string'||!desc.fpr||fingerprint(desc.sdp)!==desc.fpr)throw Error('The call fingerprint did not match.');return{type,sdp:desc.sdp};}
 async function local(pc,desc){await pc.setLocalDescription(desc);if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',changed);resolve();},changed=()=>{if(pc.iceGatheringState==='complete')done();},timer=setTimeout(done,7500);pc.addEventListener('icegatheringstatechange',changed);});const sdp=pc.localDescription?.sdp,fpr=fingerprint(sdp);if(!fpr)throw Error('Could not prepare secure call audio.');return{sdp,fpr};}
 async function connection(c){
  if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('Voice chat needs HTTPS or localhost and microphone access.');
  const mic=await navigator.mediaDevices.getUserMedia({audio:true});if(!active(c)){mic.getTracks().forEach(t=>t.stop());return null;}c.mic=mic;let iceServers=[];
  try{const r=await fetch('/~/scry/trunk/ice.json',{signal:AbortSignal.timeout(3000)});if(r.ok)iceServers=(await r.json()).flatMap(({url,user,cred})=>typeof url==='string'&&/^(stun|stuns|turn|turns):/i.test(url)?[{urls:url,...(user&&cred?{username:user,credential:cred}:{})}]:[]);}catch{}
  if(!active(c))return null;const pc=c.pc=new RTCPeerConnection({iceServers});mic.getTracks().forEach(t=>pc.addTrack(t,mic));
  pc.ontrack=e=>{if(!active(c))return;audio.srcObject=e.streams[0]||new MediaStream([e.track]);const output=getPrefs().output;if(output&&audio.setSinkId)void audio.setSinkId(output).catch(()=>{});void audio.play().catch(()=>show('Audio is ready. Click Answer to enable playback.'));};
  pc.onconnectionstatechange=()=>{if(!active(c))return;clearTimeout(c.disconnect);if(pc.connectionState==='connected')phase(c,'live','Talking with '+c.name);if(pc.connectionState==='failed')void end('Audio connection failed.');if(pc.connectionState==='disconnected')c.disconnect=setTimeout(()=>void end('Audio connection lost.'),12000);};show('Opening audio for '+c.name);return pc;
 }
 async function acceptOffer(c){const pc=c.pc;if(!pc||!c.offer||!active(c))return;await pc.setRemoteDescription(verified('offer',c.offer));const desc=await local(pc,await pc.createAnswer());if(active(c))await signal(c,'accept',desc);}
 async function receive(packet){
  const c=current;if(c?.phase==='incoming'&&packet?.handled===c.id){cleanup(c,'Call answered on another device.');return;}
  const recv=packet?.recv;if(typeof recv?.from!=='string'||!recv.sig)return;const peer='~'+recv.from.replace(/^~/,''),{ring,offer,accept,reject,hangup}=recv.sig;
  if(ring?.id&&peer!==self){if(current){if(current.peer!==peer||current.phase!=='dialing'||self>=peer)return;await end('');}const incoming=current={peer,name:peer,id:ring.id,signaled:true};phase(incoming,'incoming','Incoming call from '+peer,45);return;}
  const call=current;if(!call||call.peer!==peer)return;
  try{if(hangup?.id===call.id)cleanup(call,'Call ended.');else if(reject?.id===call.id||reject?.id==='unknown')cleanup(call,'Call declined or unavailable.');else if(offer?.id===call.id&&!call.outgoing){call.offer=offer;show('Incoming call from '+call.name);if(call.pc)await acceptOffer(call);}else if(accept?.id===call.id&&call.outgoing){phase(call,'connecting','Connecting audio…',35);await call.pc.setRemoteDescription(verified('answer',accept));}}catch(e){if(active(call))await end(e.message);}
 }
 async function start(){if(sub!==null||stopped)return;if(opening)return opening;opening=(async()=>{const r=await fetch('/~/scry/trunk/version.json',{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Install %trunk on your ship to use voice chat: |install ~ricsul-bilwyt %trunk');sub=await subscribe(packet=>{void receive(packet);},()=>{sub=null;if(current)cleanup(current,'The voice connection closed. Retry the call.');});})().finally(()=>opening=null);return opening;}
 async function call(peer){
  if(current){show('A call is already open with '+current.name);return;}if(peer.ship===self||!/^~[a-z-]+$/.test(peer.ship))return;
  for(const d of document.querySelectorAll('#friends-dialog[open],#player-profile-dialog[open]'))d.close();
  try{await start();const c=current={peer:peer.ship,name:peer.name||peer.ship,id:crypto.randomUUID(),outgoing:true};phase(c,'preparing','Opening microphone for '+c.name,35);const pc=await connection(c);if(!pc||!active(c))return;phase(c,'dialing','Calling '+c.name+'…',35);c.signaled=true;await signal(c,'ring');const offer=await local(pc,await pc.createOffer());if(active(c))await signal(c,'offer',offer);}catch(e){if(current)await end(e.message);else show(e.message);}
 }
 answer.onclick=async()=>{const c=current;if(c?.phase!=='incoming'){void audio.play().catch(()=>{});return;}phase(c,'connecting','Connecting audio…',35);try{await connection(c);await acceptOffer(c);}catch(e){if(active(c))await end(e.message,'reject');}};
 hang.onclick=()=>void end('Call ended.',current?.phase==='incoming'?'reject':'hangup');mute.onclick=()=>{if(!current?.mic)return;current.muted=!current.muted;current.mic.getAudioTracks().forEach(t=>t.enabled=!current.muted);show('Talking with '+current.name);};close.onclick=()=>{if(current)void end();panel.hidden=true;};
 window.addEventListener('pagehide',()=>{if(current)cleanup(current,'Call ended.');});
 return{call,start:()=>start().catch(()=>{}),reconnect(){const old=sub;sub=null;if(old!==null)void unsubscribe(old).catch(()=>{});if(current)cleanup(current,'Reconnecting. Start a new call.');return start().catch(()=>{});},stop(){stopped=true;if(current)void end();if(sub!==null)void unsubscribe(sub).catch(()=>{});panel.remove();}};
}
