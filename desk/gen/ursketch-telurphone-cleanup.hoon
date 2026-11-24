::  Isolated agent simulation; never execute returned network/timer cards.
/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-telurphone/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now now, eny eny, sup (~(put by sup.bowl) *duct [~zod /stream/phone-test/~zod]))
=/  initial=agent:gall  ~(. app bowl)
=/  send
  |=  [a=agent:gall who=@p action=@t]
  ^-  (quip card:agent:gall agent:gall)
  =/  caller=agent:gall  ~(. a bowl(src who))
  =/  message=json  (obj:w ~[['action' s+action] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'cleanup'] ['token' n+'0'] ['title' s+'Cleanup test'] ['name' s+'Artist'] ['avatar' (obj:w ~[['body' s+'orange'] ['face' s+'neutral'] ['hat' s+'none']])]])
  (on-poke:caller %json !>(message))
=/  closed-facts
  |=  cards=(list card:agent:gall)
  ^-  @ud
  %-  lent
  %+  skim  cards
  |=  c=card:agent:gall
  ?.  ?=([%give %fact * %json *] c)  %.n
  =/  packet=json  !<(json +.+.+.+.c)
  =((text:w packet 'kind') 'telephone-closed')
=/  created  (send initial ~zod 'create')
=/  one=agent:gall  +.created
=/  joined  (send one ~nec 'join')
=/  two=agent:gall  +.joined
=/  departed  (send two ~zod 'leave')
=/  remaining=agent:gall  +.departed
=/  saved=state:t  !<(state:t on-save:remaining)
?>  (~(has by rooms.saved) 'phone-test')
?>  =(~nec owner:(~(got by rooms.saved) 'phone-test'))
=/  closed  (send remaining ~nec 'leave')
=/  empty=agent:gall  +.closed
=/  saved=state:t  !<(state:t on-save:empty)
?>  ?&(?=(~ ~(tap by rooms.saved)) ?=(~ ~(tap by leases.saved)) ?=(~ last.saved))
?>  =(1 (closed-facts -.closed))
?>  ?=(~ (mole |.((send empty ~nec 'join'))))
::  In-progress rooms retain away seats while occupied, then clear on the last departure.
=/  begun  (send two ~zod 'start')
=/  game=agent:gall  +.begun
=/  left  (send game ~zod 'leave')
=/  game=agent:gall  +.left
=/  game-state=state:t  !<(state:t on-save:game)
=/  occupied=room:t  (~(got by rooms.game-state) 'phone-test')
?>  ?&(?=(%playing phase.occupied) =(2 (lent players.occupied)))
=/  ended  (send game ~nec 'leave')
=/  game=agent:gall  +.ended
=/  ended-state=state:t  !<(state:t on-save:game)
?>  !(~(has by rooms.ended-state) 'phone-test')
=/  old-clock=agent:gall  ~(. game bowl(now deadline.occupied))
=/  old-alarm  (on-arvo:old-clock /turn/phone-test/[(scot %ud token.occupied)]/[(scot %da deadline.occupied)] [%behn %wake ~])
=/  after-alarm=agent:gall  +.old-alarm
?>  =(on-save:game on-save:after-alarm)
::  Canceled room creation is cleaned up on its existing two-minute lease.
=/  clock=agent:gall  ~(. one bowl(now (add now ~m2)))
=/  expired  (on-arvo:clock /lease/phone-test/~zod/[(scot %da (add now ~m2))] [%behn %wake ~])
=/  expired-agent=agent:gall  +.expired
=/  saved=state:t  !<(state:t on-save:expired-agent)
?>  !(~(has by rooms.saved) 'phone-test')
::  Outdated lease alarms do nothing; the first real expiry preserves the other player.
=/  clock=agent:gall  ~(. two bowl(now (add now ~m2)))
=/  stale  (on-arvo:clock /lease/phone-test/~zod/[(scot %da (add now ~m1))] [%behn %wake ~])
=/  stale-agent=agent:gall  +.stale
?>  =(on-save:two on-save:stale-agent)
=/  first  (on-arvo:clock /lease/phone-test/~zod/[(scot %da (add now ~m2))] [%behn %wake ~])
=/  survivor=agent:gall  +.first
=/  saved=state:t  !<(state:t on-save:survivor)
?>  (~(has by rooms.saved) 'phone-test')
=/  clock=agent:gall  ~(. survivor bowl(now (add now ~m2)))
=/  final  (on-arvo:clock /lease/phone-test/~nec/[(scot %da (add now ~m2))] [%behn %wake ~])
=/  final-agent=agent:gall  +.final
=/  saved=state:t  !<(state:t on-save:final-agent)
?>  !(~(has by rooms.saved) 'phone-test')
::  Startup sweeps historical empty rooms and their book-keeping, retaining occupied ones.
=/  person=person:t  ['Artist' ['orange' 'neutral' 'none'] %.y]
=/  ghost=room:t  (depart:t (fresh:t 'Old empty game' ~zod person) ~zod)
=.  ghost  ghost(phase %exhibit)
=/  live=room:t  (fresh:t 'Occupied' ~nec person)
=/  saved=state:t  *state:t
=.  saved  saved(rooms (~(gas by rooms.saved) ~[['ghost' ghost] ['occupied' live]]), leases (~(gas by leases.saved) ~[[['ghost' ~zod] (add now ~m2)] [['occupied' ~nec] (add now ~m2)]]), delivered (silt ~[['ghost' ~zod 1 10 ~zod] ['occupied' ~nec 1 20 ~nec]]), closing (silt ~[['ghost' 1] ['occupied' 1]]), last `[~zod 'ghost'])
=/  loaded  (on-load:initial !>(saved))
=/  loaded-agent=agent:gall  +.loaded
=/  pruned=state:t  !<(state:t on-save:loaded-agent)
?>  ?&(!(~(has by rooms.pruned) 'ghost') (~(has by rooms.pruned) 'occupied'))
?>  ?&(!(~(has by leases.pruned) ['ghost' ~zod]) (~(has by leases.pruned) ['occupied' ~nec]))
?>  ?&(!(~(has in delivered.pruned) ['ghost' ~zod 1 10 ~zod]) (~(has in delivered.pruned) ['occupied' ~nec 1 20 ~nec]))
?>  ?&(!(~(has in closing.pruned) ['ghost' 1]) (~(has in closing.pruned) ['occupied' 1]))
?>  ?=(~ last.pruned)
::  A closed remote room clears the receiving ship's saved rejoin pointer.
=/  saved=state:t  saved(last `[~nec 'phone-remote'])
=/  proxy-loaded  (on-load:initial !>(saved))
=/  proxy=agent:gall  +.proxy-loaded
=/  packet=json  (obj:w ~[['kind' s+'telephone-closed'] ['room' s+'phone-remote']])
=/  received  (on-agent:proxy /proxy/~nec/stream/phone-remote/~zod [%fact [%json !>(packet)]])
=/  received-agent=agent:gall  +.received
=/  pruned=state:t  !<(state:t on-save:received-agent)
?>  ?=(~ last.pruned)
[%noun 'PASS: last-leave deletion, occupied-room retention, closure notification, no resurrection, lease expiry, stale timer rejection, startup sweep, scoped bookkeeping cleanup and remote rejoin cleanup; no cards executed']
