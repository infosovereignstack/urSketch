"""Client teams, viewer-only Garfield avatars, turn tools and category settings."""
import json,os,re,runpy,sys,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'));build=runpy.run_path(str(ROOT/'scripts/build.py'))
r=urllib.request.Request('http://127.0.0.1:12321',data=json.dumps({'source':{'dojo':'+code'},'sink':{'stdout':None}}).encode(),headers={'Content-Type':'application/json'})
code=re.search(r'[a-z]{6}(?:-[a-z]{6}){3}',json.load(urllib.request.urlopen(r,timeout=60))).group()
with sync_playwright() as p:
 b=p.chromium.launch();c=b.new_context(viewport={'width':1280,'height':800});assert c.request.post('http://127.0.0.1/~/login',form={'password':code}).ok;code=None
 current=c.request.get('http://127.0.0.1/apps/ursketch/play').text();ship=re.search(r"window.URSKETCH_SHIP='([^']+)'",current).group(1)
 from ship_store_fixture import isolate_preferences
 saved=isolate_preferences(c,ship)
 if os.environ.get('URSKETCH_INSTALLED')!='1':c.route('**/apps/ursketch/play',lambda r:r.fulfill(content_type='text/html',body=build['html'].replace('URSKETCH_SHIP_VALUE',json.dumps(ship))))
 def media(r):
  a=next(a for a in build['assets'].values() if r.request.url.endswith(a['url']));r.fulfill(content_type=a['mime'],body=a['data'])
 c.route('**/apps/ursketch/media/**',media)
 def read_only_channel(r):
  if r.request.method=='PUT':
   actions=r.request.post_data_json or []
   filtered=[a for a in actions if a.get('action')!='poke']
   if len(filtered)!=len(actions):r.continue_(post_data=json.dumps(filtered));return
  r.continue_()
 c.route('**/~/channel/**',read_only_channel)
 q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.goto('http://127.0.0.1/apps/ursketch/play');q.wait_for_function('connectionReady')
 q.evaluate("""()=>{api.poke=async(action,data)=>{pokes.push({action,...data});};window.pokes=[];gameAudio?.stop();gameAudio=null;social.presence=async()=>{};host=SELF;roomId='features-fixture';$('lobby').hidden=true;$('game').hidden=false;document.body.classList.add('playing');window.view={kind:'room',title:'QA',owner:SELF,phase:'waiting',turn:0,rounds:10,token:1,remainingMs:0,seconds:0,duration:120,started:false,teamsEnabled:true,answer:'',choices:[],hint:'',hintCount:0,value:10,artistValue:10,celebrating:false,winner:null,finishing:false,lines:[],messages:[],players:[{ship:SELF,name:'Me',score:30,solved:false,avatar:{body:'pink',face:'arlene',hat:'daisy'},team:'Silly People'},{ship:'~nec',name:'Guest',score:10,solved:false,avatar:{body:'white',face:'alien',hat:'wizard-hat'}}],admin:{seconds:120,difficulty:'default',enabled:['default'],individual:[],custom:[]}};renderRoom(view);}""")
 q.locator('#settings-open').click();q.locator('#tab-drawing').click();expect(q.locator('#reset-turn-tools')).to_be_checked();q.locator('#settings-close').click()
 q.evaluate("drawing.select('brush');drawing.setColor('#ff0000');drawing.setWidth(11);renderRoom({...view,phase:'drawing',answer:'stamp',started:true})")
 assert q.evaluate("drawing.selected==='pen'&&drawing.color==='#000000'&&Number($('width').value)===11")
 q.locator('#settings-open').click();q.locator('#tab-drawing').click();q.locator('#reset-turn-tools').uncheck();q.locator('#settings-close').click()
 q.evaluate("drawing.select('brush');drawing.setColor('#ff0000');renderRoom({...state,token:2})");assert q.evaluate("drawing.selected==='brush'&&drawing.color==='#ff0000'")
 q.locator('#settings-open').click();q.locator('#tab-drawing').click();q.locator('#reset-turn-tools').check();q.locator('#tab-themes').click();q.locator('#theme-select').select_option('garfield');q.locator('#settings-close').click()
 assert q.locator('#players li[data-ship="~nec"] image').evaluate_all("es=>es.map(e=>e.dataset.partId)")==['orange','garfield']
 assert q.locator('#players li.me image').evaluate_all("es=>es.map(e=>e.dataset.partId)")==['pink','arlene','daisy']
 assert q.evaluate("state.players[1].avatar.body==='white'&&state.players[1].avatar.hat==='wizard-hat'")
 expect(q.locator('#players li.me .player-team')).to_have_text('Silly People')
 q.evaluate("inspectPlayer(state.players[1])");assert q.locator('#player-profile-avatar image').evaluate_all("es=>es.map(e=>e.dataset.partId)")==['orange','garfield'];q.locator('#player-profile-dialog form button').click()
 q.locator('#settings-open').click();q.locator('#tab-themes').click();q.locator('#theme-select').select_option('classic');q.locator('#tab-general').click();q.locator('#reduce-motion').check();expect(q.locator('label').filter(has=q.locator('#reduce-motion'))).to_contain_text('Turn off fireworks animation')
 q.locator('#tab-sound').click();assert q.locator('#settings-sound input[type=range]').count()==5
 for id,value,key in [('sound-volume',50,'volume'),('events-volume',30,'eventsVolume'),('fireworks-volume',20,'fireworksVolume'),('social-volume',40,'socialVolume'),('theme-volume',25,'themeVolume')]:
  q.locator('#'+id).evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input"))}',value);assert q.evaluate('(key)=>preferences.values[key]',key)==value
 assert q.locator('#audio-output').bounding_box()['y']>q.locator('#theme-volume').bounding_box()['y']
 q.screenshot(path=str(ROOT/'artifacts/sound-categories.png'));q.locator('#settings-close').click()
 assert q.locator('#players li[data-ship="~nec"] image').evaluate_all("es=>es.map(e=>e.dataset.partId)")==['white','alien','wizard-hat']
 q.evaluate("renderRoom({...state,token:3});selectChat('chat',true)");assert q.evaluate("drawing.selected==='pen'&&drawing.color==='#000000'")
 for text,team in [('/team Silly People','Silly People'),('/team','')]:
  q.locator('#guess').fill(text);q.locator('#guess').press('Enter');q.wait_for_function('(n)=>pokes.length>=n',arg=1);assert q.evaluate('pokes.pop()')=={'action':'team','team':team}
 q.evaluate("renderRoom({...state,phase:'finished',token:4,remainingMs:40000,seconds:40,celebrating:true,winner:{name:'Me',score:30},teamWinners:[{name:'Silly People',score:40}]})")
 expect(q.locator('.finale-team')).to_have_text('Team Silly People wins with 40 points!');assert q.locator('.finale-team').evaluate('e=>parseFloat(getComputedStyle(e).fontSize)')<q.locator('.finale-winner').evaluate('e=>parseFloat(getComputedStyle(e).fontSize)')
 q.wait_for_timeout(500);assert q.locator('#game-finale canvas').evaluate('c=>{const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;return d.every((v,i)=>i%4===3||v===0)}')
 q.evaluate('UrSketchStore.flush()');settings=json.loads(saved['data']['ursketch.settings.v1']);assert settings['resetTurnTools'] and settings['disableFireworks'] and settings['themeVolume']==25
 assert not errors,errors;b.close();print('PASS: turn reset on/off, local Garfield avatars/profile, team commands/badges/finale, fireworks-only switch and five saved sliders')
