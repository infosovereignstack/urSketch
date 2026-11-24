::  Host-authoritative telurphone. Every watcher receives only their own task.
/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire, g=ursketch-game
=|  s=state:t
^-  agent:gall
=<
|_  =bowl:gall
  +*  this  .
      cor  ~(. +> bowl)
  ++  on-init
    [(welp (turn ~(tap by rooms.s) |=([id=@t r=room:t] (alarm:cor id r))) (turn ~(tap by leases.s) |=([key=[id=@t who=@p] at=@da] (lease-alarm:cor id.key who.key at)))) this]
  ++  on-save  !>(s)
  ++  on-load
    |=  old=vase
    =.  s  !<(state:t old)
    on-init
  ++  on-poke
    |=  [=mark =vase]
    ?>  =(mark %json)
    =/  j=json  !<(json vase)
    =/  target=@p  (slav %p (text:w j 'host'))
    =/  action=@t  (text:w j 'action')
    ?:  !=(target our.bowl)
      ?>  ?&(=(src.bowl our.bowl) !=(action 'create'))
      =/  request=@t  (text:w j 'request')
      =/  rid=@t  (text:w j 'room')
      ?>  ?&((lte (met 3 request) 150) (lte (met 3 rid) 100))
      =.  s  ?:(=(action 'join') s(joins (~(put by joins.s) request [target rid])) s)
      =/  relay=card:agent:gall  [%pass /command/[request] %agent [target %ursketch-telurphone] %poke %json !>(j)]
      =/  authorize=card:agent:gall  [%pass /archive-authorize %agent [our.bowl %ursketch-gallery] %poke %json !>((obj:w ~[['action' s+'authorize'] ['host' s+(scot %p target)] ['room' s+rid]]))]
      [?:(=(action 'join') ~[relay authorize] ~[relay]) this]
    =^  cards  s  (poke:cor j)
    [(welp cards ?:(=(src.bowl our.bowl) ~[(ack:cor (text:w j 'request') %.y)] ~)) this]
  ++  on-watch
    |=  =path
    ?:  ?=([%proxy @ *] path)
      ?>  =(src.bowl our.bowl)
      [~[[%pass path %agent [(slav %p i.t.path) %ursketch-telurphone] %watch t.t.path]] this]
    ?:  =(path /events)
      ?>  =(src.bowl our.bowl)
      [~[[%give %fact ~[/events] %json !>((obj:w ~[['kind' s+'telephone-events']]))]] this]
    ?:  =(path /last)
      ?>  =(src.bowl our.bowl)
      [~[last-card:cor] this]
    ?:  =(path /lobby)  [~[lobby-card:cor] this]
    ?>  ?=([%room @ @ ~] path)
    =/  rid=@t  i.t.path
    =/  who=@p  (slav %p i.t.t.path)
    ?>  =(who src.bowl)
    =/  r=room:t  (~(got by rooms.s) rid)
    ?>  (lien players.r |=(peer=@p =(peer who)))
    [~[(room-card:cor path %.y)] this]
  ++  on-leave
    |=  =path
    ?.  ?=([%proxy @ *] path)  [~ this]
    ?:  (lien ~(tap by sup.bowl) |=([d=duct who=ship p=(list @ta)] =(p path)))  [~ this]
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
      %fact  [~[[%give %fact ~[wire] %json !>(!<(json q.cage.sign))]] this]
      %kick  [~[[%give %kick ~[wire] ~]] this]
      %watch-ack  ?~(p.sign [~ this] [~[[%give %kick ~[wire] ~]] this])
    ==
  ++  on-arvo
    |=  [=wire =sign-arvo]
    ?.  ?=([%behn %wake *] sign-arvo)  [~ this]
    ?:  ?=([%lease @ @ @ ~] wire)
      =/  rid=@t  i.t.wire
      =/  who=@p  (slav %p i.t.t.wire)
      =/  at=@da  (slav %da i.t.t.t.wire)
      ?.  =(`at (~(get by leases.s) [rid who]))  [~ this]
      =/  old=(unit room:t)  (~(get by rooms.s) rid)
      ?~  old  [~ this]
      =.  s  s(rooms (~(put by rooms.s) rid (depart:t u.old who)), leases (~(del by leases.s) [rid who]))
      [(welp (publish:cor rid %.y) ~[lobby-card:cor]) this]
    ?.  ?=([%turn @ @ @ ~] wire)  [~ this]
    =/  rid=@t  i.t.wire
    =/  found=(unit room:t)  (~(get by rooms.s) rid)
    ?~  found  [~ this]
    =/  r=room:t  u.found
    ?.  ?&(=((slav %ud i.t.t.wire) token.r) =((slav %da i.t.t.t.wire) deadline.r) (gte now.bowl deadline.r))  [~ this]
    =/  next=room:t
      ?:  ?=(%playing phase.r)  (advance:t r now.bowl)
      ?.  ?&(?=(%exhibit phase.r) running.r automatic.r (lth shown.r (lent players.r)))  r
      (reveal-step:t r now.bowl)
    =.  s  s(rooms (~(put by rooms.s) rid next))
    [(welp (transition:cor rid r next) (snoc (snoc (publish:cor rid ?=(%playing phase.r)) lobby-card:cor) (alarm:cor rid next))) this]
  ++  on-fail  |=([term tang] [~ this])
--
|_  =bowl:gall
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
  ::  An inert far-future wake avoids special card unions for waiting rooms.
  [%pass /turn/[id]/[(scot %ud token.r)]/[(scot %da deadline.r)] %arvo %b %wait ?:(?|(?=(%playing phase.r) ?&(?=(%exhibit phase.r) running.r automatic.r (lth shown.r (lent players.r)))) (max deadline.r now.bowl) ~2100.1.1)]
++  lease-alarm
  |=  [id=@t who=@p at=@da]
  ^-  card:agent:gall
  [%pass /lease/[id]/[(scot %p who)]/[(scot %da at)] %arvo %b %wait at]
++  lobby-card
  ^-  card:agent:gall
  =/  rows=(list json)
    %+  turn  ~(tap by rooms.s)
    |=  [id=@t r=room:t]
    (obj:w ~[['id' s+id] ['mode' s+'telurphone'] ['title' s+title.r] ['count' (numb:w (lent (present:t r)))] ['capacity' (numb:w capacity.r)] ['seats' a+(turn players.r |=(who=@p s+(scot %p who)))] ['phase' s+phase.r] ['round' (numb:w +(round.r))] ['rounds' (numb:w (lent players.r))] ['players' a+(turn (present:t r) |=(who=@p (json-person:t r who)))]])
  [%give %fact ~[/lobby] %json !>((obj:w ~[['kind' s+'lobby'] ['rooms' a+rows]]))]
++  room-card
  |=  [p=path full=?]
  ^-  card:agent:gall
  ?>  ?=([%room @ @ ~] p)
  =/  r=room:t  (~(got by rooms.s) i.t.p)
  =/  who=@p  (slav %p i.t.t.p)
  [%give %fact ~[p] %json !>((view:t r who now.bowl full))]
++  publish
  |=  [rid=@t full=?]
  ^-  (list card:agent:gall)
  =/  paths=(set path)  (silt (turn ~(tap by sup.bowl) |=([d=duct who=ship p=(list @ta)] p)))
  %+  murn  ~(tap in paths)
  |=  p=path
  ?.  ?=([%room @ @ ~] p)  ~
  ?.  =(i.t.p rid)  ~
  =/  r=room:t  (~(got by rooms.s) rid)
  =/  who=@p  (slav %p i.t.t.p)
  ?.  (lien players.r |=(peer=@p =(peer who)))  `[%give %kick ~[p] ~]
  `(room-card p full)
++  transition
  |=  [rid=@t before=room:t after=room:t]
  ^-  (list card:agent:gall)
  ?.  ?&((playing-draw:t before) !=(token.before token.after))  ~
  %+  turn  players.before
  |=  who=@p
  =/  d=draft:t  (~(gut by drafts.before) who empty-draft:t)
  =/  p=person:t  (~(got by people.before) who)
  =/  prompt=(unit entry:t)  (previous:t before who)
  =/  entry=json
    (obj:w ~[['id' s+(cat 3 rid (cat 3 '-telephone-' (cat 3 (scot %ud token.before) (cat 3 '-' (scot %p who)))))] ['host' s+(scot %p our.bowl)] ['room' s+rid] ['title' s+title.before] ['at' (numb:w (clock-ms:t now.bowl))] ['round' (numb:w +(round.before))] ['rounds' (numb:w (lent players.before))] ['artist' s+(scot %p who)] ['name' s+name.p] ['answer' s+?~(prompt 'telurphone' text.u.prompt)] ['kind' s+'telurphone'] ['width' (numb:w width.d)] ['height' (numb:w height.d)] ['lines' a+(turn lines.d pack:w)] ['players' a+(turn players.before |=(peer=@p (json-person:t before peer)))] ['guesses' a+~]])
  [%pass /archive/[rid]/[(scot %p who)] %agent [our.bowl %ursketch-gallery] %poke %json !>((obj:w ~[['action' s+'capture'] ['entry' entry]]))]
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
    =.  s  s(rooms (~(put by rooms.s) rid (fresh:t title src.bowl (identity j))), last `[our.bowl rid])
    =.  s  s(leases (~(put by leases.s) [rid src.bowl] (add now.bowl ~m2)))
    [~[lobby-card (lease-alarm rid src.bowl (add now.bowl ~m2))] s]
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
  ?:  =(action 'heartbeat')
    =.  r  r(people (~(put by people.r) src.bowl (identity j)))
    =.  s  s(rooms (~(put by rooms.s) rid r), leases (~(put by leases.s) [rid src.bowl] (add now.bowl ~m2)))
    =/  d=draft:t  (~(gut by drafts.r) src.bowl empty-draft:t)
    =/  stale=?  ?|(!=((optional-number:w j 'token' token.r) token.r) !=((optional-number:w j 'lineCount' (lent lines.d)) (lent lines.d)))
    [(welp ~[(lease-alarm rid src.bowl (add now.bowl ~m2))] ?:(stale ~[(room-card /room/[rid]/[(scot %p src.bowl)] %.y)] ~)) s]
  ?:  =(action 'leave')
    =.  r  (depart:t r src.bowl)
    =.  s  s(rooms (~(put by rooms.s) rid r), leases (~(del by leases.s) [rid src.bowl]))
    [(snoc (publish rid %.n) lobby-card) s]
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
    =.  s  s(rooms (~(put by rooms.s) rid r))
    [(snoc (publish rid %.y) lobby-card) s]
  ?:  ?=(%playing phase.r)
    =/  r=room:t  r
    ?>  =((number:w j 'token') token.r)
    ?>  (gth deadline.r now.bowl)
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
        ?>  ?&((lte (lent batch) 80) (lte (add before (lent batch)) 40.000))
        =/  ids=(set @t)  (silt (turn lines.d |=(l=line id.l)))
        =.  batch  (skip batch |=(l=line (~(has in ids) id.l)))
        d(lines (welp lines.d batch), redo ~)
      ?:  =(action 'undo')
        ?~  lines.d  d
        =/  d=draft:t  d
        =/  key=@t  (action-key:g id:(snag (dec (lent lines.d)) lines.d))
        =/  requested=@t  (optional-text:w j 'undoAction' key)
        ?>  =(requested key)
        =/  removed=(list line)  (skim lines.d |=(l=line =((action-key:g id.l) key)))
        d(lines (skip lines.d |=(l=line =((action-key:g id.l) key))), redo [removed redo.d])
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
    =.  r  ?:(=((ready:t r) (lent players.r)) (advance:t r now.bowl) r)
    =.  s  s(rooms (~(put by rooms.s) rid r))
    ?:  !=(token.old token.r)
      [(welp (transition rid old r) (snoc (snoc (publish rid %.y) lobby-card) (alarm rid r))) s]
    ?:  =(action 'draw')
      =/  update=json  (obj:w ~[['kind' s+'telephone-draw'] ['revision' s+(scot %ud now.bowl)] ['token' (numb:w token.r)] ['from' (numb:w before)] ['lines' a+(turn (slag before lines.d) pack:w)]])
      [~[[%give %fact ~[/room/[rid]/[(scot %p src.bowl)]] %json !>(update)]] s]
    ?:  ?|(=(action 'undo') =(action 'redo') =(action 'text'))
      [~[(room-card /room/[rid]/[(scot %p src.bowl)] %.y)] s]
    [(publish rid %.n) s]
  ?>  ?&(host ?=(%exhibit phase.r))
  =/  r=room:t  r
  =.  r
    ?:  =(action 'reveal-start')
      ?>  !running.r
      r(running %.y, shown 0, token +(token.r), deadline ?:(automatic.r (add now.bowl ~s2) ~2000.1.1))
    ?:  =(action 'reveal-step')
      ?>  ?&(!automatic.r running.r (lth shown.r (lent players.r)))
      (reveal-step:t r now.bowl)
    ?:  =(action 'album-back')
      ?>  (gth album.r 0)
      r(album (dec album.r), shown (lent players.r), running %.y, token +(token.r), deadline ~2000.1.1)
    ?>  ?&(=(action 'album-next') =(shown.r (lent players.r)) (lth +(album.r) (lent players.r)))
    r(album +(album.r), shown 0, running %.y, token +(token.r), deadline ?:(automatic.r (add now.bowl ~s2) ~2000.1.1))
  =.  s  s(rooms (~(put by rooms.s) rid r))
  [(snoc (publish rid ?|(=(action 'album-back') =(action 'album-next'))) (alarm rid r)) s]
--
