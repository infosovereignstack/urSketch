"""Join/open only the requested public Lounge in real installed Groups.

The guard blocks message sending and rejects any unrelated group-join target.
The test keeps the requested Lounge membership; it never sends chat messages.
"""
import json,os,re,runpy,sys,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'));build=runpy.run_path(str(ROOT/'scripts/build.py'));installed=os.environ.get('URSKETCH_INSTALLED')=='1'
GROUP='~sarhut/v1ptuanl';PATH='/apps/groups/group/~sarhut%2Fv1ptuanl'
r=urllib.request.Request('http://127.0.0.1:12321',data=json.dumps({'source':{'dojo':'+code'},'sink':{'stdout':None}}).encode(),headers={'Content-Type':'application/json'});code=re.search(r'[a-z]{6}(?:-[a-z]{6}){3}',json.load(urllib.request.urlopen(r,timeout=30))).group()
with sync_playwright() as p:
 b=p.chromium.launch();c=b.new_context(viewport={'width':1280,'height':720});assert c.request.post('http://127.0.0.1/~/login',form={'password':code}).ok;code=None
 current=c.request.get('http://127.0.0.1/apps/ursketch/play').text();ship=re.search(r"window.URSKETCH_SHIP='([^']+)'",current).group(1)
 if not installed:c.route('**/apps/ursketch/play',lambda route:route.fulfill(content_type='text/html',body=build['html'].replace('URSKETCH_SHIP_VALUE',json.dumps(ship))))
 joined=[];messages=[]
 def guard(route):
  if route.request.method=='PUT':
   for a in route.request.post_data_json or []:
    if a.get('action')!='poke':continue
    if a.get('mark')=='group-join':
     assert a.get('app')=='groups' and a.get('json')=={'flag':GROUP,'join-all':True},a
     joined.append(a['json'])
    if a.get('app') in ['chat','channels'] and a.get('mark','').startswith(('chat-dm-action','chat-club-action','channel-action','chat-dm-rsvp')):
     messages.append(a.get('mark'));route.abort();return
  route.continue_()
 c.route('**/~/channel/**',guard)
 before=GROUP in c.request.get('http://127.0.0.1/~/scry/groups/v3/groups.json').json()
 page=c.new_page();page.goto('http://127.0.0.1/apps/ursketch/play');page.wait_for_function('connectionReady');page.locator('#browser-friends').click()
 with page.expect_popup() as opening:page.locator('#ursketch-lounge').click()
 tab=opening.value
 tab.wait_for_url('**'+PATH,timeout=150000);expect(tab.get_by_text('urSketch Lounge',exact=True).first).to_be_visible(timeout=45000)
 assert ship in c.request.get('http://127.0.0.1/~/scry/groups/v3/groups.json').json()[GROUP]['seats']
 assert tab.evaluate('window.opener===null');assert len(joined)==(0 if before else 1);assert not messages,messages
 expect(page.locator('#ursketch-lounge')).not_to_have_attribute('aria-busy','true');tab.close()
 count=len(joined)
 with page.expect_popup() as again:page.locator('#ursketch-lounge').click()
 tab=again.value;tab.wait_for_url('**'+PATH,timeout=45000);assert len(joined)==count;tab.close()
 page.evaluate('window.savedOpen=window.open;window.open=()=>null');page.locator('#ursketch-lounge').click();expect(page.locator('#toast')).to_contain_text('Allow pop-ups');assert len(joined)==count
 report={'version':build['VERSION'],'installedUrSketch':installed,'realGroups':True,'group':GROUP,'memberBefore':before,'memberAfter':True,'nativeJoinRequests':len(joined),'correctGroupVisible':True,'existingMembershipReused':True,'popupBlockedFeedback':True,'messagesSent':len(messages)}
 (ROOT/'artifacts'/('lounge-installed-verification.json' if installed else 'lounge-native-verification.json')).write_text(json.dumps(report,indent=2)+'\n');print('PASS:',report);b.close()
