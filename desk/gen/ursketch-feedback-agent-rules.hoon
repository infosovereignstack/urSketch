/+  *ursketch-types, ursketch-game, ursketch-room-extras, fb=ursketch-feedback, rl=ursketch-room-log, opts=ursketch-room-options
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
|^
=/  r=room  (fresh:ursketch-game 'English US 1' ~zod)
=/  rooms=(map @t room)  (~(put by *(map @t room)) 'room-test' r)
=/  names=(map @p @t)  (~(put by *(map @p @t)) ~zod 'Alice')
=/  previous=state-17  [%17 rooms ~ names ~ ~ ~ ~ ~ ~ ~]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch/hoon))
=/  present=@da  now
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our p.bek, src ~zod, now present)
=/  initial=agent:gall  ~(. app bowl)
=/  loaded  (on-load:initial !>(previous))
=/  active=agent:gall  +.loaded
=/  payload=json  (obj ~[['host' s+(scot %p p.bek)] ['room' s+'room-test'] ['action' s+'word-feedback'] ['nonce' s+'one'] ['word' s+'stamp'] ['reason' s+'hard'] ['note' s+'']])
=/  submitted  (on-poke:active %json !>(payload))
=/  pending=agent:gall  +.submitted
=/  stored=state-21  !<(state-21 on-save:pending)
=/  pending-report=report:fb  (~(got by reports.stored) [~zod 'one'])
?>  ?=(%pending stage.pending-report)
=/  expected=card:agent:gall  [%pass /word-feedback/~zod/one %agent [p.bek %chat] %poke %chat-dm-action !>((message:fb p.bek ~zod pending-report))]
?>  (lien -.submitted |=(c=card:agent:gall =(c expected)))
?>  =(2 (lent -.submitted))
=/  duplicate  (on-poke:pending %json !>(payload))
?>  =(1 (lent -.duplicate))
=/  accepted  (on-agent:pending /word-feedback/~zod/one [%poke-ack ~])
=/  queued=agent:gall  +.accepted
=/  saved=state-21  !<(state-21 on-save:queued)
=/  queued-report=report:fb  (~(got by reports.saved) [~zod 'one'])
?>  ?=(%queued stage.queued-report)
=/  repeated  (on-poke:queued %json !>(payload))
?>  =(1 (lent -.repeated))
=/  stranger=agent:gall  ~(. active bowl(src ~nec))
?>  ?=(~ (mole |.((on-watch:stranger /word-feedback/one/~zod))))
[%noun 'PASS: actual host queues one local Groups DM as itself, authenticated player context, deduplication before/after ack, queued status and private results; no message cards executed']
++  obj
  |=  pairs=(list [@t json])
  ^-  json
  [%o (~(gas by *(map @t json)) pairs)]
+$  global-message  [who=@p label=@t text=@t at=@da]
+$  state-15  [%15 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras)]
+$  state-16  [%16 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p))]
+$  state-17  [%17 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb]
+$  state-18  [%18 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p))]
+$  state-20  [%20 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)])]
+$  state-21  [%21 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)]) options=(map @t options:opts)]
--
