::  Host-owned Free Draw sessions, with private invitations and authenticated peers.
/+  *ursketch-types, ursketch-wire, px=ursketch-proxy, ursketch-game, ursketch-words, st=ursketch-studio, *ursketch-social-config
=+  initial=empty:st
=|  s=state:st
=.  s  initial
^-  agent:gall
=<
|_  =bowl:gall
  +*  this  .
      cor  ~(. +> bowl)
  ++  on-init
    ::  Close legacy directory subscriptions instead of keeping a comet bridge.
    =/  retired=(list card:agent:gall)
      %-  zing
      %+  turn  ~(tap by wex.bowl)
      |=  [[p=path who=ship app=term] acked=? remote=path]
      ^-  (list card:agent:gall)
      ?.  ?&(=(app %ursketch-studio) =(remote /directory) !=(who coordinator))  ~
      ~[[%pass p %agent [who app] %leave ~] [%give %kick ~[p] ~]]
    =.  s  s(proxies (~(gas by *(map path json)) (skip ~(tap by proxies.s) |=([p=path j=json] ?&(?=([%proxy @ %directory ~] p) !=((slav %p i.t.p) coordinator))))))
    =/  timers=(list card:agent:gall)
      %+  welp
        ?.  (gth until.s now.bowl)  ~
        (snoc expiry-reset:cor advertise:cor)
      ?.  =(our.bowl coordinator)  ~
      (directory-cards:cor %.y)
    [(welp retired timers) this]
  ++  on-save  !>(s)
  ++  on-load
    |=  old=vase
    =/  current=(unit state:st)  (mole |.(!<(state:st old)))
    =.  s
      ?^  current  u.current
      =/  prior=(unit prior-state:st)  (mole |.(!<(prior-state:st old)))
      ?^  prior
        =/  v=prior-state:st  u.prior
        [%2 lines.v prompt.v revision.v recent.v access.v session.v until.v active.v members.v invited.v authors.v incoming.v directory.v ~]
      =/  previous=old-state:st  !<(old-state:st old)
      =/  base=state:st  empty:st
      base(lines lines.previous, prompt prompt.previous, revision revision.previous, recent recent.previous)
    =.  s  ?:((expired:st s now.bowl) (reset:st s) s)
    on-init
  ++  on-poke
    |=  [=mark =vase]
    ?>  =(mark %json)
    =/  message=json  !<(json vase)
    =/  action=@t  (text:cor message 'action')
    =^  cards  s  (poke:cor message)
    =/  listing-change=?  (lien `(list @t)`~['open' 'join' 'leave' 'heartbeat' 'visibility' 'import'] |=(v=@t =(v action)))
    [(welp cards ?:(listing-change listings:cor ~)) this]
  ++  on-watch
    |=  =path
    ?:  ?=([%proxy @ *] path)
      ?>  =(src.bowl our.bowl)
      =/  target=@p  (slav %p i.t.path)
      ?>  ?|(!=(t.t.path /directory) =(target coordinator))
      =/  cached=(unit json)  (~(get by proxies.s) path)
      =/  cards=(list card:agent:gall)  ?~(cached ~ ~[[%give %fact ~[path] %json !>(u.cached)]])
      ?:  (~(has by wex.bowl) [path target %ursketch-studio])  [cards this]
      [(snoc cards [%pass path %agent [target %ursketch-studio] %watch t.t.path]) this]
    ?:  ?=([%listing @ ~] path)
      ?>  =((slav %p i.t.path) src.bowl)
      ?>  ?|(=(src.bowl our.bowl) (friend:cor src.bowl))
      [~[[%give %fact ~[path] %json !>(listing:cor)]] this]
    ?:  =(path /directory)
      ?>  =(our.bowl coordinator)
      [~[directory-card:cor] this]
    ?:  ?|(=(path /events) =(path /invitations))
      ?>  =(src.bowl our.bowl)
      [~[[%give %fact ~[path] %json !>((obj:cor ~[['kind' s+'studio-invitations'] ['entries' a+(turn ~(tap by incoming.s) |=([who=@p j=json] j))]]))]] this]
    ?:  ?|(=(path /studio) =(path /studio/v2))
      ?>  =(src.bowl our.bowl)
      [~[[%give %fact ~[path] %json !>(view:cor)]] this]
    ?>  ?|(?=([%studio @ @ ~] path) ?=([%studio @ @ %v2 ~] path))
    ?>  ?=([%studio @ @ *] path)
    ?>  ?&(=((slav %p i.t.path) src.bowl) =((slav %ud i.t.t.path) session.s) (admitted:cor src.bowl))
    [~[[%give %fact ~[path] %json !>(view:cor)]] this]
  ++  on-leave
    |=  =path
    ?.  ?=([%proxy @ *] path)  [~ this]
    ?:  (lien ~(tap by sup.bowl) |=([duct who=ship p=(list @ta)] =(p path)))  [~ this]
    =.  s  s(proxies (~(del by proxies.s) path))
    ?.  (~(has by wex.bowl) [path (slav %p i.t.path) %ursketch-studio])  [~ this]
    ?:  (unanswered:px bowl path (slav %p i.t.path) %ursketch-studio)  [~ this]
    [~[[%pass path %agent [(slav %p i.t.path) %ursketch-studio] %leave ~]] this]
  ++  on-peek  |=(path ~)
  ++  on-agent
    |=  [=wire =sign:agent:gall]
    ?:  ?=([%command @ @ ~] wire)
      ?.  ?=(%poke-ack -.sign)  [~ this]
      [~[[%give %fact ~[/events] %json !>((obj:cor ~[['kind' s+'studio-ack'] ['request' s+i.t.wire] ['ok' b+?=(~ p.sign)]]))]] this]
    ?.  ?=([%proxy @ *] wire)  [~ this]
    ?+  -.sign  [~ this]
      %fact
        =/  packet=json  !<(json q.cage.sign)
        =.  s  s(proxies (~(put by proxies.s) wire packet))
        [~[[%give %fact ~[wire] %json !>(packet)]] this]
      %kick
        =.  s  s(proxies (~(del by proxies.s) wire))
        [~[[%give %kick ~[wire] ~]] this]
      %watch-ack
        =?  s  ?=(^ p.sign)  s(proxies (~(del by proxies.s) wire))
        [(answer:px bowl wire %ursketch-studio ?=(^ p.sign)) this]
    ==
  ++  on-arvo
    |=  [=wire =sign-arvo]
    ?.  ?=([%behn %wake *] sign-arvo)  [~ this]
    ?:  ?=([%expire @ @ ~] wire)
      ?.  ?&(=((slav %ud i.t.wire) session.s) (expired:st s now.bowl))  [~ this]
      =.  s  (reset:st s)
      [(welp publish:cor (snoc listings:cor advertise:cor)) this]
    ?.  ?&(?=([%directory-tick *] wire) =(our.bowl coordinator))  [~ this]
    =.  s  s(directory live-directory:cor)
    [(welp ~[directory-card:cor] ?.(?=([%directory-tick @ ~] wire) ~ (directory-cards:cor %.y))) this]
  ++  on-fail  |=([term tang] [~ this])
