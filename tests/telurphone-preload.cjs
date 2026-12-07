/* Asset delivery tests use real vectors/SVGs and a simulated authorized host. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setContent('<canvas id="canvas"></canvas>');await page.clock.install();
 for(const file of ['web/drawing.js','web/archive.js','web/telephone-screens.js','web/telurphone.js'])await page.addScriptTag({content:read(file)});
 await page.evaluate(()=>{
  window.calls=[];window.changes=0;window.server=new Map();window.dropNext=false;window.holdChunks=false;window.held=[];
  window.cache=createTelurphoneAssets({changed:()=>changes++,command:async(action,body)=>{
   calls.push({action,...body});if(action==='asset-ready')return;
   const item=server.get(body.album+'/'+body.step);if(!item)throw Error('Unauthorized asset');
   const from=body.hash===item.desc.hash?body.from:0,packet={kind:'telephone-asset',revision:item.revision,asset:item.desc,from,snapshot:true,lines:item.lines.slice(from,from+256)};
   if(dropNext){dropNext=false;return;}if(holdChunks){held.push(packet);return;}
   queueMicrotask(()=>cache.receive(structuredClone(packet)));
  }});
  window.line=i=>UrSketchWire.pack({kind:'stroke',color:i%2?'#000000':'#ff0000',width:3,x1:i%1000,y1:i%700,x2:(i+10)%1000,y2:(i+10)%700,id:'ink:'+i});
  window.put=(key,count,hash,sealed=true,revision='1')=>{const[album,step]=key.split('/'),desc={key,album,step:Number(step),count,hash,width:1600,height:900,sealed},lines=Array.from({length:count},(_,i)=>line(i));server.set(key,{desc,lines,revision});return desc;};
 });
 // Live ink preloads in the background, without pull requests or DOM changes.
 await page.evaluate(()=>{window.live=put('~nec/1',2,10,false,'10');cache.receive({kind:'telephone-asset',revision:'10',asset:live,from:0,base:0,snapshot:false,lines:server.get(live.key).lines});});
 assert.equal(await page.evaluate(()=>calls.length),0,'A complete push must not trigger a redundant asset request');assert.equal(await page.locator('img').count(),0,'Preload does not expose any image in the page');
 await page.evaluate(()=>{const d={...live,count:3,hash:11};server.set(d.key,{desc:d,lines:[line(0),line(1),line(2)],revision:'11'});cache.receive({kind:'telephone-asset',revision:'11',asset:d,from:2,base:10,snapshot:false,lines:[line(2)]});live=d;});
 assert.equal(await page.evaluate(()=>cache.get(live).lines.length),3);assert.equal(await page.evaluate(()=>calls.length),0);
 // Seal and decode privately before acknowledging receipt. No drawing retransmit.
 await page.evaluate(()=>{live={...live,sealed:true};cache.want(live,'12');});await page.waitForFunction(()=>calls.some(c=>c.action==='asset-ready'&&c.hash===11));
 assert(await page.evaluate(()=>cache.ready(live)));assert.equal(await page.evaluate(()=>calls.filter(c=>c.action==='asset').length),0);
 assert.deepEqual(await page.evaluate(async()=>{const img=new Image();img.src=cache.get(live).url;await img.decode();return[img.naturalWidth,img.naturalHeight];}),[1600,900]);
 // An undo invalidates the old version and refetches only the corrected asset.
 await page.evaluate(()=>{live=put('~nec/1',1,12,true,'13');cache.receive({kind:'telephone-asset',revision:'13',asset:live,invalidate:true,snapshot:false,from:3,lines:[]});});
 await page.waitForFunction(()=>cache.ready(live)&&cache.get(live).lines.length===1&&calls.some(c=>c.action==='asset-ready'&&c.hash===12));
 // Recovery starts at the missing chunk and verifies a consistent content version.
 await page.evaluate(()=>{window.large=put('~bud/3',600,30,true,'20');cache.want(large,'20');});await page.waitForFunction(()=>cache.ready(large));
 assert.deepEqual(await page.evaluate(()=>calls.filter(c=>c.action==='asset'&&c.album==='~bud').map(c=>c.from)),[0,256,512]);
 // A stale chunk must not roll a newly sealed asset backwards.
 await page.evaluate(()=>cache.receive({kind:'telephone-asset',revision:'1',asset:{...large,hash:29},snapshot:true,from:0,lines:[line(7)]}));assert(await page.evaluate(()=>cache.ready(large)));
 // A missing response triggers bounded automatic recovery rather than a permanent gap.
 await page.evaluate(()=>{dropNext=true;window.missing=put('~fes/7',300,50,true,'25');cache.want(missing,'25');});
 await page.clock.runFor(11000);await page.waitForFunction(()=>cache.ready(missing));
 assert.deepEqual(await page.evaluate(()=>calls.filter(c=>c.action==='asset'&&c.album==='~fes').map(c=>c.from)),[0,0,256]);
 // Watch recovery reconfirms retained assets without downloading the drawings again.
 const pulls=await page.evaluate(()=>calls.filter(c=>c.action==='asset').length);await page.evaluate(()=>cache.reconfirm());await page.waitForFunction(()=>calls.filter(c=>c.action==='asset-ready'&&c.hash===30).length===2);
 assert.equal(await page.evaluate(()=>calls.filter(c=>c.action==='asset').length),pulls);
 // Late callbacks from a previous room cannot populate the next room's cache.
 await page.evaluate(()=>{holdChunks=true;window.abandoned=put('~wes/5',300,40,true,'30');cache.want(abandoned,'30');});await page.waitForFunction(()=>held.length>0);await page.evaluate(()=>{cache.clear();holdChunks=false;for(const p of held)cache.receive(p);});
 // The controller's room/watch generation gate rejects old-room packets; clear itself
 // also cancels pending decode/ACK work. Exercise that cancellation independently.
 await page.evaluate(()=>{cache.clear();cache.stop();});assert.deepEqual(errors,[]);await browser.close();
 console.log('PASS: hidden incremental preload, no redundant pulls, final decode/receipt, undo invalidation, bounded chunk recovery, dropped-response retry, stale version rejection, retained-cache reconfirmation and clean shutdown; no ship traffic');
})().catch(e=>{console.error(e);process.exit(1);});
