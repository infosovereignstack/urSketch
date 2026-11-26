"""Native, isolated two-ship checks for private preferences, shared free draw and names."""
import json,os,re,runpy,sys,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'));build=runpy.run_path(str(ROOT/'scripts/build.py'))
def dojo(port,cmd):
 r=urllib.request.Request(f'http://127.0.0.1:{port}',data=json.dumps({'source':{'dojo':cmd},'sink':{'stdout':None}}).encode(),headers={'Content-Type':'application/json'});return json.load(urllib.request.urlopen(r,timeout=60))
assert dojo(12322,'our').strip()=='~zod' and dojo(12323,'our').strip()=='~nec'
with sync_playwright() as p:
 b=p.chromium.launch();errors=[]
 def client(ship,port,lens,legacy=False,reset=False):
  c=b.new_context(viewport={'width':1280,'height':720});origin=f'http://127.0.0.1:{port}';code=re.search(r'[a-z]{6}(?:-[a-z]{6}){3}',dojo(lens,'+code')).group();assert c.request.post(origin+'/~/login',form={'password':code}).ok;code=None
  if reset:assert c.request.post(origin+'/apps/ursketch/profile',headers={'X-UrSketch-Preferences':'1'},data={'name':'Host Before' if ship=='~zod' else 'Guest Before'}).ok
  html=build['html'].replace('URSKETCH_SHIP_VALUE',json.dumps(ship)).replace(json.loads((ROOT/'web/discovery-config.json').read_text())['host'],'~zod')
  for path in ['play','connect']:c.route('**/apps/ursketch/'+path+'**',lambda r:r.fulfill(content_type='text/html',body=html))
  def media(r):
   asset=next(a for a in build['assets'].values() if r.request.url.endswith(a['url']));r.fulfill(content_type=asset['mime'],body=asset['data'])
  c.route('**/apps/ursketch/media/**',media)
  if legacy:c.add_init_script("localStorage.setItem('ursketch.settings.v1',JSON.stringify({theme:'classic',volume:99}))")
  page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(origin+'/apps/ursketch/play');page.wait_for_function('connectionReady');return c,page,origin
 hctx,h,ho=client('~zod',18080,12322,reset=True);gctx,g,go=client('~nec',18081,12323,reset=True)
 print('Stage: clients ready',flush=True)
 # A preference write requires login and a non-form custom request header.
 unauth=p.request.new_context();assert unauth.get(ho+'/apps/ursketch/preferences.js',max_redirects=0).status==303
 assert hctx.request.post(ho+'/apps/ursketch/preferences',data={'ursketch.bad':'true'}).status==403
 h.locator('#browser-settings').click();h.locator('#tab-themes').click();h.locator('#theme-select').select_option('terminal');h.locator('#tab-sound').click();h.locator('#sound-volume').evaluate("e=>{e.value=33;e.dispatchEvent(new Event('input'));}")
 h.locator('#tab-drawing').click();h.locator('#default-stroke-width').evaluate("e=>{e.value=9;e.dispatchEvent(new Event('input'));}");h.locator('[data-arrangement=default]').click();h.locator('#settings-save').click();h.wait_for_function("UrSketchStore.status==='Saved on your ship.'");h.locator('#settings-close').click()
 h.evaluate("drawing.select('brush');drawing.setColor('#883e31');drawing.setWidth(11)");h.evaluate('UrSketchStore.flush()')
 cctx,c,co=client('~zod',18080,12322,legacy=True)
 assert c.evaluate("preferences.values.theme==='terminal'&&preferences.values.volume===33&&preferences.values.defaultWidth===9&&drawing.selected==='brush'&&drawing.color==='#883e31'&&Number($('width').value)===11"),c.evaluate("[preferences.values,drawing.selected,drawing.color,$('width').value,window.URSKETCH_SAVED_DATA.data]")
 assert g.evaluate("preferences.values.theme!=='terminal'"),'Preferences leaked to a different ship'
 print('Stage: cross-device preferences restored',flush=True)
 # Character changes are committed to the ship and restore in a clean device context.
 h.goto(ho+'/apps/ursketch/connect?edit=1');h.evaluate('characterReady');h.locator('[data-character-part=body][data-step="1"]').click();avatar=h.evaluate('characterBuilder.value');h.locator('#connect-submit').click();h.wait_for_url('**/apps/ursketch/play');h.wait_for_function('connectionReady')
 c.goto(co+'/apps/ursketch/connect?edit=1');c.evaluate('characterReady');assert c.evaluate('characterBuilder.value')==avatar
 c.goto(co+'/apps/ursketch/play');c.wait_for_function('connectionReady')
 print('Stage: character restored',flush=True)
 title='Free draw QA '+str(time.time_ns());h.locator('#create-open').click();h.locator('#title').fill(title);h.locator('#create-form button.primary').click();expect(h.locator('#game')).to_be_visible(timeout=30000);rid=h.evaluate('roomId')
 print('Stage: room created',h.evaluate('[roomId,state.players.length]'),flush=True)
 g.evaluate('browse("~zod")');g.get_by_role('button',name=title,exact=True).click()
 try:
  g.wait_for_function('state?.players.length===2',timeout=12000);h.wait_for_function('state?.players.length===2',timeout=12000)
 except Exception:
  print('Join diagnostics',g.evaluate("[SELF,host,roomId,state,document.getElementById('toast').textContent]"),h.evaluate("[SELF,host,roomId,state]"),flush=True);raise
 print('Stage: both joined',flush=True)
 for page in [h,g]:
  assert page.evaluate('freeDraw()&&canDraw()');expect(page.locator('#free-draw-note')).to_have_text('Free draw (everyone on the same canvas) until the game starts.');expect(page.locator('#tools')).to_be_visible()
  page.evaluate("drawing.select('pen');drawing.setColor('#000000')")
 def stroke(page,x,y):
  r=page.locator('#canvas').bounding_box();page.mouse.move(r['x']+r['width']*x,r['y']+r['height']*y);page.mouse.down();page.mouse.move(r['x']+r['width']*(x+.08),r['y']+r['height']*(y+.08),steps=5);page.mouse.up();page.evaluate('drawing.flushAll()')
 stroke(h,.2,.2);g.wait_for_function('state.lines.length>0');first=g.evaluate('state.lines.length');stroke(g,.5,.5);h.wait_for_function('(n)=>state.lines.length>n',arg=first)
 for attempt in range(50):
  if h.evaluate('state.lines.length')==g.evaluate('state.lines.length') and h.evaluate('state.lines.length')>first:break
  h.wait_for_timeout(50)
 assert h.evaluate('state.lines.length')==g.evaluate('state.lines.length');expect(h.locator('#host-start')).to_be_visible()
 heights=h.locator('.stroke-panel,.color-panel').evaluate_all('es=>es.map(e=>e.getBoundingClientRect().height)');assert abs(heights[0]-heights[1])<1,heights
 h.screenshot(path=str(ROOT/'artifacts/shared-free-draw.png'))
 print('Stage: shared drawing synced',flush=True)
 # A fresh device sees the last room banner, without automatically rejoining it.
 h.evaluate('UrSketchStore.flush()');c.reload();c.wait_for_function('connectionReady');expect(c.locator('#room-recovery')).to_be_visible();expect(c.locator('#room-recovery')).to_contain_text(title);assert c.evaluate('!roomId')
 assert not g.evaluate("api.poke('start').then(()=>true,()=>false)")
 h.locator('#start').click();h.wait_for_function("state.phase==='drawing'");g.wait_for_function("state.phase==='drawing'");assert h.evaluate('state.lines.length===0') and g.evaluate('state.lines.length===0')
 assert h.evaluate('canDraw()') and not g.evaluate('canDraw()')
 h.evaluate("api.poke('create',{title:'Retained room QA'},{host:SELF,room:'qa-retained-room'})")
 print('Stage: game started',flush=True)
 # Native local and remote name changes publish a chat-only room notice.
 def rename(page,name):
  page.locator('#settings-open').click();page.locator('#tab-general').click();page.locator('#settings-player-name').fill(name);page.locator('#save-player-name').click();expect(page.locator('#name-settings-status')).to_have_text('Name saved on your ship.',timeout=30000);page.locator('#settings-close').click()
 rename(h,'Native Alpha');g.wait_for_function("state.players.some(p=>p.name==='Native Alpha')");expect(g.locator('#chat-messages')).to_contain_text('is now known as Native Alpha.');expect(g.locator('#messages')).not_to_contain_text('is now known as Native Alpha.')
 assert h.evaluate("async()=>{let list;const sub=await api.subscribe('/lobby',d=>list=d,true,SELF);await api.unsubscribe(sub);return list.rooms.some(r=>r.id==='qa-retained-room');}")
 h.evaluate("api.poke('leave',{}, {host:SELF,room:'qa-retained-room'})")
 rename(g,'Native Beta');h.wait_for_function("state.players.some(p=>p.name==='Native Beta')");expect(h.locator('#chat-messages')).to_contain_text('is now known as Native Beta.')
 # Intro / Connect skip flags are enforced by the ship, even in a fresh browser.
 h.locator('#settings-open').click();h.locator('#tab-general').click();h.locator('#skip-intro').check();h.locator('#skip-connect').check();h.evaluate('UrSketchStore.flush()')
 assert hctx.request.get(ho+'/apps/ursketch',max_redirects=0).headers['location']=='/apps/ursketch/play'
 assert hctx.request.get(ho+'/apps/ursketch/connect',max_redirects=0).headers['location']=='/apps/ursketch/play'
 assert hctx.request.get(ho+'/apps/ursketch/connect?edit=1',max_redirects=0).status==200
 h.locator('#skip-connect').uncheck();h.evaluate('UrSketchStore.flush()');assert hctx.request.get(ho+'/apps/ursketch',max_redirects=0).headers['location']=='/apps/ursketch/connect'
 h.locator('#reset-player-name').click();expect(h.locator('#settings-player-name')).to_have_value('~zod');expect(h.locator('#name-settings-status')).to_have_text('Name saved on your ship.')
 # Aligned modal actions and explicitly saved ship preferences.
 assert h.locator('.settings-footer-actions').evaluate('e=>{const [a,b]=[...e.children].map(c=>c.getBoundingClientRect());return a.height===b.height&&Math.abs(a.top-b.top)<1&&b.left-a.right>=10;}')
 assert h.locator('#game-version').evaluate('e=>getComputedStyle(e).fontSize')=='7px'
 h.screenshot(path=str(ROOT/'artifacts/settings-general-ship.png'));h.locator('#settings-close').click()
 for page in [h,g]:page.locator('#leave').click();expect(page.locator('#lobby')).to_be_visible()
 assert not errors,errors
 report={'version':build['VERSION'],'twoNativeShips':True,'privateAuthenticatedPreferences':True,'freshDeviceRestoresSettingsToolsCharacterAndRoom':True,'staleBrowserCannotOverrideShip':True,'sharedCanvasBeforeStart':True,'freeDrawClearsOnStart':True,'drawingPermissionsAfterStart':True,'localAndRemoteRenameNoticesOnlyInChat':True,'shipEnforcesPageSkipFlags':True,'equalPaletteHeights':True,'alignedSettingsActions':True}
 (ROOT/'artifacts/ship-preferences-free-draw-verification.json').write_text(json.dumps(report,indent=2)+'\n');print('PASS:',report);b.close()
