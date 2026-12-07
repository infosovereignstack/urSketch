::  One durable asynchronous chain, one atomic claimant, private bounded assets.
/+  *ursketch-types, v=ursketch-voicemail, t=ursketch-telurphone, w=ursketch-wire, g=ursketch-game
=|  s=state:v
^-  agent:gall
=<
|_  =bowl:gall
  +*  this  .
      cor  ~(. +> bowl)
  ++  on-init
    [(murn ~(tap by threads.s) |=([id=@t r=thread:v] ?~(claim.r ~ `(alarm:cor id r)))) this]
  ++  on-save  !>(s)
  ++  on-load
    |=  old=vase
    =.  s  !<(state:v old)
    on-init
  ++  on-poke
    |=  [=mark =vase]
    ?>  =(mark %json)
    =/  j=json  !<(json vase)
    ?>  ?=(%o -.j)
    =/  action=@t  (text:w j 'action')
    ?:  =(action 'notification')
      ?>  =(src.bowl host:v)
      =/  id=@t  (text:w j 'id')
      ?>  (lte (met 3 id) 150)
      ?:  (~(has by inbox.s) id)  [~ this]
      =.  s  s(inbox (~(put by inbox.s) id j))
      =.  s  s(inbox (malt (scag 100 (sort ~(tap by inbox.s) |=([a=[id=@t item=json] b=[id=@t item=json]] (gth (number:w item.a 'at') (number:w item.b 'at')))))))
      [~[inbox-card:cor] this]
    ?:  =(action 'read-notifications')
      ?>  =(src.bowl our.bowl)
      =/  rid=@t  (text:w j 'room')
      =.  s  s(inbox (~(run by inbox.s) |=(item=json (mark-read:cor item rid))))
      [~[inbox-card:cor] this]
    ?>  =((slav %p (text:w j 'host')) host:v)
    ?:  !=(our.bowl host:v)
      ?>  =(src.bowl our.bowl)
      =/  request=@t  (text:w j 'request')
      ?>  (lte (met 3 request) 150)
      [~[[%pass /command/[request] %agent [host:v %ursketch-voicemail] %poke %json !>(j)]] this]
    =^  cards  s  (poke:cor j)
    [(snoc cards (ack:cor (text:w j 'request') %.y)) this]
  ++  on-watch
    |=  =path
    ?:  ?=([%proxy @ *] path)
      ?>  ?&(=(src.bowl our.bowl) =((slav %p i.t.path) host:v))
      [~[[%pass path %agent [host:v %ursketch-voicemail] %watch t.t.path]] this]
    ?:  =(path /events)
      ?>  =(src.bowl our.bowl)
      [~[[%give %fact ~[path] %json !>((obj:w ~[['kind' s+'voicemail-events']]))]] this]
    ?:  =(path /inbox)
      ?>  =(src.bowl our.bowl)
      [~[inbox-card:cor] this]
    ?>  =(our.bowl host:v)
    ?:  ?=([%browser @ ~] path)
      [~[(browser-card:cor path)] this]
    ?>  ?=([?(%thread %asset %album) @ @ *] path)
    =/  rid=@t  i.t.path
    =/  r=thread:v  (~(got by threads.s) rid)
    =/  viewer=@p  (slav %p i.t.t.path)
    ?>  =(viewer src.bowl)
    ?:  ?=([%thread @ @ ~] path)
      ?>  ?|((joined:v r viewer) ended.r (admin:v viewer))
      [~[(view-card:cor path rid viewer)] this]
    ?:  ?=([%album @ @ @ @ ~] path)
      ?>  ended.r
      =/  step=@ud  (slav %ud i.t.t.t.path)
      ?>  (lth step (lent entries.r))
      [~[(asset-card:cor path (snag step entries.r) (slav %ud i.t.t.t.t.path))] this]
    ?>  ?=([%asset @ @ @ @ @ ~] path)
    =/  nonce=@t  i.t.t.t.path
    ?>  (owns:v r viewer nonce now.bowl)
    =/  kind=@tas  i.t.t.t.t.path
    ?>  ?|(=(kind %previous) =(kind %draft))
    =/  c=reservation:v  (need claim.r)
    =/  item=entry:t
      ?:  =(kind %previous)
        (need (last-entry:t entries.r))
      =/  p=person:v  (~(got by people.r) viewer)
      [viewer name.p avatar.p %drawing text.draft.c lines.draft.c width.draft.c height.draft.c]
    [~[(asset-card:cor path item (slav %ud i.t.t.t.t.t.path))] this]
  ++  on-leave
    |=  =path
    ?:  ?=([%proxy @ *] path)
      [~[[%pass path %agent [host:v %ursketch-voicemail] %leave ~]] this]
    [~ this]
  ++  on-agent
    |=  [=wire =sign:agent:gall]
    ?:  ?=([%command @ ~] wire)
      ?.  ?=(%poke-ack -.sign)  [~ this]
      [~[(ack:cor i.t.wire ?=(~ p.sign))] this]
    ?.  ?=([%proxy @ *] wire)  [~ this]
    ?+  -.sign  [~ this]
      %fact  [~[[%give %fact ~[wire] %json q.cage.sign]] this]
      %kick  [~[[%give %kick ~[wire] ~]] this]
      %watch-ack  ?~(p.sign [~ this] [~[[%give %kick ~[wire] ~]] this])
    ==
  ++  on-arvo
    |=  [=wire =sign-arvo]
    ?.  ?&(?=([%behn %wake *] sign-arvo) ?=([%turn @ @ @ ~] wire))  [~ this]
    =/  rid=@t  i.t.wire
    =/  found=(unit thread:v)  (~(get by threads.s) rid)
    ?~  found  [~ this]
    =/  r=thread:v  u.found
    ?~  claim.r  [~ this]
    ?.  ?&(=(token.r (slav %ud i.t.t.wire)) =((expiry:v u.claim.r) (slav %da i.t.t.t.wire)) (gte now.bowl (expiry:v u.claim.r)))
      [~ this]
    =/  next=thread:v  (release:v r)
    =.  s  s(threads (~(put by threads.s) rid next))
    [(welp (publish:cor rid) (available:cor rid next)) this]
  ++  on-peek  |=(path ~)
  ++  on-fail  |=([term tang] [~ this])
--
|_  =bowl:gall
++  ack
  |=  [request=@t ok=?]
  ^-  card:agent:gall
  [%give %fact ~[/events] %json !>((obj:w ~[['kind' s+'voicemail-ack'] ['request' s+request] ['ok' b+ok]]))]
++  inbox-card
  ^-  card:agent:gall
  [%give %fact ~[/inbox] %json !>((obj:w ~[['kind' s+'voicemail-inbox'] ['entries' a+(turn ~(tap by inbox.s) |=([id=@t item=json] item))]]))]
++  mark-read
  |=  [item=json rid=@t]
  ^-  json
  ?.  ?=(%o -.item)  item
  ?:  !=(rid (text:w item 'room'))  item
  [%o (~(put by p.item) 'read' b+%.y)]
++  identity
  |=  j=json
  ^-  person:v
  ?>  ?=(%o -.j)
  =/  name=@t  (text:w j 'name')
  ?>  ?&((lte (met 3 name) 96) (levy (trip name) |=(c=@tD (gte c 32))))
  =/  a=json  (need (~(get by p.j) 'avatar'))
  =/  p=avatar  [(text:w a 'body') (text:w a 'face') (text:w a 'hat')]
  =/  parts=(list @t)  ~[body.p face.p hat.p]
  ?>  (levy parts |=(part=@t ?&((gth (met 3 part) 0) (lte (met 3 part) 40) (levy (trip part) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-')))))))
  [name p]
++  alarm
  |=  [rid=@t r=thread:v]
  ^-  card:agent:gall
  =/  c=reservation:v  (need claim.r)
  [%pass /turn/[rid]/[(scot %ud token.r)]/[(scot %da (expiry:v c))] %arvo %b %wait (expiry:v c)]
++  metadata
  |=  [rid=@t r=thread:v]
  ^-  json
  =/  p=person:v  (~(got by people.r) owner.r)
  =/  first=(unit @ud)
    =/  all=(list entry:t)  entries.r
    =/  n=@ud  0
    |-  ^-  (unit @ud)
    ?~  all  ~
    ?:  ?=(%drawing kind.i.all)  `n
    $(all t.all, n +(n))
  (obj:w ~[['id' s+rid] ['host' s+(scot %p host:v)] ['mode' s+'voicemail'] ['title' s+title.r] ['creator' s+(scot %p owner.r)] ['name' s+name.p] ['avatar' (avatar-json:t avatar.p)] ['round' (numb:w (min hops.r (add (lent entries.r) ?:(ended.r 0 1))))] ['completed' (numb:w (lent entries.r))] ['rounds' (numb:w hops.r)] ['members' (numb:w ~(wyt by people.r))] ['active' b+?=(^ claim.r)] ['task' s+(task:v r)] ['ended' b+ended.r] ['full' b+?|(ended.r (gte ~(wyt by people.r) hops.r))] ['preview' ?:(ended.r ?~(first ~ (numb:w u.first)) ~)] ['created' (numb:w (clock-ms:t created.r))]])
++  browser-card
  |=  path=path
  ^-  card:agent:gall
  ?>  ?=([%browser @ ~] path)
  =/  offset=@ud  (slav %ud i.t.path)
  ?>  (lte offset 512)
  =/  all=(list [@t thread:v])  (sort ~(tap by threads.s) |=([a=[id=@t r=thread:v] b=[id=@t r=thread:v]] (gth created.r.a created.r.b)))
  [%give %fact ~[path] %json !>((obj:w ~[['kind' s+'voicemail-browser'] ['offset' (numb:w offset)] ['total' (numb:w (lent all))] ['threads' a+(turn (scag 40 (slag offset all)) |=([id=@t r=thread:v] (metadata id r)))]]))]
++  view-card
  |=  [path=path rid=@t viewer=@p]
  ^-  card:agent:gall
  =/  r=thread:v  (~(got by threads.s) rid)
  =/  own=?  ?~(claim.r %.n =(viewer who.u.claim.r))
  =/  c=reservation:v  ?~(claim.r *reservation:v u.claim.r)
  =/  fields=(list [@t json])
    :~  ['kind' s+'voicemail-thread']
        ['id' s+rid]
        ['host' s+(scot %p host:v)]
        ['title' s+title.r]
        ['owner' s+(scot %p owner.r)]
        ['token' (numb:w token.r)]
        ['revision' s+(scot %ud now.bowl)]
        ['ended' b+ended.r]
        ['completed' (numb:w (lent entries.r))]
        ['rounds' (numb:w hops.r)]
        ['task' s+(task:v r)]
        ['canClaim' b+?&((eligible:v r viewer) ?=(~ claim.r))]
        ['used' b+(~(has in used.r) viewer)]
        ['admin' b+(admin:v viewer)]
        ['manage' b+?|(=(viewer owner.r) (admin:v viewer))]
        ['claiming' b+?=(^ claim.r)]
        ['ownClaim' b+own]
        ['hostNow' (numb:w (clock-ms:t now.bowl))]
        ['duration' (numb:w (duration:v r))]
        ['writeSeconds' (numb:w writing.r)]
        ['drawSeconds' (numb:w drawing.r)]
        ['describeSeconds' (numb:w guessing.r)]
        ['players' a+(turn ~(tap by people.r) |=([who=@p p=person:v] (obj:w ~[['ship' s+(scot %p who)] ['name' s+name.p] ['avatar' (avatar-json:t avatar.p)] ['used' b+(~(has in used.r) who)] ['host' b+=(owner.r who)]])))]
    ==
  =.  fields
    ?.  own  fields
    (welp fields ~[['nonce' s+nonce.c] ['need' (numb:w need.c)] ['hash' (numb:w hash.c)] ['draftCount' (numb:w (lent lines.draft.c))] ['text' s+text.draft.c] ['deadline' (numb:w ?:(=(deadline.c ~2000.1.1) 0 (clock-ms:t deadline.c)))]])
  [%give %fact ~[path] %json !>((obj:w fields))]
++  asset-card
  |=  [path=path e=entry:t offset=@ud]
  ^-  card:agent:gall
  ?>  (lte offset (lent lines.e))
  =/  descriptor=json  (json-entry:t e(lines ~))
  [%give %fact ~[path] %json !>((obj:w ~[['kind' s+'voicemail-asset'] ['entry' descriptor] ['from' (numb:w offset)] ['count' (numb:w (lent lines.e))] ['lines' a+(turn (scag 320 (slag offset lines.e)) pack:w)]]))]
++  publish
  |=  rid=@t
  ^-  (list card:agent:gall)
  =/  paths=(set path)  (silt (turn ~(tap by sup.bowl) |=([d=duct who=@p p=path] p)))
  %+  murn  ~(tap in paths)
  |=  p=path
  ?:  ?=([%browser @ ~] p)  `(browser-card p)
  ?.  ?=([%thread @ @ ~] p)  ~
  ?.  =(i.t.p rid)  ~
  `(view-card p rid (slav %p i.t.t.p))
++  available
  |=  [rid=@t r=thread:v]
  ^-  (list card:agent:gall)
  ?:  ?|(ended.r ?=(^ claim.r))  ~
  %+  murn  ~(tap by people.r)
  |=  [who=@p p=person:v]
  ?.  (eligible:v r who)  ~
  =/  owner=person:v  (~(got by people.r) owner.r)
  =/  message=@t  (rap 3 ~['The next turn is open in ' name.owner '\27s Voicemail thread ' title.r '. It is available to be claimed!'])
  =/  id=@t  (cat 3 rid (cat 3 '-' (scot %ud token.r)))
  `[%pass /notice/[id] %agent [who %ursketch-voicemail] %poke %json !>((obj:w ~[['action' s+'notification'] ['id' s+id] ['room' s+rid] ['title' s+title.r] ['message' s+message] ['at' (numb:w (clock-ms:t now.bowl))] ['read' b+%.n]]))]
++  poke
  |=  j=json
  ^-  (quip card:agent:gall state:v)
  =/  action=@t  (text:w j 'action')
  =/  rid=@t  (text:w j 'room')
  ?>  ?&((gth (met 3 rid) 0) (lte (met 3 rid) 64) (levy (trip rid) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-')))))
  ?:  =(action 'create')
    ?:  (~(has by threads.s) rid)
      ?>  =(owner:(~(got by threads.s) rid) src.bowl)
      [~ s]
    ?>  (lth ~(wyt by threads.s) 512)
    =/  title=@t  (text:w j 'title')
    ?>  (levy (trip title) |=(c=@tD (gte c 32)))
    =/  r=thread:v  (fresh:v title src.bowl (identity j) (number:w j 'hops') (number:w j 'writing') (number:w j 'drawing') (number:w j 'guessing') now.bowl)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(publish rid) s]
  =/  r=thread:v  (~(got by threads.s) rid)
  ?:  =(action 'delete')
    ?>  (admin:v src.bowl)
    =.  s  s(threads (~(del by threads.s) rid))
    =/  paths=(set path)  (silt (turn ~(tap by sup.bowl) |=([d=duct who=@p p=path] p)))
    =/  cards=(list card:agent:gall)
      %+  murn  ~(tap in paths)
      |=  p=path
      ?:  ?=([%browser @ ~] p)  `(browser-card p)
      ?.  ?&(?=([%thread @ @ ~] p) =(i.t.p rid))  ~
      `[%give %fact ~[p] %json !>((obj:w ~[['kind' s+'voicemail-deleted'] ['room' s+rid]]))]
    [cards s]
  ?:  =(action 'join')
    =.  r  (join:v r src.bowl (identity j))
    =.  s  s(threads (~(put by threads.s) rid r))
    [(publish rid) s]
  ?>  ?|((joined:v r src.bowl) (admin:v src.bowl))
  ?:  =(action 'end')
    ?>  ?|(=(owner.r src.bowl) (admin:v src.bowl))
    =.  r  r(ended %.y, claim ~, token +(token.r))
    =.  s  s(threads (~(put by threads.s) rid r))
    [(publish rid) s]
  ?:  =(action 'remove')
    ?>  ?|(=(owner.r src.bowl) (admin:v src.bowl))
    =/  who=@p  (slav %p (text:w j 'player'))
    ?>  ?&(!=(who owner.r) !(admin:v who))
    =.  r  r(people (~(del by people.r) who), removed (~(put in removed.r) who))
    =.  r  ?:(?~(claim.r %.n =(who who.u.claim.r)) (release:v r) r)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(welp (publish rid) (available rid r)) s]
  =/  nonce=@t  (text:w j 'nonce')
  ?:  =(action 'claim')
    =.  r  ?:(?~(claim.r %.n (lte (expiry:v u.claim.r) now.bowl)) (release:v r) r)
    =.  r  (reserve:v r src.bowl nonce now.bowl)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(snoc (publish rid) (alarm rid r)) s]
  ?>  (owns:v r src.bowl nonce now.bowl)
  ?:  =(action 'loaded')
    =.  r  (loaded:v r src.bowl nonce (number:w j 'upto') (number:w j 'hash') now.bowl)
    [~[(alarm rid r)] s(threads (~(put by threads.s) rid r))]
  ?:  =(action 'ready')
    =.  r  (ready:v r src.bowl nonce now.bowl)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(snoc (publish rid) (alarm rid r)) s]
  ?:  =(action 'release')
    =.  r  (release:v r)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(welp (publish rid) (available rid r)) s]
  =/  c=reservation:v  (need claim.r)
  ?>  ?&(!=(deadline.c ~2000.1.1) (gth deadline.c now.bowl))
  ?:  =(action 'done')
    =.  r  (finish:v r src.bowl nonce now.bowl)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(welp (publish rid) (available rid r)) s]
  =/  d=draft:t  draft.c
  =/  before=@ud  (lent lines.d)
  ?:  =(action 'text')
    ?>  !=((task:v r) 'draw')
    =/  text=@t  (text:w j 'text')
    ?>  ?&((lte (met 3 text) 1.200) (levy (trip text) |=(c=@tD (gte c 32))))
    =.  r  r(claim `c(draft d(text text)))
    [~ s(threads (~(put by threads.s) rid r))]
  ?>  =((task:v r) 'draw')
  =.  d
    ?:  =(action 'draw')
      =/  batch=(list line)  (turn (array:w j 'lines') decode:w)
      ?>  (lte (lent batch) 160)
      =.  batch  (skip batch |=(l=line (~(has in ids.c) id.l)))
      ?>  (lte (add before (lent batch)) 12.000)
      d(lines (welp lines.d batch), redo ~, width (optional-number:w j 'width' width.d), height (optional-number:w j 'height' height.d))
    ?>  =(action 'undo')
    =/  key=@t  (text:w j 'undoAction')
    d(lines (skip lines.d |=(l=line =((action-key:g id.l) key))))
  ?>  ?&((gte width.d 1) (lte width.d 16.384) (gte height.d 1) (lte height.d 16.384))
  =/  keys=(set @t)
    ?:  =(action 'draw')
      (~(uni in ids.c) (silt (turn (slag before lines.d) |=(l=line id.l))))
    (silt (turn lines.d |=(l=line id.l)))
  =.  c  c(draft d, ids keys)
  =.  r  r(claim `c)
  =.  s  s(threads (~(put by threads.s) rid r))
  =/  packet=json
    ?:  =(action 'draw')
      (obj:w ~[['kind' s+'voicemail-ink'] ['nonce' s+nonce] ['token' (numb:w token.r)] ['from' (numb:w before)] ['count' (numb:w (lent lines.d))] ['lines' a+(turn (slag before lines.d) pack:w)]])
    (obj:w ~[['kind' s+'voicemail-reload'] ['nonce' s+nonce] ['token' (numb:w token.r)] ['count' (numb:w (lent lines.d))]])
  [~[[%give %fact ~[/thread/[rid]/[(scot %p src.bowl)]] %json !>(packet)]] s]
--
