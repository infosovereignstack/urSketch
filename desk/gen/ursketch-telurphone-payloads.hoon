::  Read-only diagnostic: invoke the agent with synthetic state, never execute cards.
/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-telurphone/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now now, eny eny)
=/  initial=agent:gall  ~(. app bowl)
=/  person=person:t  ['Artist' ['orange' 'neutral' 'none'] %.y]
=/  ink=(list line)
  %+  turn  (gulf 0 1.999)
  |=  i=@ud
  ['#000000' 3 (mod i 1.000) (mod i 700) (mod +(i) 1.000) (mod +(i) 700) %stroke 100 %.n 0 (cat 3 'stroke:' (scot %ud i))]
=/  chain=(list entry:t)
  ~[[~nec 'Second' avatar.person %text 'A sleepy cat' ~ 1.000 700] [~bud 'Third' avatar.person %drawing '' ink 1.000 700]]
=/  r=room:t  (fresh:t 'Payload test' ~zod person)
=.  r  r(players ~[~zod ~nec ~bud], people (~(gas by people.r) ~[[~nec person] [~bud person]]), phase %playing, round 2, token 3, deadline (add now ~s40), offsets ~[0 1 2], albums (~(put by albums.r) ~nec chain))
=/  state=state:t  *state:t
=.  state  state(rooms (~(put by rooms.state) 'phone-test' r))
=/  restored  (on-load:initial !>(state))
=/  active=agent:gall  +.restored
=/  send
  |=  [a=agent:gall action=@t token=@ud extra=(list [@t json])]
  ^-  (quip card:agent:gall agent:gall)
  =/  message=json  (obj:w (welp ~[['action' s+action] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'diagnostic'] ['name' s+'Artist'] ['avatar' (avatar-json:t avatar.person)] ['token' (numb:w token)]] extra))
  (on-poke:a %json !>(message))
=/  snapshots
  |=  cards=(list card:agent:gall)
  ^-  (list json)
  %+  murn  cards
  |=  c=card:agent:gall
  ?.  ?=([%give %fact * %json *] c)  ~
  =/  value=json  !<(json +.+.+.+.c)
  ?.  =((text:w value 'kind') 'telephone-room')  ~
  `value
=/  saved  (send active 'text' 3 ~[['text' s+'A cat']])
=/  full=(list json)  (snapshots -.saved)
?>  =(1 (lent full))
=/  response=json  (head full)
?>  ?=(%o -.response)
=/  prompt=json  (need (~(get by p.response) 'prompt'))
?>  =(2.000 (lent (array:w prompt 'lines')))
=/  full-bytes=@ud  (met 3 (en:json:html response))
=/  lite=json  (view:t r ~zod now %.n)
=/  lite-bytes=@ud  (met 3 (en:json:html lite))
::  A heartbeat with an in-flight delta also requests the entire drawing again.
=/  d=draft:t  empty-draft:t
=/  r=room:t  r(round 1, deadline (add now ~s150), drafts (~(put by drafts.r) ~zod d(lines ink)))
=.  state  state(rooms (~(put by rooms.state) 'phone-test' r))
=/  loaded  (on-load:initial !>(state))
=/  drawing=agent:gall  +.loaded
=/  heartbeat  (send drawing 'heartbeat' 3 ~[['lineCount' (numb:w 1.920)]])
=/  retries=(list json)  (snapshots -.heartbeat)
?>  =(1 (lent retries))
=/  heartbeat-bytes=@ud  (met 3 (en:json:html (head retries)))
:-  %noun
:~  ['commands-in-predecessor' 2.000]
    ['text-autosave-full-snapshot-json-bytes' full-bytes]
    ['equivalent-status-json-bytes' lite-bytes]
    ['text-autosave-json-noun-jam-bytes' (met 3 (jam response))]
    ['equivalent-status-json-noun-jam-bytes' (met 3 (jam lite))]
    ['typed-command-list-jam-bytes' (met 3 (jam ink))]
    ['heartbeat-while-80-commands-in-flight-json-bytes' heartbeat-bytes]
    ['cards-executed' %.n]
==
