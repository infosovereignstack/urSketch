const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const html=read('web/index.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace('/* URSKETCH_CSS */',read('web/style.css')+read('web/classic.css')+read('web/chrome.css'));
 await page.route('http://localhost:18889/drawing-test',r=>r.fulfill({contentType:'text/html',body:html}));await page.goto('http://localhost:18889/drawing-test');await page.evaluate(()=>{document.body.className='playing is-artist';document.body.dataset.layout='classic';document.body.dataset.theme='classic';document.getElementById('game').hidden=false;document.getElementById('lobby').hidden=true;document.getElementById('connect-page').hidden=true;document.getElementById('tools').hidden=false;document.getElementById('studio-toolbar').hidden=false;window.UrSketchStore={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};window.requests=[];window.failures=[];window.shared=true;window.prefs={rememberTools:true,defaultWidth:13,toolsRevision:0,toolArrangement:'default'};});
 await page.addScriptTag({content:read('web/drawing.js')});
 await page.evaluate(()=>{
  const canvas=document.getElementById('canvas');window.drawing=createDrawing({canvas,colors:[['#000000','Black'],['#0000ff','Blue']],canDraw:()=>true,isShared:()=>shared,send:(action,data)=>new Promise((resolve,reject)=>requests.push({action,data,resolve,reject})),error:e=>failures.push(e.message),getPrefs:()=>prefs,storageKey:'qa'});
  window.red={kind:'stroke',color:'#ff0000',width:10,x1:10,y1:10,x2:200,y2:10,opacity:100,filled:false,seed:0,id:'own-a:1'};
  window.blue={...red,color:'#0000ff',y1:50,y2:50,id:'other-a:1'};window.green={...red,color:'#00ff00',y1:90,y2:90,id:'own-b:1'};
  window.pixel=y=>Array.from(canvas.getContext('2d').getImageData(50,y,1,1).data).slice(0,3);
  drawing.render([red,blue],7,['own-a']);void drawing.undo().catch(e=>failures.push(e.message));
 });
 assert.deepEqual(await page.evaluate(()=>pixel(10)),[255,255,255]);assert.deepEqual(await page.evaluate(()=>pixel(50)),[0,0,255]);await page.waitForFunction(()=>requests.length===1);assert.equal(await page.evaluate(()=>requests[0].data.undoAction),'own-a');
 await page.evaluate(()=>requests[0].reject(new Error('Host refused')));await page.waitForFunction(()=>failures.length===1);assert.deepEqual(await page.evaluate(()=>pixel(10)),[255,0,0]);
 await page.evaluate(()=>{drawing.render([red,blue,green],8,['own-a','own-b']);void drawing.undo().catch(e=>failures.push(e.message));void drawing.undo().catch(e=>failures.push(e.message));});
 assert.deepEqual(await page.evaluate(()=>pixel(10)),[255,255,255]);assert.deepEqual(await page.evaluate(()=>pixel(90)),[255,255,255]);assert.deepEqual(await page.evaluate(()=>pixel(50)),[0,0,255]);
 await page.waitForFunction(()=>requests.length===2);assert.equal(await page.evaluate(()=>requests[1].data.undoAction),'own-b');await page.evaluate(()=>requests[1].resolve());await page.waitForFunction(()=>requests.length===3);assert.equal(await page.evaluate(()=>requests[2].data.undoAction),'own-a');await page.evaluate(()=>requests[2].resolve());
 await page.evaluate(()=>drawing.render([red,blue,green],8,['own-a','own-b']));assert.deepEqual(await page.evaluate(()=>pixel(10)),[255,255,255],'Stale snapshots must not resurrect pending undo');
 await page.evaluate(()=>{shared=false;drawing.render([],9,[]);const c=document.getElementById('canvas'),r=c.getBoundingClientRect();c.setPointerCapture=()=>{};c.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.x+20,clientY:r.y+20,button:0,pointerId:1}));c.dispatchEvent(new PointerEvent('pointerup',{clientX:r.x+20,clientY:r.y+20,pointerId:1}));void drawing.undo();});
 assert.equal(await page.evaluate(()=>requests.length),3,'Unsent actions undo locally without a network round trip');
 await page.evaluate(()=>{drawing.setColor('#0000ff');drawing.setWidth(25);drawing.select('brush');document.querySelector('.drawing-panel').style.setProperty('--classic-x','123px');});
 await page.locator('#reset-tools').click();assert.equal(await page.evaluate(()=>drawing.selected),'pen');assert.equal(await page.evaluate(()=>drawing.color),'#000000');assert.equal(await page.locator('#width').inputValue(),'13');assert.equal(await page.locator('#reset-tools').innerText(),'RESET TOOLS');assert.equal(await page.locator('.drawing-panel').evaluate(e=>e.style.getPropertyValue('--classic-x')),'123px');
 const bounds=await page.locator('.drawing-panel').boundingBox(),reset=await page.locator('#reset-tools').boundingBox(),undo=await page.locator('#undo').boundingBox();assert(reset.x>=bounds.x&&reset.x+reset.width<=bounds.x+bounds.width+1);assert(Math.abs(reset.y-undo.y)<=1,'RESET TOOLS sits beside Undo');
 for(const rotated of [false,true]){await page.locator('.drawing-panel').evaluate((e,v)=>e.classList.toggle('classic-rotated',v),rotated);const tools=await page.locator('.tool-grid .tool').evaluateAll(items=>items.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};}));assert.equal(tools.length,12);assert(tools.every(t=>t.w===21&&t.h===22));assert.equal(new Set(tools.map(t=>t.x)).size,rotated?6:2);assert.equal(new Set(tools.map(t=>t.y)).size,rotated?2:6);const panel=await page.locator('.drawing-panel').boundingBox();assert(tools.every(t=>t.x>=panel.x&&t.x+t.w<=panel.x+panel.width+1&&t.y+t.h<=panel.y+panel.height+1),'All tools remain inside the outline in both orientations');}
 // Shade adjustments are invertible even when display RGB channels clip.
 for(const original of ['#ff0000','#02f102','#ffffff','#000000','#e0ba96']){
  await page.evaluate(color=>drawing.setColor(color),original);
  for(let i=0;i<5;i++)await page.locator('#darker').click();
  for(let i=0;i<5;i++)await page.locator('#lighter').click();
  assert.equal(await page.evaluate(()=>drawing.color),original);
  for(let i=0;i<5;i++)await page.locator('#lighter').click();
  for(let i=0;i<5;i++)await page.locator('#darker').click();
  assert.equal(await page.evaluate(()=>drawing.color),original);
 }
 assert.equal(await page.locator('#darker').innerText(),'▴');assert.equal(await page.locator('#darker').getAttribute('title'),'Darker (↑)');assert.equal(await page.locator('#lighter').getAttribute('title'),'Lighter (↓)');
 await page.evaluate(()=>drawing.setColor('#808080'));await page.locator('#canvas').focus();await page.keyboard.press('ArrowUp');assert.equal(await page.evaluate(()=>drawing.color),'#707070');await page.keyboard.press('ArrowDown');assert.equal(await page.evaluate(()=>drawing.color),'#808080');
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: instant author-only undo, rapid queued undos, stale-snapshot masking, rejection rollback, unsent local undo and RESET TOOLS preserving custom width/placement');
})().catch(e=>{console.error(e);process.exit(1);});
