"""Keep browser-only layout tests from writing fixtures into a real ship's preferences."""
import json

def isolate_preferences(context,ship):
 snapshot={'ship':ship,'name':ship,'avatar':None,'data':{}}
 try:
  response=context.request.get('http://127.0.0.1/apps/ursketch/profile')
  if response.ok:
   profile=response.json();snapshot.update({key:profile[key] for key in ['name','avatar'] if key in profile})
 except Exception:pass
 def preferences(route):
  if route.request.method=='POST':
   for key,value in (route.request.post_data_json or {}).items():
    if value is None:snapshot['data'].pop(key,None)
    else:snapshot['data'][key]=value
  route.fulfill(content_type='application/json',body=json.dumps(snapshot))
 context.route('**/apps/ursketch/preferences',preferences)
 context.route('**/apps/ursketch/preferences.js',lambda r:r.fulfill(content_type='application/javascript',body='window.URSKETCH_SAVED_DATA='+json.dumps(snapshot)+';'))
 def profile(route):
  if route.request.method=='POST':snapshot['name']=route.request.post_data_json['name']
  route.fulfill(content_type='application/json',body=json.dumps(snapshot))
 context.route('**/apps/ursketch/profile',profile)
 return snapshot
