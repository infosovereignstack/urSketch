"""Real two-ship ownership, team commands, membership lifetime and score aggregation."""
import json,re,runpy,sys,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'));build=runpy.run_path(str(ROOT/'scripts/build.py'))
def dojo(port,cmd):
 r=urllib.request.Request(f'http://127.0.0.1:{port}',data=json.dumps({'source':{'dojo':cmd},'sink':{'stdout':None}}).encode(),headers={'Content-Type':'application/json'});return json.load(urllib.request.urlopen(r,timeout=60))
assert dojo(12322,'our').strip()=='~zod' and dojo(12323,'our').strip()=='~nec'
with sync_playwright() as p:
 b=p.chromium.launch();pages=[];errors=[]
 for ship,http,lens in [('~zod',18080,12322),('~nec',18081,12323)]:
  c=b.new_context(viewport={'width':1280,'height':800});origin=f'http://127.0.0.1:{http}';code=re.search(r'[a-z]{6}(?:-[a-z]{6}){3}',dojo(lens,'+code')).group();assert c.request.post(origin+'/~/login',form={'password':code}).ok;code=None
  html=build['html'].replace('URSKETCH_SHIP_VALUE',json.dumps(ship)).replace(json.loads((ROOT/'web/discovery-config.json').read_text())['host'],'~zod');c.route('**/apps/ursketch/play',lambda r,request,html=html:r.fulfill(content_type='text/html',body=html))
  def media(r):
   a=next(a for a in build['assets'].values() if r.request.url.endswith(a['url']));r.fulfill(content_type=a['mime'],body=a['data'])
  c.route('**/apps/ursketch/media/**',media);q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.goto(origin+'/apps/ursketch/play');q.wait_for_function('connectionReady');pages.append(q)
 h,g=pages;h.locator('#create-open').click();h.locator('#title').fill('Undo and teams '+str(time.time_ns()));h.locator('#create-form button.primary').click();expect(h.locator('#game')).to_be_visible(timeout=30000);rid=h.evaluate('roomId')
 g.evaluate('async rid=>{await browse("~zod");await joinRoom(rid)}',rid);g.wait_for_function('state?.players.length===2',timeout=30000);h.wait_for_function('state?.players.length===2')
 def draw(q,id,x):q.evaluate("([id,x])=>api.poke('draw',{encoding:1,lines:[UrSketchWire.pack({kind:'stroke',color:'#000000',width:6,x1:x,y1:30,x2:x+10,y2:40,opacity:100,filled:false,seed:0,id})]})",[id,x])
 draw(h,'alpha:1',10);draw(g,'beta:1',40);draw(h,'alpha:2',20);draw(g,'beta:2',50)
 h.wait_for_function('state.lines.length===4');g.wait_for_function('state.lines.length===4');h.evaluate("api.poke('undo')")
 for q in pages:q.wait_for_function("state.lines.length===2&&state.lines.every(l=>UrSketchWire.unpack(l).id.startsWith('beta:'))")
 g.evaluate("api.poke('undo')")
 for q in pages:q.wait_for_function('state.lines.length===0')
 print('PASS: interleaved whole-action undo stays with its authenticated ship',flush=True)
 def team(q,text):
  q.evaluate("selectChat('chat',true)");q.locator('#guess').fill(text);q.locator('#guess').press('Enter')
 team(h,'/team Silly People');h.wait_for_function("state.players.find(p=>p.ship==='~zod').team==='Silly People'")
 team(g,'/team silly people')
 for q in pages:q.wait_for_function("state.players.every(p=>p.team==='Silly People')&&state.teams.length===1")
 h.locator('#start').click();h.wait_for_function("state.phase==='drawing'&&state.answer.length>0");answer=h.evaluate('state.answer');g.evaluate("selectChat('game',true)");g.locator('#guess').fill(answer);g.locator('#guess').press('Enter')
 for q in pages:q.wait_for_function("state.teams[0].score===20")
 team(h,'/team Cats');h.wait_for_function('state.teams.length===2');g.locator('#leave').click();expect(g.locator('#lobby')).to_be_visible();h.wait_for_function("state.players.length===1&&state.teams.length===1&&state.teams[0].name==='Cats'")
 g.evaluate('async rid=>{await browse("~zod");await joinRoom(rid)}',rid);h.wait_for_function("state.players.length===2&&!state.players.find(p=>p.ship==='~nec').team")
 assert h.evaluate("state.players.find(p=>p.ship==='~nec').score") == 10
 team(h,'/team');h.wait_for_function('state.teams.length===0')
 for q in reversed(pages):q.locator('#leave').click();expect(q.locator('#lobby')).to_be_visible()
 assert not errors,errors;b.close();print('PASS: remote team commands, case folding, shared scores, last-member pruning and score-preserving rejoin without stale teams')