--
|_  =bowl:gall
++  obj
  |=  pairs=(list [@t json])
  ^-  json
  [%o (~(gas by *(map @t json)) pairs)]
++  text
  |=  [j=json k=@t]
  ^-  @t
  ?>  ?=(%o -.j)
  (so:dejs:format (need (~(get by p.j) k)))
++  field
  |=  [j=json k=@t]
  ^-  json
  ?>  ?=(%o -.j)
  (~(gut by p.j) k ~)
++  number
  |=  [j=json k=@t]
  ^-  @ud
  (ni:dejs:format (field j k))
++  numb
  |=  n=@ud
  ^-  json
  (numb:enjs:format n)
++  friend
  |=  who=@p
  ^-  ?
  ?.  .^(? %gu /[(scot %p our.bowl)]/pals/[(scot %da now.bowl)]/$)  %.n
  =/  records=pals-records:st  .^(pals-records:st %gx /[(scot %p our.bowl)]/pals/[(scot %da now.bowl)]/noun)
  ?&((~(has by outgoing.records) who) (~(has in incoming.records) who))
++  permitted
  |=  who=@p
  ^-  ?
  (allowed:st s our.bowl who ?:(=(access.s 'friends') (friend who) %.n))
++  admitted
  |=  who=@p
  ^-  ?
  ?.  ?&(!(expired:st s now.bowl) (permitted who))  %.n
  =/  member=(unit peer:st)  (~(get by members.s) who)
  ?~  member  %.n
  active.u.member
