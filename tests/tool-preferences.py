"""Settings tabs, remembered tools, movable presets, dialog surfaces and profile copy."""
import json,os,re,runpy,sys,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'));build=runpy.run_path(str(ROOT/'scripts/build.py'));installed=os.environ.get('URSKETCH_INSTALLED')=='1'
r=urllib.request.Request('http://127.0.0.1:12321',data=json.dumps({'source':{'dojo':'+code'},'sink':{'stdout':None}}).encode(),headers={'Content-Type':'application/json'});code=re.search(r'[a-z]{6}(?:-[a-z]{6}){3}',json.load(urllib.request.urlopen(r,timeout=30))).group()
with sync_playwright() as p:
 b=p.chromium.launch();c=b.new_context(viewport={'width':1280,'height':720});assert c.request.post('http://127.0.0.1/~/login',form={'password':code}).ok;code=None
 current=c.request.get('http://127.0.0.1/apps/ursketch/play').text();ship=re.search(r"window.URSKETCH_SHIP='([^']+)'",current).group(1)
 from ship_store_fixture import isolate_preferences
 isolate_preferences(c,ship)
 if not installed:c.route('**/apps/ursketch/play',lambda route:route.fulfill(content_type='text/html',body=build['html'].replace('URSKETCH_SHIP_VALUE',json.dumps(ship))))
 else:assert (ROOT/'web/chrome.css').read_text() in current
 def media(route):
  a=next(a for a in build['assets'].values() if route.request.url.endswith(a['url']));route.fulfill(content_type=a['mime'],body=a['data'])
 if not installed:c.route('**/apps/ursketch/media/**',media)
 page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1/apps/ursketch/play');page.wait_for_function('connectionReady')
 page.evaluate("""()=>{api.poke=async()=>{};gameAudio?.stop();gameAudio=null;host=SELF;roomId='chrome-fixture';$('lobby').hidden=true;$('game').hidden=false;document.body.classList.add('playing');window.view={kind:'room',title:'Room QA',owner:SELF,phase:'waiting',turn:0,rounds:10,token:1,remainingMs:0,seconds:0,duration:120,started:false,answer:'',choices:[],hint:'',hintCount:0,value:10,artistValue:10,celebrating:false,winner:null,finishing:false,lines:[],messages:[],players:[{ship:SELF,name:'Host Name',score:0,solved:false},{ship:'~zod',name:'Guest',score:0,solved:false}],admin:{seconds:120,difficulty:'default',enabled:['default'],individual:[],custom:[]}};renderRoom(view);}""")
 page.evaluate("preferences.setToolArrangement('default');renderRoom({...view,phase:'drawing',started:true,answer:'lighthouse'});drawing.resetTools()")
 page.locator('#settings-open').click()
 expect(page.locator('#settings-general')).to_be_visible()
 page.locator('#tab-drawing').click();expect(page.locator('#remember-tools')).to_be_checked();expect(page.locator('#reset-turn-tools')).to_be_checked();page.locator('#reset-turn-tools').uncheck()
 page.locator('#default-stroke-width').evaluate("e=>{e.value=12;e.dispatchEvent(new Event('input'));}")
 assert page.evaluate("preferences.values.defaultWidth===12&&Number($('width').value)===12")
 page.locator('#reset-stroke-width').click();assert page.evaluate("preferences.values.defaultWidth===6&&Number($('width').value)===6")
 for preset in ['default','top','bottom']:
  page.locator('[data-arrangement='+preset+']').click();page.locator('#settings-close').click();page.wait_for_timeout(80)
  assert page.evaluate('preferences.values.toolArrangement')==preset
  boxes=page.locator('.palette-panel').evaluate_all("es=>es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};})")
  assert all(r['x']>=0 and r['y']>=0 and r['x']+r['width']<=1280 and r['y']+r['height']<=720 for r in boxes),(preset,boxes)
  if preset=='top':assert boxes[2]['height']<64 and boxes[2]['width']>boxes[2]['height'],boxes
  if preset=='bottom':assert page.evaluate("[...document.querySelectorAll('.palette-panel')].every(p=>p.getBoundingClientRect().top>$('canvas').getBoundingClientRect().top)")
  page.screenshot(path=str(ROOT/('artifacts/tool-arrangement-'+preset+'.png')))
  page.locator('#settings-open').click();page.locator('#tab-drawing').click()
 page.locator('[data-arrangement=default]').click();page.locator('#settings-close').click();page.wait_for_timeout(50)
 # Pointer drag all palettes onto the canvas; hit testing must find the palettes above it.
 for index,selector in enumerate(['.drawing-panel','.stroke-panel','.color-panel']):
  grip=page.locator(selector+' .palette-grip').bounding_box();x=750+index*140;y=250+index*90
  page.mouse.move(grip['x']+3,grip['y']+3);page.mouse.down();page.mouse.move(x,y,steps=12);page.mouse.up()
  assert page.evaluate("selector=>{const p=document.querySelector(selector),r=p.getBoundingClientRect();return p.contains(document.elementFromPoint(r.left+5,r.top+5));}",selector),selector
 assert page.evaluate("preferences.values.toolArrangement==='custom'")
 page.evaluate("drawing.select('brush');drawing.setColor('#ff0000');drawing.setWidth(17);drawing.beginTurn()")
 assert page.evaluate("drawing.selected==='brush'&&drawing.color==='#ff0000'&&Number($('width').value)===17")
 page.screenshot(path=str(ROOT/'artifacts/tool-arrangement-custom.png'))
 page.evaluate('UrSketchStore.flush()')
 # Saved state survives a fresh page, including the custom positions and selected tool.
 page.reload();page.wait_for_function('connectionReady')
 assert page.evaluate("preferences.values.toolArrangement==='custom'&&drawing.selected==='brush'&&drawing.color==='#ff0000'&&Number($('width').value)===17")
 page.evaluate("api.poke=async()=>{};gameAudio?.stop();gameAudio=null;host=SELF;roomId='tool-fixture';$('lobby').hidden=true;$('game').hidden=false;document.body.classList.add('playing');window.view={kind:'room',title:'Tool QA',owner:SELF,phase:'drawing',turn:0,rounds:10,token:1,remainingMs:0,seconds:0,duration:120,started:true,answer:'lighthouse',choices:[],hint:'',hintCount:0,value:10,artistValue:10,celebrating:false,winner:null,finishing:false,lines:[],messages:[],players:[{ship:SELF,name:'Host Name',score:0,solved:false},{ship:'~zod',name:'Guest',score:0,solved:false}],admin:{seconds:120,difficulty:'default',enabled:['default'],individual:[],custom:[]}};renderRoom(view)")
 page.wait_for_timeout(100);assert page.locator('.classic-positioned').count()==3
 page.locator('#settings-open').click();page.locator('#tab-drawing').click();page.locator('#remember-tools').uncheck();page.locator('#settings-close').click();page.evaluate('drawing.beginTurn()')
 assert page.evaluate("drawing.selected==='pen'&&drawing.color==='#000000'&&Number($('width').value)===6")
 assert page.evaluate("UrSketchStore.getItem(`ursketch.palettes.${SELF}.tools`)===null")
 page.locator('#settings-open').click();page.locator('#tab-drawing').click();page.locator('#remember-tools').check();page.locator('#reset-drawing-tools').click()
 assert page.evaluate("preferences.values.toolArrangement==='default'&&drawing.selected==='pen'&&Number($('width').value)===6")
 page.screenshot(path=str(ROOT/'artifacts/settings-drawing.png'))
 for width,height in [(1280,720),(800,600),(390,844)]:
  page.set_viewport_size({'width':width,'height':height})
  for tab in ['general','drawing','sound','themes']:
   page.locator('#tab-'+tab).click();expect(page.locator('#settings-'+tab)).to_be_visible()
   assert page.locator('#settings-dialog').evaluate('e=>e.scrollWidth<=e.clientWidth'),(width,tab)
 # Keyboard tab navigation and backgrounds matching the selected game theme.
 page.locator('#tab-general').focus();page.keyboard.press('ArrowRight');expect(page.locator('#tab-drawing')).to_be_focused()
 for theme in ['classic','terminal','spider-man']:
  page.locator('#tab-themes').click();page.locator('#theme-select').select_option(theme)
  assert page.evaluate("getComputedStyle($('settings-dialog')).backgroundImage===getComputedStyle(document.body).backgroundImage")
 page.locator('#settings-close').click()
 arrangementChecks=0
 for theme in page.locator('#theme-select option:not([disabled])').evaluate_all('es=>es.map(e=>e.value)'):
  page.locator('#theme-select').evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("change"));}',theme)
  for width,height,mobile in [(1280,720,False),(800,600,False),(390,844,True),(844,390,True)]:
   page.set_viewport_size({'width':width,'height':height});page.locator('#mobile-layout').evaluate('(e,m)=>{e.value=m?"mobile":"desktop";e.dispatchEvent(new Event("change"));}',mobile)
   for preset in ['default','top','bottom']:
    page.evaluate('preset=>{preferences.setToolArrangement(preset);fitCanvas();}',preset);page.wait_for_timeout(45)
    assert page.locator('.palette-panel').evaluate_all('es=>es.every(e=>{const r=e.getBoundingClientRect();return r.left>=-.1&&r.top>=-.1&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1;})'),(theme,width,height,preset,'palette outside viewport')
    assert page.locator('.palette-panel').evaluate_all('es=>{const rs=es.map(e=>e.getBoundingClientRect());return rs.every((a,i)=>rs.every((b,j)=>i===j||Math.min(a.right,b.right)-Math.max(a.left,b.left)<=1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<=1));}'),(theme,width,height,preset,'preset palettes overlap')
    arrangementChecks+=1
 page.set_viewport_size({'width':1280,'height':720});page.evaluate("preferences.setToolArrangement('default')")

 page.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{}}});inspectPlayer({ship:'~zod',name:'Short ID',avatar:null})")
 page.locator('#copy-player-ship').click();expect(page.locator('#profile-copy-status')).to_have_text('Urbit ID copied.')
 assert page.evaluate("$('copy-player-ship').getBoundingClientRect().left-$('player-profile-ship').getBoundingClientRect().right<=9")
 expect(page.locator('#profile-copy-status')).to_be_visible();page.screenshot(path=str(ROOT/'artifacts/profile-copy-feedback.png'))
 page.evaluate("navigator.clipboard.writeText=async()=>{throw new Error('Denied')};document.execCommand=()=>false")
 page.locator('#copy-player-ship').click();expect(page.locator('#profile-copy-status')).to_contain_text('Could not copy the Urbit ID')
 page.locator('#player-profile-dialog form button').click()
 page.evaluate("state=null;roomId='';UrSketchStore.removeItem(recoveryKey)")
 if installed:
  page.evaluate("drawing.select('brush');drawing.setColor('#ff0000');drawing.setWidth(17)")
  page.goto('http://127.0.0.1/apps/ursketch');page.locator('#settings-open').click();page.locator('#tab-drawing').click();page.locator('#reset-drawing-tools').click()
  page.goto('http://127.0.0.1/apps/ursketch/play');page.wait_for_function('connectionReady')
  assert page.evaluate("drawing.selected==='pen'&&drawing.color==='#000000'&&Number($('width').value)===6")
 assert not errors,errors
 report={'version':build['VERSION'],'installed':installed,'accessibleTabCount':page.locator('.settings-tabs [role=tab]').count(),'rememberToolsEnabledByDefault':True,'toolChoicesAndCustomPositionsSurviveReload':True,'rememberDisabledResetsNextTurn':True,'strokeDefaultAndReset':True,'allArrangementPresets':True,'themeViewportArrangementChecks':arrangementChecks,'dragOverCanvasHitTest':True,'settingsFitLaptopAndMobile':True,'dialogMatchesGameBackground':True,'copyAdjacentWithVisibleFeedback':True,'introResetAppliesOnReturnToGame':installed}
 (ROOT/'artifacts/tool-preferences-verification.json').write_text(json.dumps(report,indent=2)+'\n');print('PASS:',report);b.close()
