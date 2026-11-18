/* Browser fixtures only: no ships, messages, memberships or preferences are changed. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 let html=fs.readFileSync(path.join(root,'web/index.html'),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
 const css=['style.css','browser.css','social.css','chrome.css'].map(p=>fs.readFileSync(path.join(root,'web',p),'utf8')).join('\n');
 html=html.replace('/* URSKETCH_CSS */',css).replace('URSKETCH_BROWSER_LOGO_URL','data:image/png;base64,'+fs.readFileSync(path.join(root,'desk/media/images/ursketch-logo.png')).toString('base64')).replaceAll('URSKETCH_APP_VERSION','0.34.0');
 await page.setContent(html);await page.locator('#browser-logo').evaluate((e,data)=>e.src='data:image/png;base64,'+data,fs.readFileSync(path.join(root,'desk/media/images/ursketch-logo.png')).toString('base64'));await page.evaluate(()=>document.body.classList.add('browsing'));
 const app=fs.readFileSync(path.join(root,'web/app.js'),'utf8');
 const functions=app.slice(app.indexOf('const knownHostsKey='),app.indexOf('let globalChatSub='));
 await page.addScriptTag({content:`
 const $=id=>document.getElementById(id),SELF='~zod',OFFICIAL_ROOMS=${fs.readFileSync(path.join(root,'web/servers.json'),'utf8')};
 let host=SELF,savedRoom=null,browsing=false,joining=false,roomId='',connectionReady=true,connectPage=false,searchEpoch=0,lobbySub=null;
 const UrSketchStore={getItem:()=>null,setItem:()=>{}},api={unsubscribe:async()=>{}};
 const element=(t,c,s)=>{const e=document.createElement(t);e.className=c;if(s!=null)e.textContent=s;return e;};
 const operation=()=>{},busyControls=()=>{},run=fn=>fn();
 let joined=null;async function joinRoom(id,title){joined={host,id,title};}
 ${functions}
 restoreKnownHosts();renderRoomList();
 `});
 assert.equal(await page.locator('#clean-slate').count(),0);
 const english=page.getByRole('button',{name:'English Easy 1',exact:true});
 assert.equal(await english.isDisabled(),true,'Unavailable host must not look joinable');
 await page.evaluate(()=>{
  const target=OFFICIAL_ROOMS[0];
  knownHosts.get(target.host).data={kind:'lobby',rooms:[{...target,count:0,capacity:25,round:1,rounds:10,phase:'waiting',players:[]}]};
  OFFICIAL_ROOMS.push({host:'~nec',id:target.id,title:'Second Server'});
  rememberHost('~nec').data={kind:'lobby',rooms:[{id:target.id,title:'Second Server',count:25,capacity:25,players:[{ship:'~zod'}]}]};
  knownHosts.get(SELF).data={kind:'lobby',rooms:[{id:'private',title:'My room',count:1,players:[{ship:'~zod'}]}]};
  renderPlayerTotal();renderRoomList();
 });
 assert.equal(await page.locator('.room-row').count(),3,'Aggregate hosts without colliding IDs');
 assert.equal(await english.isEnabled(),true);assert.equal(await page.getByRole('button',{name:'Second Server',exact:true}).isDisabled(),true);
 assert.match(await page.locator('#browser-player-total').innerText(),/1 players/,'Deduplicate players across hosts');
 await page.locator('#hide-empty-rooms').check();assert.equal(await english.count(),0);
 await page.locator('#hide-empty-rooms').uncheck();await page.locator('#hide-full-rooms').check();assert.equal(await page.getByRole('button',{name:'Second Server',exact:true}).count(),0);
 await page.locator('#hide-full-rooms').uncheck();await english.click();
 assert.deepEqual(await page.evaluate(()=>joined),{host:'~habryl-ragdus-dozzod-sarhut',id:'english-easy-1',title:'English Easy 1'});
 await page.screenshot({path:path.join(root,'artifacts/public-room-browser.png')});
 for(const [width,height] of [[1280,720],[1366,768],[390,844]]){
  await page.setViewportSize({width,height});
  const bounds=await page.locator('#room-browser').boundingBox();
  assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height,'Room browser fits viewport');
 }
 assert.deepEqual(errors,[]);await browser.close();
 console.log('PASS: aggregate hosts, unavailable state, live counts, distinct player total, full/empty filters, correct join host and laptop/mobile layout');
})().catch(e=>{console.error(e);process.exit(1);});
