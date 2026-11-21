/* Isolated log expiry, join baseline and scroll checks; no real ship requests. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const app=fs.readFileSync(path.resolve(__dirname,'../web/app.js'),'utf8');
(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install();
 await page.setContent('<style>.log{height:100px;overflow:auto}.message{height:20px}.classic-scroll-shell{display:flex}.classic-scrollbar{width:20px}.scroll-track{height:60px}</style><div id="game"><div id="players"></div><div id="messages" class="log"></div><div id="chat-messages" class="log"></div></div><div id="browser-guide"></div><div id="room-list"></div>');
 await page.addScriptTag({content:`
 const $=id=>document.getElementById(id);let state={},roomTimeline=[],serverMessages=[];const messageSignatures=new Map();
 const element=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e;};
 ${app.slice(app.indexOf('function inRoomChat('),app.indexOf('const roomDrafts='))}
 ${app.slice(app.indexOf('function renderMessages('),app.indexOf('function updateDial()'))}
 ${app.slice(app.indexOf('function installClassicScrollbars()'),app.indexOf('function syncThemeLayout()'))}
 installClassicScrollbars();
 `});
 // Every initial snapshot is baselined, including old servers and proxy caches.
 await page.evaluate(()=>{appendRoomMessages([{who:'A',kind:'chat',text:'before join'}],{initial:true,scoped:false});renderRoomMessages();});
 assert.equal(await page.locator('#chat-messages').innerText(),'');
 await page.evaluate(()=>{appendRoomMessages([{who:'A',kind:'chat',text:'before join'},{who:'A',kind:'chat',text:'after join'}],{scoped:false});renderRoomMessages();});
 assert.equal(await page.locator('#chat-messages').innerText(),'A:after join');
 await page.evaluate(()=>{roomTimeline=[];serverMessages=[];appendRoomMessages([{id:90,at:Date.now(),who:'A',kind:'chat',text:'cached history'}],{initial:true,scoped:true});renderRoomMessages();});assert.equal(await page.locator('#chat-messages').innerText(),'');
 await page.evaluate(()=>{
  roomTimeline=[];serverMessages=[];window.at=Date.now();
  appendRoomMessages([],{initial:true,scoped:true});
  appendRoomMessages([{id:1,at,who:'A',kind:'guess',text:'game stays'},{id:2,at,who:'A',kind:'chat',text:'expires'},{id:3,at,who:'A',kind:'guess',text:'game stays'}],{scoped:true});
  roomTimeline.push({who:'',kind:'chat-close',text:'local reminder',at});renderRoomMessages();
 });
 assert.equal(await page.locator('#messages .message').count(),2);
 await page.clock.fastForward(3599000);assert.equal(await page.locator('#chat-messages .message').count(),2);
 await page.clock.fastForward(1500);assert.equal(await page.locator('#chat-messages .message').count(),0);assert.equal(await page.locator('#messages .message').count(),2);
 await page.evaluate(()=>{const fresh=appendRoomMessages([{id:1,at,who:'A',kind:'guess',text:'game stays'},{id:3,at,who:'A',kind:'guess',text:'game stays'}]);if(fresh.length)throw Error('Existing IDs replayed after expiry');renderRoomMessages();});
 assert.equal(await page.locator('#messages .message').count(),2);
 // Each log has its own activity clock; incoming renders preserve scroll.
 await page.evaluate(()=>{window.rows=Array.from({length:150},(_,i)=>({who:'A',kind:'guess',text:'Line '+i}));for(const id of ['messages','chat-messages']){renderMessages(id,rows);const e=$(id);e.scrollTop=100;e.dispatchEvent(new WheelEvent('wheel',{deltaY:-30}));}});
 await page.clock.fastForward(9000);
 await page.evaluate(()=>{for(const id of ['messages','chat-messages'])renderMessages(id,[...rows,{who:'A',kind:'guess',text:'new'}]);$('chat-messages').dispatchEvent(new WheelEvent('wheel',{deltaY:-20}));});
 for(const id of ['messages','chat-messages'])assert.equal(await page.locator('#'+id).evaluate(e=>e.scrollTop),100);
 await page.clock.fastForward(1500);assert(await page.locator('#messages').evaluate(e=>e.scrollHeight-e.scrollTop-e.clientHeight<2));assert.equal(await page.locator('#chat-messages').evaluate(e=>e.scrollTop),100);
 await page.evaluate(()=>{const e=$('chat-messages');e.closest('.classic-scroll-shell').querySelector('.classic-scrollbar').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));});
 await page.clock.fastForward(20000);assert.equal(await page.locator('#chat-messages').evaluate(e=>e.scrollTop),100);
 await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointerup')));await page.clock.fastForward(9000);assert.equal(await page.locator('#chat-messages').evaluate(e=>e.scrollTop),100);
 await page.clock.fastForward(1500);assert(await page.locator('#chat-messages').evaluate(e=>e.scrollHeight-e.scrollTop-e.clientHeight<2));
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: join baselines, stable message IDs, one-hour idle chat expiry, independent Game/Chat nudges, preserved reading position and scrollbar drag hold');
})().catch(e=>{console.error(e);process.exit(1);});
