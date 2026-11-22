/+  *ursketch-types, ursketch-game, ursketch-room-extras, fb=ursketch-feedback, rl=ursketch-room-log
|%
+$  global-message  [who=@p label=@t text=@t at=@da]
+$  state-19  [%19 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl]
+$  state-20  [%20 rooms=(map @t room) proxies=(map path json) names=(map @p @t) leases=(map lease-key @da) global-chat=(list global-message) avatars=(map @p avatar) preferences=(map @t json) extras=(map @t extra:ursketch-room-extras) revoked=(map @t (set @p)) reports=reports:fb grants=(map @t (set @p)) logs=books:rl veils=(map @t [token=@ud colors=(list @ud)])]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  result
  %-  mule
  |.
  =/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch/hoon))
  =/  r=room  (fresh:ursketch-game 'Unveil' ~zod)
  =.  r  r(players ~[[~zod 0 %.n] [~nec 0 %.n] [~bud 0 %.n]], settings settings.r(difficulty 'unveil'))
  =.  r  (begin:ursketch-game r 'cat' now)
  ?>  =(deadline.r (add now ~s140))
  ?>  (levy `(list @ud)`~[30 60 120 180] |=(n=@ud =((round-seconds:ursketch-game r(settings settings.r(seconds n))) (add n 20))))
  ?>  ?=(~ (mole |.((hint:ursketch-game r now))))
  =/  rooms=(map @t room)  (~(put by *(map @t room)) 'unveil-test' r)
  =/  old=state-19  [%19 rooms ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~]
  =/  bowl=bowl:gall  *bowl:gall
  =.  bowl  bowl(our ~sarhut, src ~zod, now now)
  =/  base=agent:gall  ~(. app bowl)
  =/  loaded  (on-load:base !>(old))
  =/  host=agent:gall  +.loaded
  =/  draw=json  (need (de:json:html '{"action":"draw","host":"~sarhut","room":"unveil-test","token":1,"lines":[[0,0,3,10,10,100,100,100,false,0,"artist:1"]],"mosaic":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]}'))
  =/  drawn  (on-poke:host %json !>(draw))
  =.  host  +.drawn
  =/  guess=json  (need (de:json:html '{"action":"guess","host":"~sarhut","room":"unveil-test","token":1,"text":"cat"}'))
  =/  guest=agent:gall  ~(. host bowl(src ~nec))
  =/  early  (on-poke:guest %json !>(guess))
  =/  v=state-20  !<(state-20 on-save:+.early)
  =/  before=room  (~(got by rooms.v) 'unveil-test')
  ?>  ?&(=(0 solves.before) =(deadline.before deadline.r))
  =/  watcher  (on-watch:guest /stream/unveil-test/~nec)
  =/  fact=card:agent:gall  (snag 0 -.watcher)
  ?>  ?=([%give %fact *] fact)
  =/  packet=json  !<(json +.+.+.+.fact)
  ?>  ?=(%o -.packet)
  ?>  ?&  =([%a ~] (~(got by p.packet) 'lines'))
          =([%n '0'] (~(got by p.packet) 'count'))
          =([%s ''] (~(got by p.packet) 'answer'))
      ==
  =/  mosaic=json  (~(got by p.packet) 'mosaic')
  ?>  ?=(%a -.mosaic)
  ?>  =(25 (lent p.mosaic))
  =/  reveal-host=agent:gall  ~(. host bowl(now (add now ~s120)))
  =/  opened  (on-arvo:reveal-host /turn/unveil-test/1 [%behn %wake ~])
  =/  v=state-20  !<(state-20 on-save:+.opened)
  =/  open-room=room  (~(got by rooms.v) 'unveil-test')
  ?>  ?&(finish-clock.open-room =(deadline.open-room deadline.r))
  =/  after=agent:gall  ~(. +.opened bowl(src ~nec, now (add now ~s125)))
  =/  scored  (on-poke:after %json !>(guess))
  =/  v=state-20  !<(state-20 on-save:+.scored)
  =/  scored-room=room  (~(got by rooms.v) 'unveil-test')
  ?>  ?&(=(1 solves.scored-room) =(deadline.scored-room deadline.r) =(10 score:(head players.scored-room)))
  =/  last=agent:gall  ~(. +.scored bowl(src ~bud, now (add now ~s126)))
  =/  all  (on-poke:last %json !>(guess))
  =/  v=state-20  !<(state-20 on-save:+.all)
  =/  all-room=room  (~(got by rooms.v) 'unveil-test')
  ?>  ?&(?=(%drawing phase.all-room) =(2 solves.all-room) =(deadline.all-room deadline.r))
  =/  end=agent:gall  ~(. +.all bowl(now (add now ~s140)))
  =/  finished  (on-arvo:end /turn/unveil-test/1 [%behn %wake ~])
  =/  v=state-20  !<(state-20 on-save:+.finished)
  =/  final=room  (~(got by rooms.v) 'unveil-test')
  ?>  ?&(?=(%reveal phase.final) =(deadline.final (add now ~s143)))
  'PASS: Unveil defaults/options, no hints, no early scoring, no vector/answer leak, 25-cell mosaic, timed unveil, fixed 20-second scoring window even after all solves, 3-second hold and v19 migration'
[%noun result]
