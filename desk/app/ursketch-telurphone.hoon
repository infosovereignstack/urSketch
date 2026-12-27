::  Host-authoritative telurphone. Every watcher receives only their own task.
/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire, px=ursketch-proxy, g=ursketch-game, d=ursketch-telurphone-delivery, cs=ursketch-telurphone-servers, *ursketch-social-config
=|  s=state:t
^-  agent:gall
=<
|_  =bowl:gall
  +*  this  .
      cor  ~(. +> bowl)
  ++  on-init
    =.  s  s(rooms (provision:cs rooms.s our.bowl))
    =^  cleanup  s  prune:cor
    =/  cancels=(list card:agent:gall)
      (turn ~(tap by rooms.s) |=([id=@t r=room:t] (cancel-alarm:cor id r)))
    [(welp (snoc directory-alarms:cor advertise:cor) (welp cancels (welp cleanup (welp (turn ~(tap by rooms.s) |=([id=@t r=room:t] (alarm:cor id r))) (turn ~(tap by leases.s) |=([key=[id=@t who=@p] at=@da] (lease-alarm:cor id.key who.key at))))))) this]
  ++  on-save  !>(s)
  ++  on-load
    |=  old=vase
    =/  current=(unit state:t)  (mole |.(!<(state:t old)))
    =.  s
      ?^  current  u.current
      =/  recent=(unit state-3:t)  (mole |.(!<(state-3:t old)))
      ?^  recent
        =/  v=state-3:t  u.recent
        [%4 rooms.v leases.v last.v joins.v delivered.v closing.v proxies.v directory.v ~]
      =/  v=state-2:t
        =/  previous=(unit state-2:t)  (mole |.(!<(state-2:t old)))
        ?^  previous  u.previous
        =/  prior=(unit prior-state:t)  (mole |.(!<(prior-state:t old)))
        ?^  prior
          =/  v=prior-state:t  u.prior
          [%2 rooms.v leases.v last.v joins.v delivered.v closing.v proxies.v ~]
        =/  prior=old-state:t  !<(old-state:t old)
        [%2 rooms.prior leases.prior last.prior joins.prior ~ ~ ~ ~]
      =/  upgraded=state:t  [%4 rooms.v leases.v last.v joins.v delivered.v closing.v proxies.v directory.v ~]
      ::  One-time default migration. Subsequent custom 40-second settings stay.
      upgraded(rooms (~(run by rooms.upgraded) |=(r=room:t ?:(=(describing.r 40) r(describing 60) r))))
    on-init
  ++  on-poke
    |=  [=mark =vase]
    ?>  =(mark %json)
    =/  j=json  !<(json vase)
    ?>  ?=(%o -.j)
    =/  action=@t  (text:w j 'action')
    ?:  =(action 'advertise')
      =^  cards  s  (register:cor j)
      [cards this]
    =/  target=@p  (slav %p (text:w j 'host'))
    ?:  !=(target our.bowl)
      ?>  ?&(=(src.bowl our.bowl) !=(action 'create'))
      =/  request=@t  (text:w j 'request')
      =/  rid=@t  (text:w j 'room')
      ?>  ?&((lte (met 3 request) 150) (lte (met 3 rid) 100))
      =.  s  ?:(=(action 'join') s(joins (~(put by joins.s) request [target rid])) s)
      =/  relay=card:agent:gall  [%pass /command/[request] %agent [target %ursketch-telurphone] %poke %json !>(j)]
      [~[relay] this]
    =^  cards  s  (poke:cor j)
    ::  Text finalization is opt-in, so an older open browser never stalls a turn.
    =.  s
      ?.  ?|(=(action 'join') =(action 'heartbeat') =(action 'leave'))  s
      =/  key=[room=@t who=@p]  [(text:w j 'room') src.bowl]
      =/  capable=?  ?&(!=(action 'leave') (bo:dejs:format (~(gut by p.j) 'textFlush' b+%.n)))
      s(text-clients ?:(capable (~(put in text-clients.s) key) (~(del in text-clients.s) key)))
    =.  cards  ?:((lien `(list @t)`~['create' 'join' 'leave' 'kick' 'settings' 'start' 'new-game'] |=(a=@t =(a action))) (snoc cards advertise:cor) cards)
    [(welp cards ?:(=(src.bowl our.bowl) ~[(ack:cor (text:w j 'request') %.y)] ~)) this]
  ++  on-watch
    |=  =path
    ?:  ?=([%proxy @ *] path)
      ?>  =(src.bowl our.bowl)
      =/  target=@p  (slav %p i.t.path)
      ?.  (~(has by wex.bowl) [path target %ursketch-telurphone])
        [~[[%pass path %agent [target %ursketch-telurphone] %watch t.t.path]] this]
      ?:  (unanswered:px bowl path target %ursketch-telurphone)  [~ this]
      ?:  ?=([%proxy @ ?(%room %stream) @ @ ~] path)
        =/  request=json  (obj:w ~[['action' s+'sync'] ['host' s+(scot %p target)] ['room' s+i.t.t.t.path] ['request' s+'proxy-sync'] ['stream' b+=(i.t.t.path %stream)]])
        [~[[%pass /refresh %agent [target %ursketch-telurphone] %poke %json !>(request)]] this]
      =/  cached=(unit json)  (~(get by proxies.s) path)
      [?~(cached ~ ~[[%give %fact ~[path] %json !>(u.cached)]]) this]
    ?:  =(path /events)
      ?>  =(src.bowl our.bowl)
      [~[[%give %fact ~[/events] %json !>((obj:w ~[['kind' s+'telephone-events']]))]] this]
    ?:  =(path /last)
      ?>  =(src.bowl our.bowl)
      [~[last-card:cor] this]
    ?:  =(path /directory)
      ?>  =(our.bowl coordinator)
      [~[directory-card:cor] this]
    ?:  =(path /lobby)  [~[lobby-card:cor] this]
    ?>  ?=([?(%room %stream) @ @ ~] path)
    =/  rid=@t  i.t.path
    =/  who=@p  (slav %p i.t.t.path)
    ?>  =(who src.bowl)
    =/  r=room:t  (~(got by rooms.s) rid)
    ?>  (lien players.r |=(peer=@p =(peer who)))
    =.  s
      ?.  ?=([%stream *] path)  s
      s(delivered (silt (skip ~(tap in delivered.s) |=(key=receipt:d ?&(=(room.key rid) =(viewer.key who))))))
    [~[(room-card:cor path %.y)] this]
  ++  on-leave
    |=  =path
    ?.  ?=([%proxy @ *] path)  [~ this]
    ?:  (lien ~(tap by sup.bowl) |=([d=duct who=ship p=(list @ta)] =(p path)))  [~ this]
    ?:  (unanswered:px bowl path (slav %p i.t.path) %ursketch-telurphone)  [~ this]
    [~[[%pass path %agent [(slav %p i.t.path) %ursketch-telurphone] %leave ~]] this]
  ++  on-peek  |=(path ~)
  ++  on-agent
    |=  [=wire =sign:agent:gall]
    ?:  ?=([%command @ ~] wire)
      ?.  ?=(%poke-ack -.sign)  [~ this]
      =/  joining=(unit [host=@p room=@t])  (~(get by joins.s) i.t.wire)
      =.  s  s(joins (~(del by joins.s) i.t.wire), last ?:(?&(?=(~ p.sign) ?=(^ joining)) joining last.s))
      [(welp ~[(ack:cor i.t.wire ?=(~ p.sign))] ?:(?=(^ joining) ~[last-card:cor] ~)) this]
    ?.  ?=([%proxy @ *] wire)  [~ this]
    ?+  -.sign  [~ this]
      %fact
        =/  packet=json  !<(json q.cage.sign)
        =.  s  ?:((lien `(list @t)`~['lobby' 'telephone-directory'] |=(kind=@t =((text:w packet 'kind') kind))) s(proxies (~(put by proxies.s) wire packet)) s)
        =/  previous=(unit [host=@p room=@t])  last.s
        =.  s
          ?.  =((text:w packet 'kind') 'telephone-closed')  s
          ?~  last.s  s
          ?.  ?&(=(host.u.last.s (slav %p i.t.wire)) =(room.u.last.s (text:w packet 'room')))  s
          s(last ~)
        [(welp ~[[%give %fact ~[wire] %json !>(packet)]] ?:(=(previous last.s) ~ ~[last-card:cor])) this]
      %kick
        =.  s  s(proxies (~(del by proxies.s) wire))
        [~[[%give %kick ~[wire] ~]] this]
      %watch-ack  [(answer:px bowl wire %ursketch-telurphone ?=(^ p.sign)) this]
    ==
  ++  on-arvo
    |=  [=wire =sign-arvo]
    ?.  ?=([%behn %wake *] sign-arvo)  [~ this]
    ?:  ?=([%directory-tick *] wire)
      =/  previous  directory.s
      =.  s  s(directory live-directory:cor)
      =/  cards=(list card:agent:gall)
        (welp ?:(?=(~ rooms.s) ~ ~[advertise:cor]) ?:(?&(=(our.bowl coordinator) !=(previous directory.s)) ~[directory-card:cor] ~))
      ::  Retire old slotless chains; coalesce every next-slot wait, even late wakes.
      ?.  ?=([%directory-tick @ ~] wire)  [cards this]
      [(welp cards directory-alarms:cor) this]
    ?:  ?=([%lease @ @ @ ~] wire)
      =/  rid=@t  i.t.wire
      =/  who=@p  (slav %p i.t.t.wire)
      =/  at=@da  (slav %da i.t.t.t.wire)
      ?.  =(`at (~(get by leases.s) [rid who]))  [~ this]
      =/  old=(unit room:t)  (~(get by rooms.s) rid)
      ?~  old  [~ this]
      =/  next=room:t  (after-depart:cor rid (depart:t u.old who) (waiting:cor rid u.old))
      ?:  ?=(~ (present:t next))
        =^  cards  s  (forget-room:cor rid)
        [(snoc cards advertise:cor) this]
      =.  s  s(rooms (~(put by rooms.s) rid next), leases (~(del by leases.s) [rid who]))
      [(welp (publish:cor rid %.y) ~[lobby-card:cor advertise:cor (alarm:cor rid next)]) this]
    ?.  ?=([%turn @ @ @ ~] wire)  [~ this]
    =/  rid=@t  i.t.wire
    =/  found=(unit room:t)  (~(get by rooms.s) rid)
    ?~  found  [~ this]
    =/  r=room:t  u.found
    ?.  ?&(=((slav %ud i.t.t.wire) token.r) =((slav %da i.t.t.t.wire) deadline.r) (gte now.bowl deadline.r))  [~ this]
    ?:  ?&(?=(%playing phase.r) ?=(~ (waiting:cor rid r)) ?=(^ (unfinished:cor rid r)))
      =.  r  r(deadline (add now.bowl ~s3))
      =.  s  s(rooms (~(put by rooms.s) rid r), closing (~(put in closing.s) [rid token.r]))
      [(snoc (publish:cor rid %.n) (alarm:cor rid r)) this]
    ?:  ?=(^ (waiting:cor rid r))
      =.  r  r(deadline (add now.bowl ~s3))
      =.  s  s(rooms (~(put by rooms.s) rid r))
      [(snoc (publish:cor rid %.n) (alarm:cor rid r)) this]
    =/  next=room:t
      ?:  ?=(%playing phase.r)  (advance:t r now.bowl)
      ?.  ?&(?=(%exhibit phase.r) running.r automatic.r (lth shown.r (lent players.r)))  r
      (reveal-step:t r now.bowl)
    =.  s  s(rooms (~(put by rooms.s) rid next), closing (~(del in closing.s) [rid token.r]))
    [(welp (transition:cor rid r next) (snoc (snoc (publish:cor rid ?=(%playing phase.r)) lobby-card:cor) (alarm:cor rid next))) this]
  ++  on-fail  |=([term tang] [~ this])
--
|_  =bowl:gall
++  forget-room
  |=  rid=@t
  ^-  (quip card:agent:gall state:t)
  =/  paths=(set path)  (silt (turn ~(tap by sup.bowl) |=([duct who=ship p=path] p)))
  =/  packet=json  (obj:w ~[['kind' s+'telephone-closed'] ['room' s+rid]])
  =/  cards=(list card:agent:gall)
    %-  zing
    %+  turn  ~(tap in paths)
    |=  p=path
    ?.  ?=([?(%room %stream) @ @ ~] p)  ~
    ?.  =(i.t.p rid)  ~
    ~[[%give %fact ~[p] %json !>(packet)] [%give %kick ~[p] ~]]
  =.  s
    %=  s
      rooms  (provision:cs (~(del by rooms.s) rid) our.bowl)
      leases  (~(gas by *(map [@t @p] @da)) (skip ~(tap by leases.s) |=([key=[room=@t who=@p] at=@da] =(room.key rid))))
      delivered  (silt (skip ~(tap in delivered.s) |=(key=receipt:d =(room.key rid))))
      closing  (silt (skip ~(tap in closing.s) |=(key=[room=@t token=@ud] =(room.key rid))))
      text-clients  (silt (skip ~(tap in text-clients.s) |=(key=[room=@t who=@p] =(room.key rid))))
      last  ?~(last.s ~ ?:(?&(=(host.u.last.s our.bowl) =(room.u.last.s rid)) ~ last.s))
    ==
  [(welp cards ~[lobby-card last-card]) s]
++  prune
  ^-  (quip card:agent:gall state:t)
  =/  empty=(list @t)
    %+  murn  ~(tap by rooms.s)
    |=  [rid=@t r=room:t]
    ?:(?&(?=(~ (present:t r)) !(configured:cs our.bowl rid)) `rid ~)
  =/  cards=(list card:agent:gall)  ~
  |-
  ?~  empty  [cards s]
  =^  more  s  (forget-room i.empty)
  $(empty t.empty, cards (welp cards more))
