/+  *ursketch-types, aw=ursketch-wire
|%
+$  prior-state  [%3 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  archive-state-4  [%4 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) packed=(map @t @) trusted=(set [@p @t]) views=(map @t json) games=(map @t [round=@ud game=@t last=@t]) shares=(map @t [request=@ta at=@da])]
+$  archive-state  [%5 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) packed=(map @t @) trusted=(set [@p @t]) views=(map @t json) games=(map @t [round=@ud game=@t last=@t]) shares=(map @t [request=@ta at=@da]) metas=(map @t json)]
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
?>  !(lien -.reloaded |=(c=card:agent:gall ?=([%pass * %agent *] c)))
::  v3 local PNGs migrate to compact commands; explicitly published images stay.
=/  prior=prior-state  [%3 (~(put by *(map @t json)) ident payload) ~ (~(put by *(map @t octs)) 'posted-image' [3 1]) ~ ~ ~ ~ ~]
=/  migrated  (on-load:initial !>(prior))
=/  migrated-agent=agent:gall  +.migrated
=/  migrated-state=archive-state  !<(archive-state on-save:migrated-agent)
?>  (~(has by packed.migrated-state) ident)
?>  (~(has by images.migrated-state) 'posted-image')
?>  ?&(?=(~ transfers.migrated-state) ?=(~ snapshots.migrated-state))
::  Hosts never store or deliver another artist's new drawing.
=/  host=agent:gall  ~(. app bowl(our ~nec, src ~nec))
=/  capture=json  (need (de:json:html '{"action":"capture","entry":{"id":"room-1","host":"~nec","artist":"~zod","room":"room","round":1,"at":1000,"answer":"wire","name":"Artist","players":[],"lines":[],"guesses":[]}}'))
=/  ignored  (on-poke:host %json !>(capture))
?>  ?=(~ -.ignored)
=/  host-state=archive-state  !<(archive-state on-save:+.ignored)
?>  ?&(?=(~ transfers.host-state) ?=(~ archives.host-state) ?=(~ packed.host-state))
::  The artist submits commands locally, preserving the original room host.
=/  own=json  (need (de:json:html '{"action":"local-capture","entry":{"id":"~nec-room-1","host":"~zod","roomHost":"~nec","sourceRoom":"room","artist":"~zod","room":"~nec-room","round":1,"at":1000,"answer":"wire","name":"Artist","players":[],"lines":[],"guesses":[]}}'))
=/  own-result  (on-poke:initial %json !>(own))
?>  ?=(~ -.own-result)
=/  own-agent=agent:gall  +.own-result
=/  own-state=archive-state  !<(archive-state on-save:own-agent)
?>  (~(has by packed.own-state) '~nec-room-1')
?>  ?=(~ transfers.own-state)
=/  record=[meta=json commands=@]  ;;([meta=json commands=@] (cue (~(got by packed.own-state) '~nec-room-1')))
?>  =('~nec' (text:aw meta.record 'roomHost'))
::  Old pending jobs are preserved for recovery, with zero retry/resume cards.
?>  ?=(%o -.capture)
=/  entry=json  (need (~(get by p.capture) 'entry'))
=/  legacy=archive-state-4  [%4 archives.host-state mine.host-state images.host-state proxies.host-state pending.host-state (~(put by *(map @t json)) 'old-job' entry) snapshots.host-state packed.host-state trusted.host-state views.host-state games.host-state shares.host-state]
=/  loaded  (on-load:host !>(legacy))
=/  stopped=agent:gall  +.loaded
=/  retired=archive-state  !<(archive-state on-save:stopped)
?>  ?&(?=(~ transfers.retired) (~(has by archives.retired) 'old-job'))
?>  !(lien -.loaded |=(c=card:agent:gall ?=([%pass * %agent *] c)))
=/  late  (on-agent:stopped /delivery/old-job [%poke-ack `~])
?>  ?=(~ -.late)
=/  wake  (on-arvo:stopped /delivery-retry/old-job [%behn %wake ~])
?>  ?=(~ -.wake)
=/  restarted  (on-load:stopped on-save:stopped)
?>  !(lien -.restarted |=(c=card:agent:gall ?=([%pass * %agent *] c)))
::  Legacy in-flight network nouns validate raw data, rather than its erased type.
=/  authorize=json  (need (de:json:html '{"action":"authorize","host":"~nec","room":"room"}'))
=/  authorized  (on-poke:initial %json !>(authorize))
=/  recipient=agent:gall  ~(. +.authorized bowl(src ~nec))
?>  ?=(%o -.entry)
=.  entry  [%o (~(gas by p.entry) ~[['id' s+'~nec-old-round'] ['host' s+'~zod'] ['roomHost' s+'~nec'] ['sourceRoom' s+'room']])]
=/  compact=[meta=json commands=@]  [entry (jam *(list line))]
=/  raw=*  [%drawing compact]
=/  received  (on-poke:recipient %noun !>(raw))
=/  recipient=agent:gall  +.received
=/  accepted=archive-state  !<(archive-state on-save:recipient)
?>  (~(has by packed.accepted) '~nec-old-round')
?>  !(lien -.received |=(c=card:agent:gall ?=([%pass * %agent *] c)))
[%noun 'PASS: artist-only local compact saves, exact commands, retained legacy data, no host archive capture, no retry/reload transfers, and generic network noun compatibility']
