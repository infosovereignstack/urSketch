/* Real Web Audio teardown and stale async-cue checks, with isolated WAV cues. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
function wav(){const n=800,b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(i*.2)*3000),44+i*2);return b;}
(async()=>{
 const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),page=await browser.newPage(process.argv.includes('--ios')?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'}:{}),errors=[];page.on('pageerror',e=>errors.push(e.message));let hold=false,release=null;
 await page.route('https://audio-test.invalid/**',async route=>{if(hold&&route.request().url().endsWith('NewRound.mp3'))await new Promise(r=>release=r);await route.fulfill({contentType:'audio/wav',body:wav()});});
 await page.setContent('<button id="enable">Enable</button><button id="leave">Leave</button><button id="browse">Browse rooms</button>');
 await page.evaluate(()=>{
  window.contexts=[];window.destinations=[];window.media=[];window.started=[];
  const Native=window.AudioContext,AudioNative=window.Audio,create=Native.prototype.createMediaStreamDestination,start=AudioBufferSourceNode.prototype.start;
  Object.defineProperty(Native.prototype,'setSinkId',{configurable:true,value:undefined});HTMLMediaElement.prototype.setSinkId=async()=>{};
  Native.prototype.createMediaStreamDestination=function(){const n=create.call(this);destinations.push(n);return n;};
  window.AudioContext=class extends Native{constructor(){super();contexts.push(this);}};
  window.Audio=function(){const a=new AudioNative();media.push(a);return a;};window.Audio.prototype=AudioNative.prototype;
  AudioBufferSourceNode.prototype.start=function(...a){started.push({cue:this.urSketchCue,context:this.context});return start.apply(this,a);};
 });
 await page.addScriptTag({content:fs.readFileSync(path.resolve(__dirname,'../web/audio.js'),'utf8')});
 await page.evaluate(()=>{window.urls=Object.fromEntries(['Fireworks','TickingNoise','NewRound','JoinRoom'].map(x=>[x,'https://audio-test.invalid/'+x+'.mp3']));window.engine=createGameAudio({urls,getPrefs:()=>({volume:70,muted:false,output:''})});document.getElementById('leave').onclick=()=>engine.park();});
 await page.locator('#enable').click();await page.waitForFunction(()=>engine.ready!==null);await page.evaluate(()=>engine.ready);
 if(process.argv.includes('--ios')){
  await page.evaluate(()=>{window.old=engine.context;engine.fireworks({key:'ios-silent-half',elapsed:21,remaining:19000});});
  await page.waitForFunction(()=>old.state==='closed'&&engine.context===null);
  assert(await page.evaluate(()=>media.every(a=>a.paused&&a.srcObject===null)&&destinations.every(d=>d.stream.getTracks().every(t=>t.readyState==='ended'))));
  const count=await page.evaluate(()=>contexts.length);await page.locator('#browse').click();await page.waitForTimeout(60);assert.equal(await page.evaluate(()=>contexts.length),count,'An unrelated tap cannot reopen silent finale output');
  await page.evaluate(()=>engine.play('NewRound'));await page.waitForFunction(()=>started.some(s=>s.cue==='NewRound'));
  assert(await page.evaluate(()=>engine.context.state==='running'&&contexts.length>1));await page.evaluate(()=>engine.park());assert.deepEqual(errors,[]);await browser.close();console.log('PASS: iPhone silent finale closes context and output tracks; taps stay silent; next game recreates output from cached buffers');return;
 }
 await page.evaluate(()=>{engine.countdown(20000,'test');engine.fireworks({key:'finale',elapsed:0,remaining:40000});window.old=engine.context;});
 await page.locator('#leave').click();await page.waitForFunction(()=>old.state==='closed');assert(await page.evaluate(()=>engine.context===null&&media.every(a=>a.paused&&a.srcObject===null)&&destinations.every(d=>d.stream.getTracks().every(t=>t.readyState==='ended'))));
 const contexts=await page.evaluate(()=>contexts.length),started=await page.evaluate(()=>started.length);await page.locator('#browse').click();await page.locator('#browse').click();await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>contexts.length),contexts);assert.equal(await page.evaluate(()=>started.length),started);
 hold=true;await page.evaluate(()=>{window.second=createGameAudio({urls,getPrefs:()=>({volume:70,muted:false,output:''})});second.activate();});await page.waitForFunction(()=>second.ready!==null);while(!release)await new Promise(r=>setTimeout(r,10));
 await page.evaluate(()=>{window.pendingPlay=second.play('NewRound');second.park();});hold=false;release();await page.evaluate(()=>pendingPlay);await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>started.filter(x=>x.cue==='NewRound').length),0);
 await page.evaluate(()=>second.activate());await page.waitForFunction(()=>second.ready!==null);await page.evaluate(()=>second.ready);await page.evaluate(()=>second.play('JoinRoom'));assert.equal(await page.evaluate(()=>started.filter(x=>x.cue==='JoinRoom').length),1);await page.evaluate(()=>second.park());
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: leave during fireworks/ticking closes context and stream tracks, lobby clicks cannot revive audio, stale queued cues are cancelled, and next room starts cleanly');
})().catch(e=>{console.error(e);process.exit(1);});