++  last-card
  ^-  card:agent:gall
  [%give %fact ~[/last] %json !>((obj:w ~[['kind' s+'telephone-last'] ['last' ?~(last.s ~ (obj:w ~[['host' s+(scot %p host.u.last.s)] ['room' s+room.u.last.s]]))]]))]
++  ack
  |=  [request=@t ok=?]
  ^-  card:agent:gall
  [%give %fact ~[/events] %json !>((obj:w ~[['kind' s+'telephone-ack'] ['request' s+request] ['ok' b+ok]]))]
++  alarm
  |=  [id=@t r=room:t]
  ^-  card:agent:gall
  =/  =wire  /turn/[id]/[(scot %ud token.r)]/[(scot %da deadline.r)]
  ?:  ?|(?=(%playing phase.r) ?&(?=(%exhibit phase.r) running.r automatic.r (lth shown.r (lent players.r))))
    [%pass wire %arvo %b %wait (max deadline.r now.bowl)]
  ::  Waiting rooms need no wake. Earlier versions armed a never-firing
  ::  ~2100 timer on this wire; cancelling it is a no-op when it is absent.
  [%pass wire %arvo %b %rest ~2100.1.1]
++  cancel-alarm
  |=  [id=@t r=room:t]
  ^-  card:agent:gall
  [%pass /turn/[id]/[(scot %ud token.r)]/[(scot %da deadline.r)] %arvo %b %rest ?:(?|(?=(%playing phase.r) ?&(?=(%exhibit phase.r) running.r automatic.r (lth shown.r (lent players.r)))) deadline.r ~2100.1.1)]