++  view-head
  ^-  (list [@t json])
  =/  peers=(list json)
    (turn (skim ~(tap by members.s) |=([who=@p p=peer:st] (present:st p now.bowl))) |=([who=@p p=peer:st] (obj ~[['ship' s+(scot %p who)] ['name' s+name.p] ['avatar' avatar.p]])))
  :~  ['host' s+(scot %p our.bowl)]
      ['session' (numb session.s)]
      ['until' (numb ?:(=(until.s ~2000.1.1) 0 (div (mul 1.000 (sub until.s ~1970.1.1)) ~s1)))]
      ['active' b+active.s]
      ['access' s+access.s]
      ['revision' (numb revision.s)]
      ['prompt' s+prompt.s]
      ['players' a+peers]
  ==
++  view
  ^-  json
  (obj (welp ~[['kind' s+'studio'] ['lines' a+(turn lines.s pack:ursketch-wire)] ['authors' (obj (turn ~(tap by authors.s) |=([key=@t who=@p] [key s+(scot %p who)])))]] view-head))
::  Protocol 2: everything but the canvas, for updates that leave it alone.
++  meta
  ^-  json
  (obj (welp ~[['kind' s+'studio-meta'] ['count' (numb (lent lines.s))]] view-head))
::  Friends discover metadata directly from the host, never via the public directory.
++  listing
  ^-  json
  =/  owner=(unit peer:st)  (~(get by members.s) our.bowl)
  =/  label=@t  ?~(owner (scot %p our.bowl) name.u.owner)
  =/  room=json
    ?.  ?&(=(access.s 'friends') (gth until.s now.bowl))  ~
    (obj ~[['id' s+'free-draw'] ['host' s+(scot %p our.bowl)] ['title' s+(cat 3 'Free Draw by ' label)] ['mode' s+'free-draw'] ['access' s+'friends'] ['phase' s+'drawing'] ['session' (numb session.s)] ['count' (numb (lent (skim ~(tap by members.s) |=([who=@p p=peer:st] (present:st p now.bowl)))))] ['capacity' (numb 25)] ['expires' (numb (div (mul 1.000 (sub until.s ~1970.1.1)) ~s1))]])
  (obj ~[['kind' s+'studio-listing'] ['room' room]])
::  Mutual Pals friends, scried once per publish rather than per watcher.
++  circle
  ^-  (set @p)
  ?.  .^(? %gu /[(scot %p our.bowl)]/pals/[(scot %da now.bowl)]/$)  ~
  =/  records=pals-records:st  .^(pals-records:st %gx /[(scot %p our.bowl)]/pals/[(scot %da now.bowl)]/noun)
  (silt (skim ~(tap in incoming.records) |=(who=@p (~(has by outgoing.records) who))))
++  admitted-in
  |=  [who=@p friends=(set @p)]
  ^-  ?
  ?.  ?&(!(expired:st s now.bowl) (allowed:st s our.bowl who ?:(=(access.s 'friends') (~(has in friends) who) %.n)))  %.n
  =/  member=(unit peer:st)  (~(get by members.s) who)
  ?~  member  %.n
  active.u.member
