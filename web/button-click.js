/* Short, user-triggered UI feedback; independent of round clocks and tickers. */
function createButtonClick({url,getPrefs}){
 const sound=new Audio(url);sound.preload='auto';sound.loop=false;let output='';
 function play(){
  const prefs=getPrefs();if(prefs.muted||prefs.volume<=0||(prefs.eventsVolume??100)<=0)return Promise.resolve();
  sound.volume=Math.max(0,Math.min(1,(prefs.volume??100)*(prefs.eventsVolume??100)/10000));
  const device=prefs.output||'';if(sound.setSinkId&&output!==device){output=device;void sound.setSinkId(device).catch(()=>{output='';});}
  sound.currentTime=0;const playing=sound.play();window.dispatchEvent(new CustomEvent('ursketch:button-click'));
  return new Promise(resolve=>{const done=()=>{clearTimeout(timer);sound.removeEventListener('ended',done);resolve();},timer=setTimeout(done,450);sound.addEventListener('ended',done,{once:true});playing?.catch(done);});
 }
 window.addEventListener('pagehide',()=>{sound.pause();sound.currentTime=0;});return{play};
}