++  lease-alarm
  |=  [id=@t who=@p at=@da]
  ^-  card:agent:gall
  [%pass /lease/[id]/[(scot %p who)]/[(scot %da at)] %arvo %b %wait at]
++  lobby-rows
  ^-  (list json)
  =/  rows=(list json)
    %+  turn  ~(tap by rooms.s)
    |=  [id=@t r=room:t]
    (obj:w ~[['id' s+id] ['mode' s+'telurphone'] ['title' s+title.r] ['count' (numb:w (lent (present:t r)))] ['capacity' (numb:w capacity.r)] ['seats' a+(turn players.r |=(who=@p s+(scot %p who)))] ['phase' s+phase.r] ['round' (numb:w +(round.r))] ['rounds' (numb:w (lent players.r))] ['players' a+(turn (present:t r) |=(who=@p (json-person:t r who)))]])
  rows
++  lobby-card
  ^-  card:agent:gall
  [%give %fact ~[/lobby] %json !>((obj:w ~[['kind' s+'lobby'] ['rooms' a+lobby-rows]]))]
++  ticking
  ^-  ?
  ?|(=(our.bowl coordinator) ?=(^ rooms.s))
++  next-tick
  ^-  @da
  (add now.bowl (sub ~s30 (mod now.bowl ~s30)))
