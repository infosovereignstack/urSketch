/* Isolated settings/admin UI; no ship actions or messages are sent. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const dialog=['settings-dialog','admin-reset-confirm'].map(id=>read('web/index.html').match(new RegExp('<dialog id="'+id+'"[\\s\\S]*?<\\/dialog>'))[0]).join('');
 await page.setContent('<style>'+read('web/settings-layout.css')+'</style><button id="settings-open">Settings</button>'+dialog);
 await page.evaluate(()=>{
  window.URSKETCH_SHIP='~sarhut';window.UrSketchStore={ship:'~sarhut',status:'Saved on your ship.',getItem:()=>null,setItem:()=>{},removeItem:()=>{},flush:async()=>{}};window.openGroupsDm=async()=>{};
  window.actions=[];window.current={gameAdmin:true,phase:'drawing',rounds:16,turn:2,players:[{ship:'~sarhut',name:'Host'},{ship:'~nec',name:'Guest'},{ship:'~lormun-timfer-tildex-tagtyv--midnyx-racrys-macmyn-wanzod',name:'Comet'}],admin:{seconds:120,enabled:['default'],custom:[],access:[{ship:'~sarhut',name:'Host',protected:true,revoked:false},{ship:'~nec',name:'Guest',protected:false,revoked:false}]}};
 });
 for(const script of ['feedback','settings','admin'])await page.addScriptTag({content:read('web/'+script+'.js')});
 await page.evaluate(()=>{window.settings=createSettings({});window.admin=createRoomAdmin({getState:()=>current,perform:async(action,data)=>actions.push({action,data})});admin.render(current);});
 await page.locator('#settings-open').click();
 const tabs=await page.locator('.settings-tabs [role=tab]').allTextContents();assert.deepEqual(tabs.slice(-2),['Feedback','Admin Panel']);
 await page.locator('#tab-admin').click();assert(await page.locator('#settings-admin').isVisible());
 assert.equal(await page.locator('#settings-dialog .settings-panels #settings-admin').count(),1);
 assert.equal(await page.locator('#admin-open,#admin-dialog,#admin-difficulty,#admin-players').count(),0);
 for(const id of ['easy','hard','milady','urbit'])assert(await page.locator(`#admin-word-lists input[value=${id}]`).isDisabled());
 assert(await page.locator('#admin-word-lists input[value=default]').isChecked());
 await page.locator('#admin-length').selectOption('150');await page.locator('#admin-form button[type=submit]').click();
 await page.waitForFunction(()=>actions.length===1);assert.deepEqual(await page.evaluate(()=>actions[0]),{action:'admin',data:{seconds:150,enabled:['default']}});
 await page.locator('#admin-grant-player').selectOption('~nec');assert.equal(await page.locator('#admin-ship').inputValue(),'~nec');
 await page.locator('#admin-grant').click();await page.waitForFunction(()=>actions.length===2);assert.deepEqual(await page.evaluate(()=>actions[1]),{action:'admin-access',data:{player:'~nec',revoked:false}});
 const comet='~lormun-timfer-tildex-tagtyv--midnyx-racrys-macmyn-wanzod';await page.locator('#admin-ship').fill(comet);await page.locator('#admin-grant').click();await page.waitForFunction(()=>actions.length===3);assert.equal(await page.evaluate(()=>actions[2].data.player),comet);
 await page.locator('#admin-ship').fill('~bud');await page.locator('#admin-grant').click();await page.waitForFunction(()=>actions.length===4);assert.equal(await page.evaluate(()=>actions[3].data.player),'~bud');
 assert(await page.getByRole('button',{name:'Game admin (permanent)'}).isDisabled());
 await page.getByRole('button',{name:'Revoke room admin',exact:true}).click();await page.waitForFunction(()=>actions.length===5);assert.equal(await page.evaluate(()=>actions[4].data.revoked),true);
 await page.locator('#admin-round-count').fill('24');await page.locator('#admin-extend-rounds').click();await page.waitForFunction(()=>actions.length===6);assert.deepEqual(await page.evaluate(()=>actions[5]),{action:'round-count',data:{rounds:24,reset:false}});
 await page.locator('#admin-reset-rounds').click();await page.waitForFunction(()=>actions.length===7);assert.deepEqual(await page.evaluate(()=>actions[6]),{action:'round-count',data:{rounds:10,reset:true}});
 await page.locator('#admin-end-game').click();assert(await page.locator('#admin-reset-confirm').isVisible());await page.locator('#admin-reset-no').click();assert.equal(await page.evaluate(()=>actions.length),7);await page.locator('#admin-end-game').click();await page.locator('#admin-reset-yes').click();await page.waitForFunction(()=>actions.length===8);assert.equal(await page.evaluate(()=>actions[7].action),'end-game');
 for(const size of [{width:1366,height:768},{width:800,height:600},{width:390,height:844}]){await page.setViewportSize(size);assert(await page.locator('.settings-panels').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Admin panel fits viewport');}
 await page.evaluate(()=>{current={...current,gameAdmin:false};admin.render(current);});assert(await page.locator('#admin-access-section').isHidden());assert(await page.locator('#admin-form').isVisible());
 await page.evaluate(()=>{current=null;admin.render(null);});assert(await page.locator('#admin-controls').isHidden());assert(await page.locator('#tab-admin').isHidden());
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: integrated Admin Panel, disabled banks, no difficulty/shield, timer/list payloads, player/manual/comet grants, protected admins, revocations, permission visibility and responsive layout');
})().catch(e=>{console.error(e);process.exit(1);});
