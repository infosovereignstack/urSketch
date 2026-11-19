/* Isolated browser checks; all Eyre traffic is mocked and no DMs are sent. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const dialog=read('web/index.html').match(/<dialog id="settings-dialog"[\s\S]*?<\/dialog>/)[0];
(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body><button id="settings-open">Settings</button>'+dialog}));
 await page.goto('http://localhost:18889/feedback-test');
 await page.evaluate(()=>{
  window.data={};window.URSKETCH_SHIP='~zod';window.UrSketchStore={ship:'~zod',status:'Saved on your ship.',getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v,removeItem:k=>delete data[k],flush:async()=>{}};
  window.dmTargets=[];window.openGroupsDm=async s=>dmTargets.push(s);window.sent=[];window.receiptMode='queued';
  window.EventSource=class{constructor(){window.eventStream=this;}close(){this.closed=true;}};
  window.fetch=async(url,options)=>{
   const actions=JSON.parse(options.body);sent.push(...actions);
   for(const a of actions)if(a.action==='poke')setTimeout(()=>{
    const json=receiptMode==='nack'?{kind:'ack',request:a.json.request,ok:false}:{kind:'word-feedback',host:a.json.host,nonce:a.json.nonce,status:receiptMode,error:'Groups unavailable for this test'};
    eventStream.onmessage({data:JSON.stringify({response:'diff',json}),lastEventId:'7'});
   },10);
   return{ok:true};
  };
 });
 await page.addScriptTag({content:read('web/feedback.js')});await page.addScriptTag({content:read('web/settings.js')});
 await page.evaluate(()=>{window.settings=createSettings({});});
 assert.equal(await page.evaluate(()=>settings.values.defaultWidth),5);
 for(const width of [6,13]){
  await page.evaluate(w=>{data['ursketch.settings.v1']=JSON.stringify({defaultWidth:w});settings.refresh();},width);
  assert.equal(await page.locator('#default-stroke-width').inputValue(),String(width));
 }
 await page.locator('#reset-stroke-width').evaluate(e=>e.click());assert.equal(await page.evaluate(()=>settings.values.defaultWidth),5);
 await page.evaluate(()=>{
  data['ursketch.feedback.words.v1']=JSON.stringify(['legacy']);UrSketchFeedback.render();
 });
 assert.equal(await page.locator('#feedback-draft').isDisabled(),true);
 await page.evaluate(()=>{
  const route={host:'~nec',room:'english-us-1',title:'English US 1'};
  UrSketchFeedback.observe({phase:'drawing',answer:'secret',players:[{ship:'~nec'}]},[],route);
 });
 assert.equal(await page.evaluate(()=>data['ursketch.feedback.records.v2']),undefined);
 await page.evaluate(()=>{
  const route={host:'~nec',room:'english-us-1',title:'English US 1'};
  UrSketchFeedback.observe({phase:'drawing',answer:'stamp',players:[{ship:'~zod'}]},[],route);
  UrSketchFeedback.observe({phase:'drawing',answer:'secret',players:[{ship:'~nec'}]},[{kind:'found-word',text:'You found the word: bicycle!'}],route);
 });
 assert.deepEqual(await page.evaluate(()=>JSON.parse(data['ursketch.feedback.records.v2']).map(r=>r.word)),['bicycle','stamp','legacy']);
 await page.locator('#settings-open').click();await page.locator('#tab-feedback').click();await page.locator('#feedback-word').selectOption('bicycle');
 await page.locator('#feedback-reason').selectOption('other');
 await page.locator('#feedback-text').evaluate(e=>{e.value='é'.repeat(501)+'\x01';e.dispatchEvent(new Event('input'));});
 assert.equal(await page.locator('#feedback-text').inputValue(), 'é'.repeat(500));
 assert.equal(await page.locator('#feedback-count').evaluate(e=>e.value),'500');
 // A host rejection can be retried without creating another report identity.
 await page.evaluate(()=>{receiptMode='nack';});await page.locator('#feedback-draft').click();
 await page.waitForFunction(()=>document.getElementById('feedback-status').textContent.includes('could not accept'));
 const first=await page.evaluate(()=>sent.find(a=>a.action==='poke').json);
 assert.equal(first.host,'~nec');assert.equal(first.room,'english-us-1');assert.equal(first.word,'bicycle');assert(first.request);
 const watch=await page.evaluate(()=>sent.find(a=>a.action==='subscribe').path);
 assert.equal(watch,`/proxy/~nec/word-feedback/${first.nonce}/~zod`);
 await page.evaluate(()=>{receiptMode='queued';});await page.locator('#feedback-draft').click();
 await page.waitForFunction(()=>document.getElementById('feedback-status').textContent.includes('queued by ~nec for ~sarhut'));
 const pokes=await page.evaluate(()=>sent.filter(a=>a.action==='poke').map(a=>a.json));assert.equal(pokes.length,2);assert.equal(pokes[0].nonce,pokes[1].nonce);
 assert(await page.evaluate(()=>sent.some(a=>a.action==='delete')&&eventStream.closed));
 await page.locator('#feedback-dm').click();assert.deepEqual(await page.evaluate(()=>dmTargets),['~sarhut']);
 assert.equal(await page.locator('a[href="mailto:support@ursketch.net"]').count(),1);
 await page.evaluate(()=>{for(let i=0;i<12;i++)UrSketchFeedback.observe({phase:'reveal',answer:'word '+i},[],{host:'~nec',room:'room-test',title:'English US 1'});});
 assert.deepEqual(await page.evaluate(()=>JSON.parse(data['ursketch.feedback.records.v2']).map(r=>r.word)),Array.from({length:10},(_,i)=>'word '+(11-i)));
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: width 5, saved custom widths, disclosed-word privacy, host routes, limited plain text, acknowledgements, retry identity, cleanup and support actions; no real network messages');
})().catch(e=>{console.error(e);process.exit(1);});