++  directory-wait
  |=  at=@da
  ^-  card:agent:gall
  [%pass /directory-tick/[(scot %da at)] %arvo %b %wait at]
++  directory-alarms
  ^-  (list card:agent:gall)
  ?.  ticking  ~
  =/  at=@da  next-tick
  :~  [%pass /directory-tick/[(scot %da at)] %arvo %b %rest at]
      (directory-wait at)
  ==
++  advertise
  ^-  card:agent:gall
  [%pass /advertise %agent [coordinator %ursketch-telurphone] %poke %json !>((obj:w ~[['action' s+'advertise'] ['rooms' a+lobby-rows]]))]
++  live-directory
  ^-  (map @p [until=@da rooms=(list json)])
  (~(gas by *(map @p [until=@da rooms=(list json)])) (skim ~(tap by directory.s) |=([who=@p record=[until=@da rooms=(list json)]] (gth until.record now.bowl))))
++  directory-card
  ^-  card:agent:gall
  =/  rows=(list json)
    %-  zing
    %+  turn  ~(tap by live-directory)
    |=  [who=@p record=[until=@da rooms=(list json)]]
    rooms.record
  [%give %fact ~[/directory] %json !>((obj:w ~[['kind' s+'telephone-directory'] ['rooms' a+rows]]))]
++  register
  |=  j=json
  ^-  (quip card:agent:gall state:t)
  ?>  =(our.bowl coordinator)
  ?>  ?=(%o -.j)
  =/  raw=json  (~(got by p.j) 'rooms')
  ?>  ?=(%a -.raw)
  ?>  (lte (lent p.raw) 50)
  =/  rows=(list json)
    %+  turn  p.raw
    |=  row=json
    ?>  ?=(%o -.row)
    =/  rid=@t  (text:w row 'id')
    =/  title=@t  (text:w row 'title')
    ?>  ?&((lte (met 3 rid) 100) (lte (met 3 title) 96))
    =/  count=@ud  (number:w row 'count')
    =/  capacity=@ud  (number:w row 'capacity')
    ?>  ?&((lte count capacity) (lte capacity 25))
    =/  roster=json  (~(gut by p.row) 'players' a+~)
    ?>  ?=(%a -.roster)
    ?>  (lte (lent p.roster) 25)
    =/  players=(list json)
      %+  turn  p.roster
      |=  player=json
      =/  who=@p  (slav %p (text:w player 'ship'))
      =/  label=@t  (text:w player 'name')
      ?>  (lte (met 3 label) 96)
      (obj:w ~[['ship' s+(scot %p who)] ['name' s+label]])
    =/  raw-seats=json  (~(gut by p.row) 'seats' a+~)
    ?>  ?=(%a -.raw-seats)
    ?>  (lte (lent p.raw-seats) 25)
    =/  seats=(list json)
      %+  turn  p.raw-seats
      |=  seat=json
      ?>  ?=(%s -.seat)
      s+(scot %p (slav %p p.seat))
    ::  Only public room metadata is retained; never prompts, drafts or artwork.
    (obj:w ~[['host' s+(scot %p src.bowl)] ['id' s+rid] ['mode' s+'telurphone'] ['title' s+title] ['players' a+players] ['seats' a+seats] ['count' (numb:w count)] ['capacity' (numb:w capacity)] ['phase' s+(text:w row 'phase')] ['round' (numb:w (number:w row 'round'))] ['rounds' (numb:w (number:w row 'rounds'))]])
  =.  s  s(directory live-directory)
  =/  previous=(unit [until=@da rooms=(list json)])  (~(get by directory.s) src.bowl)
  =/  changed=?  ?~(previous ?=(^ rows) !=(rooms.u.previous rows))
  ?>  ?|((~(has by directory.s) src.bowl) (lth ~(wyt by directory.s) 4.096))
  =.  s  s(directory ?:(?=(~ rows) (~(del by directory.s) src.bowl) (~(put by directory.s) src.bowl [(add now.bowl ~s95) rows])))
  [?:(changed ~[directory-card] ~) s]
++  room-card
  |=  [p=path full=?]
  ^-  card:agent:gall
  ?>  ?=([?(%room %stream) @ @ ~] p)
  =/  rid=@t  i.t.p
  =/  r=room:t  (~(got by rooms.s) rid)
  =/  who=@p  (slav %p i.t.t.p)
  =/  value=json  ?:(=(i.p %stream) (stream-view:d r who now.bowl full) (view:t r who now.bowl full))
  =.  value
    ?.  ?=([%stream *] p)  value
    ?>  ?=(%o -.value)
    =/  pending=(list @p)  (waiting rid r)
    [%o (~(gas by p.value) ~[['closing' b+(~(has in closing.s) [rid token.r])] ['loading' b+?=(^ pending)] ['waitingFor' a+(turn pending |=(peer=@p (json-person:t r peer)))]])]
  [%give %fact ~[p] %json !>(value)]
