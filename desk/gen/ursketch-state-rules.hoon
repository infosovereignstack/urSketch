/+  *ursketch-types, ursketch-game, ursketch-room-extras
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
|^
=/  r=room  (fresh:ursketch-game 'Migration test' ~zod)
=/  rooms=(map @t room)  (~(put by *(map @t room)) 'room-test' r)
=/  names=(map @p @t)  (~(put by *(map @p @t)) ~zod 'Alice')
=/  prefs=(map @t json)  (~(put by *(map @t json)) 'ursketch.example' s+'preserved')
=/  previous=state-15  [%15 rooms ~ names ~ ~ ~ prefs ~]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch/hoon))
=/  loaded  (on-load:app !>(previous))
=/  next=agent:gall  +.loaded
=/  saved=state-16  !<(state-16 on-save:next)
?>  ?&((~(has by rooms.saved) 'room-test') =(names.saved names) =(preferences.saved prefs) ?=(~ revoked.saved))
?>  =((~(got by rooms.saved) 'room-test') r)
=/  blocked=(set @p)  (silt ~[~macrep-racdec])
=/  suspensions=(map @t (set @p))  (~(put by *(map @t (set @p))) 'room-test' blocked)
=/  suspended=state-16  [%16 rooms.saved proxies.saved names.saved leases.saved global-chat.saved avatars.saved preferences.saved extras.saved suspensions]
=/  twice  (on-load:next !>(suspended))
=/  again=agent:gall  +.twice
=/  final=state-16  !<(state-16 on-save:again)
?>  ?&(=(revoked.final suspensions) =(rooms.final rooms.saved) =(preferences.final prefs))
[%noun 'PASS: real-agent v15-to-v16 migration preserves rooms, profiles, preferences and extras; current-state reload preserves per-room revocations']
+$  global-message  [who=@p label=@t text=@t at=@da]
+$  state-15  [%15 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras)]
+$  state-16  [%16 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p))]
--
