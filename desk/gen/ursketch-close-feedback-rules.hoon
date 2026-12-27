::  Inspect private close feedback on a synthetic host; execute no cards.
/+  *ursketch-types, g=ursketch-game, w=ursketch-wire, ursketch-room-extras, fb=ursketch-feedback, rl=ursketch-room-log, opts=ursketch-room-options
/=  main  /app/ursketch
:-  %say
|=  *
|^
=/  now=@da  ~2026.12.27
=/  r=room  (new-game:g (rejoin:g (fresh:g 'Close rules' ~zod) ~nec) now)
=.  r  r(answer 'fire extinguisher')
=/  b=bowl:gall  *bowl:gall
=.  b  b(our ~zod, src ~nec, now now, sup (~(gas by sup.b) ~[[~[/artist] [~zod /stream/test/~zod]] [~[/guesser] [~nec /stream/test/~nec/v2]]]))
=/  a=agent:gall  ~(. main b)
=/  saved=state-21  !<(state-21 on-save:a)
=.  saved  saved(rooms (~(put by rooms.saved) 'test' r))
=/  loaded  (on-load:a !>(saved))
=/  a=agent:gall  +.loaded
=/  request=json  (obj:w ~[['action' s+'guess'] ['host' s+'~zod'] ['room' s+'test'] ['request' s+'close-test'] ['token' (numb:w token.r)] ['text' s+'fire'] ['name' s+'Guesser']])
=/  result  (on-poke:a %json !>(request))
=/  facts=(list card:agent:gall)  (skim -.result |=(c=card:agent:gall ?=([%give %fact * %json *] c)))
=/  close-facts=(list card:agent:gall)
  %+  skim  facts
  |=  c=card:agent:gall
  ?>  ?=([%give %fact * %json *] c)
  =/  event=[%give %fact paths=(list path) %json payload=vase]  !<([%give %fact paths=(list path) %json payload=vase] !>(c))
  =/  j=json  !<(json payload.event)
  =('feedback' (text:w j 'kind'))
?>  =(1 (lent close-facts))
=/  c=card:agent:gall  (head close-facts)
?>  ?=([%give %fact * %json *] c)
=/  event=[%give %fact paths=(list path) %json payload=vase]  !<([%give %fact paths=(list path) %json payload=vase] !>(c))
?>  =(paths.event ~[/stream/test/~nec/v2])
=/  packet=json  !<(json payload.event)
?>  =('You have found the words "fire"' (text:w packet 'text'))
=/  after=agent:gall  +.result
=/  state=state-21  !<(state-21 on-save:after)
=/  next=room  (~(got by rooms.state) 'test')
?>  =(solves.next 0)
?>  !(lien chat.next |=(m=message =(text.m 'fire')))
[%noun 'PASS: matching-word feedback only reaches its guesser, no points awarded, close text excluded from public history; no returned cards executed']
+$  global-message  [who=@p label=@t text=@t at=@da]
+$  state-15  [%15 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras)]
+$  state-16  [%16 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p))]
+$  state-17  [%17 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb]
+$  state-18  [%18 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p))]
+$  state-20  [%20 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)])]
+$  state-21  [%21 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)]) options=(map @t options:opts)]
--