++  publish
  |=  [rid=@t full=?]
  ^-  (list card:agent:gall)
  =/  paths=(set path)  (silt (turn ~(tap by sup.bowl) |=([d=duct who=ship p=(list @ta)] p)))
  %+  murn  ~(tap in paths)
  |=  p=path
  ?.  ?=([?(%room %stream) @ @ ~] p)  ~
  ?.  =(i.t.p rid)  ~
  =/  r=room:t  (~(got by rooms.s) rid)
  =/  who=@p  (slav %p i.t.t.p)
  ?.  (lien players.r |=(peer=@p =(peer who)))  `[%give %kick ~[p] ~]
  `(room-card p full)
::  Archives are saved by the artist's client to their own ship. The room
::  host never captures, stores or delivers Gallery archives for its players.
++  transition
  |=  [rid=@t before=room:t after=room:t]
  ^-  (list card:agent:gall)
  ~
++  streaming
  |=  [rid=@t who=@p]
  ^-  ?
  (lien ~(tap by sup.bowl) |=([duct peer=ship p=path] =(p /stream/[rid]/[(scot %p who)])))
++  required
  |=  [rid=@t r=room:t who=@p]
  ^-  (unit source:d)
  ?:  ?&(?=(%playing phase.r) !(playing-draw:t r) (gth round.r 0))
    =/  item=(unit source:d)  (prompt:d r who)
    ?~  item  ~
    ?.  ?=(%drawing kind.value.u.item)  ~
    item
  (upcoming:d r)
++  waiting
  |=  [rid=@t r=room:t]
  ^-  (list @p)
  %+  skim  (present:t r)
  |=  who=@p
  ?.  (streaming rid who)  %.n
  =/  item=(unit source:d)  (required rid r who)
  ?~  item  %.n
  !(~(has in delivered.s) [rid album.u.item step.u.item (fingerprint:d u.item) who])
++  unfinished
  |=  [rid=@t r=room:t]
  ^-  (list @p)
  %+  skim  (present:t r)
  |=  who=@p
  ?&((streaming rid who) ?|((playing-draw:t r) (~(has in text-clients.s) [rid who])) !done:(~(gut by drafts.r) who empty-draft:t))
++  after-depart
  |=  [rid=@t r=room:t before=(list @p)]
  ^-  room:t
  ?.  ?&(?=(^ before) ?=(~ (waiting rid r)))  r
  r(deadline (add now.bowl ?:(?=(%playing phase.r) (mul (duration:t r) ~s1) ~s1)))
++  asset-card
  |=  [rid=@t who=@p packet=json]
  ^-  card:agent:gall
  [%give %fact ~[/stream/[rid]/[(scot %p who)]] %json !>(packet)]
++  draft-card
  |=  [rid=@t who=@p packet=json]
  ^-  card:agent:gall
  [%give %fact ~[?:((streaming rid who) /stream/[rid]/[(scot %p who)] /room/[rid]/[(scot %p who)])] %json !>(packet)]
