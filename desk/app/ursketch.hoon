/+  *ursketch-types, ursketch-game, ursketch-assets, ursketch-wire, px=ursketch-proxy, ursketch-media, ursketch-room-extras, ursketch-servers, ursketch-admins, fb=ursketch-feedback, rl=ursketch-room-log, fd=ursketch-free-draw, opts=ursketch-room-options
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
+$  view-mode  ?(%legacy %snapshot %state)
::  Room-wide view fields, computed once per publish instead of per viewer.
+$  frame
  $:  mode=view-mode
      base=(map @t json)
      lines=(list json)
      count=@ud
      mosaic=(list json)
      preload=?
      veil=?
      owned=(jug @p @t)
  ==
::  A room watcher: legacy /room, or /stream at protocol 1 or 2.
::  Protocol 2 (/stream/[rid]/[ship]/v2) sends typed-noun draw batches and
::  only recent log entries in state updates.
+$  watcher  [=path viewer=@p kind=?(%room %v1 %v2)]
--
=|  state-21
=*  state  -
^-  agent:gall
=<
|_  =bowl:gall
  +*  this  .
      cor  ~(. +> bowl)
  ++  on-init
    =^  cards  state  init:cor
    [cards this]
  ++  on-save  !>(state)
  ++  on-load
    |=  old=vase
    ::  Dispatch on the version tag: one type check instead of a chain of
    ::  failed !< attempts for every older version.
    ?>  ?=(^ q.old)
    =/  tag=*  -.q.old
    ?:  =(%21 tag)
      =.  state  !<(state-21 old)
      on-init
    ?:  =(%20 tag)
      =/  v20=state-20  !<(state-20 old)
      =.  state  [%21 rooms.v20 proxies.v20 names.v20 leases.v20 global-chat.v20 avatars.v20 preferences.v20 extras.v20 revoked.v20 reports.v20 grants.v20 logs.v20 veils.v20 (~(run by rooms.v20) |=(r=room [25 *(set @p) %.n]))]
      on-init
    ?:  =(%19 tag)
      =/  v19=state-19  !<(state-19 old)
      =.  state  [%21 rooms.v19 proxies.v19 names.v19 leases.v19 global-chat.v19 avatars.v19 preferences.v19 extras.v19 revoked.v19 reports.v19 grants.v19 logs.v19 ~ ~]
      on-init
    ?:  =(%18 tag)
      =/  v18=state-18  !<(state-18 old)
      =.  state  [%21 rooms.v18 proxies.v18 names.v18 leases.v18 global-chat.v18 avatars.v18 preferences.v18 extras.v18 revoked.v18 reports.v18 grants.v18 ~ ~ ~]
      on-init
    ?:  =(%17 tag)
      =/  v17=state-17  !<(state-17 old)
      =.  state  [%21 rooms.v17 proxies.v17 names.v17 leases.v17 global-chat.v17 avatars.v17 preferences.v17 extras.v17 revoked.v17 reports.v17 ~ ~ ~ ~]
      on-init
    ?:  =(%16 tag)
      =/  v16=state-16  !<(state-16 old)
      =.  state  [%21 rooms.v16 proxies.v16 names.v16 leases.v16 global-chat.v16 avatars.v16 preferences.v16 extras.v16 revoked.v16 ~ ~ ~ ~ ~]
      on-init
    =/  migrated=state-15
      ?+    tag  ~|([%ursketch-unknown-state tag] !!)
          %15  !<(state-15 old)
          %14  =/(v !<(state-14 old) [%15 rooms.v proxies.v names.v leases.v global-chat.v avatars.v preferences.v ~])
          %13  =/(v !<(state-13 old) [%15 rooms.v proxies.v names.v leases.v global-chat.v avatars.v ~ ~])
          %12  =/(v !<(state-12 old) [%15 (~(run by rooms.v) upgrade-v12:ursketch-game) proxies.v names.v leases.v global-chat.v avatars.v ~ ~])
          %11  =/(v !<(state-11 old) [%15 (~(run by rooms.v) upgrade-v11:ursketch-game) proxies.v names.v leases.v global-chat.v avatars.v ~ ~])
          %10  =/(v !<(state-10 old) [%15 (~(run by rooms.v) migrate-v10:ursketch-game) proxies.v names.v leases.v global-chat.v avatars.v ~ ~])
          %9   =/(v !<(state-9 old) [%15 (~(run by rooms.v) migrate-v10:ursketch-game) proxies.v names.v leases.v global-chat.v ~ ~ ~])
          %8   =/(v !<(state-8 old) [%15 (~(run by rooms.v) migrate-v8:ursketch-game) proxies.v names.v leases.v global-chat.v ~ ~ ~])
          %7   =/(v !<(state-7 old) [%15 (~(run by rooms.v) migrate-v7:ursketch-game) proxies.v names.v leases.v global-chat.v ~ ~ ~])
          %6   =/(v !<(state-6 old) [%15 (~(run by rooms.v) migrate-v6:ursketch-game) proxies.v names.v leases.v global-chat.v ~ ~ ~])
          %5   =/(v !<(state-5 old) [%15 (~(run by rooms.v) |=(r=room-v5 (migrate-v5:ursketch-game r now.bowl))) proxies.v names.v leases.v global-chat.v ~ ~ ~])
          %4   =/(v !<(state-4 old) [%15 (~(run by rooms.v) |=(r=room-v5 (migrate-v5:ursketch-game r now.bowl))) proxies.v names.v leases.v ~ ~ ~ ~])
          %3   =/(v !<(state-3 old) [%15 (~(run by rooms.v) migrate-v3:ursketch-game) proxies.v names.v leases.v ~ ~ ~ ~])
          %2   =/(v !<(state-2 old) [%15 (~(run by rooms.v) migrate-room:ursketch-game) proxies.v names.v ~ ~ ~ ~ ~])
          %1   =/(v !<(state-1 old) [%15 (~(run by rooms.v) migrate-room:ursketch-game) proxies.v ~ ~ ~ ~ ~ ~])
          %0   =/(v !<(state-0 old) [%15 (~(run by rooms.v) migrate-room:ursketch-game) ~ ~ ~ ~ ~ ~ ~])
      ==
    =.  state  [%21 rooms.migrated proxies.migrated names.migrated leases.migrated global-chat.migrated avatars.migrated preferences.migrated extras.migrated ~ ~ ~ ~ ~ ~]
    =.  rooms
      (~(gas by *(map @t room)) (turn ~(tap by rooms) |=([rid=@t r=room] [rid ?:(?&((configured:ursketch-servers our.bowl rid) =(difficulty.settings.r 'easy') =(enabled.settings.r ~['easy'])) r(settings settings.r(difficulty 'default')) r)])))
    on-init
  ++  on-poke
    |=  [=mark =vase]
    =/  before=(map @t room)  rooms
    =^  cards  state  (poke:cor mark vase)
    [(welp cards (preload-cards:cor before)) this]
  ++  on-watch
    |=  =path
    =^  cards  state  (watch:cor path)
    [cards this]
  ++  on-leave
    |=  =path
    =^  cards  state  (leave:cor path)
    [cards this]
  ++  on-peek
    |=  =path
    ^-  (unit (unit cage))
    ~
  ++  on-agent
    |=  [=wire =sign:agent:gall]
    =^  cards  state  (agent:cor wire sign)
    [cards this]
  ++  on-arvo
    |=  [=wire =sign-arvo]
    =/  before=(map @t room)  rooms
    =^  cards  state  (arvo:cor wire sign-arvo)
    [(welp cards (preload-cards:cor before)) this]
  ++  on-fail
    |=  [=term =tang]
    ~&  tang
    [~ this]
