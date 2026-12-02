/* Delayed guess acknowledgements and ship-backed drawing-history visibility. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,'web',name),'utf8');
(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const html=read('index.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace('/* URSKETCH_CSS */',read('style.css')+read('settings-layout.css')+read('chrome.css'));
 await page.route('**/*',r=>r.fulfill({status:404,body:''}));await page.setContent(html);
 await page.addScriptTag({content:`
 const $=id=>document.getElementById(id),SELF='~zod',cache=new Map();
 const UrSketchStore={ship:SELF,getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v),flush:async()=>{},status:'Saved on your ship.',rename:async()=>{}};
 const UrSketchFeedback={setup(){},render(){}};
 ${read('settings.js')}
 const settings=createSettings({notify:()=>{}});
 `});
 await page.locator('#settings-open').click();
 const tabNames=await page.locator('.settings-tabs [role=tab]').evaluateAll(es=>es.filter(e=>!e.hidden).map(e=>e.textContent));assert.deepEqual(tabNames.slice(0,4),['General','Drawing Tools','Drawings','Sound']);
 await page.locator('#tab-social').click();assert(await page.locator('#show-lounge-feed').isVisible());assert(await page.locator('#show-previous-drawings').isHidden());
 assert(!(await page.locator('#notify-friend-start').isChecked()));assert(!(await page.locator('#notify-friend-dm').isChecked()));
 await page.locator('#notify-friend-start').check();await page.locator('#notify-friend-dm').check();await page.evaluate(()=>settings.refresh());
 assert(await page.locator('#notify-friend-start').isChecked());assert(await page.locator('#notify-friend-dm').isChecked());
 const notificationFields=await page.locator('#settings-social fieldset').evaluateAll(es=>es.map(e=>e.querySelector('legend').textContent));assert.deepEqual(notificationFields,['Friends and DMs notifications','Server browser']);
 await page.locator('#tab-drawings').click();
 assert(await page.locator('#show-previous-drawings').isChecked());assert(await page.locator('#previous-drawings-library').isVisible());
 await page.locator('#show-previous-drawings').uncheck();assert(!await page.locator('#previous-drawings-library').isVisible());
 assert.equal(await page.evaluate(()=>JSON.parse(cache.get('ursketch.settings.v1')).showPreviousDrawings),false);
 await page.evaluate(()=>settings.refresh());assert(!await page.locator('#show-previous-drawings').isChecked());
 await page.locator('#show-previous-drawings').check();assert(await page.locator('#previous-drawings-library').isVisible());await page.locator('#settings-close').click();
 const app=read('app.js'),controls=app.slice(app.indexOf('function roomInputControls(){'),app.indexOf('function selectChat(')),submit=app.slice(app.indexOf("$('guess-form').onsubmit="),app.indexOf("$('host-form').onsubmit="));
 await page.addScriptTag({content:`
 let solo=null;let state={token:7,phase:'drawing',teamsEnabled:true,players:[{ship:SELF,solved:false}]},selectedChat='game',connectionReady=true,roomRecovering=false,artist=false;
 const isArtist=()=>artist,roomDrafts={game:'',chat:''},pending=[],failures=[];
 const api={poke:(action,data)=>new Promise((resolve,reject)=>pending.push({action,data,resolve,reject}))};
 async function run(fn){try{await fn();}catch(e){failures.push(e.message);}}
 ${controls}
 ${submit}
 $('game').hidden=false;document.body.classList.add('playing');$('lobby').hidden=true;$('connect-page').hidden=true;roomInputControls();
 `});
 await page.locator('#guess').fill('coral reef');await page.locator('#guess-form').dispatchEvent('submit');assert.equal(await page.locator('#guess').inputValue(),'');
 await page.locator('#guess').fill('unfinished draft');
 await page.evaluate(()=>{state.players[0].solved=true;roomInputControls();pending[0].resolve();});
 assert(await page.locator('#guess').isEnabled());assert(await page.locator('#guess-form button').isDisabled());assert.equal(await page.locator('#guess').inputValue(),'unfinished draft');
 await page.locator('#guess').focus();await page.keyboard.press('ControlOrMeta+A');await page.keyboard.press('Backspace');assert.equal(await page.locator('#guess').inputValue(),'');
 await page.locator('#guess').fill('cannot send this');await page.locator('#guess-form').dispatchEvent('submit');assert.equal(await page.evaluate(()=>pending.length),1);assert.equal(await page.locator('#guess').inputValue(),'cannot send this');
 await page.evaluate(()=>{selectedChat='chat';roomInputControls();});await page.locator('#guess-form').dispatchEvent('submit');assert.deepEqual(await page.evaluate(()=>pending[1].action),'chat');
 await page.evaluate(()=>{pending[1].resolve();selectedChat='game';state.phase='reveal';roomInputControls();});assert(await page.locator('#guess').isEnabled());assert(await page.locator('#guess-form button').isDisabled());
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: solved-player drafts remain editable, sending stays locked, chat remains available, and previous-drawing visibility persists in ship-backed settings');
})().catch(e=>{console.error(e);process.exit(1);});
