/+  *ursketch-types, ursketch-game, ursketch-room-extras, ursketch-servers, opts=ursketch-room-options, fb=ursketch-feedback, rl=ursketch-room-log
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
|^
=/  present=@da  ~2026.11.29
=/  r=room  (fresh:ursketch-game 'Options test' ~sarhut)
=.  r  (rejoin:ursketch-game (rejoin:ursketch-game r ~zod) ~nec)
=.  r  r(recent ~['stamp'], players ~[[~sarhut 42 %.n] [~zod 7 %.n] [~nec 3 %.n]])
=/  previous=state-20  [%20 (~(put by *(map @t room)) 'room-test' r) ~ (~(put by *(map @p @t)) ~sarhut 'Host') ~ ~ ~ ~ ~ ~ ~ ~ ~ ~]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~sarhut, src ~sarhut, now present)
=/  initial=agent:gall  ~(. app bowl)
=/  loaded  (on-load:initial !>(previous))
=/  active=agent:gall  +.loaded
=/  saved=state-21  !<(state-21 on-save:active)
?>  =(r (~(got by rooms.saved) 'room-test'))
?>  =(25 capacity:(~(got by options.saved) 'room-test'))
?>  =(names.saved names.previous)
::  Away preserves membership and guessing/chat access, and skips the host on start.
=/  away  (on-poke:active %json !>((payload 'set-away' ~[['away' b+%.y]])))
=/  away-agent=agent:gall  +.away
=/  away-state=state-21  !<(state-21 on-save:away-agent)
?>  (~(has in away:(~(got by options.away-state) 'room-test')) ~sarhut)
?>  =(players.r players:(~(got by rooms.away-state) 'room-test'))
=/  started  (on-poke:away-agent %json !>((payload 'start' ~)))
=/  drawing=agent:gall  +.started
=/  s=state-21  !<(state-21 on-save:drawing)
=/  current=room  (~(got by rooms.s) 'room-test')
?>  ?&(?=(%drawing phase.current) =(artist.current ~zod) =(who:(head players.current) ~zod))
=/  chat  (on-poke:drawing %json !>((payload 'chat' ~[['text' s+'hello while away']])))
=/  chat-state=state-21  !<(state-21 on-save:+.chat)
?>  (lien chat:(~(got by rooms.chat-state) 'room-test') |=(m=message =(text.m 'hello while away')))
::  Admin controls preserve the active word, token, scores, and timer.
=/  extended  (on-poke:drawing %json !>((payload 'round-count' ~[['rounds' n+'20'] ['reset' b+%.n]])))
=/  extended-agent=agent:gall  +.extended
=/  es=state-21  !<(state-21 on-save:extended-agent)
=/  er=room  (~(got by rooms.es) 'room-test')
?>  ?&(=(rounds.er 20) =(token.er token.current) =(deadline.er deadline.current) =(answer.er answer.current) =(players.er players.current))
=/  stranger=agent:gall  ~(. extended-agent bowl(src ~nec))
?>  ?=(~ (mole |.((on-poke:stranger %json !>((payload 'round-count' ~[['rounds' n+'30'] ['reset' b+%.n]]))))))
?>  ?=(~ (mole |.((on-poke:extended-agent %json !>((payload 'round-count' ~[['rounds' n+'19'] ['reset' b+%.n]]))))))
=/  reset  (on-poke:extended-agent %json !>((payload 'round-count' ~[['rounds' n+'10'] ['reset' b+%.y]])))
=/  reset-agent=agent:gall  +.reset
=/  rs=state-21  !<(state-21 on-save:reset-agent)
?>  =(10 rounds:(~(got by rooms.rs) 'room-test'))
?>  locked:(~(got by options.rs) 'room-test')
=/  newcomer=agent:gall  ~(. reset-agent bowl(src ~bud))
=/  joined  (on-poke:newcomer %json !>((payload 'join' ~)))
=/  js=state-21  !<(state-21 on-save:+.joined)
?>  =(10 rounds:(~(got by rooms.js) 'room-test'))
::  Reset remains at ten even in a fifteen-player room receiving a new player.
=/  fifteen=(list player)  (turn (gulf 0 14) |=(who=@p [who 0 %.n]))
=/  rr=room  (~(got by rooms.rs) 'room-test')
=.  rr  rr(players fifteen, order (turn fifteen |=(p=player who.p)), artist ~zod)
=/  large=state-21  rs(rooms (~(put by rooms.rs) 'room-test' rr))
=/  large-loaded  (on-load:reset-agent !>(large))
=/  guest=agent:gall  ~(. +.large-loaded bowl(src ~marzod))
=/  large-join  (on-poke:guest %json !>((payload 'join' ~)))
=/  large-state=state-21  !<(state-21 on-save:+.large-join)
?>  =(10 rounds:(~(got by rooms.large-state) 'room-test'))
::  Going Away while drawing ends the turn with the normal three-second display.
=/  artist-agent=agent:gall  ~(. drawing bowl(src ~zod))
=/  artist-away  (on-poke:artist-agent %json !>((payload 'set-away' ~[['away' b+%.y]])))
=/  as=state-21  !<(state-21 on-save:+.artist-away)
=/  ended=room  (~(got by rooms.as) 'room-test')
?>  ?&(?=(%reveal phase.ended) =(deadline.ended (add present ~s3)))
=/  future=agent:gall  ~(. +.artist-away bowl(now (add present ~s3)))
=/  advanced  (on-arvo:future /turn/room-test/[(scot %ud token.ended)] [%behn %wake ~])
=/  ns=state-21  !<(state-21 on-save:+.advanced)
?>  =(~nec artist:(~(got by rooms.ns) 'room-test'))
::  All-away pauses safely; returning resumes without losing scores/membership.
=/  all=(set @p)  (silt (turn players.current |=(p=player who.p)))
=/  paused=room  (select-drawer:opts current all)
?>  ?&(?=(%waiting phase.paused) =(deadline.paused ~2000.1.1) =(players.paused players.current))
=/  resumed=room  (select-drawer:opts (resume:ursketch-game paused present) (~(del in all) ~nec))
?>  ?&(?=(%drawing phase.resumed) =(artist.resumed ~nec))
::  Official capacity metadata and new local room enforcement.
?>  =(25 (capacity:ursketch-servers ~habryl-ragdus-dozzod-sarhut 'english-easy-1' 10))
?>  =(10 (capacity:ursketch-servers ~darwer-dozzod-sarhut 'english-us-2' 25))
=/  official=(map @t room)  (provision:ursketch-servers *(map @t room) ~darwer-dozzod-sarhut)
?>  (~(has by official) 'english-us-2')
?>  =(title:(~(got by official) 'english-us-2') 'English US 2')
=/  created  (on-poke:active %json !>((obj ~[['host' s+'~sarhut'] ['room' s+'new-room'] ['action' s+'create'] ['title' s+'New room']])))
=/  local=agent:gall  +.created
=/  cs=state-21  !<(state-21 on-save:local)
?>  =(10 capacity:(~(got by options.cs) 'new-room'))
=/  crowd=(list player)  (turn (gulf 0 9) |=(who=@p [who 0 %.n]))
=/  packed=room  (fresh:ursketch-game 'New room' ~zod)
=.  packed  packed(players crowd, order (turn crowd |=(p=player who.p)))
=/  crowded=state-21  cs(rooms (~(put by rooms.cs) 'new-room' packed))
=/  cl  (on-load:local !>(crowded))
=/  at-capacity=agent:gall  ~(. +.cl bowl(src ~marzod))
?>  ?=(~ (mole |.((on-poke:at-capacity %json !>((obj ~[['host' s+'~sarhut'] ['room' s+'new-room'] ['action' s+'join']]))))))
=/  again  (on-load:local !>(rs))
=/  persisted=state-21  !<(state-21 on-save:+.again)
?>  =(options.persisted options.rs)
[%noun 'PASS: v20 migration, scores/history/profile retention, Away skips drawing with chat retained, all-away pause/return, authenticated round controls, timer/word preservation, locked rounds on join, old 25/new 10 capacity, official English US 2 and reload persistence; no cards executed']
++  obj
  |=  pairs=(list [@t json])
  ^-  json
  [%o (~(gas by *(map @t json)) pairs)]
++  payload
  |=  [action=@t fields=(list [@t json])]
  ^-  json
  (obj (welp ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+action]] fields))
+$  global-message  [who=@p label=@t text=@t at=@da]
+$  state-20  [%20 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)])]
+$  state-21  [%21 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)]) options=(map @t options:opts)]
--
