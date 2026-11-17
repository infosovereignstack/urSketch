"""Feedback history, private answers, email drafts and shared support DM wiring."""
import json,os,re,runpy,sys,urllib.parse,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'));build=runpy.run_path(str(ROOT/'scripts/build.py'))
r=urllib.request.Request('http://127.0.0.1:12321',data=json.dumps({'source':{'dojo':'+code'},'sink':{'stdout':None}}).encode(),headers={'Content-Type':'application/json'})
code=re.search(r'[a-z]{6}(?:-[a-z]{6}){3}',json.load(urllib.request.urlopen(r,timeout=60))).group()
with sync_playwright() as p:
 b=p.chromium.launch();c=b.new_context(viewport={'width':1280,'height':720});assert c.request.post('http://127.0.0.1/~/login',form={'password':code}).ok;code=None
 current=c.request.get('http://127.0.0.1/apps/ursketch/play').text();ship=re.search(r"window.URSKETCH_SHIP='([^']+)'",current).group(1)
 from ship_store_fixture import isolate_preferences
 snapshot=isolate_preferences(c,ship)
 installed=os.environ.get('URSKETCH_INSTALLED')=='1'
 if not installed:
  c.route('**/apps/ursketch/play',lambda r:r.fulfill(content_type='text/html',body=build['html'].replace('URSKETCH_SHIP_VALUE',json.dumps(ship))))
  c.route('**/apps/ursketch',lambda r:r.fulfill(content_type='text/html',body=build['intro']))
  def media(r):
   a=next(a for a in build['assets'].values() if r.request.url.endswith(a['url']));r.fulfill(content_type=a['mime'],body=a['data'])
  c.route('**/apps/ursketch/media/**',media)
 page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1/apps/ursketch/play');page.wait_for_function('connectionReady');page.locator('#browser-settings').click();page.locator('#tab-themes').focus();page.keyboard.press('ArrowRight');expect(page.locator('#tab-feedback')).to_be_focused()
 expect(page.locator('#feedback-empty')).to_be_visible();assert not page.locator('#feedback-draft').get_attribute('href')
 page.locator('#settings-close').click()
 page.evaluate("""()=>{api.poke=async()=>{};gameAudio?.stop();gameAudio=null;social.presence=async()=>{};host=SELF;roomId='feedback-fixture';$('lobby').hidden=true;$('game').hidden=false;document.body.classList.add('playing');window.view={kind:'room',title:'Feedback QA',owner:SELF,phase:'drawing',turn:0,rounds:10,token:1,remainingMs:120000,seconds:120,duration:120,started:true,answer:'lighthouse',choices:[],hint:'',hintCount:0,value:10,artistValue:10,celebrating:false,winner:null,finishing:false,lines:[],messages:[],players:[{ship:SELF,name:'Artist',score:0,solved:false},{ship:'~nec',name:'Guest',score:0,solved:false}],admin:{seconds:120,difficulty:'default',enabled:['default'],individual:[],custom:[]}};renderRoom(view);}""")
 assert page.evaluate("JSON.parse(UrSketchStore.getItem('ursketch.feedback.words.v1'))")==['lighthouse']
 page.evaluate("renderRoom({...view,token:2,answer:'',players:[view.players[1],view.players[0]],messages:[{kind:'guess',text:'not the answer',who:'Guest'}]})")
 assert page.evaluate("JSON.parse(UrSketchStore.getItem('ursketch.feedback.words.v1'))")==['lighthouse']
 page.evaluate("renderRoom({...view,token:2,phase:'reveal',answer:'castle',players:[view.players[1],view.players[0]],messages:[{kind:'round-result',text:'Nobody found the word: \\\"castle\\\"',who:''}]})")
 assert page.evaluate("JSON.parse(UrSketchStore.getItem('ursketch.feedback.words.v1'))")[0]=='castle'
 page.evaluate("UrSketchFeedback.observe({phase:'drawing',answer:'',players:[{ship:'~nec'}]},[{kind:'found-word',text:'You found the word: bicycle!'}])")
 assert page.evaluate("JSON.parse(UrSketchStore.getItem('ursketch.feedback.words.v1'))")[0]=='bicycle'
 page.evaluate("for(let i=0;i<12;i++)UrSketchFeedback.observe({phase:'reveal',answer:'word '+i});UrSketchFeedback.observe({phase:'reveal',answer:'word 11'})")
 expected=['word '+str(i) for i in range(11,1,-1)];assert page.evaluate("JSON.parse(UrSketchStore.getItem('ursketch.feedback.words.v1'))")==expected
 page.locator('#settings-open').click();page.locator('#tab-feedback').click();assert page.locator('#feedback-word option').all_text_contents()==expected
 page.locator('#feedback-word').select_option('word 11')
 for reason in ['hard','misspelled','other']:
  page.locator('#feedback-reason').select_option(reason)
  if reason=='other':
   assert not page.locator('#feedback-draft').get_attribute('href');page.locator('#feedback-text').fill('<b>Literal text & symbols</b>\n'+'x'*600)
   # Programmatic changes also enforce the limit, independent of browser maxlength.
   page.locator('#feedback-text').evaluate("e=>{e.value='<b>Literal text & symbols</b>\\n'+'x'.repeat(600);e.dispatchEvent(new Event('input'))}")
   assert len(page.locator('#feedback-text').input_value())==500
  href=page.locator('#feedback-draft').get_attribute('href');url=urllib.parse.urlparse(href);query=urllib.parse.parse_qs(url.query);assert url.path=='support@ursketch.net' and 'Word: word 11' in query['body'][0]
  if reason=='other':assert '<b>Literal text & symbols</b>' in query['body'][0] and not page.locator('#feedback-custom b').count()
 assert page.locator('a[href="mailto:support@ursketch.net"]').count()==1
 # Do not launch an email client or send any message while testing.
 page.locator('#feedback-draft').evaluate("e=>e.addEventListener('click',event=>event.preventDefault())");page.locator('#feedback-draft').click();expect(page.locator('#feedback-status')).to_contain_text('Send the draft there')
 page.evaluate('window.originalOpen=window.open;window.open=()=>null;void 0');page.locator('#feedback-dm').click();expect(page.locator('#feedback-dm-status')).to_contain_text('Allow pop-ups')
 page.evaluate("window.open=originalOpen;window.originalDm=openGroupsDm;window.dmTargets=[];openGroupsDm=async ship=>{dmTargets.push(ship)};void 0")
 page.locator('#feedback-dm').click();page.wait_for_function("dmTargets.length===1");assert page.evaluate('dmTargets')==['~sarhut'];page.evaluate('openGroupsDm=originalDm;void 0')
 for width,height in [(1280,720),(800,600),(390,844)]:
  page.set_viewport_size({'width':width,'height':height});assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
  for sel in ['#settings-close','#settings-save','#tab-feedback']:
   box=page.locator(sel).bounding_box();assert box and box['x']>=0 and box['y']>=0 and box['x']+box['width']<=width and box['y']+box['height']<=height
 page.screenshot(path=str(ROOT/'artifacts/feedback-mobile.png'))
 page.evaluate('UrSketchStore.flush()');assert json.loads(snapshot['data']['ursketch.feedback.words.v1'])==expected
 # A clean browser gets the history from the same simulated ship API, without localStorage.
 other=b.new_context(storage_state=c.storage_state());other_snapshot=isolate_preferences(other,ship);other_snapshot['data'].update(snapshot['data'])
 if not installed:other.route('**/apps/ursketch',lambda r:r.fulfill(content_type='text/html',body=build['intro']))
 q=other.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.goto('http://127.0.0.1/apps/ursketch');q.locator('#settings-open').click();q.locator('#tab-feedback').click();assert q.locator('#feedback-word option').all_text_contents()==expected
 assert q.evaluate("typeof openGroupsDm==='function'");assert not errors,errors
 b.close();print('PASS: disclosed-answer history, last ten, ship restore, safe/limited mailto drafts, shared support DM and desktop/mobile/intro settings')
