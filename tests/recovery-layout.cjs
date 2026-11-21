const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install();
 const html=read('web/index.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace('/* URSKETCH_CSS */',read('web/style.css')+read('web/browser.css')+read('web/chrome.css'));await page.setContent(html);
 await page.evaluate(()=>{document.body.className='browsing';document.getElementById('connect-page').hidden=true;document.getElementById('game').hidden=true;});await page.addScriptTag({content:read('web/recovery.js')});
 const app=read('web/app.js'),block=app.slice(app.indexOf('const recoveryKey='),app.indexOf('async function watchRecovery()')),cards=app.slice(app.indexOf('function renderRoomList()'),app.indexOf('let globalChatSub='));
 await page.addScriptTag({content:`
 const $=id=>document.getElementById(id),SELF='~zod',connectPage=false;let host=SELF,roomId='',state=null,connectionReady=true,hideFull=false,hideEmpty=false,listedRooms=[];
 const requests=[],UrSketchStore={setItem(){},removeItem(){},getItem:()=>null},api={unsubscribe:async()=>{}};
 const OFFICIAL_ROOMS=[{host:'~zod',id:'room-a',title:'English US 1'},{host:'~nec',id:'room-b',title:'Room B'}],knownHosts=new Map(OFFICIAL_ROOMS.map(r=>[r.host,{data:{rooms:[{...r,count:2,capacity:25,round:7,rounds:10}]}}]));
 const element=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e;},run=fn=>fn();
 async function browse(ship){host=ship;}async function joinRoom(id,title){requests.push({host,id,title});}async function watchRecovery(){}
 ${block}
 ${cards}
 roomRecovery.restore({host:'~zod',id:'room-a',title:'English US 1',expiresAt:Date.now()+120000});
 `});
 assert.equal(await page.locator('#room-recovery').count(),0);assert.equal(await page.locator('.recovery-room').count(),1);assert.equal(await page.locator('#rejoin-room').count(),1);
 const row=page.locator('.recovery-room');assert(!/Round|Reconnect to your previous game/.test(await row.innerText()));assert.equal(await row.locator('.recovery-host').innerText(),'~zod');
 const name=await row.locator('.room-name').boundingBox(),ship=await row.locator('.recovery-host').boundingBox(),count=await row.locator('.room-occupancy').boundingBox(),button=await row.locator('#rejoin-room').boundingBox();assert(ship.y>=name.y+name.height);assert(button.y>=count.y+count.height);const forget=await row.locator('#leave-saved-room').boundingBox();assert(forget.x+forget.width<button.x,'Forget sits to the left of Reconnect');assert(Math.abs(forget.y-button.y)<=1,'Both actions share one row');assert(button.height>=30&&forget.height>=30,'Recovery actions are 20% taller');
 assert.equal(await row.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 173)');await page.locator('#rejoin-room').click();assert.deepEqual(await page.evaluate(()=>requests),[{host:'~zod',id:'room-a',title:'English US 1'}]);
 await page.clock.fastForward(100100);assert(await page.locator('#recovery-dial').evaluate(e=>e.classList.contains('urgent')));await page.clock.fastForward(20000);assert.equal(await page.locator('.recovery-room').count(),0);
 await page.evaluate(()=>{saveRecovery({host:'~nec',id:'room-b',title:'Room B',expiresAt:Date.now()+120000});hideEmpty=true;knownHosts.get('~nec').data.rooms[0].count=0;renderRoomList();});assert.equal(await page.locator('.recovery-room').count(),1,'Reconnect stays visible despite room filters');
 for(const size of [{width:1280,height:720},{width:390,height:844}]){await page.setViewportSize(size);const r=await page.locator('.recovery-room').boundingBox();assert(r.x>=0&&r.x+r.width<=size.width);}
 await page.locator('#leave-saved-room').click();assert.equal(await page.locator('.recovery-room').count(),0);assert.deepEqual(errors,[]);await browser.close();console.log('PASS: one yellow reconnect room, host below name, actions below count, no round/banner text, countdown, expiry, filters, correct target and mobile fit');
})().catch(e=>{console.error(e);process.exit(1);});