++  listings
  ^-  (list card:agent:gall)
  =/  paths=(list path)
    %+  skim  ~(tap in (silt (turn ~(tap by sup.bowl) |=([duct who=ship p=path] p))))
    |=(p=path ?=([%listing @ ~] p))
  ?~  paths  ~
  =/  friends=(set @p)  circle
  =/  current=json  listing
  %+  murn  `(list path)`paths
  |=  p=path
  ?.  ?=([%listing @ ~] p)  ~
  =/  who=@p  (slav %p i.t.p)
  ?.  ?|(=(who our.bowl) (~(has in friends) who))  `[%give %kick ~[p] ~]
  `[%give %fact ~[p] %json !>(current)]
::  Canvas watchers: [path protocol-2?]. Owner paths are local only.
++  studio-subs
  ^-  (list [p=path v2=?])
  %+  murn  ~(tap in (silt (turn ~(tap by sup.bowl) |=([duct who=ship p=path] p))))
  |=  p=path
  ^-  (unit [p=path v2=?])
  ?+  p  ~
    [%studio ~]            `[p %.n]
    [%studio %v2 ~]        `[p %.y]
    [%studio @ @ ~]        `[p %.n]
    [%studio @ @ %v2 ~]    `[p %.y]
  ==
::  The full view to protocol-1 watchers; .update, if any, to protocol 2.
++  sends
  |=  update=(unit json)
  ^-  (list card:agent:gall)
  =/  subs=(list [p=path v2=?])  studio-subs
  ?~  subs  ~
  =/  friends=(set @p)  ?.(=(access.s 'friends') ~ circle)
  =/  full=(unit json)
    ?:  ?&(?=(^ update) !(lien `(list [p=path v2=?])`subs |=([p=path v2=?] !v2)))  ~
    `view
  %+  turn  `(list [p=path v2=?])`subs
  |=  [p=path v2=?]
  ^-  card:agent:gall
  =/  packet=json  ?:(?&(v2 ?=(^ update)) u.update (need full))
  ?.  ?=([%studio @ @ *] p)  [%give %fact ~[p] %json !>(packet)]
  ?.  ?&(=((slav %ud i.t.t.p) session.s) (admitted-in (slav %p i.t.p) friends))
    [%give %kick ~[p] ~]
  [%give %fact ~[p] %json !>(packet)]
++  publish  (sends ~)
++  publish-meta  (sends `meta)
::  Expiry timers sit at the 30-second slot after .until. Renewals in the
::  same slot touch nothing; a moved slot cancels the previous one first.
++  expiry-slot
  |=  until=@da
  ^-  @da
  (add until (sub ~s30 (mod until ~s30)))
++  expiry-cards
  |=  [old-session=@ud old-until=@da]
  ^-  (list card:agent:gall)
  =/  slot=@da  (expiry-slot until.s)
  =/  prior=@da  (expiry-slot old-until)
  ?:  ?&(=(old-session session.s) =(prior slot))  ~
  :~  [%pass /expire/[(scot %ud old-session)]/[(scot %da prior)] %arvo %b %rest prior]
      [%pass /expire/[(scot %ud session.s)]/[(scot %da slot)] %arvo %b %wait slot]
  ==
::  On load: exactly one timer at the current slot, whatever came before.
++  expiry-reset
  ^-  (list card:agent:gall)
  =/  slot=@da  (expiry-slot until.s)
  =/  =wire  /expire/[(scot %ud session.s)]/[(scot %da slot)]
  ~[[%pass wire %arvo %b %rest slot] [%pass wire %arvo %b %wait slot]]