--
|_  =bowl:gall
++  init
  ^-  (quip card state-21)
  ::  Legacy Global Chat is retired; its slot remains only for state decoding.
  =.  global-chat  ~
  =/  retired=(list card)
    %+  murn  ~(tap by wex.bowl)
    |=  [[p=path who=ship app=term] acked=? remote=path]
    ?.  ?&(=(app %ursketch) =(remote /global-chat))  ~
    `[%pass p %agent [who app] %leave ~]
  =.  retired  (snoc retired [%give %kick ~[/global-chat] ~])
  =.  proxies  (~(gas by *(map path json)) (skip ~(tap by proxies) |=([p=path j=json] ?=([%proxy @ %global-chat ~] p))))
  =.  rooms  (provision:ursketch-servers rooms our.bowl)
  =.  rooms
    (~(gas by *(map @t room)) (turn ~(tap by rooms) |=([rid=@t r=room] [rid ?:((configured:ursketch-servers our.bowl rid) (idle:ursketch-servers r) r)])))
  =.  options
    (~(gas by *(map @t options:opts)) (turn ~(tap by rooms) |=([rid=@t r=room] [rid (options-for rid)])))
  =.  rooms  (~(gas by *(map @t room)) (turn ~(tap by rooms) |=([rid=@t r=room] [rid (resume-turn rid r)])))
  =.  logs  (~(gas by *books:rl) (turn ~(tap by rooms) |=([rid=@t r=room] [rid (book-for rid r 0)])))
  =/  keys=(list lease-key)
    %-  zing
    %+  turn  ~(tap by rooms)
    |=  [rid=@t r=room]
    (turn players.r |=(p=player [rid who.p]))
  =.  leases
    %+  roll  keys
    |=  [key=lease-key acc=(map lease-key @da)]
    ?:  (~(has by acc) key)  acc
    (~(put by acc) key (add now.bowl ~m2))
  =/  turns=(list card)
    %-  zing
    %+  turn  ~(tap by rooms)
    |=  [rid=@t r=room]
    ^-  (list card)
    ?:  ?&(?|(?=(%choosing phase.r) ?=(%drawing phase.r) ?=(%reveal phase.r) ?=(%finished phase.r)) (gth deadline.r now.bowl))
      ~[(cancel-timer rid r) (timer rid r)]
    ~
  =/  presence=(list card)
    %-  zing
    %+  turn  ~(tap by leases)
    |=  [key=lease-key until=@da]
    =/  slot=@da  (lease-slot until)
    ~[(lease-cancel rid.key who.key slot) (lease-timer rid.key who.key slot)]
  =/  views=(list card)
    %-  zing
    %+  turn  ~(tap by rooms)
    |=  [rid=@t r=room]
    (publish rid)
  :_  state
  (welp retired (welp ~[[%pass /bind %arvo %e %connect [~ /apps/ursketch] %ursketch]] (welp eyre-cache (welp (welp views (lobby-cards ~)) (welp turns (welp (preload-cards *(map @t room)) presence))))))
++  poke
  |=  [=mark =vase]
  ^-  (quip card state-21)
  ?+  mark  ~|('unsupported mark' !!)
    %handle-http-request
      =/  req  !<([id=@ta req=inbound-request:eyre] vase)
      ?.  authenticated.req.req
        (respond id.req 303 'text/plain' 'Log into your ship first.')
      ?:  ?&(=(method.request.req.req 'POST') ?|(=(url.request.req.req '/apps/ursketch/preferences') =(url.request.req.req '/apps/ursketch/profile')))
        ?.  (lien header-list.request.req.req |=([key=@t value=@t] ?&(=((crip (cass (trip key))) 'x-ursketch-preferences') =(value '1'))))
          (respond id.req 403 'text/plain' 'Use urSketch to save preferences.')
        (save-personal id.req url.request.req.req body.request.req.req)
      ?:  =(url.request.req.req '/apps/ursketch/preferences.js')
        (respond id.req 200 'application/javascript; charset=utf-8' (cat 3 'window.URSKETCH_SAVED_DATA=' (cat 3 (en:json:html personal-data) ';')))
      ?:  =(url.request.req.req '/apps/ursketch/preferences')
        (respond id.req 200 'application/json; charset=utf-8' (en:json:html personal-data))
      ?:  =(url.request.req.req '/apps/ursketch/profile')
        (respond id.req 200 'application/json; charset=utf-8' (en:json:html (obj ~[['name' s+(player-name our.bowl)] ['avatar' (avatar-json our.bowl)]])))
      ?:  =(url.request.req.req '/apps/ursketch/character')
        (respond id.req 200 'application/json; charset=utf-8' (avatar-body our.bowl))
      =/  asset  (lookup:ursketch-media url.request.req.req)
      ?^  asset
        =/  location=path
          (weld /[(scot %p our.bowl)]/ursketch/[(scot %da now.bowl)] file.u.asset)
        =/  data=octs  .^(octs %cx location)
        (respond-media id.req mime.u.asset etag.u.asset data)
      ?:  =((cut 3 [0 21] url.request.req.req) '/apps/ursketch/media/')
        (respond id.req 404 'text/plain' 'Media not found.')
      ?:  ?|
            =(url.request.req.req '/apps/ursketch')
            =(url.request.req.req '/apps/ursketch/')
          ==
        ?:  (pref-flag 'skipIntro')
          (redirect id.req ?:((pref-flag 'skipConnect') '/apps/ursketch/play' '/apps/ursketch/connect'))
        (respond id.req 200 'text/html; charset=utf-8' intro:ursketch-assets)
      ?:  ?&(=(url.request.req.req '/apps/ursketch/connect') (pref-flag 'skipConnect'))
        (redirect id.req '/apps/ursketch/play')
      (respond id.req 200 'text/html; charset=utf-8' (index:ursketch-assets our.bowl))
    %json
      =/  j=json  !<(json vase)
      ?>  ?=(%o -.j)
      =/  target=@p  (slav %p (text j 'host'))
      =/  act=@t  (text j 'action')
      ?>  !=(act 'global-chat')
      ?>  ?|(!=(act 'create') ?&(=(src.bowl our.bowl) =(target our.bowl)))
      ?:  !=(target our.bowl)
        ?>  =(src.bowl our.bowl)
        =/  request=@t  (text j 'request')
        [~[[%pass /relay/[request] %agent [target %ursketch] %poke %json !>(j)]] state]
      ?:  =(act 'ensure-groups')
        ?>  =(src.bowl our.bowl)
        ?:  ?&(.^(? %gu /[(scot %p our.bowl)]/groups/[(scot %da now.bowl)]/$) .^(? %gu /[(scot %p our.bowl)]/channels/[(scot %da now.bowl)]/$))
          [~ state]
        ?:  (~(has in .^((set desk) %cd /[(scot %p our.bowl)]//[(scot %da now.bowl)])) %groups)
          [~[[%pass /groups-install %agent [our.bowl %hood] %poke %kiln-revive !>(%groups)]] state]
        [~[[%pass /groups-install %agent [our.bowl %hood] %poke %kiln-install !>([%groups ~sogryp-dister-dozzod-dozzod %groups])]] state]
      =/  previous-name=@t  (player-name src.bowl)
      =/  provided=(unit json)  (~(get by p.j) 'name')
      =.  names
        ?:  ?&(=(src.bowl our.bowl) !=(act 'profile') !=(act 'rename') (~(has by names) our.bowl))  names
        ?~  provided  names
        =/  label=@t  (so:dejs:format u.provided)
        ?>  (lte (met 3 label) 96)
        ?>  (levy (trip label) |=(c=@tD (gte c 32)))
        (~(put by names) src.bowl label)
      =/  provided-avatar=(unit json)  (~(get by p.j) 'avatar')
      =.  avatars
        ?:  ?&(=(src.bowl our.bowl) !=(act 'profile') (~(has by avatars) our.bowl))  avatars
        ?~  provided-avatar  avatars
        =/  a=json  u.provided-avatar
        ?>  ?=(%o -.a)
        =/  selected=avatar  [(text a 'body') (text a 'face') (text a 'hat')]
        ?>  ?&((valid-part body.selected) (valid-part face.selected) (valid-part hat.selected))
        (~(put by avatars) src.bowl selected)
      ?:  =(act 'profile')
        ?>  =(src.bowl our.bowl)
        =/  changed=(list [@t room])
          ?:  =(previous-name (player-name src.bowl))  ~
          %+  skim  ~(tap by rooms)
          |=  [id=@t r=room]
          (member:ursketch-game r src.bowl)
        =.  rooms
          %-  ~(run by rooms)
          |=  r=room
          ?:  ?|(=(previous-name (player-name src.bowl)) !(member:ursketch-game r src.bowl))  r
          (say:ursketch-game r '' (cat 3 previous-name (cat 3 ' is now known as ' (cat 3 (player-name src.bowl) '.'))) 'rename')
        =.  logs
          %+  roll  changed
          |=  [[rid=@t prior=room] acc=books:rl]
          (~(put by acc) rid (book-for rid (~(got by rooms) rid) 1))
        =/  cards=(list card)  (zing (turn changed |=([id=@t r=room] (publish id))))
        [(welp cards (lobby-cards ~)) state]
      =/  rid=@t  (text j 'room')
      ?>  ?&((gth (lent (trip rid)) 0) (lte (lent (trip rid)) 40))
      ?>  (levy (trip rid) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-'))))
      ?:  =(act 'create')
        ?>  =(src.bowl our.bowl)
        =/  title=@t  (crip (scag 48 (trip (text j 'title'))))
        =/  existing=(unit room)  (~(get by rooms) rid)
        ?^  existing
          ?>  ?&(=(owner.u.existing src.bowl) =(title.u.existing title))
          =^  presence  state  (touch rid src.bowl)
          [(welp presence (welp (publish rid) (lobby-cards `rid))) state]
        ?>  (lth ~(wyt by rooms) 64)
        =/  mode=@t  ?:((~(has by p.j) 'mode') (text j 'mode') 'ursketch')
        ?>  ?|(=(mode 'ursketch') =(mode 'unveil'))
        =/  fresh=room  (fresh:ursketch-game title src.bowl)
        =.  fresh  fresh(settings settings.fresh(difficulty ?:(=(mode 'unveil') 'unveil' 'default')))
        =.  state  (save-room rid fresh)
        =^  presence  state  (touch rid src.bowl)
        [(welp presence (welp (publish rid) (lobby-cards `rid))) state]
      =/  r=room  (~(got by rooms) rid)
      ?:  =(act 'join')
        =.  logs  (~(put by logs) rid (join:rl (book-for rid r 0) src.bowl))
        ?:  (member:ursketch-game r src.bowl)
          =^  presence  state  (touch rid src.bowl)
          [(welp presence (publish rid)) state]
        ?>  (lth (lent players.r) capacity:(options-for rid))
        =.  r  ?~(players.r r(owner src.bowl) r)
        =/  rounds-before=@ud  rounds.r
        =.  r  (rejoin:ursketch-game r src.bowl)
        =.  r  ?:(locked:(options-for rid) r(rounds rounds-before) r)
        =/  old-token=@ud  token.r
        =.  r  (say:ursketch-game r (player-name src.bowl) 'joined the room' 'system')
        =.  r  (resume-room rid r)
        =.  r  ?:(!=(old-token token.r) (announce rid r) r)
        =.  state  (save-room rid r)
        =^  presence  state  (touch rid src.bowl)
        =/  cards=(list card)  (welp presence (welp (publish rid) (lobby-cards `rid)))
        ?:  ?&(!=(old-token token.r) (gth deadline.r now.bowl))
          [(snoc cards (timer rid r)) state]
        [cards state]
      ?:  =(act 'word-feedback')
        ::  Feedback remains available after leaving or an empty room resetting.
        ::  Identity comes from Ames; bounded, rate-limited reports do not alter rooms.
        =/  nonce=@t  (text j 'nonce')
        ?>  (valid-part nonce)
        =/  accepted  (accept:fb reports [src.bowl nonce] rid (text j 'word') (text j 'reason') (text j 'note') (player-name src.bowl) title.r now.bowl)
        =.  reports  records.accepted
        ?.  send.accepted  [~[(feedback-card src.bowl nonce)] state]
        ?.  .^(? %gu /[(scot %p our.bowl)]/chat/[(scot %da now.bowl)]/$)
          =.  reports  (~(put by reports) [src.bowl nonce] value.accepted(stage %failed, error 'Groups is not running on the room host. Contact the host and retry.'))
          [~[(feedback-card src.bowl nonce)] state]
        :_  state
        :~  (feedback-card src.bowl nonce)
            [%pass /word-feedback/[(scot %p src.bowl)]/[nonce] %agent [our.bowl %chat] %poke %chat-dm-action !>((message:fb our.bowl src.bowl value.accepted))]
        ==
      ?>  (member:ursketch-game r src.bowl)
      =^  presence  state
        ?:  =(act 'leave')  [~ state]
        (touch rid src.bowl)
      ?:  =(act 'clock')
        =/  nonce=@t  (text j 'nonce')
        ?>  (lte (met 3 nonce) 80)
        [(welp presence (clock-cards rid src.bowl nonce)) state]
      ?:  ?|(=(act 'heartbeat') =(act 'away'))  [presence state]
      ?:  =(act 'set-away')
        =/  o=options:opts  (options-for rid)
        =/  disabled=?  (bo:dejs:format (need (~(get by p.j) 'away')))
        =.  options  (~(put by options) rid o(away ?:(disabled (~(put in away.o) src.bowl) (~(del in away.o) src.bowl))))
        =/  was-token=@ud  token.r
        =.  r
          ?:  ?&(disabled ?=(%drawing phase.r) =(src.bowl artist.r))  (end-round r 'away')
          (resume-turn rid r)
        =.  state  (save-room rid r)
        =/  cards=(list card)  (welp presence (publish rid))
        ?:  ?&(?|(!=(was-token token.r) ?=(%reveal phase.r)) (gth deadline.r now.bowl))
          [(snoc cards (timer rid r)) state]
        [cards state]
      ?:  =(act 'round-count')
        ?>  (admin-allowed rid src.bowl r)
        =/  count=@ud  (number j 'rounds')
        =/  reset=?  (bo:dejs:format (need (~(get by p.j) 'reset')))
        ?>  ?|(!reset =(count 10))
        =.  r  (rounds:opts r count !reset)
        =/  o=options:opts  (options-for rid)
        =.  options  (~(put by options) rid o(locked %.y))
        =.  state  (save-room rid r)
        [(welp presence (welp (publish rid) (lobby-cards `rid))) state]
      ?:  =(act 'admin-access')
        ?>  (game-admin:ursketch-admins src.bowl)
        =/  who=@p  (slav %p (text j 'player'))
        =/  blocked=(set @p)  (~(gut by revoked) rid ~)
        =/  disabled=?  (bo:dejs:format (need (~(get by p.j) 'revoked')))
        ?>  !(game-admin:ursketch-admins who)
        =/  granted=(set @p)  (~(gut by grants) rid ~)
        ?>  ?|(disabled (~(has in granted) who) (lth ~(wyt in granted) 256))
        =.  grants  (~(put by grants) rid ?:(disabled granted (~(put in granted) who)))
        =.  revoked  (~(put by revoked) rid (revoke:ursketch-admins src.bowl who disabled blocked))
        [(welp presence (publish rid)) state]
      =.  veils
        ?.  ?&((unveil:ursketch-game r) =(src.bowl who:(head players.r)) (~(has by p.j) 'mosaic'))  veils
        =/  cells=(list @ud)  (turn (array j 'mosaic') ni:dejs:format)
        ?>  ?&(?=(%drawing phase.r) =(token.r (number j 'token')) =(25 (lent cells)) (levy cells |=(n=@ud (lte n 0xff.ffff))))
        (~(put by veils) rid [token.r cells])
      ?:  =(act 'sync')
        [(welp presence (stream-cards rid src.bowl %.y)) state]
      ?:  =(act 'draw')
        ?>  ?&(?|(?&(?=(%waiting phase.r) !started.r) ?&(?=(%drawing phase.r) =(src.bowl who:(head players.r)))) =(token.r (number j 'token')))
        =/  raw=(list json)  (array j 'lines')
        ?>  ?&((gth (lent raw) 0) (lte (lent raw) 80))
        =/  start=@ud  (lent lines.r)
        ?>  (lte (add (lent raw) start) 12.000)
        =/  batch=(list line)  (turn raw decode:ursketch-wire)
        =/  e=extra:ursketch-room-extras  (extra-for rid r)
        =.  extras  (~(put by extras) rid (claim:ursketch-room-extras e src.bowl batch))
        =.  r  r(lines (welp (flop batch) lines.r))
        =.  state  (save-room rid r)
        [(welp presence (draw-cards rid r start batch)) state]
      ?:  =(act 'team')
        =/  label=@t  (text j 'team')
        =/  e=extra:ursketch-room-extras  (team:ursketch-room-extras (extra-for rid r) src.bowl label)
        =.  extras  (~(put by extras) rid e)
        =/  actual=@t  (~(gut by teams.e) src.bowl '')
        =.  r  (say:ursketch-game r (player-name src.bowl) ?:(=(actual '') 'left their team.' (cat 3 'joined team ' (cat 3 actual '.'))) 'team')
        =.  state  (save-room rid r)
        [(welp presence (publish rid)) state]
      =/  drawer=@p  ?~(players.r ~zod who.i.players.r)
      =/  old-token=@ud  token.r
      =/  old-phase=@tas  phase.r
      =/  old-members=(list @p)  (turn players.r |=(p=player who.p))
      =/  old-deadline=@da  deadline.r
      =/  is-drawer=?  =(src.bowl drawer)
      =/  guess-text=@t  ?:(?&(!=(act 'guess') !=(act 'chat')) '' (crip (scag ?:(=(act 'chat') 240 160) (trip (text j 'text')))))
      =/  close=?
        ?.  ?&(?=(%drawing phase.r) !(veiled:ursketch-game r now.bowl))  %.n
        ?:  =(act 'guess')  (close-guess:ursketch-game guess-text answer.r)
        ?.  =(act 'chat')  %.n
        ?|  (correct-guess:ursketch-game guess-text answer.r)
            (near-guess:ursketch-game guess-text answer.r)
        ==
      =.  r
        ?+  act  ~|('unknown action' !!)
          %start
            ?>  (admin-allowed rid src.bowl r)
            ?>  ?&(?=(%waiting phase.r) !started.r)
            ?>  (gte (lent players.r) 2)
            ?>  !(gth deadline.r now.bowl)
            (new-game:ursketch-game r now.bowl)
          %rename
            ?:  =(previous-name (player-name src.bowl))  r
            (say:ursketch-game r '' (cat 3 previous-name (cat 3 ' is now known as ' (cat 3 (player-name src.bowl) '.'))) 'rename')
          %hint
            ?>  ?&(?=(%drawing phase.r) is-drawer =(token.r (number j 'token')))
            (hint:ursketch-game r now.bowl)
          %undo
            ?>  ?&(?|(?&(?=(%waiting phase.r) !started.r) ?&(?=(%drawing phase.r) is-drawer)) =(token.r (number j 'token')))
            =/  selected=(unit json)  (~(get by p.j) 'undoAction')
            ?^  selected
              (undo-action:ursketch-room-extras r (extra-for rid r) src.bowl (so:dejs:format u.selected))
            ?:  ?&(?=(%waiting phase.r) !started.r)
              (undo:ursketch-room-extras r (extra-for rid r) src.bowl)
            (undo:ursketch-game r)
          %end-game
            ?>  (admin-allowed rid src.bowl r)
            (say:ursketch-game (reset-game:ursketch-game r) '' 'Game ended by an admin. Free draw until the next game starts.' 'announcement')
          %reset-timer
            ?>  ?&(?=(%drawing phase.r) (admin-allowed rid src.bowl r))
            r(deadline (add now.bowl (mul (round-seconds:ursketch-game r) ~s1)), finish-clock %.n)
          %unveil-length
            ?>  (admin-allowed rid src.bowl r)
            (unveil-length r (number j 'seconds'))
          %admin
            ?>  (admin-allowed rid src.bowl r)
            (configure r j)
          %custom-words
            ?>  (admin-allowed rid src.bowl r)
            (upload-words r j)
          %clear
            ?>  ?&(?=(%drawing phase.r) is-drawer =(token.r (number j 'token')))
            r(lines ~)
          %skip
            ?>  ?&(?=(%drawing phase.r) is-drawer)
            ?>  =(token.r (number j 'token'))
            (end-round r 'skip')
          %guess
            ?>  ?&(?=(%drawing phase.r) !is-drawer (gth deadline.r now.bowl))
            ?>  =(token.r (number j 'token'))
            =/  r=room  r
            =/  p=player  (need (find-player players.r src.bowl))
            ?>  !solved.p
            =/  guess=@t  (crip (scag 160 (trip (text j 'text'))))
            ?:  (veiled:ursketch-game r now.bowl)
              (say:ursketch-game r (player-name src.bowl) guess 'guess')
            ?:  (correct-guess:ursketch-game guess answer.r)
              =/  first=?  =(solves.r 0)
              =/  points=@ud  (guess-points:ursketch-game solves.r)
              =/  artist=@t  (player-name drawer)
              =.  r  (finish-window:ursketch-game r src.bowl now.bowl)
              =.  r  r(solvers (snoc solvers.r [src.bowl (player-name src.bowl) points]))
              =.  r
                ?:  ?|(!first (unveil:ursketch-game r))  r
                (say:ursketch-game r '' 'The word has been found! The round will end in 20 seconds!' 'announcement')
              =.  r  (whisper:ursketch-game r src.bowl (rap 3 ~['You found the word: ' answer.r '!']) 'found-word')
              =.  r  (whisper:ursketch-game r src.bowl (rap 3 ~['You found ' artist '\27s word and get ' (scot %ud points) ' points!']) 'reward')
              =.  r  (log:ursketch-game r (player-name src.bowl) 'guessed the word!' 'correct' ~ `src.bowl)
              ?:  ?&(!(unveil:ursketch-game r) (all-solved:ursketch-game r))  (end-round r 'all')
              r
            ?:  close  r
            (say:ursketch-game r (player-name src.bowl) guess 'guess')
          %warn
            =/  target=@p  (slav %p (text j 'player'))
            ?>  ?&(!=(target src.bowl) (member:ursketch-game r target))
            (say:ursketch-game r (player-name src.bowl) (cat 3 'reminds ' (cat 3 (player-name target) ' not to violate drawing rules.')) 'warning')
          %chat
            =/  msg=@t  (crip (scag 240 (trip (text j 'text'))))
            ?:  close  r
            (say:ursketch-game r (player-name src.bowl) msg 'chat')
          %kick
            ?>  (admin-allowed rid src.bowl r)
            =/  target=@p  (slav %p (text j 'player'))
            ?>  ?&(!=(target src.bowl) (member:ursketch-game r target))
            ?>  ?|((game-admin:ursketch-admins src.bowl) !(game-admin:ursketch-admins target))
            =.  r  (log:ursketch-game r (player-name src.bowl) (cat 3 'removed ' (cat 3 (player-name target) ' from the room.')) 'kick' ~ `target)
            (leave-room r target 'left the room')
          %leave
            (leave-room r src.bowl 'left the room')
        ==
      =.  r
        ?:  ?&(?=(%drawing phase.r) !=(old-token token.r))  (announce rid r)
        r
      =/  current-options=options:opts  (options-for rid)
      =.  options
        ?:  !=(act 'end-game')  options
        (~(put by options) rid current-options(locked %.n))
      =.  extras
        ?:  !=(act 'undo')  extras
        (~(put by extras) rid (prune:ursketch-room-extras r (extra-for rid r)))
      =.  state  (save-room-log rid r ?:(?&(!close ?|(=(act 'chat') =(act 'guess') =(act 'warn'))) 1 0))
      =.  leases
        ?:  =(act 'kick')  (~(del by leases) [rid (slav %p (text j 'player'))])
        ?:  =(act 'leave')  (~(del by leases) [rid src.bowl])
        leases
      =/  cards=(list card)  (welp presence (publish-as rid =(act 'undo')))
      =.  cards
        ?:  ?&(?|(!=(old-token token.r) !=(old-deadline deadline.r)) (gth deadline.r now.bowl))
          (snoc cards (timer rid r))
        cards
      =.  cards
        ?:  !close  cards
        (welp cards (close-cards rid src.bowl token.r (text j 'request') ?:(=(act 'chat') 'That looks like an answer! Enter guesses in the Game box.' (close-feedback:ursketch-game guess-text answer.r)) ?:(=(act 'chat') 'chat' 'game')))
      ::  Lobby summaries contain membership and phase, not guesses or chat.
      =/  members=(list @p)  (turn players.r |=(p=player who.p))
      =.  cards
        ?:  ?|(!=(old-phase phase.r) !=(old-members members))  (welp cards (lobby-cards `rid))
        cards
      [cards state]
  ==
++  watch
  |=  =path
  ^-  (quip card state-21)
  ?:  ?=([%http-response *] path)  [~ state]
  ?:  ?=([%proxy @ *] path)
    ?>  =(src.bowl our.bowl)
    ?>  !=(t.t.path /global-chat)
    =/  target=@p  (slav %p i.t.path)
    ?>  !=(target our.bowl)
    =/  cached=(unit json)  (~(get by proxies) path)
    =/  cards=(list card)
      ?~  cached  ~
      ~[[%give %fact ~[path] %json !>((materialize:ursketch-wire u.cached))]]
    ?:  (~(has by wex.bowl) [path target %ursketch])  [cards state]
    [(snoc cards [%pass path %agent [target %ursketch] %watch t.t.path]) state]
  ?:  ?=([%word-feedback @ @ ~] path)
    =/  who=@p  (slav %p i.t.t.path)
    ?>  =(src.bowl who)
    [~[(feedback-card who i.t.path)] state]
  ?:  =(path /relay)
    ?>  =(src.bowl our.bowl)
    [~ state]
  ?:  =(path /lobby)  [~[[%give %fact ~[path] %json !>(lobby-full)]] state]
  ?:  =(path /lobby/v2)  [~[[%give %fact ~[path] %json !>(lobby-full)]] state]
  ?:  ?|(?=([%stream @ @ ~] path) ?=([%stream @ @ %v2 ~] path))
    ?>  ?=([%stream @ @ *] path)
    =/  rid=@t  i.t.path
    =/  viewer=@p  (slav %p i.t.t.path)
    ?>  =(src.bowl viewer)
    [~[[%give %fact ~[path] %json !>((single-view rid viewer %snapshot))]] state]
  ?>  ?=([%room @ @ ~] path)
  =/  rid=@t  i.t.path
  =/  viewer=@p  (slav %p i.t.t.path)
  ?>  =(src.bowl viewer)
  [~[[%give %fact ~[path] %json !>((single-view rid viewer %legacy))]] state]
++  leave
  |=  =path
  ^-  (quip card state-21)
  ?.  ?=([%proxy @ *] path)  [~ state]
  ?:  (lien ~(tap by sup.bowl) |=([d=duct who=ship p=(list @ta)] =(p path)))
    [~ state]
  =/  target=@p  (slav %p i.t.path)
  =.  proxies  (~(del by proxies) path)
  ?:  (unanswered:px bowl path target %ursketch)  [~ state]
  [~[[%pass path %agent [target %ursketch] %leave ~]] state]
++  peek
  |=  =path
  ^-  (unit (unit cage))
  ~
++  agent
  |=  [=wire =sign:agent:gall]
  ^-  (quip card state-21)
  ?:  ?=([%word-feedback @ @ ~] wire)
    ?.  ?=(%poke-ack -.sign)  [~ state]
    =/  who=@p  (slav %p i.t.wire)
    =/  nonce=@t  i.t.t.wire
    =/  found=(unit report:fb)  (~(get by reports) [who nonce])
    ?~  found  [~ state]
    ?.  ?=(%pending stage.u.found)  [~ state]
    =/  ok=?  ?=(~ p.sign)
    =.  reports  (~(put by reports) [who nonce] u.found(stage ?:(ok %queued %failed), error ?:(ok '' 'Groups rejected the feedback message. Retry or contact the host.')))
    [~[(feedback-card who nonce)] state]
  ?:  ?=([%proxy @ *] wire)
    ?+  -.sign  [~ state]
      %fact
        ::  Version-2 draw batches arrive as typed nouns; browsers get JSON.
        =/  payload=json
          ?:  =(%ursketch-draw p.cage.sign)
            (draw-json:ursketch-wire ;;(draw:ursketch-wire q.q.cage.sign))
          !<(json q.cage.sign)
        ?:  ?|(=('feedback' (text payload 'kind')) =('clock' (text payload 'kind')))
          [~[[%give %fact ~[wire] %json !>(payload)]] state]
        =/  cached=(unit json)
          ?:  ?|(?=([%proxy @ %stream @ @ ~] wire) ?=([%proxy @ %stream @ @ %v2 ~] wire))
            (merge:ursketch-wire (~(get by proxies) wire) payload)
          ?:  ?=([%proxy @ %lobby %v2 ~] wire)
            (merge-lobby:ursketch-wire (~(get by proxies) wire) payload)
          `payload
        =.  proxies
          ?~  cached  (~(del by proxies) wire)
          (~(put by proxies) wire u.cached)
        [~[[%give %fact ~[wire] %json !>(payload)]] state]
      %kick
        =.  proxies  (~(del by proxies) wire)
        [~[[%give %kick ~[wire] ~]] state]
      %watch-ack  [(answer:px bowl wire %ursketch ?=(^ p.sign)) state]
    ==
  ?.  ?=([%relay @ ~] wire)  [~ state]
  ?.  ?=(%poke-ack -.sign)  [~ state]
  =/  ok=?  ?=(~ p.sign)
  =/  payload=json  (obj ~[['kind' s+'ack'] ['request' s+i.t.wire] ['ok' b+ok]])
  [~[[%give %fact ~[/relay] %json !>(payload)]] state]
++  arvo
  |=  [=wire =sign-arvo]
  ^-  (quip card state-21)
  ?:  ?=([%presence @ @ *] wire)
    ?.  ?=([%behn %wake *] sign-arvo)  [~ state]
    (expire i.t.wire (slav %p i.t.t.wire))
  ?:  ?=([%preload @ @ @ ~] wire)
    ?.  ?=([%behn %wake *] sign-arvo)  [~ state]
    =/  found=(unit room)  (~(get by rooms) i.t.wire)
    ?~  found  [~ state]
    =/  r=room  u.found
    ?.  ?&((unveil:ursketch-game r) ?=(%drawing phase.r) =((slav %ud i.t.t.wire) token.r) =((slav %da i.t.t.t.wire) deadline.r) (gte now.bowl (sub deadline.r ~s25)))  [~ state]
    [(publish-as i.t.wire %.y) state]
  ?.  ?=([%turn @ @ ~] wire)  [~ state]
  ?.  ?=([%behn %wake *] sign-arvo)  [~ state]
  =/  rid=@t  i.t.wire
  =/  found=(unit room)  (~(get by rooms) rid)
  ?~  found  [~ state]
  =/  r=room  u.found
  ?.  =((slav %ud i.t.t.wire) token.r)  [~ state]
  ?:  ?&((unveil:ursketch-game r) ?=(%drawing phase.r) !finish-clock.r (lte (sub deadline.r ~s20) now.bowl) (gth deadline.r now.bowl))
    =.  r  r(finish-clock %.y)
    =.  state  (save-room rid r)
    [(snoc (publish-as rid %.y) (timer rid r)) state]
  ?:  (gth deadline.r now.bowl)  [~ state]
  =.  r
    ?:  ?=(%finished phase.r)  (new-game:ursketch-game r now.bowl)
    ?:  ?=(%drawing phase.r)  (end-round r 'time')
    (advance:ursketch-game r now.bowl)
  =.  r  (announce rid r)
  =.  state  (save-room rid r)
  =/  cards=(list card)  (welp (publish rid) (lobby-cards `rid))
  ?:  (gth deadline.r now.bowl)
    [(snoc cards (timer rid r)) state]
  [cards state]
++  fail
  |=  [=term =tang]
  ^-  (quip card state-21)
  ~&  tang
  [~ state]
++  text
  |=  [j=json key=@t]
  ^-  @t
  ?>  ?=(%o -.j)
  (so:dejs:format (need (~(get by p.j) key)))
++  number
  |=  [j=json key=@t]
  ^-  @ud
  ?>  ?=(%o -.j)
  (ni:dejs:format (need (~(get by p.j) key)))
++  array
  |=  [j=json key=@t]
  ^-  (list json)
  ?>  ?=(%o -.j)
  =/  value=json  (need (~(get by p.j) key))
  ?>  ?=(%a -.value)
  p.value
::  Presence leases last two minutes and renew on every action. Each lease
::  has one Behn timer at a 30-second slot after its expiry: renewals within
::  the same slot touch nothing; a new slot cancels the old timer first.
::  Wakes only ever expire, they never re-arm, so timers cannot multiply.
++  touch
  |=  [rid=@t who=@p]
  ^-  (quip card state-21)
  =/  old=(unit @da)  (~(get by leases) [rid who])
  =/  until=@da  (add now.bowl ~m2)
  =.  leases  (~(put by leases) [rid who] until)
  =/  slot=@da  (lease-slot until)
  ?~  old  [~[(lease-timer rid who slot)] state]
  =/  prior=@da  (lease-slot u.old)
  ?:  =(prior slot)  [~ state]
  [~[(lease-cancel rid who prior) (lease-timer rid who slot)] state]
++  lease-slot
  |=  until=@da
  ^-  @da
  (add until (sub ~s30 (mod until ~s30)))
++  lease-wire
  |=  [rid=@t who=@p slot=@da]
  ^-  wire
  /presence/[rid]/[(scot %p who)]/[(scot %da slot)]
++  lease-timer
  |=  [rid=@t who=@p slot=@da]
  ^-  card
  [%pass (lease-wire rid who slot) %arvo %b %wait slot]
++  lease-cancel
  |=  [rid=@t who=@p slot=@da]
  ^-  card
  [%pass (lease-wire rid who slot) %arvo %b %rest slot]
++  expire
  |=  [rid=@t who=@p]
  ^-  (quip card state-21)
  =/  until=(unit @da)  (~(get by leases) [rid who])
  ?~  until  [~ state]
  ::  A renewed lease already has its own timer (stale or pre-slot wakes).
  ?:  (gth u.until now.bowl)  [~ state]
  =.  leases  (~(del by leases) [rid who])
  =/  found=(unit room)  (~(get by rooms) rid)
  ?~  found  [~ state]
  =/  old-token=@ud  token.u.found
  ~&  [%ursketch-presence-expired rid who]
  =/  r=room
    (leave-room u.found who 'disconnected (two-minute timeout)')
  =.  r  ?:(!=(old-token token.r) (announce rid r) r)
  =.  state  (save-room rid r)
  =/  cards=(list card)  (welp (publish rid) (lobby-cards `rid))
  ?:  ?&(!=(old-token token.r) (gth deadline.r now.bowl))
    [(snoc cards (timer rid r)) state]
  [cards state]
++  extra-for
  |=  [rid=@t r=room]
  ^-  extra:ursketch-room-extras
  (sync:ursketch-room-extras r (~(gut by extras) rid empty:ursketch-room-extras))
++  book-for
  |=  [rid=@t r=room minimum=@ud]
  ^-  book:rl
  =/  old=(unit book:rl)  (~(get by logs) rid)
  ?^  old
    ?:  ?&  =(minimum 0)
            =(baseline.u.old chat.r)
            =(~(wyt by seen.u.old) (lent players.r))
            (levy players.r |=(p=player (~(has by seen.u.old) who.p)))
        ==
      u.old
    (retain:rl (sync:rl u.old chat.r now.bowl minimum) players.r)
  (seed:rl chat.r players.r)
++  save-room
  |=  [rid=@t r=room]
  ^-  state-21
  (save-room-log rid r 0)
++  save-room-log
  |=  [rid=@t r=room minimum=@ud]
  ^-  state-21
  ?:  ?&(?=(~ players.r) !(configured:ursketch-servers our.bowl rid))
    state(rooms (~(del by rooms) rid), extras (~(del by extras) rid), revoked (~(del by revoked) rid), grants (~(del by grants) rid), veils (~(del by veils) rid), logs (~(del by logs) rid), options (~(del by options) rid))
  =/  previous=(unit room)  (~(get by rooms) rid)
  =/  o=options:opts  (options-for rid)
  =.  o
    ?:  ?~(previous %.n ?|(?&(=(phase.u.previous %finished) !=(phase.r %finished)) ?&(!started.u.previous started.r)))
      o(locked %.n)
    o
  =.  options  (~(put by options) rid o)
  =.  r  ?:((configured:ursketch-servers our.bowl rid) (idle:ursketch-servers r) r)
  =.  options  ?:((lth (lent players.r) 1) (~(put by options) rid o(away ~, locked %.n)) options)
  ::  +sync:ursketch-room-extras depends only on the token, members and phase.
  =/  settled=?
    ?&  ?=(^ previous)
        (~(has by extras) rid)
        =(token.u.previous token.r)
        =(phase.u.previous phase.r)
        =(players.u.previous players.r)
    ==
  =/  e=extra:ursketch-room-extras  ?:(settled (~(got by extras) rid) (extra-for rid r))
  state(rooms (~(put by rooms) rid r), extras (~(put by extras) rid e), logs (~(put by logs) rid (book-for rid r minimum)))
++  find-player
  |=  [ps=(list player) who=@p]
  ^-  (unit player)
  ?~  ps  ~
  ?:  =(who who.i.ps)  `i.ps
  $(ps t.ps)
++  preload-cards
  |=  before=(map @t room)
  ^-  (list card)
  %+  murn  ~(tap by rooms)
  |=  [rid=@t r=room]
  ?.  ?&((unveil:ursketch-game r) ?=(%drawing phase.r) !finish-clock.r (gth deadline.r now.bowl))  ~
  =/  old=(unit room)  (~(get by before) rid)
  ?:  ?&(?=(^ old) =(token.u.old token.r) =(deadline.u.old deadline.r))  ~
  `[%pass /preload/[rid]/[(scot %ud token.r)]/[(scot %da deadline.r)] %arvo %b %wait (max now.bowl (sub deadline.r ~s25))]
++  milliseconds
  |=(at=@da (div (mul 1.000 (sub at ~1970.1.1)) ~s1))
++  preloading
  |=  r=room
  ^-  ?
  ?&((unveil:ursketch-game r) ?=(%drawing phase.r) (gte now.bowl (sub deadline.r ~s25)))
++  cancel-timer
  |=  [rid=@t r=room]
  ^-  card
  [%pass /turn/[rid]/[(scot %ud token.r)] %arvo %b %rest ?:(?&((unveil:ursketch-game r) ?=(%drawing phase.r) !finish-clock.r) (sub deadline.r ~s20) deadline.r)]
++  timer
  |=  [rid=@t r=room]
  ^-  card
  [%pass /turn/[rid]/[(scot %ud token.r)] %arvo %b %wait ?:(?&((unveil:ursketch-game r) ?=(%drawing phase.r) !finish-clock.r) (sub deadline.r ~s20) deadline.r)]
++  save-personal
  |=  [id=@ta url=@t body=(unit octs)]
  ^-  (quip card state-21)
  ?~  body  (respond id 400 'text/plain' 'Missing preferences.')
  ?:  (gth p.u.body 65.536)  (respond id 413 'text/plain' 'Preferences are too large.')
  =/  decoded=(unit json)  (de:json:html q.u.body)
  ?~  decoded  (respond id 400 'text/plain' 'Invalid preferences.')
  ?.  ?=(%o -.u.decoded)  (respond id 400 'text/plain' 'Expected preference updates.')
  ?:  =(url '/apps/ursketch/profile')
    =/  j=json  [%o (~(put by (~(put by p.u.decoded) 'action' s+'profile')) 'host' s+(scot %p our.bowl))]
    =^  cards  state  (poke %json !>(j))
    =^  reply  state  (respond id 200 'application/json; charset=utf-8' (en:json:html personal-data))
    [(welp cards reply) state]
  =/  updates=(list [key=@t value=json])  ~(tap by p.u.decoded)
  ?>  (lte (lent updates) 64)
  |-  ^-  (quip card state-21)
  ?~  updates
    ?>  ?&((lte ~(wyt by preferences) 128) (lte (met 3 (en:json:html [%o preferences])) 262.144))
    (respond id 200 'application/json; charset=utf-8' (en:json:html personal-data))
  ?>  ?&((lte (met 3 key.i.updates) 256) =((cut 3 [0 9] key.i.updates) 'ursketch.'))
  =.  preferences
    ?~  value.i.updates  (~(del by preferences) key.i.updates)
    ?>  ?&(?=(%s -.value.i.updates) (lte (met 3 p.value.i.updates) 32.768))
    (~(put by preferences) key.i.updates value.i.updates)
  $(updates t.updates)
++  personal-data
  ^-  json
  (obj ~[['ownsRooms' b+(gth ~(wyt by rooms) 0)] ['ship' s+(scot %p our.bowl)] ['name' s+(player-name our.bowl)] ['avatar' (avatar-json our.bowl)] ['data' [%o preferences]]])
++  pref-flag
  |=  key=@t
  ^-  ?
  =/  saved=(unit json)  (~(get by preferences) 'ursketch.settings.v1')
  ?~  saved  %.n
  ?.  ?=(%s -.u.saved)  %.n
  =/  decoded=(unit json)  (de:json:html p.u.saved)
  ?~  decoded  %.n
  ?.  ?=(%o -.u.decoded)  %.n
  =/  value=(unit json)  (~(get by p.u.decoded) key)
  ?~  value  %.n
  =([%b %.y] u.value)
++  redirect
  |=  [id=@ta destination=@t]
  ^-  (quip card state-21)
  :_  state
  :~  [%give %fact ~[/http-response/[id]] %http-response-header !>([303 ~[['Location' destination] ['Cache-Control' 'no-store']]])]
      [%give %fact ~[/http-response/[id]] %http-response-data !>(`[0 ''])]
      [%give %kick ~[/http-response/[id]] ~]
  ==
++  respond
  |=  [id=@ta code=@ud mime=@t body=@t]
  ^-  (quip card state-21)
  =/  headers=(list [@t @t])
    ~[['Content-Type' mime] ['Cache-Control' 'no-store'] ['X-Content-Type-Options' 'nosniff'] ['Cross-Origin-Resource-Policy' 'same-origin']]
  =.  headers
    ?:  =(303 code)  [['Location' '/~/login?redirect=/apps/ursketch'] headers]
    headers
  :_  state
  :~  [%give %fact ~[/http-response/[id]] %http-response-header !>([code headers])]
      [%give %fact ~[/http-response/[id]] %http-response-data !>(`[(met 3 body) body])]
      [%give %kick ~[/http-response/[id]] ~]
  ==
++  media-headers
  |=  [mime=@t etag=@t]
  ^-  (list [@t @t])
  :~  ['Content-Type' mime]
      ['Cache-Control' 'private, max-age=31536000, immutable']
      ['ETag' etag]
      ['Accept-Ranges' 'none']
      ['X-Content-Type-Options' 'nosniff']
  ==
::  Script and style bundles go into Eyre's response cache, so loading them
::  never pokes this agent (and the runtime can answer without an event).
::  One previous bundle generation remains available during updates. Older
::  cache entries are cleared without touching other media. Authentication is
::  still required: Eyre answers unauthenticated requests with 403.
++  eyre-cache
  ^-  (list card)
  ::  Synthetic bowls have no running desk. Never scry a missing foreign desk.
  ?:  =(q.byk.bowl %$)  ~
  =/  current=(set @t)  (silt (turn cached:ursketch-media |=([url=@t *] url)))
  =/  known=(map @t [@ud (unit *)])
    %-  fall  :_  ~
    (mole |.(.^((map @t [@ud (unit *)]) %e /[(scot %p our.bowl)]/cache/[(scot %da now.bowl)])))
  =/  stale=(list card)
    %+  murn  ~(tap by known)
    |=  [url=@t aeon=@ud entry=(unit *)]
    ^-  (unit card)
    ?~  entry  ~
    ?.  ?&(=('/apps/ursketch/media/' (end [3 21] url)) ?=(^ (find (trip '/web/') (trip url))))  ~
    ?:  (~(has in current) url)  ~
    `[%pass /eyre-cache %arvo %e %set-response url ~]
  %+  weld  stale
  %+  murn  cached:ursketch-media
  |=  [url=@t mime=@t etag=@t file=path]
  ^-  (unit card)
  =/  location=path  (weld /[(scot %p our.bowl)]/[(scot %tas q.byk.bowl)]/[(scot %da now.bowl)] file)
  ?.  .^(? %cu location)  ~
  =/  data=(unit octs)  (mole |.(.^(octs %cx location)))
  ?~  data  ~
  `[%pass /eyre-cache %arvo %e %set-response url `[%.y %payload [200 (media-headers mime etag)] `u.data]]
++  respond-media
  |=  [id=@ta mime=@t etag=@t body=octs]
  ^-  (quip card state-21)
  =/  headers=(list [@t @t])  (media-headers mime etag)
  :_  state
  :~  [%give %fact ~[/http-response/[id]] %http-response-header !>([200 headers])]
      [%give %fact ~[/http-response/[id]] %http-response-data !>(`body)]
      [%give %kick ~[/http-response/[id]] ~]
  ==
++  obj
  |=  pairs=(list [@t json])
  ^-  json
  [%o (~(gas by *(map @t json)) pairs)]
++  feedback-card
  |=  [who=@p nonce=@t]
  ^-  card
  =/  found=(unit report:fb)  (~(get by reports) [who nonce])
  =/  status=@t  ?~(found 'preparing' (scot %tas stage.u.found))
  [%give %fact ~[/word-feedback/[nonce]/[(scot %p who)]] %json !>((obj ~[['kind' s+'word-feedback'] ['nonce' s+nonce] ['host' s+(scot %p our.bowl)] ['status' s+status] ['error' s+?~(found '' error.u.found)]]))]
::  Lobby protocol 1 (/lobby) re-sends every room; protocol 2 (/lobby/v2)
::  sends the full list once, then only the room that changed.
++  lobby-row
  |=  [rid=@t r=room]
  ^-  json
  =/  people=(list json)
    %+  turn  players.r
    |=  p=player
    (obj ~[['ship' s+(scot %p who.p)] ['name' s+(player-name who.p)] ['avatar' (avatar-json who.p)]])
  (obj ~[['id' s+rid] ['mode' s+?:((unveil:ursketch-game r) 'unveil' 'ursketch')] ['title' s+title.r] ['count' (numb (lent players.r))] ['phase' s+phase.r] ['round' (numb (min rounds.r +(turn.r)))] ['rounds' (numb rounds.r)] ['capacity' (numb capacity:(options-for rid))] ['players' a+people]])
++  lobby-full
  ^-  json
  (obj ~[['kind' s+'lobby'] ['rooms' a+(turn ~(tap by rooms) lobby-row)]])
++  watching
  |=  p=path
  ^-  ?
  (lien ~(tap by sup.bowl) |=([d=duct who=ship q=path] =(p q)))
++  lobby-cards
  |=  changed=(unit @t)
  ^-  (list card)
  =/  v1=(list card)
    ?.  (watching /lobby)  ~
    ~[[%give %fact ~[/lobby] %json !>(lobby-full)]]
  ?.  (watching /lobby/v2)  v1
  =/  patch=json
    ?~  changed  lobby-full
    =/  found=(unit room)  (~(get by rooms) u.changed)
    ?~  found  (obj ~[['kind' s+'lobby-room'] ['id' s+u.changed] ['removed' b+%.y]])
    (obj ~[['kind' s+'lobby-room'] ['room' (lobby-row u.changed u.found)]])
  (snoc v1 [%give %fact ~[/lobby/v2] %json !>(patch)])
++  numb
  |=  n=@ud
  ^-  json
  (numb:enjs:format n)
::  Room watchers, deduplicated by path, filtered by room before deduping.
++  room-subs
  |=  rid=@t
  ^-  (list watcher)
  =/  paths=(set path)
    %-  silt
    %+  murn  ~(tap by sup.bowl)
    |=  [d=duct who=ship p=path]
    ^-  (unit path)
    ?.  ?=([?(%room %stream) @ *] p)  ~
    ?.  =(rid i.t.p)  ~
    `p
  %+  murn  ~(tap in paths)
  |=  p=path
  ^-  (unit watcher)
  ?+  p  ~
    [%room @ @ ~]        `[p (slav %p i.t.t.p) %room]
    [%stream @ @ ~]      `[p (slav %p i.t.t.p) %v1]
    [%stream @ @ %v2 ~]  `[p (slav %p i.t.t.p) %v2]
  ==
++  clock-cards
  |=  [rid=@t who=@p nonce=@t]
  ^-  (list card)
  =/  payload=json  (obj ~[['kind' s+'clock'] ['room' s+rid] ['nonce' s+nonce] ['hostNow' (numb (milliseconds now.bowl))]])
  %+  murn  (room-subs rid)
  |=  s=watcher
  ?.  =(who viewer.s)  ~
  `[%give %fact ~[path.s] %json !>(payload)]
++  close-cards
  |=  [rid=@t who=@p token=@ud request=@t text=@t channel=@t]
  ^-  (list card)
  =/  payload=json
    (obj ~[['kind' s+'feedback'] ['feedback' s+'close'] ['channel' s+channel] ['id' s+request] ['room' s+rid] ['token' (numb token)] ['text' s+text]])
  %+  murn  (room-subs rid)
  |=  s=watcher
  ?.  =(who viewer.s)  ~
  `[%give %fact ~[path.s] %json !>(payload)]
::  One viewer's complete view (subscription start, sync and legacy paths).
++  single-view
  |=  [rid=@t viewer=@p mode=view-mode]
  ^-  json
  =/  found=(unit room)  (~(get by rooms) rid)
  ?~  found  (obj ~[['kind' s+'removed']])
  (viewer-json rid u.found viewer (build-frame rid u.found mode %.y) %.n)
::  A snapshot to every stream this viewer watches (after a 'sync' request).
++  stream-cards
  |=  [rid=@t viewer=@p snapshot=?]
  ^-  (list card)
  =/  subs=(list watcher)  (skim (room-subs rid) |=(s=watcher ?&(=(viewer viewer.s) !?=(%room kind.s))))
  ?~  subs  ~
  =/  view=json  (single-view rid viewer ?:(snapshot %snapshot %state))
  (turn subs |=(s=watcher [%give %fact ~[path.s] %json !>(view)]))
++  publish
  |=  rid=@t
  ^-  (list card)
  (publish-as rid %.n)
++  publish-as
  |=  [rid=@t snapshot=?]
  ^-  (list card)
  =/  subs=(list watcher)  (room-subs rid)
  ?~  subs  ~
  =/  found=(unit room)  (~(get by rooms) rid)
  ?~  found
    =/  gone=json  (obj ~[['kind' s+'removed']])
    (turn subs |=(s=watcher [%give %fact ~[path.s] %json !>(gone)]))
  =/  r=room  u.found
  =/  current=frame  (build-frame rid r ?:(snapshot %snapshot %state) %.y)
  =/  legacy=(unit frame)
    ?.  (lien `(list watcher)`subs |=(s=watcher ?=(%room kind.s)))  ~
    `(build-frame rid r %legacy %.y)
  %+  turn  subs
  |=  s=watcher
  ^-  card
  =/  view=json
    ?:  ?=(%room kind.s)  (viewer-json rid r viewer.s (need legacy) %.n)
    (viewer-json rid r viewer.s current ?&(?=(%v2 kind.s) !snapshot))
  [%give %fact ~[path.s] %json !>(view)]
++  draw-cards
  |=  [rid=@t r=room start=@ud batch=(list line)]
  ^-  (list card)
  =/  subs=(list watcher)  (room-subs rid)
  ?~  subs  ~
  =/  remaining=@ud  ?:((gth deadline.r now.bowl) (div (mul 1.000 (sub deadline.r now.bowl)) ~s1) 0)
  =/  seconds=@ud  ?:((gth deadline.r now.bowl) (div (sub deadline.r now.bowl) ~s1) 0)
  =/  artists=(list @p)
    ?.  ?&(?=(%waiting phase.r) !started.r)  ~
    (contributors:fd r (extra-for rid r))
  =/  colors=(list @ud)  ?:((unveil:ursketch-game r) (mosaic rid r) ~)
  =/  patch=draw:ursketch-wire
    [%draw src.bowl artists colors (milliseconds now.bowl) token.r start (lent lines.r) seconds remaining (pack-groups:ursketch-wire batch)]
  =/  payload=json  (draw-json:ursketch-wire patch)
  ::  Viewers of a veiled canvas get a lineless snapshot instead of the patch.
  =/  hidden=?  ?&((veiled:ursketch-game r now.bowl) !(preloading r))
  =/  drawer=@p  ?~(players.r ~zod who.i.players.r)
  =/  veiled=(unit frame)
    ?.  hidden  ~
    `(build-frame rid r %snapshot %.n)
  =/  legacy=(unit frame)
    ?.  (lien `(list watcher)`subs |=(s=watcher ?=(%room kind.s)))  ~
    `(build-frame rid r %legacy %.y)
  %+  turn  subs
  |=  s=watcher
  ^-  card
  ?:  ?=(%room kind.s)
    [%give %fact ~[path.s] %json !>((viewer-json rid r viewer.s (need legacy) %.n))]
  ?:  ?&(hidden !=(viewer.s drawer))
    [%give %fact ~[path.s] %json !>((viewer-json rid r viewer.s (need veiled) %.n))]
  ?:  ?=(%v2 kind.s)  [%give %fact ~[path.s] %ursketch-draw !>(patch)]
  [%give %fact ~[path.s] %json !>(payload)]
++  mosaic
  |=  [rid=@t r=room]
  ^-  (list @ud)
  =/  found=(unit [token=@ud colors=(list @ud)])  (~(get by veils) rid)
  ?:  ?&(?=(^ found) =(token.u.found token.r))  colors.u.found
  (reap 25 `@ud`0xff.ffff)
::  .full: whether anyone receiving this frame may see the lines.
++  build-frame
  |=  [rid=@t r=room mode=view-mode full=?]
  ^-  frame
  =/  e=extra:ursketch-room-extras  (extra-for rid r)
  =/  o=options:opts  (options-for rid)
  =/  drawing=?  ?=(%drawing phase.r)
  =/  free=?  ?&(?=(%waiting phase.r) !started.r)
  =/  ps=(list json)
    %+  turn  players.r
    |=  p=player
    (obj ~[['ship' s+(scot %p who.p)] ['name' s+(player-name who.p)] ['avatar' (avatar-json who.p)] ['score' (numb score.p)] ['team' s+(~(gut by teams.e) who.p '')] ['solved' b+solved.p] ['away' b+(~(has in away.o) who.p)]])
  =/  ls=(list json)
    ?:  ?|(?=(%state mode) !full)  ~
    %+  turn  (flop lines.r)
    |=  l=line
    ?.  ?=(%legacy mode)  (pack:ursketch-wire l)
    (obj ~[['color' s+color.l] ['width' (numb width.l)] ['x1' (numb x1.l)] ['y1' (numb y1.l)] ['x2' (numb x2.l)] ['y2' (numb y2.l)] ['kind' s+kind.l] ['opacity' (numb opacity.l)] ['filled' b+filled.l] ['seed' (numb seed.l)] ['id' s+id.l]])
  =/  seconds=@ud
    ?:  (gth deadline.r now.bowl)  (div (sub deadline.r now.bowl) ~s1)
    0
  =/  base=(map @t json)
    %-  ~(gas by *(map @t json))
    :~  ['kind' s+?:(?=(%state mode) 'state' 'room')]
        ['encoding' (numb ?:(?=(%legacy mode) 0 1))]
        ['mode' s+?:((unveil:ursketch-game r) 'unveil' 'ursketch')]
        ['hostNow' (numb (milliseconds now.bowl))]
        ['unveilAt' (numb ?:(?&((unveil:ursketch-game r) drawing) (milliseconds (sub deadline.r ~s20)) 0))]
        ['preloaded' b+(preloading r)]
        ['unveiled' b+!(veiled:ursketch-game r now.bowl)]
        ['unveilSeconds' (numb seconds.settings.r)]
        ['title' s+title.r]
        ['owner' s+(scot %p owner.r)]
        ['artist' s+(scot %p artist.r)]
        ['artistName' s+(player-name artist.r)]
        ['phase' s+phase.r]
        ['started' b+started.r]
        ['freeDraw' b+free]
        ['freeDrawArtists' a+(turn ?:(free (contributors:fd r e) ~) |=(who=@p s+(scot %p who)))]
        ['profileUpdates' b+%.y]
        ['teamsEnabled' b+%.y]
        ['teams' a+(turn (scores:ursketch-room-extras r e) |=([name=@t score=@ud] (obj ~[['name' s+name] ['score' (numb score)]])))]
        ['teamWinners' a+(turn ?~(final.e ~ u.final.e) |=([name=@t score=@ud] (obj ~[['name' s+name] ['score' (numb score)]])))]
        ['turn' (numb turn.r)]
        ['rounds' (numb rounds.r)]
        ['capacity' (numb capacity.o)]
        ['token' (numb token.r)]
        ['seconds' (numb seconds)]
        ['remainingMs' (numb ?:((gth deadline.r now.bowl) (div (mul 1.000 (sub deadline.r now.bowl)) ~s1) 0))]
        ['celebrating' b+?&(?=(%finished phase.r) (gth deadline.r now.bowl))]
        ['winner' ?~(outcome.r ~ (obj ~[['name' s+label.u.outcome.r] ['score' (numb score.u.outcome.r)]]))]
        ['finishing' b+?&(drawing finish-clock.r)]
        ['duration' (numb ?:(drawing ?:(finish-clock.r 20 (round-seconds:ursketch-game r)) ?:(?=(%reveal phase.r) 3 ?:(?=(%finished phase.r) 40 seconds.settings.r))))]
        ['value' (numb (guess-points:ursketch-game solves.r))]
        ['hintCount' (numb hints.r)]
        ['hint' s+(hint-mask:ursketch-game r)]
        ['artistValue' (numb (drawer-points:ursketch-game 0 hints.r))]
        ['players' a+ps]
        ['undoTargets' b+%.y]
    ==
  =/  owned=(jug @p @t)
    %+  roll  ~(tap by authors.e)
    |=  [[key=@t author=@p] acc=(jug @p @t)]
    (~(put ju acc) author key)
  =/  veil=?  (veiled:ursketch-game r now.bowl)
  :*  mode
      base
      ls
      (lent lines.r)
      ?:(veil (turn (mosaic rid r) numb) ~)
      (preloading r)
      veil
      owned
  ==
::  Fields that differ by viewer, on top of a shared +frame.
::
::    With .delta (protocol-2 state updates) 'messages' holds only the
::    newest entries: every visible entry with an ID above 'messageFrom',
::    or the whole log when 'messageComplete' is set.
++  viewer-json
  |=  [rid=@t r=room viewer=@p f=frame delta=?]
  ^-  json
  =/  private=?  ?&(?=(^ players.r) =(viewer who.i.players.r))
  =/  obscured=?  ?&(veil.f !private)
  =/  hidden=?  ?&(obscured !preload.f)
  =/  visible=?  ?|(?=(%reveal phase.r) ?=(%finished phase.r) private)
  =/  allowed=?  (admin-allowed rid viewer r)
  =/  journal=(list entry:rl)
    ?.  (member:ursketch-game r viewer)  ~
    (visible:rl (~(gut by logs) rid empty:rl) viewer now.bowl)
  =/  size=@ud  (lent journal)
  =/  recent=?  ?&(delta (gth size message-window))
  =/  shown=(list entry:rl)  ?.(recent journal (slag (sub size message-window) journal))
  =/  fields=(list [@t json])
    :~  ['count' (numb ?:(hidden 0 count.f))]
        ['mosaic' a+?:(obscured mosaic.f ~)]
        ['lines' a+?:(hidden ~ lines.f)]
        ['answer' s+?:(visible answer.r '')]
        ['choices' a+?:(private (turn choices.r |=(w=@t [%s w])) ~)]
        ['canStart' b+allowed]
        ['gameAdmin' b+(game-admin:ursketch-admins viewer)]
        ['admin' ?:(allowed (admin-json r rid viewer) ~)]
        ['ownActions' a+(turn ~(tap in (~(get ju owned.f) viewer)) |=(key=@t s+key))]
        ['messages' a+(turn shown message-json)]
        ['logVersion' (numb ?:(delta 2 1))]
    ==
  =?  fields  delta
    :*  ['messageComplete' b+!recent]
        ['messageFrom' (numb ?~(shown 0 ?:(recent (dec id.i.shown) 0)))]
        fields
    ==
  [%o (~(gas by base.f) fields)]
::  Log entries per protocol-2 state update. One event adds at most a few,
::  and clients that see a gap request a snapshot.
++  message-window  12
++  message-json
  |=  e=entry:rl
  ^-  json
  =/  m=message  value.e
  (obj ~[['id' (numb id.e)] ['at' (numb (milliseconds:rl at.e))] ['who' s+who.m] ['text' s+text.m] ['kind' s+kind.m] ['ship' s+?~(actor.m '' (scot %p u.actor.m))]])
++  options-for
  |=  rid=@t
  ^-  options:opts
  =/  o=options:opts  (~(gut by options) rid defaults:opts)
  o(capacity (capacity:ursketch-servers our.bowl rid capacity.o))
++  resume-room
  |=  [rid=@t r=room]
  ^-  room
  ?.  (available:opts r away:(options-for rid))  r
  (resume:ursketch-game r now.bowl)
++  resume-turn
  |=  [rid=@t r=room]
  ^-  room
  ?:  ?&(?=(%finished phase.r) !(gth deadline.r now.bowl))
    (announce rid (new-game:ursketch-game r now.bowl))
  ?:  ?&(?=(%waiting phase.r) started.r (gte (lent players.r) 2))
    (announce rid (resume-room rid r))
  ?:  ?=(%choosing phase.r)  (announce rid (choose:ursketch-game r now.bowl))
  ?:  ?&(?=(%reveal phase.r) !(gth deadline.r now.bowl))  (announce rid (advance:ursketch-game r now.bowl))
  r
++  announce
  |=  [rid=@t r=room]
  ^-  room
  =.  r  (select-drawer:opts r away:(options-for rid))
  ?:  ?=(%finished phase.r)  (complete r)
  ?.  ?&(?=(%drawing phase.r) ?=(^ players.r))  r
  =/  artist=@p  who.i.players.r
  =/  r=room  r
  =.  r  (whisper:ursketch-game r artist (cat 3 'You\27re up next to draw! Your word is: ' answer.r) 'artist-word')
  (say:ursketch-game r '' (rap 3 ~[(player-name artist) ' drawing round ' (scot %ud +(turn.r))]) 'round')
++  result
  |=  [r=room reason=@t]
  ^-  room
  ?.  ?&(?=(%drawing phase.r) ?=(^ players.r))  r
  (say:ursketch-game r '' (result-text:ursketch-game r (player-name who.i.players.r) reason) 'round-result')
++  end-round
  |=  [r=room reason=@t]
  ^-  room
  =/  ended=room  (result r reason)
  ended(phase %reveal, deadline (add now.bowl ~s3), finish-clock %.n)
++  complete
  |=  r=room
  ^-  room
  ?.  ?&(?=(%finished phase.r) ?=(~ outcome.r) (gth deadline.r now.bowl))  r
  =/  r=room  r
  =/  winners=(list player)  (winners:ursketch-game (welp players.r (turn ~(tap by absent.r) |=([who=@p p=player] p))))
  ?~  winners  r
  =/  score=@ud  score.i.winners
  =/  winners=(list player)  winners
  =/  labels=(list @t)  (turn winners |=(p=player (player-name who.p)))
  =/  label=@t
    =/  names=(list @t)  labels
    |-  ^-  @t
    ?~  names  ''
    ?~  t.names  i.names
    (cat 3 i.names (cat 3 ' & ' $(names t.names)))
  =.  r  r(outcome `[label score], lines ~)
  (say:ursketch-game r '' (rap 3 ~['That was the last round. The winner is ' label ' with a score of ' (scot %ud score) ' points!']) 'game-result')
++  leave-room
  |=  [r=room who=@p text=@t]
  ^-  room
  =/  artist=?  ?&(?=(%drawing phase.r) ?|(?&(?=(^ players.r) =(who who.i.players.r)) (lte (lent players.r) 2)))
  =.  r  ?:(!artist r (end-round r 'left'))
  =.  r  (depart:ursketch-game (say:ursketch-game r (player-name who) text 'system') who now.bowl)
  ?:  ?&(!(unveil:ursketch-game r) (all-solved:ursketch-game r))  (end-round r 'all')
  r
++  configure
  |=  [r=room j=json]
  ^-  room
  =/  seconds=@ud  (number j 'seconds')
  ?>  ?&((gte seconds 10) (lte seconds 600))
  =/  enabled=(list @t)  (turn (array j 'enabled') |=(v=json (so:dejs:format v)))
  ?>  ?&((gth (lent enabled) 0) (lte (lent enabled) 10))
  ?>  (levy enabled |=(id=@t (gth (lent (bank:ursketch-game r id)) 100)))
  ?>  ?|(!(unveil:ursketch-game r) (lien `(list @ud)`~[30 60 120 180] |=(n=@ud =(n seconds))))
  =.  r
    ?:  ?&((unveil:ursketch-game r) !=(seconds seconds.settings.r))
      (unveil-length r seconds)
    r
  r(settings settings.r(seconds seconds, enabled enabled, individual ~))
++  unveil-length
  |=  [r=room seconds=@ud]
  ^-  room
  ?>  (unveil:ursketch-game r)
  ?>  (lien `(list @ud)`~[30 60 120 180] |=(n=@ud =(n seconds)))
  =.  r  r(settings settings.r(seconds seconds))
  ?.  ?=(%drawing phase.r)  r
  r(deadline (add now.bowl (mul (add seconds 20) ~s1)), finish-clock %.n)
++  upload-words
  |=  [r=room j=json]
  ^-  room
  =/  id=@t  (text j 'list')
  ?>  ?&((valid-part id) =((cut 3 [0 7] id) 'custom-'))
  ?>  ?|((~(has by custom.settings.r) id) (lth ~(wyt by custom.settings.r) 5))
  =/  raw=(list json)  (array j 'words')
  ?>  ?&((gte (lent raw) 101) (lte (lent raw) 5.000))
  =/  words=(list @t)
    %+  turn  raw
    |=  v=json
    =/  word=@t  (crip (cuss (trip (so:dejs:format v))))
    ?>  ?&((gth (met 3 word) 0) (lte (met 3 word) 64))
    ?>  (levy (trip word) |=(c=@tD ?&((gte c 32) (lte c 126))))
    word
  =.  words  ~(tap in (silt words))
  ?>  (gte (lent words) 101)
  r(settings settings.r(custom (~(put by custom.settings.r) id words)))
++  admin-allowed
  |=  [rid=@t who=@p r=room]
  ^-  ?
  (allowed-with-grants:ursketch-admins who owner.r (~(gut by revoked) rid ~) (~(gut by grants) rid ~))
++  admin-json
  |=  [r=room rid=@t viewer=@p]
  ^-  json
  =/  custom=(list json)
    %+  turn  ~(tap by custom.settings.r)
    |=  [id=@t words=(list @t)]
    (obj ~[['id' s+id] ['count' (numb (lent words))]])
  =/  candidates=(set @p)  (~(put in (~(gut by revoked) rid ~)) owner.r)
  =.  candidates  (~(put in (~(put in candidates) ~macrep-racdec)) ~lormun-timfer-tildex-tagtyv--midnyx-racrys-macmyn-wanzod)
  =.  candidates  (~(uni in candidates) (~(gut by grants) rid ~))
  =.  candidates  (~(put in (~(put in candidates) ~sarhut)) ~tansyr-tilbus)
  =/  access=(list json)
    %+  turn  ~(tap in candidates)
    |=  who=@p
    (obj ~[['ship' s+(scot %p who)] ['name' s+(player-name who)] ['revoked' b+(~(has in (~(gut by revoked) rid ~)) who)] ['protected' b+(game-admin:ursketch-admins who)]])
  (obj ~[['gameAdmin' b+(game-admin:ursketch-admins viewer)] ['access' a+?:((game-admin:ursketch-admins viewer) access ~)] ['mode' s+?:((unveil:ursketch-game r) 'unveil' 'ursketch')] ['seconds' (numb seconds.settings.r)] ['enabled' a+(turn (available-lists:ursketch-game r) |=(id=@t s+id))] ['custom' a+custom]])
++  valid-part
  |=  value=@t
  ^-  ?
  ?&((gth (met 3 value) 0) (lte (met 3 value) 40) (levy (trip value) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-')))))
++  avatar-json
  |=  who=@p
  ^-  json
  =/  saved=(unit avatar)  (~(get by avatars) who)
  ?~  saved  ~
  (obj ~[['body' s+body.u.saved] ['face' s+face.u.saved] ['hat' s+hat.u.saved]])
++  avatar-body
  |=  who=@p
  ^-  @t
  =/  saved=(unit avatar)  (~(get by avatars) who)
  ?~  saved  'null'
  ::  IDs contain only the characters accepted by valid-part; no JSON escapes.
  (rap 3 ~['{"body":"' body.u.saved '","face":"' face.u.saved '","hat":"' hat.u.saved '"}'])
++  player-name
  |=  who=@p
  ^-  @t
  =/  label=@t  (~(gut by names) who '')
  ?:  =('' label)  (scot %p who)
  label
--
