/+  *ursketch-types, ursketch-game, ursketch-room-extras, fb=ursketch-feedback, rl=ursketch-room-log
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
|^
=/  r=room  (fresh:ursketch-game 'Log privacy test' ~zod)
=/  previous=state-18  [%18 (~(put by *(map @t room)) 'room-test' r) ~ ~ ~ ~ ~ ~ ~ ~ ~ ~]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch/hoon))
=/  present=@da  now
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our p.bek, src ~zod, now present)
=/  initial=agent:gall  ~(. app bowl)
=/  loaded  (on-load:initial !>(previous))
=/  active=agent:gall  +.loaded
=/  before  (on-poke:active %json !>((payload p.bek 'chat' 'before joining')))
=/  earlier=agent:gall  +.before
?>  =(1 (lent (messages earlier bowl)))
=/  guest=agent:gall  ~(. earlier bowl(src ~nec))
=/  entered  (on-poke:guest %json !>((payload p.bek 'join' '')))
=/  joined=agent:gall  +.entered
=/  guest-messages=(list json)  (messages joined bowl(src ~nec))
?>  !(lien guest-messages |=(m=json =((text m 'text') 'before joining')))
?>  (lien (messages joined bowl) |=(m=json =((text m 'text') 'before joining')))
=/  owner=agent:gall  ~(. joined bowl)
=/  sent  (on-poke:owner %json !>((payload p.bek 'chat' 'after joining')))
=/  current=agent:gall  +.sent
=/  checkpoint=vase  on-save:current
=/  recovered  (on-load:current checkpoint)
=.  current  +.recovered
?>  !(lien (messages current bowl(src ~nec)) |=(m=json =((text m 'text') 'before joining')))
?>  (lien (messages current bowl(src ~nec)) |=(m=json =((text m 'text') 'after joining')))
?>  ?=(~ (messages current bowl(src ~nec, now (add present ~h1))))
=/  started  (on-poke:current %json !>((payload p.bek 'start' '')))
=/  playing=agent:gall  +.started
=/  later=(list json)  (messages playing bowl(src ~nec, now (add present ~h1)))
?>  ?&((gth (lent later) 0) !(lien later |=(m=json =((text m 'kind') 'chat'))))
=/  leaver=agent:gall  ~(. playing bowl(src ~nec))
=/  left  (on-poke:leaver %json !>((payload p.bek 'leave' '')))
=/  away=agent:gall  +.left
=/  returned  (on-poke:away %json !>((payload p.bek 'join' '')))
=/  rejoined=agent:gall  +.returned
?>  !(lien (messages rejoined bowl(src ~nec)) |=(m=json ?|(=((text m 'text') 'before joining') =((text m 'text') 'after joining'))))
[%noun 'PASS: actual host omits history for new/rejoining players, retains existing readers, exports future chat, expires chat after an hour and preserves game messages and join boundaries across reloads; no cards executed']
++  messages
  |=  [a=agent:gall b=bowl:gall]
  ^-  (list json)
  =/  viewer=agent:gall  ~(. a b)
  =/  response  (on-watch:viewer /room/room-test/[(scot %p src.b)])
  =/  c=card:agent:gall  (head -.response)
  ?>  ?=([%give %fact * %json *] c)
  =/  event=[%give %fact paths=(list path) %json payload=vase]  !<([%give %fact paths=(list path) %json payload=vase] !>(c))
  =/  j=json  !<(json payload.event)
  ?>  ?=(%o -.j)
  =/  ms=json  (need (~(get by p.j) 'messages'))
  ?>  ?=(%a -.ms)
  p.ms
++  text
  |=  [j=json key=@t]
  ^-  @t
  ?>  ?=(%o -.j)
  (so:dejs:format (need (~(get by p.j) key)))
++  payload
  |=  [host=@p action=@t value=@t]
  ^-  json
  [%o (~(gas by *(map @t json)) ~[['host' s+(scot %p host)] ['room' s+'room-test'] ['action' s+action] ['text' s+value]])]
+$  global-message  [who=@p label=@t text=@t at=@da]
+$  state-18  [%18 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p))]
--
