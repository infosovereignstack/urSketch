/+  *ursketch-types, ursketch-game, ursketch-room-extras, fb=ursketch-feedback, rl=ursketch-room-log, opts=ursketch-room-options
|%
+$  global-message  [who=@p label=@t text=@t at=@da]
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
  =/  expected-wire=wire  /preload/unveil-test/1/[(scot %da deadline.r)]
  ?>  (lien -.loaded |=(c=card:agent:gall ?&(?=([%pass *] c) =(expected-wire -.+.c))))
  =/  host=agent:gall  +.loaded
  =/  draw=json  (need (de:json:html '{"action":"draw","host":"~sarhut","room":"unveil-test","token":1,"lines":[[0,0,3,10,10,100,100,100,false,0,"artist:1"]],"mosaic":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]}'))
  =/  drawn  (on-poke:host %json !>(draw))
  =.  host  +.drawn
  =/  guess=json  (need (de:json:html '{"action":"guess","host":"~sarhut","room":"unveil-test","token":1,"text":"cat"}'))
  =/  guest=agent:gall  ~(. host bowl(src ~nec))
  =/  early  (on-poke:guest %json !>(guess))
  =/  v=state-21  !<(state-21 on-save:+.early)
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
  ::  The early snapshot is explicitly preloadable, still veiled, and never carries the answer.
  =/  preload-guest=agent:gall  ~(. host bowl(src ~nec, now (add now ~s115)))
  =/  snapshot  (on-watch:preload-guest /stream/unveil-test/~nec)
  =/  preload-fact=card:agent:gall  (snag 0 -.snapshot)
  ?>  ?=([%give %fact *] preload-fact)
  =/  packet=json  !<(json +.+.+.+.preload-fact)
  ?>  ?=(%o -.packet)
  ?>  ?&  =([%b %.y] (~(got by p.packet) 'preloaded'))
          =([%b %.n] (~(got by p.packet) 'unveiled'))
          =([%s ''] (~(got by p.packet) 'answer'))
          =([%n '1'] (~(got by p.packet) 'count'))
      ==
  =/  commands=json  (~(got by p.packet) 'lines')
  ?>  ?=(%a -.commands)
  ?>  =(1 (lent p.commands))
  =/  subscriptions=(map duct [ship path])  (~(put by sup.bowl) ~ [~nec /stream/unveil-test/~nec])
  =/  preload-host=agent:gall  ~(. host bowl(now (add now ~s115), sup subscriptions))
  =/  prefetched  (on-arvo:preload-host /preload/unveil-test/1/[(scot %da deadline.r)] [%behn %wake ~])
  ?>  =(on-save:host on-save:+.prefetched)
  =/  prefetched-fact=card:agent:gall  (snag 0 -.prefetched)
  ?>  ?=([%give %fact *] prefetched-fact)
  =/  prefetched-packet=json  !<(json +.+.+.+.prefetched-fact)
  ?>  ?=(%o -.prefetched-packet)
  ?>  =([%b %.y] (~(got by p.prefetched-packet) 'preloaded'))
  =/  still-early=agent:gall  ~(. host bowl(src ~nec, now (add now ~s119)))
  =/  early-again  (on-poke:still-early %json !>(guess))
  =/  early-state=state-21  !<(state-21 on-save:+.early-again)
  ?>  =(0 solves:(~(got by rooms.early-state) 'unveil-test'))
  =/  clock-json=json  (need (de:json:html '{"action":"clock","host":"~sarhut","room":"unveil-test","nonce":"test-probe"}'))
  =/  clock-guest=agent:gall  ~(. host bowl(src ~nec, sup subscriptions))
  =/  clock-reply  (on-poke:clock-guest %json !>(clock-json))
  =/  clock-fact=card:agent:gall  (snag 0 -.clock-reply)
  ?>  ?=([%give %fact *] clock-fact)
  =/  clock-packet=json  !<(json +.+.+.+.clock-fact)
  ?>  ?=(%o -.clock-packet)
  ?>  ?&(=([%s 'clock'] (~(got by p.clock-packet) 'kind')) =([%s 'test-probe'] (~(got by p.clock-packet) 'nonce')))
  =/  other-clock=agent:gall  ~(. host bowl(src ~bud, sup subscriptions))
  =/  private-clock  (on-poke:other-clock %json !>(clock-json))
  ?>  ?=(~ -.private-clock)
  =/  clock-state=state-21  !<(state-21 on-save:+.clock-reply)
  =/  host-state=state-21  !<(state-21 on-save:host)
  ?>  =(rooms.clock-state rooms.host-state)
  =/  reveal-host=agent:gall  ~(. host bowl(now (add now ~s120)))
  =/  opened  (on-arvo:reveal-host /turn/unveil-test/1 [%behn %wake ~])
  =/  v=state-21  !<(state-21 on-save:+.opened)
  =/  open-room=room  (~(got by rooms.v) 'unveil-test')
  ?>  ?&(finish-clock.open-room =(deadline.open-room deadline.r))
  =/  after=agent:gall  ~(. +.opened bowl(src ~nec, now (add now ~s125)))
  =/  scored  (on-poke:after %json !>(guess))
  =/  v=state-21  !<(state-21 on-save:+.scored)
  =/  scored-room=room  (~(got by rooms.v) 'unveil-test')
  ?>  ?&(=(1 solves.scored-room) =(deadline.scored-room deadline.r) =(10 score:(head players.scored-room)))
  =/  last=agent:gall  ~(. +.scored bowl(src ~bud, now (add now ~s126)))
  =/  all  (on-poke:last %json !>(guess))
  =/  v=state-21  !<(state-21 on-save:+.all)
  =/  all-room=room  (~(got by rooms.v) 'unveil-test')
  ?>  ?&(?=(%drawing phase.all-room) =(2 solves.all-room) =(deadline.all-room deadline.r))
  =/  end=agent:gall  ~(. +.all bowl(now (add now ~s140)))
  =/  finished  (on-arvo:end /turn/unveil-test/1 [%behn %wake ~])
  =/  v=state-21  !<(state-21 on-save:+.finished)
  =/  final=room  (~(got by rooms.v) 'unveil-test')
  ?>  ?&(?=(%reveal phase.final) =(deadline.final (add now ~s143)))
  ::  Selecting any supported length immediately resets the current drawing timer.
  =/  setter=agent:gall  ~(. host bowl(src ~zod, now (add now ~s10)))
  ?>  %+  levy  `(list @ud)`~[30 60 120 180]
      |=  seconds=@ud
      =/  j=json
        [%o (~(gas by *(map @t json)) ~[['action' s+'unveil-length'] ['host' s+'~sarhut'] ['room' s+'unveil-test'] ['seconds' (numb:enjs:format seconds)]])]
      =/  changed  (on-poke:setter %json !>(j))
      =/  saved=state-21  !<(state-21 on-save:+.changed)
      =/  current=room  (~(got by rooms.saved) 'unveil-test')
      =/  previous=room  (~(got by rooms.host-state) 'unveil-test')
      ?&  =(seconds seconds.settings.current)
          =(deadline.current (add (add now ~s10) (mul (add seconds 20) ~s1)))
          =(answer.current answer.previous)
          =(lines.current lines.previous)
          =(players.current players.previous)
          =(token.current token.previous)
          !finish-clock.current
      ==
  ::  The older Save room settings route must also apply a changed timer now.
  =/  save=json  (need (de:json:html '{"action":"admin","host":"~sarhut","room":"unveil-test","seconds":30,"enabled":["default"]}'))
  =/  saved  (on-poke:setter %json !>(save))
  =/  saved-state=state-21  !<(state-21 on-save:+.saved)
  =/  thirty=room  (~(got by rooms.saved-state) 'unveil-test')
  ?>  ?&(=(30 seconds.settings.thirty) =(deadline.thirty (add now ~s60)))
  ?>  (veiled:ursketch-game thirty (add now ~s39))
  ?>  !(veiled:ursketch-game thirty (add now ~s40))
  =/  thirty-host=agent:gall  ~(. +.saved bowl(now (add now ~s40)))
  =/  thirty-reveal  (on-arvo:thirty-host /turn/unveil-test/1 [%behn %wake ~])
  =/  thirty-state=state-21  !<(state-21 on-save:+.thirty-reveal)
  ?>  finish-clock:(~(got by rooms.thirty-state) 'unveil-test')
  =/  forbidden=json  (need (de:json:html '{"action":"unveil-length","host":"~sarhut","room":"unveil-test","seconds":30}'))
  ?>  ?=(~ (mole |.((on-poke:guest %json !>(forbidden)))))
  =/  revealed-owner=agent:gall  ~(. +.opened bowl(src ~zod, now (add now ~s125)))
  =/  restarted  (on-poke:revealed-owner %json !>(forbidden))
  =/  restarted-state=state-21  !<(state-21 on-save:+.restarted)
  =/  restarted-room=room  (~(got by rooms.restarted-state) 'unveil-test')
  ?>  ?&(!finish-clock.restarted-room =(deadline.restarted-room (add now ~s175)))
  =/  old-timer=agent:gall  ~(. +.restarted bowl(now (add now ~s140)))
  =/  ignored  (on-arvo:old-timer /turn/unveil-test/1 [%behn %wake ~])
  ?>  =(on-save:+.restarted on-save:+.ignored)

  'PASS: Unveil defaults/options, no hints, no early scoring, no early vector/answer leak, five-second preload, 25-cell mosaic, timed unveil, fixed 20-second scoring window even after all solves, 3-second hold and v19 migration'
[%noun result]
