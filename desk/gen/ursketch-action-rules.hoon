/+  *ursketch-types, ursketch-game, ursketch-room-extras, fb=ursketch-feedback, rl=ursketch-room-log, opts=ursketch-room-options
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
|^
=/  r=room  (fresh:ursketch-game 'Action test' ~zod)
=.  r  (rejoin:ursketch-game (rejoin:ursketch-game r ~macrep-racdec) ~sarhut)
=/  rooms=(map @t room)  (~(put by *(map @t room)) 'room-test' r)
=/  state=state-16  [%16 rooms ~ ~ ~ ~ ~ ~ ~ ~]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~sarhut, src ~zod, now ~2026.11.19)
=/  initial=agent:gall  ~(. app bowl)
=/  loaded  (on-load:initial !>(state))
=/  active=agent:gall  +.loaded
=/  kick=json  (obj ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+'kick'] ['player' s+'~sarhut']])
?>  ?=(~ (mole |.((on-poke:active %json !>(kick)))))
=/  revoke=json  (obj ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+'admin-access'] ['player' s+'~macrep-racdec'] ['revoked' b+%.y] ['name' s+'~sarhut']])
?>  ?=(~ (mole |.((on-poke:active %json !>(revoke)))))
=/  controller=agent:gall  ~(. active bowl(src ~sarhut))
=/  changed  (on-poke:controller %json !>(revoke))
=/  suspended=agent:gall  +.changed
=/  data=state-21  !<(state-21 on-save:suspended)
?>  (~(has in (~(got by revoked.data) 'room-test')) ~macrep-racdec)
=/  room-admin=agent:gall  ~(. suspended bowl(src ~macrep-racdec))
=/  config=json  (obj ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+'admin'] ['seconds' n+'120'] ['difficulty' s+'default'] ['enabled' a+~[s+'default']] ['individual' a+~]])
=/  original-admin=agent:gall  ~(. active bowl(src ~macrep-racdec))
=/  permitted  (on-poke:original-admin %json !>(config))
=/  configured=agent:gall  +.permitted
=/  settings-state=state-21  !<(state-21 on-save:configured)
?>  =(title:(~(got by rooms.settings-state) 'room-test') title.r)
?>  ?=(~ (mole |.((on-poke:room-admin %json !>(config)))))
::  Game admins can grant arbitrary ships in this room, then revoke them.
=/  grant=json  (obj ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+'admin-access'] ['player' s+'~bud'] ['revoked' b+%.n]])
?>  ?=(~ (mole |.((on-poke:active %json !>(grant)))))
=/  granted  (on-poke:controller %json !>(grant))
=/  with-grant=agent:gall  +.granted
=/  grant-state=state-21  !<(state-21 on-save:with-grant)
?>  (~(has in (~(got by grants.grant-state) 'room-test')) ~bud)
=/  existing=room  (~(got by rooms.grant-state) 'room-test')
=/  new-admin-room=room  (rejoin:ursketch-game existing ~bud)
=/  new-admin-state=state-21  grant-state(rooms (~(put by rooms.grant-state) 'room-test' new-admin-room))
=/  reloaded  (on-load:controller !>(new-admin-state))
=/  new-admin=agent:gall  ~(. +.reloaded bowl(src ~bud))
=/  allowed-change  (on-poke:new-admin %json !>(config))
=/  revoke-bud=json  (obj ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+'admin-access'] ['player' s+'~bud'] ['revoked' b+%.y]])
=/  issuer=agent:gall  ~(. +.reloaded bowl(src ~sarhut))
=/  removed  (on-poke:issuer %json !>(revoke-bud))
=/  revoked-admin=agent:gall  ~(. +.removed bowl(src ~bud))
?>  ?=(~ (mole |.((on-poke:revoked-admin %json !>(config)))))
=/  disabled-bank=json  (obj ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+'admin'] ['seconds' n+'120'] ['enabled' a+~[s+'hard']]])
?>  ?=(~ (mole |.((on-poke:original-admin %json !>(disabled-bank)))))
::  Ordinary guesses must still work on a game-admin's host ship.
=.  r  (new-game:ursketch-game r ~2026.11.19)
=.  r  r(answer 'wire')
::  A shared free draw is archived automatically when the first game starts.
::  Only authenticated owners of surviving strokes are credited, not spectators.
=/  red=json  (need (de:json:html '{"host":"~sarhut","room":"room-test","action":"draw","token":0,"lines":[[0,16711680,5,10,10,100,100,100,false,0,"first:1"]]}'))
=/  red-result  (on-poke:active %json !>(red))
=/  blue-artist=agent:gall  ~(. +.red-result bowl(src ~macrep-racdec))
=/  blue=json  (need (de:json:html '{"host":"~sarhut","room":"room-test","action":"draw","token":0,"lines":[[0,255,5,20,20,120,120,100,false,0,"second:1"]]}'))
=/  blue-result  (on-poke:blue-artist %json !>(blue))
=/  starter=agent:gall  ~(. +.blue-result bowl(src ~zod))
=/  start-msg=json  (obj ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+'start']])
=/  begun  (on-poke:starter %json !>(start-msg))
=/  archives=(list card:agent:gall)  (skim -.begun |=(c=card:agent:gall ?=([%pass [%archive-free *] %agent * %poke %json *] c)))
?>  =(1 (lent archives))
=/  started-agent=agent:gall  +.begun
=/  started-state=state-21  !<(state-21 on-save:started-agent)
=/  started-room=room  (~(got by rooms.started-state) 'room-test')
?>  ?=(~ lines.started-room)
::  An untouched canvas produces no free-draw archive.
=/  empty-start  (on-poke:active %json !>(start-msg))
?>  !(lien -.empty-start |=(c=card:agent:gall ?=([%pass [%archive-free *] *] c)))
=/  playing=state-16  [%16 (~(put by rooms) 'room-test' r) ~ ~ ~ ~ ~ ~ ~ ~]
=/  entered  (on-load:initial !>(playing))
=/  game=agent:gall  ~(. +.entered bowl(src ~macrep-racdec))
=/  guess=json  (obj ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+'guess'] ['token' n+(scot %ud token.r)] ['text' s+'wires']])
=/  result  (on-poke:game %json !>(guess))
=/  after=agent:gall  +.result
=/  saved=state-21  !<(state-21 on-save:after)
=/  player=player  (need (seat:ursketch-game players:(~(got by rooms.saved) 'room-test') ~macrep-racdec))
?>  ?&(solved.player =(10 score.player))
::  Round completion queues a host-local archive independently of browsers.
=/  artist-agent=agent:gall  ~(. +.entered bowl(src ~zod))
=/  skip-msg=json  (obj ~[['host' s+'~sarhut'] ['room' s+'room-test'] ['action' s+'skip'] ['token' n+(scot %ud token.r)]])
=/  skipped  (on-poke:artist-agent %json !>(skip-msg))
?>  (lien -.skipped |=(c=card:agent:gall ?=([%pass [%archive *] *] c)))
[%noun 'PASS: actual agent rejects lower-level game-admin kicks and forged revocations, applies authenticated game-admin suspension, grants/revokes room-scoped admin access, rejects disabled word banks, preserves names, scores plural guesses, automatically archives nonempty shared Free Draw on start while skipping untouched canvases, and queues host archives on round completion']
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
