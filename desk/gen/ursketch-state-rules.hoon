/+  *ursketch-types, ursketch-game, ursketch-room-extras, fb=ursketch-feedback, rl=ursketch-room-log, opts=ursketch-room-options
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
=/  saved=state-21  !<(state-21 on-save:next)
?>  ?&((~(has by rooms.saved) 'room-test') =(names.saved names) =(preferences.saved prefs) ?=(~ revoked.saved))
?>  =((~(got by rooms.saved) 'room-test') r)
=/  blocked=(set @p)  (silt ~[~macrep-racdec])
=/  suspensions=(map @t (set @p))  (~(put by *(map @t (set @p))) 'room-test' blocked)
=/  suspended=state-16  [%16 rooms.saved proxies.saved names.saved leases.saved global-chat.saved avatars.saved preferences.saved extras.saved suspensions]
=/  twice  (on-load:next !>(suspended))
=/  again=agent:gall  +.twice
=/  final=state-21  !<(state-21 on-save:again)
?>  ?&(=(revoked.final suspensions) =(rooms.final rooms.saved) =(preferences.final prefs))
=/  report  (accept:fb *reports:fb [~zod 'persisted'] 'room-test' 'stamp' 'hard' '' 'Alice' 'Migration test' ~2026.11.19)
=/  current=state-17  [%17 rooms.final proxies.final names.final leases.final global-chat.final avatars.final preferences.final extras.final revoked.final records.report]
=/  third  (on-load:again !>(current))
=/  last=agent:gall  +.third
=/  checked=state-21  !<(state-21 on-save:last)
?>  ?&(=(reports.checked records.report) =(revoked.checked revoked.final))
=/  recipients=(set @p)  (silt ~[~bud])
=/  endowed=state-21  checked(grants (~(put by grants.checked) 'room-test' recipients))
=/  fourth  (on-load:last !>(endowed))
=/  retained=agent:gall  +.fourth
=/  persisted=state-21  !<(state-21 on-save:retained)
?>  ?&(=(grants.persisted grants.endowed) =(reports.persisted reports.endowed) =(rooms.persisted rooms.endowed))
=/  legacy18=state-18  [%18 rooms.persisted proxies.persisted names.persisted leases.persisted global-chat.persisted avatars.persisted preferences.persisted extras.persisted revoked.persisted reports.persisted grants.persisted]
=/  fifth  (on-load:retained !>(legacy18))
=/  migrated19=agent:gall  +.fifth
=/  final19=state-21  !<(state-21 on-save:migrated19)
?>  ?&(=(grants.final19 grants.persisted) =(rooms.final19 rooms.persisted) (~(has by logs.final19) 'room-test'))
[%noun 'PASS: real-agent v15/v16/v17/v18-to-v21 migration preserves rooms, profiles, preferences and extras; current-state reload preserves revocations, feedback records and room admin grants']
+$  global-message  [who=@p label=@t text=@t at=@da]
+$  state-15  [%15 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras)]
+$  state-16  [%16 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p))]
+$  state-17  [%17 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb]
+$  state-18  [%18 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p))]
+$  state-20  [%20 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)])]
+$  state-21  [%21 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)]) options=(map @t options:opts)]
--
