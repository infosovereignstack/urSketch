/* Protocol-2 Free Draw deltas, gap recovery and legacy fallback; all traffic mocked. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch(),page=await browser.newPage();
await page.setContent(fs.readFileSync('web/index.html','utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,''));
await page.addScriptTag({content:fs.readFileSync('web/drawing.js','utf8')});
await page.addScriptTag({content:fs.readFileSync('web/solo.js','utf8')});
await page.evaluate(async()=>{
let seq=0;crypto.randomUUID=()=>String(++seq);window.createCharacter=()=>document.createElement('span');window.calls=[];window.handlers=new Map();window.legacy=false;
window.full={kind:'studio',host:'~zod',session:1,until:Date.now()+120000,revision:1,prompt:'',lines:[],authors:{},players:[{ship:'~zod',name:'Artist'}]};
window.solo=createSoloStudio({self:'~zod',coordinator:'~bud',subscribe:async(path,cb)=>{calls.push(path);if(legacy&&path.endsWith('/v2'))throw Error('The host could not open this subscription.');handlers.set(path,cb);if(path==='/studio'||path==='/studio/v2')cb(structuredClone(full));return path;},unsubscribe:async()=>{},perform:async action=>{calls.push(action);if(action==='sync')handlers.get('/studio/v2')?.(structuredClone(full));},profile:()=>({name:'Artist'}),drawing:()=>({render(){},cancel(){},flushAll:async()=>{}}),audio:()=>null,fit(){},notify(){},onLeave(){},onPresence(){}});await solo.open();
});
assert.equal(await page.evaluate(()=>solo.ready),true);
await page.evaluate(()=>{window.stroke=[0,0,3,0,0,100,100,100,false,0,'a:0'];full={...full,revision:2,lines:[stroke],authors:{a:'~zod'}};handlers.get('/studio/v2')({kind:'studio-draw',session:1,revision:2,from:0,lines:[stroke],authors:{a:'~zod'}});});
assert.equal(await page.evaluate(()=>solo.data.lines.length),1);
await page.evaluate(()=>handlers.get('/studio/v2')({kind:'studio-draw',session:1,revision:2,from:0,lines:[stroke]}));
assert.equal(await page.evaluate(()=>solo.data.lines.length),1);assert.equal(await page.evaluate(()=>calls.filter(x=>x==='sync').length),0);
await page.evaluate(()=>handlers.get('/studio/v2')({...full,kind:'studio-meta',count:1,lines:undefined,authors:undefined,prompt:'cat'}));
assert.equal(await page.evaluate(()=>solo.data.prompt),'cat');assert.equal(await page.evaluate(()=>solo.data.lines.length),1);
await page.evaluate(()=>handlers.get('/studio/v2')({kind:'studio-draw',session:1,revision:4,from:3,lines:[stroke]}));
assert.equal(await page.evaluate(()=>calls.filter(x=>x==='sync').length),1);assert.equal(await page.evaluate(()=>solo.data.lines.length),1);
await page.evaluate(async()=>{await solo.leave();legacy=true;await solo.open();});assert(await page.evaluate(()=>calls.includes('/studio')));assert(await page.evaluate(()=>solo.ready));
await browser.close();console.log('PASS: Free Draw deltas, duplicate suppression, canvas-free metadata, gap sync and v1 fallback');
})().catch(e=>{console.error(e);process.exit(1);});
