/* Explicit opt-in live lifecycle check on the user's three local ships. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const target='~habryl-ragdus-dozzod-sarhut',room='english-easy-1';
const ships=[{lens:12321,http:80,ship:'~dister-dozzod-sarhut'},{lens:12322,http:18080,ship:'~livbec-pitsyd-botryp-hoshec--faltec-lavtel-firrup-marzod'},{lens:12323,http:8080,ship:target}];
async function lens(port,dojo){const r=await fetch(`http://127.0.0.1:${port}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({source:{dojo},sink:{stdout:null}}),signal:AbortSignal.timeout(30000)});assert(r.ok);return r.json();}
(async()=>{
 assert.equal(process.env.URSKETCH_LIVE_SERVER_CHECK,'1','Explicit opt-in required');
 const browser=await chromium.launch(),pages=[],errors=[],recoveries=[];
 try{
  for(const entry of ships){
   assert.equal((await lens(entry.lens,'our')).trim(),entry.ship);
   const context=await browser.newContext({viewport:{width:1280,height:720}}),origin=`http://127.0.0.1:${entry.http}`;
   let code=(await lens(entry.lens,'+code')).match(/[a-z]{6}(?:-[a-z]{6}){3}/)[0];assert((await context.request.post(origin+'/~/login',{form:{password:code}})).ok());code=null;
   const page=await context.newPage();pages.push(page);page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/apps/ursketch/play');await page.waitForFunction(()=>connectionReady);
   await page.waitForFunction(()=>listedRooms.some(r=>r.host==='~habryl-ragdus-dozzod-sarhut'&&r.id==='english-easy-1'&&!r.unavailable),{},{timeout:180000});
   assert.equal(await page.locator('#clean-slate').count(),0);assert.equal(await page.evaluate(()=>roomId),'');
   recoveries.push(await page.evaluate(()=>savedRoom));
   console.log('PASS: automatic live room listing from '+entry.ship);
  }
  const [a,b]=pages,find=page=>page.getByRole('button',{name:'English US 1',exact:true});
  const count=await a.evaluate(()=>listedRooms.find(r=>r.host==='~habryl-ragdus-dozzod-sarhut'&&r.id==='english-easy-1').count);
  assert.equal(count,0,'Only test the newly provisioned empty room');
  await find(a).click();await a.waitForFunction(()=>state?.players.length===1,{},{timeout:90000});
  assert.equal(await a.evaluate(()=>host),target);assert.equal(await a.evaluate(()=>state.owner),ships[0].ship);
  assert.equal(await a.evaluate(()=>state.players.some(p=>p.ship==='~habryl-ragdus-dozzod-sarhut')),false);
  await b.waitForFunction(()=>listedRooms.find(r=>r.id==='english-easy-1')?.count===1);
  await find(b).click();await a.waitForFunction(()=>state?.players.length===2,{},{timeout:90000});await b.waitForFunction(()=>state?.players.length===2,{},{timeout:90000});
  assert.equal(await a.evaluate(()=>state.freeDraw&&canDraw()),true);
  assert.equal(await b.evaluate(()=>state.freeDraw&&canDraw()),true);
  const settings=await a.evaluate(()=>({seconds:state.admin.seconds,difficulty:state.admin.difficulty,enabled:state.admin.enabled,individual:state.admin.individual}));
  if(process.env.URSKETCH_EXPECT_WORD_BANK){assert.equal(settings.difficulty,'default');assert.deepEqual(settings.enabled,[process.env.URSKETCH_EXPECT_WORD_BANK]);}
  await a.evaluate(()=>api.poke('admin',{seconds:120,difficulty:'default',enabled:['hard'],individual:[]}));
  await a.waitForFunction(()=>state.admin?.difficulty==='default'&&state.admin.enabled.length===1&&state.admin.enabled[0]==='hard');
  await a.locator('#start').click();await a.waitForFunction(()=>state.phase==='drawing');
  assert.equal(await a.evaluate(()=>state.freeDraw),false);
  // Restore the room's settings; this leaves the current assigned word alone.
  await a.evaluate(saved=>api.poke('admin',saved),settings);
  await a.locator('#leave').click();await b.waitForFunction(()=>state?.players.length===1&&state.owner===SELF,{},{timeout:90000});
  await b.locator('#leave').click();await a.waitForFunction(()=>listedRooms.find(r=>r.id==='english-easy-1')?.count===0,{},{timeout:90000});
  assert(await find(a).isEnabled());
  await find(a).click();await a.waitForFunction(()=>state?.freeDraw===true);assert.equal(await a.evaluate(()=>!state.started&&canDraw()),true);await a.locator('#leave').click();await a.waitForFunction(()=>listedRooms.find(r=>r.id==='english-easy-1')?.count===0);
  await a.mouse.move(400,30);await a.screenshot({path:path.resolve(__dirname,'../artifacts/public-room-browser-live.png')});
  for(let i=0;i<pages.length;i++)await pages[i].evaluate(previous=>saveRecovery(previous),recoveries[i]);
  assert.deepEqual(errors,[]);
  console.log('PASS: cross-ship joins, live occupancy, first player controls, no phantom server participant, owner succession, selectable word bank, start game and free draw returns after final departure');
 }finally{
  for(let i=0;i<pages.length;i++){const page=pages[i];try{if(await page.evaluate(()=>!!roomId))await page.evaluate(()=>api.poke('leave'));if(i<recoveries.length)await page.evaluate(previous=>saveRecovery(previous),recoveries[i]);}catch{}}
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exit(1);});