++  preload-cards
  |=  [rid=@t before=room:t after=room:t artist=@p delta=? start=@ud]
  ^-  (list card:agent:gall)
  ?.  (playing-draw:t after)  ~
  =/  album=@p  (assigned:t after artist)
  =/  item=source:d  (need (find:d after album round.after))
  =/  old=draft:t  (~(gut by drafts.before) artist empty-draft:t)
  =/  packet=json
    (obj:w ~[['kind' s+'telephone-asset'] ['revision' s+(scot %ud now.bowl)] ['asset' (descriptor:d after item)] ['snapshot' b+%.n] ['invalidate' b+!delta] ['from' (numb:w start)] ['base' (numb:w (mug [lines.old width.old height.old]))] ['lines' a+?:(delta (turn (slag start lines.value.item) pack:w) ~)]])
  %+  murn  players.after
  |=  who=@p
  ?.  ?&((streaming rid who) (allowed:d after who album round.after))  ~
  `(asset-card rid who packet)
++  identity
  |=  j=json
  ^-  person:t
  ?>  ?=(%o -.j)
  =/  name=@t  (text:w j 'name')
  ?>  ?&((lte (met 3 name) 96) (levy (trip name) |=(c=@tD (gte c 32))))
  =/  appearance=json  (need (~(get by p.j) 'avatar'))
  =/  selected=avatar  [(text:w appearance 'body') (text:w appearance 'face') (text:w appearance 'hat')]
  =/  parts=(list @t)  ~[body.selected face.selected hat.selected]
  ?>  (levy parts |=(part=@t ?&((gth (met 3 part) 0) (lte (met 3 part) 40) (levy (trip part) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-')))))))
  [name selected %.y]
++  poke
  |=  j=json
  ^-  (quip card:agent:gall state:t)
  ?>  ?=(%o -.j)
  =/  action=@t  (text:w j 'action')
  =/  rid=@t  (text:w j 'room')
  ?>  ?&((gth (met 3 rid) 0) (lte (met 3 rid) 100) (levy (trip rid) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-')))))
  ?:  =(action 'create')
    ?>  =(src.bowl our.bowl)
    ?:  (~(has by rooms.s) rid)  [~ s]
    ?>  (lth (lent ~(tap by rooms.s)) 50)
    =/  title=@t  (text:w j 'title')
    ?>  ?&((gth (met 3 title) 0) (lte (met 3 title) 96) (levy (trip title) |=(c=@tD (gte c 32))))
    =/  r=room:t  (fresh:t title src.bowl (identity j))
    =/  capacity=@ud  (optional-number:w j 'capacity' capacity.r)
    =/  writing=@ud  (optional-number:w j 'writing' writing.r)
    =/  drawing=@ud  (optional-number:w j 'drawing' drawing.r)
    =/  describing=@ud  (optional-number:w j 'describing' describing.r)
    ?>  ?&((gte capacity 2) (lte capacity 25) (gte writing 10) (lte writing 600) (gte drawing 10) (lte drawing 600) (gte describing 10) (lte describing 600))
    =.  r  r(capacity capacity, writing writing, drawing drawing, describing describing)
    =.  s  s(rooms (~(put by rooms.s) rid r), last `[our.bowl rid])
    =.  s  s(leases (~(put by leases.s) [rid src.bowl] (add now.bowl ~m2)))
    [(welp ~[lobby-card (lease-alarm rid src.bowl (add now.bowl ~m2))] directory-alarms) s]
  =/  r=room:t  (~(got by rooms.s) rid)
  =/  old=room:t  r
  =/  member=?  (lien players.r |=(who=@p =(who src.bowl)))
  ?:  =(action 'join')
    ?>  ?|(member ?&(?=(%lobby phase.r) (lth (lent players.r) capacity.r)))
    =/  owner=@p  ?:(?=(~ (present:t r)) src.bowl owner.r)
    =.  r  r(owner owner, players ?:(member players.r (snoc players.r src.bowl)), people (~(put by people.r) src.bowl (identity j)))
    =.  s  s(rooms (~(put by rooms.s) rid r), last ?:(=(src.bowl our.bowl) `[our.bowl rid] last.s), leases (~(put by leases.s) [rid src.bowl] (add now.bowl ~m2)))
    [(snoc (snoc (publish rid %.n) lobby-card) (lease-alarm rid src.bowl (add now.bowl ~m2))) s]
  ?>  member
  ?:  =(action 'chat')
    ?>  present:(~(got by people.r) src.bowl)
    ?>  (lte (met 3 (text:w j 'request')) 150)
    =/  text=@t  (text:w j 'text')
    ?>  ?&((gth (met 3 text) 0) (lte (met 3 text) 2.000) (levy (trip text) |=(c=@tD (gte c 32))))
    =/  sender=person:t  (~(got by people.r) src.bowl)
    =/  packet=json
      (obj:w ~[['kind' s+'telephone-chat'] ['id' s+(text:w j 'request')] ['ship' s+(scot %p src.bowl)] ['name' s+name.sender] ['text' s+text] ['at' (numb:w (div (mul (sub now.bowl ~1970.1.1) 1.000) ~s1))]])
    =/  paths=(set path)  (silt (turn ~(tap by sup.bowl) |=([d=duct who=@p p=path] p)))
    =/  cards=(list card:agent:gall)
      %+  murn  ~(tap in paths)
      |=  p=path
      ?.  ?=([?(%room %stream) @ @ ~] p)  ~
      ?.  =(i.t.p rid)  ~
      =/  viewer=@p  (slav %p i.t.t.p)
      ?.  (lien (present:t r) |=(peer=@p =(peer viewer)))  ~
      `[%give %fact ~[p] %json !>(packet)]
    [cards s]
  ?:  =(action 'sync')
    =/  stream=?  (bo:dejs:format (~(gut by p.j) 'stream' b+%.n))
    =.  s
      ?.  stream  s
      s(delivered (silt (skip ~(tap in delivered.s) |=(key=receipt:d ?&(=(room.key rid) =(viewer.key src.bowl))))))
    [~[(room-card ?:(stream /stream/[rid]/[(scot %p src.bowl)] /room/[rid]/[(scot %p src.bowl)]) %.y)] s]
  ?:  =(action 'heartbeat')
    =.  r  r(people (~(put by people.r) src.bowl (identity j)))
    =.  s  s(rooms (~(put by rooms.s) rid r), leases (~(put by leases.s) [rid src.bowl] (add now.bowl ~m2)))
    =/  d=draft:t  (~(gut by drafts.r) src.bowl empty-draft:t)
    =/  modern=?  (streaming rid src.bowl)
    =/  snapshot=?  ?|(!=((optional-number:w j 'token' token.r) token.r) ?&(!modern !=((optional-number:w j 'lineCount' (lent lines.d)) (lent lines.d))))
    =/  submitted=?  !=((optional-number:w j 'submitted' ?:(done.d 1 0)) ?:(done.d 1 0))
    =/  path=path  ?:(modern /stream/[rid]/[(scot %p src.bowl)] /room/[rid]/[(scot %p src.bowl)])
    [(welp ~[(lease-alarm rid src.bowl (add now.bowl ~m2))] ?:(?|(snapshot submitted) ~[(room-card path snapshot)] ~)) s]
  ?:  ?|(=(action 'asset') =(action 'asset-ready'))
    =/  album=@p  (slav %p (text:w j 'album'))
    =/  step=@ud  (number:w j 'step')
    ?>  (allowed:d r src.bowl album step)
    =/  item=source:d  (need (find:d r album step))
    ?>  ?=(%drawing kind.value.item)
    ?:  =(action 'asset')
      =/  start=@ud  (optional-number:w j 'from' 0)
      =/  hash=@ud  (fingerprint:d item)
      =.  start  ?:(!=((optional-number:w j 'hash' hash) hash) 0 start)
      ?>  (lte start (lent lines.value.item))
      =/  lines=(list line)  (scag 1.024 (slag start lines.value.item))
      =/  packet=json  (obj:w ~[['kind' s+'telephone-asset'] ['revision' s+(scot %ud now.bowl)] ['asset' (descriptor:d r item)] ['from' (numb:w start)] ['snapshot' b+%.y] ['lines' a+(turn lines pack:w)]])
      [~[(asset-card rid src.bowl packet)] s]
    ?>  ?&((sealed:d r item) =((number:w j 'hash') (fingerprint:d item)) =((number:w j 'count') (lent lines.value.item)))
    =/  before=(list @p)  (waiting rid r)
    =/  key=receipt:d  [rid album step (fingerprint:d item) src.bowl]
    =.  s  s(delivered (~(put in delivered.s) key))
    =/  after=(list @p)  (waiting rid r)
    =/  resume=?  ?&(?=(^ before) ?=(~ after))
    =.  r
      ?.  resume  r
      r(deadline (add now.bowl ?:(?=(%playing phase.r) (mul (duration:t r) ~s1) ~s1)))
    =.  s  s(rooms (~(put by rooms.s) rid r))
    =/  notices=(list card:agent:gall)
      ?:  resume  (publish rid %.n)
      ?:  ?|(=(before after) !(streaming rid owner.r))  ~
      ~[(room-card /stream/[rid]/[(scot %p owner.r)] %.n)]
    [(welp notices ?:(resume ~[(alarm rid r)] ~)) s]
  ?:  =(action 'finish-uploads')
    ?>  ?&(=(owner.r src.bowl) (~(has in closing.s) [rid token.r]))
    =.  r  (advance:t r now.bowl)
    =.  s  s(rooms (~(put by rooms.s) rid r), closing (~(del in closing.s) [rid token.old]))
    [(welp (transition rid old r) (snoc (snoc (publish rid %.y) lobby-card) (alarm rid r))) s]
  ?:  =(action 'continue-loaded')
    ?>  =(owner.r src.bowl)
    =/  pending=(list @p)  (waiting rid r)
    ?>  ?=(^ pending)
    =/  keys=(list receipt:d)
      %+  murn  pending
      |=  who=@p
      =/  item=(unit source:d)  (required rid r who)
      ?~  item  ~
      `[rid album.u.item step.u.item (fingerprint:d u.item) who]
    =.  s  s(delivered (silt (welp ~(tap in delivered.s) keys)))
    =.  r  r(deadline (add now.bowl ?:(?=(%playing phase.r) (mul (duration:t r) ~s1) ~s1)))
    =.  s  s(rooms (~(put by rooms.s) rid r))
    [(snoc (publish rid %.n) (alarm rid r)) s]
  ?:  =(action 'leave')
    =.  r  (after-depart rid (depart:t r src.bowl) (waiting rid r))
    ?:  ?=(~ (present:t r))  (forget-room rid)
    =.  s  s(rooms (~(put by rooms.s) rid r), leases (~(del by leases.s) [rid src.bowl]))
    [(welp (publish rid %.n) ~[lobby-card (alarm rid r)]) s]
  =/  host=?  =(owner.r src.bowl)
  ?:  =(action 'kick')
    ?>  ?&(host ?=(%lobby phase.r))
    =/  r=room:t  r
    =/  who=@p  (slav %p (text:w j 'player'))
    ?>  !=(who owner.r)
    =.  r  (depart:t r who)
    =.  s  s(rooms (~(put by rooms.s) rid r), leases (~(del by leases.s) [rid who]))
    [(snoc (publish rid %.n) lobby-card) s]
  ?:  =(action 'settings')
    ?>  ?&(host ?|(?=(%lobby phase.r) ?&(?=(%exhibit phase.r) !running.r)))
    =/  capacity=@ud  (number:w j 'capacity')
    =/  writing=@ud  (number:w j 'writing')
    =/  drawing=@ud  (number:w j 'drawing')
    =/  describing=@ud  (number:w j 'describing')
    ?>  ?&((gte capacity (max 2 (lent players.r))) (lte capacity 25) (gte writing 10) (lte writing 600) (gte drawing 10) (lte drawing 600) (gte describing 10) (lte describing 600))
    =.  r  r(capacity capacity, writing writing, drawing drawing, describing describing, automatic (bo:dejs:format (need (~(get by p.j) 'automatic'))), voice (bo:dejs:format (need (~(get by p.j) 'voice'))), reverse (bo:dejs:format (need (~(get by p.j) 'reverse'))))
    =.  s  s(rooms (~(put by rooms.s) rid r))
    [(publish rid %.n) s]
  ?:  =(action 'start')
    ?>  host
    =.  r  (start:t r now.bowl eny.bowl)
    =.  s  s(rooms (~(put by rooms.s) rid r))
    [(snoc (snoc (publish rid %.y) lobby-card) (alarm rid r)) s]
  ?:  =(action 'new-game')
    ?>  ?&(host ?=(%exhibit phase.r))
    =/  r=room:t  r
    =.  r  r(phase %lobby, players (present:t r), albums ~, drafts ~, token +(token.r), running %.n, shown 0, deadline ~2000.1.1)
    =.  s  s(rooms (~(put by rooms.s) rid r), delivered (silt (skip ~(tap in delivered.s) |=(key=receipt:d =(room.key rid)))), closing (silt (skip ~(tap in closing.s) |=(key=[room=@t token=@ud] =(room.key rid)))))
    [(snoc (publish rid %.y) lobby-card) s]
  ?:  ?=(%playing phase.r)
    =/  r=room:t  r
    ::  A player whose own drawing is ready may compose while other ships load.
    ?>  ?|(?=(~ (waiting rid r)) ?&(!(playing-draw:t r) =(action 'text')))
    ?>  ?|(!=(action 'edit') !(~(has in closing.s) [rid token.r]))
    ?>  =((number:w j 'token') token.r)
    ?>  ?|((gth deadline.r now.bowl) ?&(!(playing-draw:t r) =(action 'text') ?=(^ (waiting rid r))) ?&((~(has in closing.s) [rid token.r]) ?|(=(action 'draw') =(action 'text') =(action 'done'))))
    =/  d=draft:t  (~(gut by drafts.r) src.bowl empty-draft:t)
    =/  before=@ud  (lent lines.d)
    =.  d
      ?.  ?&((playing-draw:t r) ?|(=(action 'draw') =(action 'done')))  d
      =/  width=@ud  (optional-number:w j 'width' width.d)
      =/  height=@ud  (optional-number:w j 'height' height.d)
      ?>  ?&((gth width 0) (gth height 0) (lte width 16.384) (lte height 16.384))
      d(width width, height height)
    =.  d
      ?:  =(action 'done')  d(done %.y)
      ?:  =(action 'edit')  d(done %.n)
      ?>  !done.d
      ?:  =(action 'text')
        ?>  !(playing-draw:t r)
        =/  text=@t  (text:w j 'text')
        ?>  ?&((lte (met 3 text) 1.200) (levy (trip text) |=(c=@tD (gte c 32))))
        d(text text)
      ?>  (playing-draw:t r)
      ?:  =(action 'draw')
        =/  batch=(list line)  (turn (array:w j 'lines') decode:w)
        ?>  (lte (lent batch) 256)
        =/  ids=(set @t)  (silt (turn lines.d |=(l=line id.l)))
        =.  batch  (skip batch |=(l=line (~(has in ids) id.l)))
        ?>  (lte (add before (lent batch)) 40.000)
        d(lines (welp lines.d batch), redo ~)
      ?:  =(action 'undo')
        ?~  lines.d  d
        =/  d=draft:t  d
        =/  key=@t  (action-key:g id:(snag (dec (lent lines.d)) lines.d))
        =/  requested=@t  (optional-text:w j 'undoAction' key)
        ?>  =(requested key)
        =/  removed=(list line)  (skim lines.d |=(l=line (has-key:g id.l key)))
        d(lines (skip lines.d |=(l=line (has-key:g id.l key))), redo [removed redo.d])
      ?>  =(action 'redo')
      =/  rest=(list (list line))  redo.d
      ?~  rest  d
      =/  restored=(list line)
        %+  turn  (gulf 0 (dec (lent i.rest)))
        |=  index=@ud
        =/  l=line  (snag index i.rest)
        l(id (cat 3 'redo-' (cat 3 (cut 3 [0 70] (text:w j 'request')) (cat 3 ':' (scot %ud index)))))
      d(lines (welp lines.d restored), redo t.rest)
    =.  r  r(drafts (~(put by drafts.r) src.bowl d))
    =.  r  ?:(?|(=((ready:t r) (lent players.r)) ?&((~(has in closing.s) [rid token.r]) ?=(~ (unfinished rid r)))) (advance:t r now.bowl) r)
    =.  s  s(rooms (~(put by rooms.s) rid r), closing ?:(=(token.old token.r) closing.s (~(del in closing.s) [rid token.old])))
    ?:  !=(token.old token.r)
      [(welp (transition rid old r) (snoc (snoc (publish rid %.y) lobby-card) (alarm rid r))) s]
    ?:  =(action 'draw')
      =/  update=json  (obj:w ~[['kind' s+'telephone-draw'] ['revision' s+(scot %ud now.bowl)] ['token' (numb:w token.r)] ['from' (numb:w before)] ['lines' a+(turn (slag before lines.d) pack:w)]])
      [(welp ~[(draft-card rid src.bowl update)] (preload-cards rid old r src.bowl %.y before)) s]
    ?:  ?&((streaming rid src.bowl) =(action 'text'))
      [~[(draft-card rid src.bowl (obj:w ~[['kind' s+'telephone-text'] ['token' (numb:w token.r)] ['text' s+text.d]]))] s]
    ?:  ?|(=(action 'undo') =(action 'redo') =(action 'text'))
      [(welp ~[(room-card ?:((streaming rid src.bowl) /stream/[rid]/[(scot %p src.bowl)] /room/[rid]/[(scot %p src.bowl)]) ?|(!=(action 'text') !(streaming rid src.bowl)))] ?:(=(action 'text') ~ (preload-cards rid old r src.bowl %.n before))) s]
    [(publish rid %.n) s]
  ?>  ?&(host ?=(%exhibit phase.r))
  =/  r=room:t  r
  =.  r
    ?:  =(action 'reveal-start')
      ?>  !running.r
      r(running %.y, shown 0, token +(token.r), deadline ?:(automatic.r (add now.bowl ~s2) ~2000.1.1))
    ?:  =(action 'reveal-step')
      ?>  ?&(!automatic.r running.r (lth shown.r (lent players.r)) ?=(~ (waiting rid r)))
      (reveal-step:t r now.bowl)
    ?:  =(action 'album-back')
      ?>  (gth album.r 0)
      r(album (dec album.r), shown (lent players.r), running %.y, token +(token.r), deadline ~2000.1.1)
    ?>  ?&(=(action 'album-next') =(shown.r (lent players.r)) (lth +(album.r) (lent players.r)))
    r(album +(album.r), shown 0, running %.y, token +(token.r), deadline ?:(automatic.r (add now.bowl ~s2) ~2000.1.1))
  =.  s  s(rooms (~(put by rooms.s) rid r))
  [(snoc (publish rid ?|(=(action 'album-back') =(action 'album-next'))) (alarm rid r)) s]
--
