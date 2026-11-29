/+  *ursketch-types, ursketch-game, ursketch-assets, ursketch-wire, ursketch-media, ursketch-room-extras, ursketch-servers, ursketch-admins, fb=ursketch-feedback, rl=ursketch-room-log, fd=ursketch-free-draw, opts=ursketch-room-options
|%
+$  card  card:agent:gall
+$  state-0  [%0 rooms=(map @t old-room)]
+$  state-1  [%1 rooms=(map @t old-room) proxies=(map path json)]
+$  state-2  [%2 rooms=(map @t old-room) proxies=(map path json) names=(map @p @t)]
+$  state-3  [%3 rooms=(map @t room-v3) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da)]
+$  state-4  [%4 rooms=(map @t room-v5) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da)]
+$  global-message  [who=@p label=@t text=@t at=@da]
+$  state-5  [%5 rooms=(map @t room-v5) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message)]
+$  state-6  [%6 rooms=(map @t room-v6) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message)]
+$  state-7  [%7 rooms=(map @t room-v7) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message)]
+$  state-8  [%8 rooms=(map @t room-v8) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message)]
+$  state-9  [%9 rooms=(map @t room-v10) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message)]
+$  state-10  [%10 rooms=(map @t room-v10) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar)]
+$  state-11  [%11 rooms=(map @t room-v11) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar)]
+$  state-12  [%12 rooms=(map @t room-v12) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar)]
+$  state-13  [%13 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar)]
+$  state-14  [%14 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json)]
+$  state-15  [%15 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras)]
+$  state-16  [%16 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p))]
+$  state-17  [%17 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb]
+$  state-18  [%18 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p))]
+$  state-19  [%19 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl]
+$  state-20  [%20 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)])]
+$  state-21  [%21 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)]) options=(map @t options:opts)]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  result
  %-  mule
  |.
  =/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch/hoon))
  =/  bowl=bowl:gall  *bowl:gall
  =.  bowl  bowl(our ~zod, src ~zod, now now)
  =/  initial=agent:gall  ~(. app bowl)
  =/  old=state-20  *state-20
  =.  old  old(global-chat ~[[~zod 'Artist' 'Old message' now]], names (~(put by names.old) ~zod 'Artist'), preferences (~(put by preferences.old) 'saved' [%s 'kept']))
  =/  loaded  (on-load:initial !>(old))
  =/  current=state-21  !<(state-21 on-save:+.loaded)
  ?>  ?&(?=(~ global-chat.current) =(names.old names.current) =(preferences.old preferences.current))
  ?>  (lien -.loaded |=(c=card =(c [%give %kick ~[/global-chat] ~])))
  ?>  ?=(~ (mole |.((on-watch:+.loaded /global-chat))))
  ?>  ?=(~ (mole |.((on-watch:+.loaded /proxy/~nec/global-chat))))
  =/  j=json  (need (de:json:html '{"action":"global-chat","host":"~zod","room":"","text":"retired","name":"Artist"}'))
  ?>  ?=(~ (mole |.((on-poke:+.loaded %json !>(j)))))
  'PASS: retired chat rejects local and proxy subscriptions and messages; reload clears old chat while preserving names/preferences; no cards executed'
[%noun result]
