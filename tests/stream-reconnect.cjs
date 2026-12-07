/* EventSource reconnection semantics with no ship traffic. */
const fs=require('fs'),assert=require('assert/strict');const{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const app=fs.readFileSync('web/app.js','utf8');
(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<div></div>'}));await p.goto('http://localhost:18889/test');await p.addScriptTag({content:`
const SELF='~zod';let recoveryTarget='',recoverySub=null,savedRoom=null,state={},globalChatSub=null,connectionReady=false,connectPage=false;const knownHosts=new Map();
window.calls=[];function connection(s,ready){connectionReady=ready;}function restartRoomUpdates(){calls.push('room-rewatch');}function connectLoungeAfterRooms(){calls.push('lounge');}function watchHost(){}const social={reconnect(){calls.push('social');}},sketchbook={reconnect(){}},solo={reconnect(){}},phone={reconnect(){}},voicemail={reconnect(){}};
window.EventSource=class {static CLOSED=2;constructor(url){this.url=url;this.readyState=1;}close(){this.readyState=2;}};
${app.slice(app.indexOf('class Eyre {'),app.indexOf('// A restored lobby'))}
window.api=new Eyre();api.send=async()=>1;api.subscribe=async()=>99;api.unsubscribe=async()=>{};
`});await p.evaluate(async()=>{await api.open();api.events.readyState=1;api.events.onopen();});assert.deepEqual(await p.evaluate(()=>calls),[]);
await p.evaluate(()=>{api.events.readyState=0;api.events.onerror();api.events.readyState=1;api.events.onopen();});assert.deepEqual(await p.evaluate(()=>calls),[],'Resuming the same event stream must not recreate room watches');assert(await p.evaluate(()=>connectionReady));
await p.evaluate(async()=>{api.events.close();await api.ensure();api.events.readyState=1;api.events.onopen();});assert.equal(await p.evaluate(()=>calls.filter(c=>c==='room-rewatch').length),1,'Replacing a closed channel still restores room subscriptions');
await b.close();console.log('PASS: same-stream reconnect preserves watches; replacement channel restores subscriptions once');})().catch(e=>{console.error(e);process.exit(1);});
