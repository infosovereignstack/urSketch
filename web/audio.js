/* Game cues use decoded buffers: overlapping voices and an audio-clock ticker. */
function createGameAudio({urls,getPrefs,notify}) {
  let context=null,master=null,bridge=null,output=null,loading=null,disposed=false;
  let resting=false,restPromise=null,wakePromise=null,parked=false,generation=0;
  let deadline=0,ticker=null,outputRevision=0,tickKey=null,tickOrigin=0,tickLimit=0,tickDone=false;
  const tickVoices=new Map(),tickFinished=new Set();
  const buffers=new Map(),voices=new Set();
  let fireworksState=null,fireworksVoice=null,finaleQuiet=false;
  const fireworksFinished=new Set();
  const category=cue=>cue==='Fireworks'?'fireworksVolume':cue==='RemindsRules'?'socialVolume':'eventsVolume';
  const categoryGain=cue=>Math.max(0,Math.min(100,getPrefs()[category(cue)]??100))/100;
  const audible=()=>!disposed&&!parked&&!getPrefs().muted&&getPrefs().volume>0&&context?.state==='running';
  const releaseIdleDevice=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  function restOutput(){
    if(!context||disposed||voices.size||resting)return;
    // Release the idle output during the silent half of the finale. In
    // particular, do not leave a mobile audio destination playing stale PCM.
    if(releaseIdleDevice()){
      // A suspended iOS output may retain the last PCM fragment. Release the
      // device entirely for the silent finale, retaining decoded cue buffers.
      generation++;outputRevision++;const target=context,media=output,destination=bridge;
      for(const voice of [...voices])stopVoice(voice);
      try{master.gain.setValueAtTime(0,target.currentTime);master.disconnect();destination?.disconnect();}catch{}
      media?.pause();if(media)media.srcObject=null;for(const track of destination?.stream?.getTracks?.()||[])track.stop();
      context=master=bridge=output=null;loading=null;resting=false;restPromise=wakePromise=null;
      void target.close().catch(()=>{});return;
    }
    resting=true;output?.pause();
    const target=context;restPromise=target.suspend().catch(()=>{if(context===target)resting=false;});
  }
  function wakeOutput(){
    if(wakePromise)return wakePromise;
    if(!resting)return Promise.resolve();
    const target=context,revision=generation,media=output;
    const promise=(async()=>{await restPromise;if(disposed||parked||context!==target||generation!==revision)return;resting=false;await target.resume();if(media&&context===target&&!parked&&!resting)await media.play();})().catch(()=>{}).finally(()=>{if(wakePromise===promise)wakePromise=null;});
    wakePromise=promise;
    return wakePromise;
  }
  function stopVoice(voice){voice.cancelled=true;if(tickVoices.get(voice.urSketchTickIndex)===voice)tickVoices.delete(voice.urSketchTickIndex);if(voice.urSketchTickIndex!=null&&performance.now()>=tickOrigin+voice.urSketchTickIndex*250-5)tickFinished.add(voice.urSketchTickIndex);try{voice.urSketchGainNode.gain.cancelScheduledValues(context.currentTime);voice.urSketchGainNode.gain.setValueAtTime(0,context.currentTime);}catch{}try{voice.stop();}catch{}try{voice.disconnect();voice.urSketchGainNode?.disconnect();}catch{}voices.delete(voice);}
  function stopTicks(){for(const voice of tickVoices.values())stopVoice(voice);tickVoices.clear();}
  function source(cue,when=context?.currentTime,index=null,buffer=buffers.get(cue),options={}){
    if(!audible()||!buffer||cue==='TickingNoise'&&fireworksState)return;
    const voice=context.createBufferSource();voice.buffer=buffer;voice.urSketchCue=cue;
    voice.loop=false;voice.urSketchGain=options.gain??1;const gain=context.createGain();voice.urSketchGainNode=gain;gain.gain.value=voice.urSketchGain*categoryGain(cue);voice.connect(gain);gain.connect(master);voices.add(voice);voice.urSketchTickIndex=index;const sourceKey=tickKey;voice.onended=()=>{voices.delete(voice);if(index!==null&&!voice.cancelled&&sourceKey===tickKey)tickFinished.add(index);if(index!==null&&tickVoices.get(index)===voice)tickVoices.delete(index);voice.disconnect();gain.disconnect();if(!voice.cancelled)options.onEnded?.(voice);if(finaleQuiet)restOutput();};voice.start(when,options.offset||0);if(options.duration){gain.gain.setValueAtTime(0,when+options.duration);voice.stop(when+options.duration);}
    if(index!==null)tickVoices.set(index,voice);
    window.dispatchEvent(new CustomEvent('ursketch:sound',{detail:{cue,when,index,key:tickKey,loop:voice.loop,offset:options.offset||0}}));
    return voice;
  }
  async function routeOutput(){
    if(!context)return;
    const revision=++outputRevision,id=getPrefs().output||'',target=context,media=output;
    try{
      if(target.setSinkId)await target.setSinkId(id);
      else if(media?.setSinkId){await media.setSinkId(id);if(revision===outputRevision&&context===target&&!parked)await media.play();}
    }catch{
      if(revision!==outputRevision||context!==target||parked)return;
      try{if(target.setSinkId)await target.setSinkId('');else if(media?.setSinkId){await media.setSinkId('');await media.play();}}catch{}
      notify?.('Saved audio output unavailable; using system default.');
    }
  }

  function settings(){
    if(!master)return;
    for(const voice of voices)voice.urSketchGainNode.gain.setValueAtTime(voice.urSketchGain*categoryGain(voice.urSketchCue),context.currentTime);
    master.gain.setValueAtTime(getPrefs().muted?0:getPrefs().volume/100,context.currentTime);
    if(!audible())for(const voice of [...voices])stopVoice(voice);
    if(context.urSketchOutput!==getPrefs().output){context.urSketchOutput=getPrefs().output;void routeOutput();}
    schedule();syncFireworks();
  }
  async function unlock(event,force=false){
    if(disposed||parked||event&&!event.isTrusted)return;
    if(finaleQuiet&&!force)return;
    if(!context){
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;
      context=new AudioContextClass();master=context.createGain();
      // Firefox supports output selection on HTMLAudioElement, but not AudioContext.
      if(!context.setSinkId&&HTMLMediaElement.prototype.setSinkId){
        bridge=context.createMediaStreamDestination();output=new Audio();output.srcObject=bridge.stream;master.connect(bridge);void output.play().catch(()=>{});
      }else master.connect(context.destination);
      const target=context;context.addEventListener('statechange',()=>{if(context!==target||parked)return;if(context.state!=='running'){stopTicks();if(fireworksVoice)stopVoice(fireworksVoice);fireworksVoice=null;}else{schedule();syncFireworks();}});
      settings();
    }
    const target=context,revision=generation,media=output;
    try{await wakeOutput();if(context!==target||generation!==revision||parked)return;await target.resume();if(media&&context===target&&!parked)await media.play();}catch{return;}
    if(context!==target||generation!==revision||parked)return;
    if(!loading)loading=Promise.all(Object.entries(urls).map(async([cue,url])=>{
      if(buffers.has(cue))return;
      try{const response=await fetch(url);if(!response.ok)throw new Error('Audio unavailable');const bytes=await response.arrayBuffer();let decoded=await target.decodeAudioData(bytes);if(context!==target||generation!==revision||parked)return;
        // A tick is a short transient, not overlapping copies of a long MP3.
        if(cue==='TickingNoise'){
          const samples=decoded.getChannelData(0);let peak=0;for(let i=1;i<samples.length;i++)if(Math.abs(samples[i])>Math.abs(samples[peak]))peak=i;
          const start=Math.max(0,peak-Math.round(decoded.sampleRate*.02)),length=Math.min(decoded.length-start,Math.round(decoded.sampleRate*.2));
          const clipped=target.createBuffer(decoded.numberOfChannels,length,decoded.sampleRate);
          for(let c=0;c<decoded.numberOfChannels;c++){const out=clipped.getChannelData(c),input=decoded.getChannelData(c);for(let i=0;i<length;i++)out[i]=input[start+i]*Math.min(1,i/(decoded.sampleRate*.001),(length-1-i)/(decoded.sampleRate*.005));}
          decoded=clipped;
        }
        if(cue==='Fireworks'){
          // Use finite PCM so an interrupted device never needs to resume
          // a native looping source. The audio ends independently of JS timers.
          const finite=target.createBuffer(decoded.numberOfChannels,Math.ceil(decoded.sampleRate*20),decoded.sampleRate);
          for(let c=0;c<decoded.numberOfChannels;c++){
            const input=decoded.getChannelData(c),out=finite.getChannelData(c);
            for(let i=0;i<out.length;i++)out[i]=input[i%input.length];
            const fade=Math.round(decoded.sampleRate*.01);
            for(let i=0;i<fade;i++)out[out.length-1-i]*=i/fade;
          }
          decoded=finite;
        }
        buffers.set(cue,decoded);}
      catch{if(context===target&&generation===revision&&!parked)notify?.(`Could not load ${cue}. Reopen the app to retry.`);}
    })).then(()=>{if(context===target&&generation===revision&&!parked)schedule();});
    await loading;if(context===target&&generation===revision&&!parked)settings();
  }
  async function play(cue){
    if(cue==='NewRound')finaleQuiet=false;
    const received=performance.now(),revision=generation;if(disposed||parked||getPrefs().muted||getPrefs().volume<=0)return;
    if(!context)await unlock(null,true);await wakeOutput();if(generation!==revision||!audible())return;
    await loading;if(disposed||parked||generation!==revision||performance.now()-received>1500)return;source(cue);
  }
  function schedule(){
    if(tickKey===null||tickDone||!deadline)return;
    const now=performance.now();
    if(now>=deadline){tickDone=true;stopTicks();return;}
    if(!audible()||!buffers.has('TickingNoise')){stopTicks();return;}
    // Each slot belongs to one round and one wall-clock instant. Never reset a
    // cursor when its queued ticks finish, and never play an overdue slot.
    for(const [index,voice] of tickVoices){if(tickOrigin+index*250>=deadline){stopVoice(voice);tickVoices.delete(index);}}
    const first=Math.max(0,Math.ceil((now+5-tickOrigin)/250)),clockBase=context.currentTime-now/1000;
    for(let index=first;index<tickLimit;index++){
      const time=tickOrigin+index*250;if(time>=deadline)break;
      if(tickVoices.has(index)||tickFinished.has(index))continue;
      const delay=(time-performance.now())/1000;if(delay<.003)continue;
      const when=clockBase+time/1000;if(when<context.currentTime+.003)continue;
      source('TickingNoise',when,index);
    }
  }
  function countdown(ms,key='round'){
    if(parked)return;
    if(key!==tickKey){stopTicks();tickKey=key;tickFinished.clear();tickDone=false;deadline=0;tickLimit=0;}
    if(fireworksState&&ms>0)return;
    if(ms==null||ms<=0){if(deadline){tickDone=true;stopTicks();}return;}
    if(tickDone)return;
    if(!deadline){tickOrigin=performance.now()+15;deadline=performance.now()+Math.min(20000,ms);tickLimit=Math.min(80,Math.ceil(ms/250));}
    else deadline=Math.min(deadline,performance.now()+ms);
    if(resting)void wakeOutput().then(schedule);else schedule();
  }
  function syncFireworks(){
    if(!fireworksState)return;
    const now=performance.now(),wall=Date.now();
    const remaining=Math.min(fireworksState.end-now,fireworksState.wallEnd-wall)/1000;
    if(remaining<=0){finishFireworks();return;}
    if(!audible()||!buffers.has('Fireworks'))return;
    // A naturally ended voice must not restart just because the clocks disagree.
    if(fireworksVoice&&!fireworksVoice.cancelled)return;
    const buffer=buffers.get('Fireworks'),offset=Math.max(0,(now-fireworksState.start)/1000,(wall-fireworksState.wallStart)/1000);
    if(offset>=buffer.duration){finishFireworks();return;}
    const key=fireworksState.key;
    fireworksVoice=source('Fireworks',context.currentTime,null,buffer,{offset,duration:Math.min(remaining,buffer.duration-offset),gain:.5,onEnded:()=>{if(fireworksState?.key===key)finishFireworks();}});
  }
  function fireworks({key,elapsed,remaining}){
    if(parked)return;
    stopTicks();tickDone=true;deadline=0;
    if(fireworksFinished.has(key))return;
    finaleQuiet=false;
    const now=performance.now(),wall=Date.now();
    if(fireworksState?.key!==key){stopFireworks();fireworksState={key,start:now-elapsed*1000,wallStart:wall-elapsed*1000,end:Math.min(now+remaining,now-elapsed*1000+20000),wallEnd:Math.min(wall+remaining,wall-elapsed*1000+20000)};}
    else{fireworksState.end=Math.min(fireworksState.end,now+remaining);fireworksState.wallEnd=Math.min(fireworksState.wallEnd,wall+remaining,wall-elapsed*1000+20000);}
    if(fireworksState.end<=now||fireworksState.wallEnd<=wall){finishFireworks();return;}
    if(resting)void wakeOutput().then(syncFireworks);else syncFireworks();
  }
  function finishFireworks(){if(fireworksState){fireworksFinished.add(fireworksState.key);if(fireworksFinished.size>64)fireworksFinished.delete(fireworksFinished.values().next().value);}stopFireworks();finaleQuiet=true;restOutput();}
  function stopFireworks(){fireworksState=null;if(fireworksVoice)stopVoice(fireworksVoice);fireworksVoice=null;}
  function stop(){generation++;finaleQuiet=false;stopFireworks();deadline=0;tickKey=null;tickDone=true;stopTicks();for(const voice of [...voices])stopVoice(voice);}
  function park(){
    stop();parked=true;outputRevision++;
    const target=context,media=output,destination=bridge;
    try{master?.gain.cancelScheduledValues(target.currentTime);master?.gain.setValueAtTime(0,target.currentTime);master?.disconnect();destination?.disconnect();}catch{}
    media?.pause();if(media)media.srcObject=null;
    for(const track of destination?.stream?.getTracks?.()||[])track.stop();
    context=master=bridge=output=null;loading=null;resting=false;restPromise=wakePromise=null;
    void target?.close().catch(()=>{});
  }
  function activate(){if(disposed)return;parked=false;void unlock();}
  document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);
  window.addEventListener('pagehide',()=>{park();disposed=true;clearInterval(ticker);});
  ticker=setInterval(()=>{schedule();syncFireworks();},25);
  return {play,countdown,settings,stop,park,activate,fireworks,stopFireworks,get context(){return context;},get master(){return master;},get ready(){return loading;},get loaded(){return [...buffers.keys()];}};
}
