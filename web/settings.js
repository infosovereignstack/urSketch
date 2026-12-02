/* Ship-backed preferences and the audio output used by game sounds. */
function createSettings({notify,onChange,onResetDrawing=()=>{},onStrokeWidth=()=>{},onNameChange=name=>UrSketchStore.rename(name),onSocialOpen=null}) {
  const $=id=>document.getElementById(id),key='ursketch.settings.v1';
  const extraThemes=['aero','milady','terminal','dark-souls','kitty-cat','pikachu','garfield','snoopy-woodstock','mountain-dew','m1a1-abrams','spider-man','winter'];
  const defaults={theme:'classic',customThemeId:'',winterSnow:true,notifyFriendStart:false,notifyFriendDm:false,volume:70,muted:false,output:'',disableFireworks:false,largeChat:false,showLoungeFeed:true,showPreviousDrawings:true,eventsVolume:100,fireworksVolume:100,socialVolume:100,themeVolume:100,resetTurnTools:true,layout:'auto',skipConnect:false,skipIntro:false,rememberTools:true,toolsRevision:0,defaultWidth:3,toolArrangement:'default'};
  function readPrefs(){
    const next={...defaults};
    try{const saved=JSON.parse(UrSketchStore.getItem(key)||'null');if(saved){
      next.theme=['classic','blingee','custom',...extraThemes].includes(saved.theme)?saved.theme:'classic';
      next.customThemeId=typeof saved.customThemeId==='string'?saved.customThemeId:'';
      if(next.theme==='custom'&&!window.UrSketchThemes?.read().some(t=>t.id===next.customThemeId)){next.theme='classic';next.customThemeId='';}
      next.volume=Number.isFinite(saved.volume)?Math.max(0,Math.min(100,saved.volume)):70;
      for(const name of ['muted','largeChat','skipConnect','skipIntro','notifyFriendStart','notifyFriendDm'])next[name]=saved[name]===true;
      next.winterSnow=saved.winterSnow!==false;next.showLoungeFeed=saved.showLoungeFeed!==false;next.showPreviousDrawings=saved.showPreviousDrawings!==false;
      next.disableFireworks=(saved.disableFireworks??saved.reduceMotion)===true;next.resetTurnTools=saved.resetTurnTools!==false;
      for(const name of ['eventsVolume','fireworksVolume','socialVolume','themeVolume'])next[name]=Number.isFinite(saved[name])?Math.max(0,Math.min(100,saved[name])):name==='themeVolume'?(saved.themeDisabled?0:saved.themeQuiet?25:100):100;
      next.layout=['auto','desktop','mobile'].includes(saved.layout)?saved.layout:'auto';
      next.rememberTools=saved.rememberTools!==false;
      next.toolsRevision=Number.isFinite(saved.toolsRevision)?saved.toolsRevision:0;
      next.defaultWidth=Number.isFinite(saved.defaultWidth)?Math.max(1,Math.min(40,Math.round(saved.defaultWidth))):3;
      next.toolArrangement=['default','top','bottom','custom'].includes(saved.toolArrangement)?saved.toolArrangement:'default';
      if(!next.rememberTools&&next.toolArrangement==='custom')next.toolArrangement='default';
      next.output=typeof saved.output==='string'?saved.output:'';
    }}catch{}
    return next;
  }
  let prefs=readPrefs();
  const audio=new Audio();audio.preload='auto';
  let toneUrl=null;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  function syncSnow(){
    const active=prefs.theme==='winter'&&prefs.winterSnow&&!document.hidden&&!reducedMotion.matches;
    for(const layer of document.querySelectorAll('.winter-snow'))layer.hidden=!active;
  }
  document.addEventListener('visibilitychange',syncSnow);
  reducedMotion.addEventListener('change',syncSnow);
  function apply(){
    document.body.dataset.theme=prefs.theme;document.body.dataset.layout='classic';document.body.classList.toggle('extra-theme',extraThemes.includes(prefs.theme));
    window.UrSketchThemes?.apply(prefs.theme==='custom'?prefs.customThemeId:null);
    document.body.classList.remove('reduce-motion');
    document.body.classList.toggle('large-chat',prefs.largeChat);
    document.body.classList.toggle('hide-lounge-feed',!prefs.showLoungeFeed);$('show-lounge-feed').checked=prefs.showLoungeFeed;
    $('notify-friend-start').checked=prefs.notifyFriendStart;$('notify-friend-dm').checked=prefs.notifyFriendDm;
    $('show-previous-drawings').checked=prefs.showPreviousDrawings;$('previous-drawings-library').hidden=!prefs.showPreviousDrawings;
    const mobile=navigator.userAgentData?.mobile||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&matchMedia('(pointer:coarse)').matches&&screen.width<=1024);
    document.body.dataset.mobile=String(prefs.layout==='mobile'||prefs.layout==='auto'&&mobile);
    $('mobile-layout').value=prefs.layout;$('skip-connect').checked=prefs.skipConnect;$('skip-intro').checked=prefs.skipIntro;
    $('remember-tools').checked=prefs.rememberTools;$('reset-turn-tools').checked=prefs.resetTurnTools;$('default-stroke-width').value=prefs.defaultWidth;$('default-stroke-value').value=prefs.defaultWidth;
    $('default-stroke-preview').style.setProperty('--stroke-size',Math.min(28,prefs.defaultWidth)+'px');
    for(const button of document.querySelectorAll('[data-arrangement]')){button.setAttribute('aria-pressed',String(button.dataset.arrangement===prefs.toolArrangement));button.disabled=button.dataset.arrangement==='custom';}
    audio.volume=prefs.volume/100;audio.muted=prefs.muted;
    if($('spider-man-preview'))$('spider-man-preview').hidden=prefs.theme!=='spider-man'||!$('lobby');
    if($('winter-options')){$('winter-options').hidden=prefs.theme!=='winter';$('winter-snow').checked=prefs.winterSnow;}
    // Two compositor-animated tiles per header; no frame loop or per-flake nodes.
    if(prefs.theme==='winter')for(const target of document.querySelectorAll('header,.browser-masthead'))if(!target.querySelector('.winter-snow')){
      const layer=document.createElement('div');layer.className='winter-snow';layer.setAttribute('aria-hidden','true');
      layer.append(document.createElement('span'),document.createElement('span'));target.append(layer);
    }
    syncSnow();
    window.UrSketchThemes?.options($('theme-select'));$('theme-select').value=prefs.theme==='custom'?'custom/'+prefs.customThemeId:prefs.theme;$('sound-volume').value=Math.round(prefs.volume/10)*10;$('sound-volume-custom').value=prefs.volume;$('volume-value').value=prefs.volume+'%';
    $('sound-muted').checked=prefs.muted;$('reduce-motion').checked=prefs.disableFireworks;$('large-chat').checked=prefs.largeChat;
    for(const [id,name] of [['events','eventsVolume'],['fireworks','fireworksVolume'],['social','socialVolume'],['theme','themeVolume']]){$(id+'-volume').value=Math.round(prefs[name]/10)*10;$(id+'-volume-custom').value=prefs[name];$(id+'-volume-value').value=prefs[name]+'%';}
    onChange?.({...prefs});
  }
  function save(){try{UrSketchStore.setItem(key,JSON.stringify(prefs));}catch{}apply();}
  function message(text){$('audio-status').textContent=text;}
  async function outputs(){
    const select=$('audio-output');select.replaceChildren(new Option('System default',''));
    if(!audio.setSinkId||!navigator.mediaDevices?.enumerateDevices){select.disabled=true;$('choose-output').disabled=true;message('This browser uses your system audio output. Change the device in your browser or system settings.');return;}
    select.disabled=false;$('choose-output').disabled=false;
    try{
      const devices=await navigator.mediaDevices.enumerateDevices();
      for(const device of devices.filter(d=>d.kind==='audiooutput'&&d.deviceId&&d.deviceId!=='default'))select.append(new Option(device.label||`Audio output ${select.options.length}`,device.deviceId));
      if(prefs.output&&[...select.options].some(o=>o.value===prefs.output))select.value=prefs.output;
      else if(prefs.output)message('Your saved output is unavailable. Choose a device or use system default.');
      else message(navigator.mediaDevices.selectAudioOutput?'Choose an output device, or use the system default.':'Showing permitted audio outputs. Use system settings if your device is not listed.');
      $('choose-output').textContent=navigator.mediaDevices.selectAudioOutput?'Choose output…':'Refresh devices';
    }catch{message('Audio outputs could not be listed. System default is available.');}
  }
  async function setOutput(id){
    if(!audio.setSinkId){prefs.output='';save();return;}
    await audio.setSinkId(id);prefs.output=id;save();$('audio-output').value=id;message('Audio output selected. Use Test sound to check it.');
  }
  $('settings-open').onclick=()=>{$('settings-dialog').showModal();void outputs();};
  let playerName=window.URSKETCH_SAVED_DATA?.name||UrSketchStore.ship||'';
  $('settings-player-name').value=playerName;
  async function changeName(name){const saveButton=$('save-player-name'),resetButton=$('reset-player-name');saveButton.disabled=resetButton.disabled=true;$('name-settings-status').textContent='Saving name…';try{await onNameChange(name.trim());playerName=name.trim();$('settings-player-name').value=playerName;$('name-settings-status').textContent='Name saved on your ship.';}catch(error){$('name-settings-status').textContent=error.message||'Could not save your name.';}finally{saveButton.disabled=resetButton.disabled=false;}}
  $('save-player-name').onclick=()=>void changeName($('settings-player-name').value);$('reset-player-name').onclick=()=>void changeName(UrSketchStore.ship||window.URSKETCH_SHIP);
  if(!onSocialOpen){$('my-sketches-refresh').textContent='View saved drawings';$('my-sketches-refresh').onclick=()=>location.assign('/apps/ursketch/play?settings=drawings');}
  const dialog=$('settings-dialog');
  async function flushOnClose(){
    for(const [id,name] of [['sound','volume'],['events','eventsVolume'],['fireworks','fireworksVolume'],['social','socialVolume'],['theme','themeVolume']]){const field=$(id+'-volume-custom'),value=Number(field.value);if(field.value!==''&&Number.isFinite(value)&&value>=0&&value<=100)prefs[name]=value;}
    save();
    const draft=$('settings-player-name').value.trim();
    if(draft&&draft!==playerName)await changeName(draft);
    // Changes already update ship-backed preferences; closing also forces a flush.
    try{await UrSketchStore.flush();}catch{notify?.('Settings will retry saving to your ship.');}
  }
  dialog.addEventListener('close',()=>{themeEditor?.close();void flushOnClose();});
  const savedMessage='All settings saved on your Urbit. Settings synced across browsers automatically.';
  function saveStatus(text){$('settings-save-status').textContent=text==='Saved on your ship.'?savedMessage:text;}
  window.addEventListener('ursketch:save-status',e=>saveStatus(e.detail));
  saveStatus(UrSketchStore.status);
  window.addEventListener('ursketch:ship-sync',e=>{prefs=readPrefs();apply();if(document.activeElement!==$('settings-player-name'))$('settings-player-name').value=e.detail.name||playerName;});
  UrSketchFeedback.setup();
  const tabs=[...document.querySelectorAll('.settings-tabs [role=tab]')];
  function selectTab(tab){if(tab.id==='tab-feedback')UrSketchFeedback.render();if(tab.id==='tab-drawings')onSocialOpen?.();for(const button of tabs){const active=button===tab;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;$(button.getAttribute('aria-controls')).hidden=!active;}}
  for(const tab of tabs){tab.onclick=()=>{if(!tab.hidden)selectTab(tab);};tab.onkeydown=e=>{const visible=tabs.filter(t=>!t.hidden),i=visible.indexOf(tab);let index;if(e.key==='ArrowRight')index=(i+1)%visible.length;else if(e.key==='ArrowLeft')index=(i+visible.length-1)%visible.length;else if(e.key==='Home')index=0;else if(e.key==='End')index=visible.length-1;else return;e.preventDefault();selectTab(visible[index]);visible[index].focus();};}
  $('reset-turn-tools').onchange=e=>{prefs.resetTurnTools=e.target.checked;save();};
  for(const [id,name] of [['events','eventsVolume'],['fireworks','fireworksVolume'],['social','socialVolume'],['theme','themeVolume']])$(id+'-volume').oninput=e=>{prefs[name]=Number(e.target.value);save();};
  for(const [id,name] of [['sound','volume'],['events','eventsVolume'],['fireworks','fireworksVolume'],['social','socialVolume'],['theme','themeVolume']]){
    $(id+'-volume-custom').addEventListener('change',event=>{const value=Number(event.target.value);if(event.target.value===''||!Number.isFinite(value)||value<0||value>100){apply();return;}prefs[name]=value;save();});
  }
  $('remember-tools').onchange=e=>{prefs.rememberTools=e.target.checked;save();};
  $('default-stroke-width').oninput=e=>{prefs.defaultWidth=Number(e.target.value);save();onStrokeWidth(prefs.defaultWidth);};
  $('reset-stroke-width').onclick=()=>{prefs.defaultWidth=3;save();onStrokeWidth(3);};
  $('reset-drawing-tools').onclick=()=>{prefs.toolsRevision=Date.now();prefs.defaultWidth=3;prefs.toolArrangement='default';save();onResetDrawing();$('drawing-settings-status').textContent='Drawing tools reset: black pen, stroke width 3, default arrangement.';};
  for(const button of document.querySelectorAll('[data-arrangement]'))button.onclick=()=>{if(button.dataset.arrangement==='custom')return;prefs.toolArrangement=button.dataset.arrangement;save();};
  $('settings-close').onclick=()=>$('settings-dialog').close();
  $('mobile-layout').onchange=e=>{prefs.layout=e.target.value;save();};
  $('theme-select').onchange=e=>{if(e.target.value.startsWith('custom/')){prefs.theme='custom';prefs.customThemeId=e.target.value.slice(7);}else{prefs.theme=e.target.value;prefs.customThemeId='';}save();};
  $('sound-volume').oninput=e=>{prefs.volume=Number(e.target.value);save();};
  for(const [id,name] of [['notify-friend-start','notifyFriendStart'],['notify-friend-dm','notifyFriendDm'],['winter-snow','winterSnow'],['sound-muted','muted'],['reduce-motion','disableFireworks'],['large-chat','largeChat'],['skip-connect','skipConnect'],['skip-intro','skipIntro'],['show-lounge-feed','showLoungeFeed'],['show-previous-drawings','showPreviousDrawings']])$(id).onchange=e=>{prefs[name]=e.target.checked;save();};
  $('audio-output').onchange=e=>{const id=e.target.value;setOutput(id).catch(()=>{$('audio-output').value=prefs.output;message('Could not switch to that output. Choose another device or system default.');});};
  $('choose-output').onclick=async()=>{
    try{
      if(navigator.mediaDevices?.selectAudioOutput){const device=await navigator.mediaDevices.selectAudioOutput(prefs.output?{deviceId:prefs.output}:{});await setOutput(device.deviceId);await outputs();}
      else await outputs();
    }catch(e){message(e.name==='NotAllowedError'?'Output selection was cancelled or not permitted. System default is available.':'The device could not be selected. Try again or use system default.');}
  };
  function tone(){
    if(toneUrl)return toneUrl;
    const rate=22050,count=Math.floor(rate*.24),buffer=new ArrayBuffer(44+count*2),v=new DataView(buffer);
    const text=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};
    text(0,'RIFF');v.setUint32(4,36+count*2,true);text(8,'WAVE');text(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,count*2,true);
    for(let i=0;i<count;i++){const envelope=Math.min(1,i/200,(count-i)/800);v.setInt16(44+i*2,Math.sin(i/rate*Math.PI*2*523.25)*envelope*9000,true);}
    toneUrl=URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));return toneUrl;
  }
  async function play(url){
    if(audio.setSinkId&&audio.sinkId!==prefs.output){try{await audio.setSinkId(prefs.output);}catch{await audio.setSinkId('');message('Saved output unavailable; using system default.');}}
    audio.src=url;await audio.play();
  }
  $('test-sound').onclick=()=>{if(prefs.muted||prefs.volume===0){message('Unmute and raise the volume to hear the test sound.');return;}play(tone()).catch(()=>message('Sound could not play. Check your browser audio permissions.'));};
  $('settings-reset').onclick=()=>{themeEditor?.close();prefs={...defaults,toolsRevision:Date.now()};save();onResetDrawing();void setOutput('').catch(()=>{});void outputs();};
  navigator.mediaDevices?.addEventListener?.('devicechange',()=>{if($('settings-dialog').open)void outputs();});

  const themeEditor=window.UrSketchThemes?.mount({current:()=>prefs.theme==='custom'?prefs.customThemeId:'',commit:id=>{prefs.theme='custom';prefs.customThemeId=id;save();},removed:id=>{if(prefs.customThemeId===id){prefs.theme='classic';prefs.customThemeId='';}save();}});
  apply();
  return {play,setToolArrangement(value){if(!['default','top','bottom','custom'].includes(value)||prefs.toolArrangement===value)return;prefs.toolArrangement=value;save();},refresh(){prefs=readPrefs();apply();},get values(){return {...prefs};},get audio(){return audio;}};
}
