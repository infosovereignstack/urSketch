/* Diagnostic: real sender queue under controlled ACK delay. No ship traffic.
   Probe input bypasses painting so these numbers isolate network backpressure. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
(async()=>{
 const browser=await chromium.launch(),results=[],modern=process.argv.includes('--telurphone');
 for(const ackDelayMs of [0,250,1000,2000]){
  const page=await browser.newPage();await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:read('web/index.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'')}));await page.goto('http://localhost:18889/latency');
  await page.clock.install();await page.evaluate(()=>window.UrSketchStore={getItem:()=>null,setItem(){},removeItem(){}});
  // Expose only input injection; flush, interval and ACK gating are unchanged.
  await page.addScriptTag({content:read('web/drawing.js').replace('return {render,resolution','return {probeQueue(l){pending.push(l);optimistic.set(l.id,l);},render,resolution')});
  await page.evaluate(({delay,modern})=>{
   window.stats={generated:0,batches:[],dispatchAges:[],inFlight:0,maxInFlight:0};window.started=Date.now();
   const drawing=createDrawing({canvas:document.getElementById('canvas'),colors:[],canDraw:()=>true,batchLimit:()=>modern?256:80,drainOnAck:()=>modern,send:(action,{lines})=>{
    stats.inFlight++;stats.maxInFlight=Math.max(stats.maxInFlight,stats.inFlight);stats.batches.push({at:Date.now()-started,count:lines.length,bytes:new TextEncoder().encode(JSON.stringify(lines.map(l=>UrSketchWire.pack(l)))).length});
    stats.dispatchAges.push(...lines.map(l=>Date.now()-Number(l.id.slice(2))));
    return new Promise(resolve=>setTimeout(()=>{stats.inFlight--;resolve();},delay));
   },error:e=>{throw e;},storageKey:'latency'});drawing.render([],1);
   const input=setInterval(()=>{if(Date.now()-started>10000){clearInterval(input);return;}stats.generated++;drawing.probeQueue({kind:'stroke',color:'#000000',width:3,x1:10,y1:20,x2:30,y2:40,opacity:100,filled:true,seed:0,id:'q:'+Date.now()});},8);
  },{delay:ackDelayMs,modern});
  await page.clock.runFor(10000);const atStop=await page.evaluate(()=>({generated:stats.generated,dispatched:stats.dispatchAges.length}));
  await page.clock.runFor(40000);
  const result=await page.evaluate(({ackDelayMs,atStop})=>{const ages=stats.dispatchAges.slice().sort((a,b)=>a-b);return{ackDelayMs,inputCommandsPerSecond:125,inputSeconds:10,...atStop,queuedAtInputStop:atStop.generated-atStop.dispatched,drained:ages.length,maximumConcurrentBatches:stats.maxInFlight,maximumBatchCommands:Math.max(...stats.batches.map(b=>b.count)),p50QueueMs:ages[Math.floor(ages.length*.5)],p95QueueMs:ages[Math.floor(ages.length*.95)],maximumQueueMs:ages.at(-1),lastBatchDispatchMs:stats.batches.at(-1).at,totalPackedCommandJsonBytes:stats.batches.reduce((n,b)=>n+b.bytes,0)};},{ackDelayMs,atStop});
  assert.equal(result.drained,result.generated);assert.equal(result.maximumConcurrentBatches,1);assert(result.maximumBatchCommands<=(modern?256:80));results.push(result);await page.close();
 }
 if(modern)assert(results.at(-1).maximumQueueMs<=2100,'Ordered 256-command batches drain without a growing backlog at this input rate');else assert(results.at(-1).maximumQueueMs>10000,'Slow ACKs build a backlog even without rendering or bandwidth limits');
 fs.writeFileSync(path.join(root,modern?'artifacts/telurphone-upload-queue-metrics.json':'artifacts/drawing-latency-queue-metrics.json'),JSON.stringify({protocol:modern?'telurphone preload v2':'legacy shared sender',scope:'Controlled ACK delay on the real drawing sender; paint/input injection instrumented; no HTTP, Ames, remote host or rendering benchmark',results},null,2)+'\n');
 console.log(JSON.stringify(results,null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
