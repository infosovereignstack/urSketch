/+  *ursketch-types, ursketch-game, ursketch-room-extras, fb=ursketch-feedback, rl=ursketch-room-log, opts=ursketch-room-options
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
|^
=/  r=room  (new-game:ursketch-game (rejoin:ursketch-game (fresh:ursketch-game 'Reset test' ~zod) ~nec) now)
=.  r  r(players (turn players.r |=(p=player p(score 20, solved %.y))), solves 1)
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~nec, now now)
=/  initial=agent:gall  ~(. app bowl)
=/  saved=state-21  !<(state-21 on-save:initial)
=.  saved  saved(rooms (~(put by rooms.saved) 'reset-test' r))
=/  loaded  (on-load:initial !>(saved))
=/  visitor=agent:gall  ~(. +.loaded bowl)
=/  request=json  (obj ~[['action' s+'end-game'] ['host' s+'~zod'] ['room' s+'reset-test']])
?>  ?=(~ (mole |.((on-poke:visitor %json !>(request)))))
=/  admin=agent:gall  ~(. +.loaded bowl(src ~zod))
=/  reset  (on-poke:admin %json !>(request))
=/  after=agent:gall  +.reset
=/  checked=state-21  !<(state-21 on-save:after)
=/  reset-room=room  (~(got by rooms.checked) 'reset-test')
?>  ?&(?=(%waiting phase.reset-room) !started.reset-room =(turn.reset-room 0) ?=(~ lines.reset-room) =(answer.reset-room '') =(solves.reset-room 0) ?=(~ absent.reset-room) =(token.reset-room +(token.r)))
?>  (levy players.reset-room |=(p=player ?&(=(score.p 0) !solved.p)))
=/  restarted=room  (new-game:ursketch-game reset-room now)
?>  ?&(?=(%drawing phase.restarted) started.restarted)
[%noun 'PASS: admin-only end-game resets scores, canvas, answer, timer and solve state; invalidates old timer token; returns to shared free draw and permits a new start; no cards executed']
++  obj
  |=  fields=(list [@t json])
  ^-  json
  [%o (malt fields)]
+$  global-message  [who=@p label=@t text=@t at=@da]
+$  state-15  [%15 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras)]
+$  state-16  [%16 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p))]
+$  state-17  [%17 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb]
+$  state-18  [%18 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p))]
+$  state-20  [%20 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)])]
+$  state-21  [%21 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)]) options=(map @t options:opts)]
--