++  advertise
  ^-  card:agent:gall
  =/  owner=(unit peer:st)  (~(get by members.s) our.bowl)
  =/  label=@t  ?~(owner (scot %p our.bowl) name.u.owner)
  [%pass /advertise %agent [coordinator %ursketch-studio] %poke %json !>((obj ~[['action' s+'advertise'] ['public' b+?&(=(access.s 'public') (gth until.s now.bowl))] ['title' s+(cat 3 'Free Draw by ' label)] ['session' (numb session.s)] ['count' (numb (lent (skim ~(tap by members.s) |=([who=@p p=peer:st] (present:st p now.bowl)))))]]))]
++  live-directory
  ^-  (map @p json)
  (~(gas by *(map @p json)) (skim ~(tap by directory.s) |=([who=@p j=json] (gth (number j 'expires') (div (mul 1.000 (sub now.bowl ~1970.1.1)) ~s1)))))
++  directory-card
  ^-  card:agent:gall
  [%give %fact ~[/directory] %json !>((obj ~[['kind' s+'studio-directory'] ['rooms' a+(turn ~(tap by live-directory) |=([who=@p j=json] j))]]))]
::  The coordinator's directory ticks at aligned 30-second slots, so the
::  pending timer is always at the next slot and re-arming can cancel it.
++  directory-cards
  |=  rearm=?
  ^-  (list card:agent:gall)
  =/  at=@da  (add now.bowl (sub ~s30 (mod now.bowl ~s30)))
  =/  =wire  /directory-tick/[(scot %da at)]
  ~[[%pass wire %arvo %b %rest at] [%pass wire %arvo %b %wait at]]
