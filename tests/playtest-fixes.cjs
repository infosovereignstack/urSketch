/* Isolated UI regressions: no live messages, guesses or preference writes. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,'web',name),'utf8');
(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const html=read('index.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace('/* URSKETCH_CSS */',read('style.css')+read('settings-layout.css')+read('chrome.css'));
 await page.setContent(html);
 await page.addScriptTag({content:`
 window.URSKETCH_SHIP='~zod';const $=id=>document.getElementById(id);
 const cache=new Map();let flushes=0,renamed='';
 const UrSketchStore={ship:'~zod',getItem:key=>cache.get(key),setItem:(key,v)=>cache.set(key,v),flush:async()=>{flushes++;},status:'Saved on your ship.',rename:async n=>{renamed=n;}};
 const UrSketchFeedback={setup(){},render(){}};
 ${read('settings.js')}
 const settings=createSettings({notify:()=>{}});
 `});
 await page.locator('#settings-open').click();await page.locator('#tab-sound').click();
 assert.equal(await page.locator('#settings-save').count(),0);
 assert.match(await page.locator('label:has(#sound-muted)').innerText(),/Mute all sounds/);
 const footer=await page.locator('.settings-footer').evaluate(e=>({button:e.querySelector('#settings-reset').getBoundingClientRect().x,status:e.querySelector('#settings-save-status').getBoundingClientRect().right}));assert(footer.status<footer.button);
 assert.equal(await page.locator('#settings-save-status').innerText(),'All settings saved on your Urbit. Settings synced across browsers automatically.');

 for(const id of ['sound','events','fireworks','social','theme']){
  assert.equal(await page.locator('#'+id+'-volume').getAttribute('step'),'10');
  const boxes=await page.locator('#'+id+'-volume-custom').boundingBox(),slider=await page.locator('#'+id+'-volume').boundingBox();assert(boxes.x>slider.x+slider.width);

  await page.locator('#'+id+'-volume-custom').fill('37');await page.locator('#'+id+'-volume-custom').dispatchEvent('change');
  assert.equal(await page.locator('#'+id+'-volume-custom').inputValue(),'37');
 }
 for(const [width,height] of [[1280,720],[390,844],[320,568]]){
  await page.setViewportSize({width,height});
  const geometry=await page.locator('#settings-dialog').evaluate(e=>{const dialog=e.getBoundingClientRect(),button=e.querySelector('#settings-reset').getBoundingClientRect(),note=e.querySelector('.settings-note:has(#settings-save-status)').getBoundingClientRect();return {right:button.right<=dialog.right,left:note.right<button.left,inside:button.bottom<=dialog.bottom};});assert(geometry.right&&geometry.left&&geometry.inside,'Saved status and Restore defaults fit beside each other');
 }
 await page.setViewportSize({width:1280,height:720});
 assert.equal(await page.locator('#volume-ticks option').count(),11);
 assert.equal(await page.evaluate(()=>settings.values.eventsVolume),37);
 await page.locator('#tab-general').click();await page.locator('#settings-player-name').fill('New Name');await page.locator('#settings-close').click();
 await page.waitForFunction(()=>flushes>0&&renamed==='New Name');
 assert.equal(await page.evaluate(()=>JSON.parse(cache.get('ursketch.settings.v1')).themeVolume),37);
 await page.locator('#settings-open').click();await page.keyboard.press('Escape');await page.waitForFunction(()=>flushes>=2);
 // Submissions are concurrent; old acknowledgements cannot erase newer drafts.
 const app=read('app.js'),handler=app.slice(app.indexOf("$('guess-form').onsubmit="),app.indexOf("$('host-form').onsubmit="));
 await page.addScriptTag({content:`
 let state={token:7,teamsEnabled:true},selectedChat='game';const roomDrafts={game:'',chat:''},pending=[],failures=[];
 const api={poke:(action,data)=>new Promise((resolve,reject)=>pending.push({action,data,resolve,reject}))};
 async function run(fn){try{await fn();}catch(e){failures.push(e.message);}}
 ${handler}
 $('guess').disabled=false;$('game').hidden=false;document.body.classList.add('playing');$('lobby').hidden=true;$('connect-page').hidden=true;
 `});
 for(const guess of ['first','second']){
  await page.locator('#guess').fill(guess);await page.locator('#guess-form').dispatchEvent('submit');assert.equal(await page.locator('#guess').inputValue(),'');
 }
 assert.deepEqual(await page.evaluate(()=>pending.map(p=>p.data.text)),['first','second']);
 await page.locator('#guess').fill('third draft');await page.evaluate(()=>pending[0].resolve());assert.equal(await page.locator('#guess').inputValue(),'third draft');
 await page.evaluate(()=>pending[1].reject(new Error('slow host')));await page.waitForFunction(()=>failures.length===1);assert.equal(await page.locator('#guess').inputValue(),'third draft');
 // Native-provided permissions expose admin controls even when the viewer is not owner.
 await page.addScriptTag({content:`
 ${read('admin.js')}
 const adminRequests=[];
 state={owner:'~nec',phase:'waiting',gameAdmin:true,players:[{ship:'~zod',name:'Tester'}],admin:{seconds:120,difficulty:'easy',enabled:['easy'],individual:[],custom:[],access:[{ship:'~macrep-racdec',name:'Room Admin',revoked:false,protected:false},{ship:'~sarhut',name:'Game Admin',revoked:false,protected:true}]}};
 const admin=createRoomAdmin({getState:()=>state,perform:async(action,data)=>adminRequests.push({action,data}),notify:()=>{}});admin.render(state);
 `});
 assert.equal(await page.locator('#admin-open').evaluate(e=>e.hidden),false);
 await page.locator('#admin-open').evaluate(e=>e.click());
 assert.equal(await page.locator('#admin-title').innerText(),'Game admin');
 assert.equal(await page.getByRole('button',{name:'Game admin (permanent)',exact:true}).isDisabled(),true);
 await page.getByRole('button',{name:'Revoke room admin',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>adminRequests[0]),{action:'admin-access',data:{player:'~macrep-racdec',revoked:true}});
 await page.locator('#admin-word-lists input[value=hard]').check();assert.equal(await page.locator('#admin-difficulty').inputValue(),'default');
 await page.locator('#admin-close').click();
 await page.evaluate(()=>{state.gameAdmin=false;state.admin=null;admin.render(state);});assert.equal(await page.locator('#admin-open').evaluate(e=>e.hidden),true);
 // Preserve a reader's position through DOM updates and nudge after ten idle seconds.
 await page.clock.install();
 const log=app.slice(app.indexOf('function renderMessages('),app.indexOf('function updateDial()'));
 await page.addScriptTag({content:`
 const messageSignatures=new Map();function element(tag,cls,text){const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e;}
 ${log}
 $('game').hidden=false;const messages=$('messages');messages.style.cssText='height:100px;max-height:100px;overflow:auto';
 window.testMessages=Array.from({length:150},(_,i)=>({who:'Reader',text:'Message '+i,kind:'guess'}));renderMessages('messages',testMessages);
 `});
 await page.evaluate(()=>{const e=$('messages');e.scrollTop=100;e.dispatchEvent(new WheelEvent('wheel',{deltaY:-50}));});
 await page.evaluate(()=>renderMessages('messages',[...testMessages,{who:'Reader',text:'New line',kind:'guess'}]));
 assert.equal(await page.locator('#messages').evaluate(e=>e.scrollTop),100);
 await page.clock.fastForward(9000);assert.equal(await page.locator('#messages').evaluate(e=>e.scrollTop),100);
 await page.locator('#messages').dispatchEvent('wheel',{deltaY:-20});await page.clock.fastForward(9000);assert.equal(await page.locator('#messages').evaluate(e=>e.scrollTop),100);
 await page.clock.fastForward(1500);assert(await page.locator('#messages').evaluate(e=>e.scrollHeight-e.scrollTop-e.clientHeight<2));
 await page.evaluate(()=>{gameLog.scrollTop=100;gameLogHeld=true;});await page.clock.fastForward(20000);assert.equal(await page.locator('#messages').evaluate(e=>e.scrollTop),100);await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointerup')));await page.clock.fastForward(9000);assert.equal(await page.locator('#messages').evaluate(e=>e.scrollTop),100);await page.clock.fastForward(1500);assert(await page.locator('#messages').evaluate(e=>e.scrollHeight-e.scrollTop-e.clientHeight<2));
 assert.deepEqual(errors,[]);await browser.close();
 console.log('PASS: stepped/custom volumes, close/Escape ship flush, name save, concurrent guesses under delayed/out-of-order/failing replies, stable log reading and ten-second nudge');
})().catch(e=>{console.error(e);process.exit(1);});
