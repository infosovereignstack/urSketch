/+  *ursketch-types, aw=ursketch-wire
|%
+$  prior-state  [%3 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  archive-state  [%4 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) packed=(map @t @) trusted=(set [@p @t]) views=(map @t json) games=(map @t [round=@ud game=@t last=@t]) shares=(map @t [request=@ta at=@da])]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-gallery/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~sarhut, src ~sarhut, now now)
=/  initial=agent:gall  ~(. app bowl)
=/  shared-capture=json  (need (de:json:html '{"action":"capture","entry":{"id":"shared-free-0","host":"~sarhut","artist":"~zod","artists":[{"ship":"~zod","name":"First"},{"ship":"~nec","name":"Second"}],"room":"shared","round":0,"at":4000,"answer":"Free Draw","name":"First, Second","players":[{"ship":"~zod"},{"ship":"~nec"},{"ship":"~bud"}],"lines":[],"guesses":[]}}'))
=/  shared-result  (on-poke:initial %json !>(shared-capture))
?>  =(2 (lent -.shared-result))
=/  queued-agent=agent:gall  +.shared-result
=/  queued=archive-state  !<(archive-state on-save:queued-agent)
?>  ?=(~ packed.queued)
?>  =(2 (lent ~(tap by transfers.queued)))
=/  targets=(list @p)
  %+  turn  -.shared-result
  |=  c=card:agent:gall
  ?>  ?=([%pass * %agent * %poke %noun *] c)
  =/  outgoing=[%pass wire=wire %agent target=[ship @tas] %poke %noun envelope=vase]  c
  -.target.outgoing
?>  =((silt targets) (silt ~[~zod ~nec]))
::  Both contributors receive their own copy, with no spectator delivery.
=/  card=card:agent:gall  (snag 0 -.shared-result)
?>  ?=([%pass * %agent * %poke %noun *] card)
=/  out=[%pass wire=wire %agent target=[ship @tas] %poke %noun envelope=vase]  card
=/  local=agent:gall  ~(. app bowl(our -.target.out, src -.target.out))
=/  authorize=json  (need (de:json:html '{"action":"authorize","host":"~sarhut","room":"shared"}'))
=/  ready  (on-poke:local %json !>(authorize))
=/  receiver=agent:gall  ~(. +.ready bowl(our -.target.out, src ~sarhut))
=/  received  (on-poke:receiver %noun envelope.out)
=/  receiver=agent:gall  +.received
=/  data=archive-state  !<(archive-state on-save:receiver)
?>  (~(has by packed.data) '~sarhut-shared-free-0')
=/  spectator=agent:gall  ~(. receiver bowl(our ~bud, src ~sarhut))
?>  ?=(~ (mole |.((on-poke:spectator %noun envelope.out))))
[%noun 'PASS: Free Draw goes directly to every contributor ship, never spectators or the central archive; forged spectator receipt rejected']