++  poke
  |=  j=json
  ^-  (quip card:agent:gall state:st)
  ?>  ?=(%o -.j)
  =/  action=@t  (text j 'action')
  ?:  =(action 'advertise')
    ?>  =(our.bowl coordinator)
    =.  s  s(directory live-directory)
    =/  visible=?  (bo:dejs:format (field j 'public'))
    ?.  visible
      =.  s  s(directory (~(del by directory.s) src.bowl))
      [~[directory-card] s]
    ?>  (lte (met 3 (text j 'title')) 144)
    ?>  ?|((~(has by directory.s) src.bowl) (lth ~(wyt by directory.s) 4.096))
    =/  record=json  (obj ~[['host' s+(scot %p src.bowl)] ['id' s+'free-draw'] ['title' (field j 'title')] ['session' (field j 'session')] ['mode' s+'free-draw'] ['phase' s+'drawing'] ['count' (field j 'count')] ['capacity' (numb 25)] ['expires' (numb (div (mul 1.000 (sub (add now.bowl ~m3) ~1970.1.1)) ~s1))]])
    =.  s  s(directory (~(put by directory.s) src.bowl record))
    [~[directory-card] s]
  ?:  =(action 'invitation')
    ?>  =((text j 'host') (scot %p src.bowl))
    ?>  ?&((lte (met 3 (text j 'name')) 96) (lte ~(wyt by incoming.s) 512))
    =.  s  s(incoming (~(put by incoming.s) src.bowl j))
    [~[[%give %fact ~[/invitations] %json !>((obj ~[['kind' s+'studio-invitations'] ['entries' a+(turn ~(tap by incoming.s) |=([who=@p v=json] v))]]))]] s]
  ?:  =(action 'dismiss-invite')
    ?>  =(src.bowl our.bowl)
    =.  s  s(incoming (~(del by incoming.s) (slav %p (text j 'ship'))))
    [~[[%give %fact ~[/invitations] %json !>((obj ~[['kind' s+'studio-invitations'] ['entries' a+(turn ~(tap by incoming.s) |=([who=@p v=json] v))]]))]] s]
  =/  target=@p  (slav %p (text j 'host'))
  ?:  !=(target our.bowl)
    ?>  =(src.bowl our.bowl)
    =/  request=@t  (text j 'request')
    ?>  ?&((lte (met 3 request) 80) (gth (met 3 request) 0))
    [~[[%pass /command/[request]/[(scot %p target)] %agent [target %ursketch-studio] %poke %json !>(j)]] s]
  =.  s  ?:((expired:st s now.bowl) (reset:st s) s)
  =/  was=[session=@ud until=@da]  [session.s until.s]
  ?:  ?|(=(action 'open') =(action 'join'))
    ?:  =(src.bowl our.bowl)
      =.  s  s(active %.y, until (add now.bowl ~m2))
      =.  s  s(members (~(put by members.s) src.bowl [(text j 'name') (field j 'avatar') %.y now.bowl now.bowl]))
      [(welp publish-meta (snoc (expiry-cards session.was until.was) advertise)) s]
    ?>  ?&((gth until.s now.bowl) =((number j 'session') session.s) (permitted src.bowl) ?|((~(has by members.s) src.bowl) (lth (lent (skim ~(tap by members.s) |=([who=@p p=peer:st] (present:st p now.bowl)))) 25)))
    =/  name=@t  (text j 'name')
    ?>  ?&((gth (met 3 name) 0) (lte (met 3 name) 96) (lte (met 3 (en:json:html (field j 'avatar'))) 4.096))
    =.  s  s(members (~(put by members.s) src.bowl [name (field j 'avatar') %.y now.bowl now.bowl]))
    [(snoc publish-meta advertise) s]
  ?>  ?&((admitted src.bowl) =((number j 'session') session.s))
  ::  Protocol-2 watchers that saw a gap ask for the full canvas again.
  ?:  =(action 'sync')
    =/  full=json  view
    :_  s
    %+  murn  studio-subs
    |=  [p=path v2=?]
    ^-  (unit card:agent:gall)
    ?.  v2  ~
    ?.  ?|(?&(=(p /studio/v2) =(src.bowl our.bowl)) ?&(?=([%studio @ @ %v2 ~] p) =((slav %p i.t.p) src.bowl)))  ~
    `[%give %fact ~[p] %json !>(full)]
  ?:  =(action 'heartbeat')
    =/  member=peer:st  (~(got by members.s) src.bowl)
    =.  s  s(members (~(put by members.s) src.bowl member(seen now.bowl)))
    =.  s  ?:(=(src.bowl our.bowl) s(until (add now.bowl ~m2)) s)
    [(welp publish-meta (welp ?:(=(src.bowl our.bowl) (expiry-cards session.was until.was) ~) ~[advertise])) s]
  ?:  =(action 'leave')
    =/  member=peer:st  (~(got by members.s) src.bowl)
    =.  s  s(members (~(put by members.s) src.bowl member(active %.n, seen now.bowl)))
    =.  s  ?:(=(src.bowl our.bowl) s(active %.n, until (add now.bowl ~m2)) s)
    [(welp publish-meta (welp ?:(=(src.bowl our.bowl) (expiry-cards session.was until.was) ~) ~[advertise])) s]
  ?:  =(action 'invite')
    ?>  =(src.bowl our.bowl)
    =/  who=@p  (slav %p (text j 'ship'))
    =.  s  s(invited (~(put in invited.s) who))
    =/  owner=peer:st  (~(got by members.s) our.bowl)
    [~[[%pass /invite/[(scot %p who)] %agent [who %ursketch-studio] %poke %json !>((obj ~[['action' s+'invitation'] ['host' s+(scot %p our.bowl)] ['name' s+name.owner] ['session' (numb session.s)]]))]] s]
  ?:  =(action 'visibility')
    ?>  =(src.bowl our.bowl)
    =/  access=@t  (text j 'access')
    ?>  (lien `(list @t)`~['private' 'friends' 'public'] |=(v=@t =(v access)))
    =.  s  s(access access)
    [(snoc publish-meta advertise) s]
  ?:  =(action 'import')
    ?>  =(src.bowl our.bowl)
    =/  raw=json  (field j 'lines')
    ?>  ?=(%a -.raw)
    ?>  (lte (lent p.raw) 12.000)
    =.  s  s(lines (turn p.raw decode:ursketch-wire), prompt (text j 'prompt'), revision +(revision.s), access 'private', invited ~, members (~(put by *(map @p peer:st)) our.bowl (~(got by members.s) our.bowl)), session +(session.s), authors (~(gas by *(map @t @p)) (turn (turn p.raw decode:ursketch-wire) |=(l=line [(action-key:ursketch-game id.l) our.bowl]))))
    [(welp publish (snoc (expiry-cards session.was until.was) advertise)) s]
  ?:  =(action 'prompt')
    =/  bank=(list @t)  default:ursketch-words
    ?>  (gth (lent bank) 0)
    =/  index=@ud  (mod (mug [now.bowl revision.s]) (lent bank))
    =.  s  s(prompt (snag index bank), revision +(revision.s))
    [publish-meta s]
  ?:  =(action 'chat')
    =/  message=@t  (text j 'text')
    ?>  ?&((gth (met 3 message) 0) (lte (met 3 message) 240))
    =/  member=peer:st  (~(got by members.s) src.bowl)
    =/  friends=(set @p)  ?.(=(access.s 'friends') ~ circle)
    =/  paths=(list path)
      %+  murn  studio-subs
      |=  [p=path v2=?]
      ^-  (unit path)
      ?.  ?=([%studio @ @ *] p)  `p
      ?.  ?&(=((slav %ud i.t.t.p) session.s) (admitted-in (slav %p i.t.p) friends))  ~
      `p
    [~[[%give %fact paths %json !>((obj ~[['kind' s+'studio-chat'] ['name' s+name.member] ['text' s+message] ['ship' s+(scot %p src.bowl)]]))]] s]
  ?:  =(action 'undo')
    =/  key=@t  (text j 'undoAction')
    ?>  =(`src.bowl (~(get by authors.s) key))
    =.  s  s(lines (skip lines.s |=(l=line (has-key:ursketch-game id.l key))), authors (~(del by authors.s) key), revision +(revision.s))
    [publish s]
  ?>  =(action 'draw')
  =/  raw=json  (field j 'lines')
  ?>  ?=(%a -.raw)
  ?>  ?&((gth (lent p.raw) 0) (lte (lent p.raw) 80) (lte (add (lent lines.s) (lent p.raw)) 12.000))
  =/  batch=(list line)  (turn p.raw decode:ursketch-wire)
  =/  authors=(map @t @p)
    =/  acc=(map @t @p)  authors.s
    =/  rest=(list line)  batch
    |-  ^-  (map @t @p)
    ?~  rest  acc
    =/  key=@t  (action-key:ursketch-game id.i.rest)
    ?>  ?&(!=('' key) =(src.bowl (~(gut by acc) key src.bowl)))
    $(rest t.rest, acc (~(put by acc) key src.bowl))
  ::  Retries can arrive long after newer strokes. Retain the full ID guard.
  =/  before=@ud  (lent lines.s)
  =/  known=(set @t)  (silt (turn lines.s |=(l=line id.l)))
  =/  fresh=(list line)
    =/  out=(list line)  ~
    |-  ^-  (list line)
    ?~  batch  (flop out)
    ?:  (~(has in known) id.i.batch)  $(batch t.batch)
    $(batch t.batch, known (~(put in known) id.i.batch), out [i.batch out])
  =.  s  s(lines (welp lines.s fresh), authors authors, revision +(revision.s))
  ::  Protocol 2 gets only the new commands and their owners.
  =/  update=json
    %-  obj
    :~  ['kind' s+'studio-draw']
        ['session' (numb session.s)]
        ['revision' (numb revision.s)]
        ['from' (numb before)]
        ['lines' a+(turn fresh pack:ursketch-wire)]
        ['authors' (obj (turn fresh |=(l=line [(action-key:ursketch-game id.l) s+(scot %p src.bowl)])))]
    ==
  [(sends `update) s]
--
