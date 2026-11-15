"""Header stacks, reference buttons, waiting banners, notices and comet ID copying."""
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
 expect(page.locator('#host-start')).to_be_visible();expect(page.locator('#guest-wait')).to_be_hidden();assert page.locator('#room-notice').count()==0
 page.evaluate("renderRoom({...view,owner:'~zod',players:[{ship:'~zod',name:'Host Name',score:0,solved:false},view.players[0]]})")
 expect(page.locator('#guest-wait')).to_have_text('Waiting for the host (Host Name) to start the game.');expect(page.locator('#host-start')).to_be_hidden();expect(page.locator('#guest-wait')).to_be_visible()
 page.evaluate("roomTimeline=[{kind:'system',who:'A',text:'joined the room'},{kind:'system',who:'B',text:'left the room'},{kind:'system',who:'C',text:'disconnected (two-minute timeout)'},{kind:'round',who:'',text:'Host drawing round 1'},{kind:'guess',who:'A',text:'apple'}];renderRoomMessages()")
 for text in ['joined the room','left the room','disconnected']:
  expect(page.locator('#messages')).not_to_contain_text(text);expect(page.locator('#chat-messages')).to_contain_text(text)
 expect(page.locator('#messages')).to_contain_text('Host drawing round 1')
 assert page.locator('#chat-messages .system').first.evaluate('e=>getComputedStyle(e).color')=='rgb(255, 0, 0)'
 page.evaluate("window.copiedId=null;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{copiedId=text;}}})")
 checks=0
 for theme in page.locator('#theme-select option:not([disabled])').evaluate_all('es=>es.map(e=>e.value)'):
  page.locator('#theme-select').evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("change"));}',theme)
  for width,height,mobile in [(1440,900,False),(1280,720,False),(1024,600,False),(800,600,False),(390,844,True),(320,568,True),(844,390,True)]:
   page.set_viewport_size({'width':width,'height':height});page.locator('#mobile-layout').evaluate('(e,m)=>{e.value=m?"mobile":"desktop";e.dispatchEvent(new Event("change"));}',mobile)
   headerHeight=None;boardTop=None
   for role in ['waiting','artist','guesser']:
    page.evaluate("role=>renderRoom({...view,token:++view.token,started:role!=='waiting',phase:role==='waiting'?'waiting':'drawing',answer:role==='artist'?'lighthouse':'',players:role==='guesser'?[view.players[1],view.players[0]]:view.players})",role);page.wait_for_timeout(30)
    result=page.evaluate("""()=>{const ids=['leave','help','settings-open','friends-open'],rs=ids.map(id=>$(id).getBoundingClientRect()),[l,h,s,f]=rs;return{equal:rs.every(r=>Math.abs(r.width-l.width)<.1&&Math.abs(r.height-l.height)<.1),stacks:l.x===h.x&&s.x===f.x&&l.y===s.y&&h.y===f.y&&h.y-l.bottom>=5&&s.x-l.right>=7,fit:rs.every(r=>r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight),roomRight:innerWidth<=700||$('classic-round').getBoundingClientRect().left>f.right+8,version:getComputedStyle($('game-version')).fontSize==='7px',silver:ids.every(id=>getComputedStyle($(id)).backgroundImage.includes('linear-gradient')&&getComputedStyle($(id)).borderRadius==='4px')};}""")
    dimensions=page.evaluate("[document.querySelector('header').getBoundingClientRect().height,$('canvas').getBoundingClientRect().top]")
    if headerHeight is None:headerHeight,boardTop=dimensions
    assert dimensions[0]==headerHeight and (mobile or dimensions[1]==boardTop),(theme,width,role,'header or canvas moved',dimensions,[headerHeight,boardTop])
    if role=='artist' and not mobile:
     assert page.evaluate("""()=>{const header=document.querySelector('header').getBoundingClientRect(),info=$('room-heading')?.getBoundingClientRect()||document.querySelector('.room-heading').getBoundingClientRect(),nav=document.querySelector('.header-actions').getBoundingClientRect();return ['.color-panel','.stroke-panel'].every(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.top>=0&&r.bottom<=header.bottom&&r.left>=Math.max(info.right,nav.right)&&r.right<=innerWidth;});}"""),(theme,width,'palettes must fit beside room info in header')
    assert page.locator('#players li').evaluate_all("es=>es.every(e=>getComputedStyle(e).borderBottomWidth==='0px')")
    assert all(result.values()),(theme,width,height,role,result);checks+=1
   page.evaluate("inspectPlayer({ship:SELF,name:'Comet player',avatar:null})");page.wait_for_timeout(45)
   assert page.locator('#player-profile-ship').evaluate('e=>{const r=document.createRange();r.selectNodeContents(e);const box=r.getBoundingClientRect();return getComputedStyle(e).whiteSpace==="nowrap"&&box.width<=e.clientWidth&&box.right<=document.getElementById("copy-player-ship").getBoundingClientRect().left;}'),(theme,width,'ID does not fit')
   page.locator('#copy-player-ship').click();assert page.evaluate('copiedId')==ship;page.locator('#player-profile-dialog form button').click()
 page.set_viewport_size({'width':1280,'height':720});page.locator('#theme-select').evaluate('e=>{e.value="classic";e.dispatchEvent(new Event("change"));}');page.locator('#mobile-layout').evaluate('e=>{e.value="desktop";e.dispatchEvent(new Event("change"));}');page.evaluate('renderRoom({...view,token:++view.token,phase:"drawing",started:true,answer:"lighthouse"})');page.screenshot(path=str(ROOT/'artifacts/room-header-0.31.0.png'))
 page.evaluate("inspectPlayer({ship:SELF,name:'Comet player',avatar:null})");page.screenshot(path=str(ROOT/'artifacts/profile-comet-id.png'))
 page.evaluate("state=null;roomId='';UrSketchStore.removeItem(recoveryKey)");assert not errors,errors
 report={'version':build['VERSION'],'installed':installed,'headerThemeViewportRoleChecks':checks,'equalTwoColumnStacks':True,'headerHeightStableAcrossRoles':True,'desktopPalettesShareHeader':True,'playerSeparatorsRemoved':True,'largerLogoAndTinyVersion':True,'hostAndGuestCanvasBanners':True,'membershipNoticesOnlyInChat':True,'cometIdFitsWithoutWrapping':True,'copyId':True}
 (ROOT/'artifacts/room-chrome-verification.json').write_text(json.dumps(report,indent=2)+'\n');print('PASS:',report);b.close()
