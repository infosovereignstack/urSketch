/* Mocked complete-client Winter appearance, preference and compositor regressions. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const root=path.resolve(__dirname,'..');
const html=cp.execFileSync('python3',['-c',"import sys,runpy;sys.path.insert(0,'scripts');v=runpy.run_path('scripts/build.py');print('PREVIEW_START\\n'+v['html'].replace('URSKETCH_SHIP_VALUE',repr('~zod')))"],{cwd:root,encoding:'utf8',maxBuffer:4*1024*1024}).split('PREVIEW_START\n')[1];
(async()=>{const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.setDefaultTimeout(8000);page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE',e.message)});const manifest=JSON.parse(fs.readFileSync(path.join(root,'artifacts/media-manifest.json'))),urls=new Map(Object.entries(manifest).map(([n,a])=>[a.url,n]));
 await page.route('**/*',r=>{const p=new URL(r.request().url()).pathname;if(p==='/apps/ursketch/play')return r.fulfill({contentType:'text/html',body:html});if(p.endsWith('preferences.js'))return r.fulfill({contentType:'text/javascript',body:"window.URSKETCH_SAVED_DATA={ship:'~zod',name:'Artist',data:{}}"});if(p.endsWith('/preferences')||p.endsWith('/profile'))return r.fulfill({json:{ship:'~zod',name:'Artist',data:{}}});if(urls.has(p))return r.fulfill({path:path.join(root,'desk/media',urls.get(p))});if(p.startsWith('/~/channel/'))return r.fulfill(r.request().method()==='GET'?{contentType:'text/event-stream',body:'retry: 60000\n\n'}:{json:{}});return r.fulfill({status:404,body:''});});

 await page.goto('http://localhost:18889/apps/ursketch/play');await page.waitForFunction(()=>{try{return !!preferences;}catch{return false;}});
 await page.evaluate(()=>{api.closed=true;api.events?.close();clearTimeout(api.reconnectTimer);});
 const boxes=()=>page.evaluate(()=>Object.fromEntries(['#browser-logo','.browser-version','#browser-friends','#browser-help','#browser-settings','#create-open'].map(sel=>{const el=document.querySelector(sel);if(!el)return[sel,null];const b=el.getBoundingClientRect();return[sel,{x:b.x,y:b.y,width:b.width,height:b.height}];})));
 for(const width of [1280,1366,1440,1920,2880,390]){
   await page.setViewportSize({width,height:width===390?844:900});
   const b=await page.locator('.browser-version').boundingBox(),actions=await page.locator('.browser-actions button').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().top));
   if(width>680)assert(b.y+b.height<=Math.min(...actions),'Version clears browser buttons at '+width);
 }
 await page.setViewportSize({width:1366,height:768});const original=await boxes();
 await page.locator('#browser-settings').click();await page.locator('#tab-themes').click();await page.locator('#theme-select').selectOption('winter');
 assert(await page.locator('#winter-options').isVisible());assert.equal(await page.locator('.winter-snow').count(),2);
 assert(await page.locator('#winter-snow').isChecked());
 assert.equal(await page.evaluate(()=>JSON.parse(UrSketchStore.getItem('ursketch.settings.v1')).winterSnow),true);
 await page.screenshot({path:path.join(root,'artifacts/winter-settings.png')});
 await page.locator('#winter-snow').uncheck();assert(await page.locator('.winter-snow').evaluateAll(es=>es.every(e=>e.hidden)));
 assert.equal(await page.evaluate(()=>JSON.parse(UrSketchStore.getItem('ursketch.settings.v1')).winterSnow),false);
 await page.locator('#theme-select').selectOption('classic');assert(await page.locator('#winter-options').isHidden());await page.locator('#theme-select').selectOption('winter');assert(!(await page.locator('#winter-snow').isChecked()));
 await page.locator('#winter-snow').check();await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>[...document.querySelectorAll('.winter-snow')].every(e=>e.hidden));await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>[...document.querySelectorAll('.winter-snow')].every(e=>!e.hidden));
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});assert(await page.locator('.winter-snow').evaluateAll(es=>es.every(e=>e.hidden)));
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
 for(let i=0;i<5;i++){await page.locator('#theme-select').selectOption('classic');await page.locator('#theme-select').selectOption('winter');}assert.equal(await page.locator('.winter-snow').count(),2,'No accumulating snow layers');
 await page.locator('#settings-close').click();await page.screenshot({path:path.join(root,'artifacts/winter-browser.png')});
 const themed=await boxes();assert.deepEqual(themed,original,'Theme leaves logo, buttons and version geometry unchanged');
 const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));await page.waitForTimeout(250);const before=await metrics();await page.waitForTimeout(1500);const after=await metrics();
 assert(after.LayoutCount-before.LayoutCount<=1,'Snow does not cause recurring layouts');
 const performance={layoutDelta:after.LayoutCount-before.LayoutCount,styleDelta:after.RecalcStyleCount-before.RecalcStyleCount,scriptSeconds:after.ScriptDuration-before.ScriptDuration};
 // Ship sync restores the saved snowfall preference on this device.
 await page.evaluate(()=>{const p=JSON.parse(UrSketchStore.getItem('ursketch.settings.v1'));p.winterSnow=false;UrSketchStore.setItem('ursketch.settings.v1',JSON.stringify(p));window.dispatchEvent(new CustomEvent('ursketch:ship-sync',{detail:{name:'Artist'}}));});assert(await page.locator('.winter-snow').evaluateAll(es=>es.every(e=>e.hidden)));
 await page.evaluate(()=>{document.body.classList.remove('browsing');document.body.classList.add('playing');document.getElementById('lobby').hidden=true;document.getElementById('game').hidden=false;const c=document.getElementById('canvas'),ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#123456';ctx.fillRect(40,40,20,20);window.winterCanvasBefore=c.toDataURL();});
 await page.evaluate(()=>{const p=JSON.parse(UrSketchStore.getItem('ursketch.settings.v1'));p.winterSnow=true;UrSketchStore.setItem('ursketch.settings.v1',JSON.stringify(p));preferences.refresh();});
 assert.equal(await page.evaluate(()=>document.getElementById('canvas').toDataURL()===winterCanvasBefore),true,'Theme and snow do not modify drawing pixels');
 assert(await page.locator('.winter-snow').evaluateAll(es=>es.every(e=>getComputedStyle(e).pointerEvents==='none')));
 await page.screenshot({path:path.join(root,'artifacts/winter-game.png')});
 await page.evaluate(()=>{document.body.classList.add('browsing');document.body.classList.remove('playing');document.getElementById('lobby').hidden=false;document.getElementById('game').hidden=true;});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(root,'artifacts/winter-mobile.png')});
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(root,'artifacts/winter-verification.json'),JSON.stringify({version:'0.51.0',checks:'Version spacing; theme geometry; ship preference; bounded snow; reduced motion; background suspension; mobile',performance},null,2)+'\n');await browser.close();console.log('Winter and version spacing checks passed',performance);
})().catch(e=>{console.error(e);process.exit(1)});
