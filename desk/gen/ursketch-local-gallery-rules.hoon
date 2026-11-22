/+  *ursketch-types, aw=ursketch-wire
|%
+$  prior-state  [%3 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  archive-state  [%4 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) packed=(map @t @) trusted=(set [@p @t]) views=(map @t json) games=(map @t [round=@ud game=@t last=@t]) shares=(map @t [request=@ta at=@da])]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-gallery/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now now)
=/  initial=agent:gall  ~(. app bowl)
=/  save=json  (need (de:json:html '{"action":"local-capture","entry":{"id":"solo-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","host":"~zod","artist":"~zod","room":"solo","round":0,"at":1000,"answer":"Free Draw","name":"Artist","players":[],"lines":[],"guesses":[],"snapshot":"data:image/png;base64,iVBORw0KGgo=","thumbnail":"data:image/png;base64,iVBORw0KGgo="}}'))
?>  ?=(%o -.save)
=/  payload=json  (need (~(get by p.save) 'entry'))
?>  ?=(%o -.payload)
=/  lines=(list line)
  (turn (gulf 0 499) |=(n=@ud ['#000000' 3 n (mod n 700) +(n) (mod +(n) 700) %stroke 100 %.n 0 'stroke-1']))
=.  payload  [%o (~(put by p.payload) 'lines' a+(turn lines pack:aw))]
=.  save  [%o (~(put by p.save) 'entry' payload)]
=/  saved  (on-poke:initial %json !>(save))
?>  ?=(~ -.saved)
=/  owner=agent:gall  +.saved
=/  data=archive-state  !<(archive-state on-save:owner)
=/  ident=@t  'solo-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
?>  (~(has by packed.data) ident)
?>  ?&(?=(~ archives.data) ?=(~ images.data) ?=(~ transfers.data) ?=(~ snapshots.data))
=/  atom=@  (~(got by packed.data) ident)
=/  record=[meta=json commands=@]  ;;([meta=json commands=@] (cue atom))
?>  =(lines ;;((list line) (cue commands.record)))
?>  ?=(%o -.meta.record)
?>  !(~(has by p.meta.record) 'lines')
?>  !(~(has by p.meta.record) 'snapshot')
?>  !(~(has by p.meta.record) 'thumbnail')
?>  (lth (met 3 atom) (met 3 (en:json:html payload)))
=/  reloaded  (on-load:owner on-save:owner)
=/  reloaded-agent=agent:gall  +.reloaded
=/  again=archive-state  !<(archive-state on-save:reloaded-agent)
?>  =(packed.data packed.again)
?>  ?=(~ -.reloaded)
::  v3 local PNGs migrate to compact commands; explicitly published images stay.
=/  prior=prior-state  [%3 (~(put by *(map @t json)) ident payload) ~ (~(put by *(map @t octs)) 'posted-image' [3 1]) ~ ~ ~ ~ ~]
=/  migrated  (on-load:initial !>(prior))
=/  migrated-agent=agent:gall  +.migrated
=/  migrated-state=archive-state  !<(archive-state on-save:migrated-agent)
?>  (~(has by packed.migrated-state) ident)
?>  (~(has by images.migrated-state) 'posted-image')
?>  ?&(?=(~ transfers.migrated-state) ?=(~ snapshots.migrated-state))
::  Host queues delivery to the artist, not to the public image host.
=/  host=agent:gall  ~(. app bowl(our ~nec, src ~nec))
=/  capture=json  (need (de:json:html '{"action":"capture","entry":{"id":"room-1","host":"~nec","artist":"~zod","room":"room","round":1,"at":1000,"answer":"wire","name":"Artist","players":[{"ship":"~zod"}],"lines":[],"guesses":[]}}'))
=/  queued  (on-poke:host %json !>(capture))
=/  sender=agent:gall  +.queued
=/  outgoing-card=card:agent:gall  (snag 0 -.queued)
?>  ?=([%pass * %agent * %poke %noun *] outgoing-card)
=/  outgoing=[%pass wire=wire %agent target=[ship @tas] %poke %noun envelope=vase]  outgoing-card
?>  =(target.outgoing [~zod %ursketch-gallery])
=/  receiver=agent:gall  ~(. initial bowl(src ~nec))
::  Unsolicited foreign archive injection fails.
?>  ?=(~ (mole |.((on-poke:receiver %noun envelope.outgoing))))
=/  authorize=json  (need (de:json:html '{"action":"authorize","host":"~nec","room":"room"}'))
=/  authorized  (on-poke:initial %json !>(authorize))
=/  recipient=agent:gall  ~(. +.authorized bowl(src ~nec))
=/  received  (on-poke:recipient %noun envelope.outgoing)
=/  recipient=agent:gall  +.received
=/  local=archive-state  !<(archive-state on-save:recipient)
?>  (~(has by packed.local) '~nec-room-1')
?>  ?=(~ transfers.local)
::  A rejected delivery is retained and retries directly to the artist.
=/  failed  (on-agent:sender wire.outgoing [%poke-ack `~])
?>  ?=(^ -.failed)
=/  waking  (on-arvo:sender /delivery-retry/[(cat 3 '~zod/' '~nec-room-1')] [%behn %wake ~])
?>  ?=(^ -.waking)
=/  restarting  (on-load:sender on-save:sender)
?>  ?=(^ -.restarting)
::  Successful delivery clears the host's temporary queue only.
=/  ack  (on-agent:sender wire.outgoing [%poke-ack ~])
=/  sender=agent:gall  +.ack
=/  sent=archive-state  !<(archive-state on-save:sender)
?>  ?=(~ transfers.sent)
::  Different artists in successive rounds receive the same game identifier.
=/  second=json  (need (de:json:html '{"action":"capture","entry":{"id":"room-2","host":"~nec","artist":"~bud","room":"room","round":2,"at":2000,"answer":"cat","name":"Other","players":[],"lines":[],"guesses":[]}}'))
=/  next  (on-poke:sender %json !>(second))
=/  next-agent=agent:gall  +.next
=/  next-state=archive-state  !<(archive-state on-save:next-agent)
=/  next-entry=json  (~(got by transfers.next-state) '~bud/~nec-room-2')
?>  =((text:aw next-entry 'game') '~nec-room-1')
::  Old browser screenshot requests cannot upload to the central host.
=/  snapshot=json  (need (de:json:html '{"action":"snapshot","id":"legacy"}'))
=/  ignored  (on-poke:initial %json !>(snapshot))
?>  ?=(~ -.ignored)
[%noun 'PASS: compact local vector nouns, exact replay, smaller storage, safe migration, direct artist delivery, source authorization, acknowledgements, and no automatic central uploads']
