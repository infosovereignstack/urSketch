::  One durable asynchronous chain, one atomic claimant, private bounded assets.
/+  *ursketch-types, v=ursketch-voicemail, t=ursketch-telurphone, w=ursketch-wire, px=ursketch-proxy, g=ursketch-game
=|  s=state:v
^-  agent:gall
=<
|_  =bowl:gall
  +*  this  .
      cor  ~(. +> bowl)
  ++  on-init
    =.  s  prune-backups:cor
    =/  cancels=(list card:agent:gall)
      (murn ~(tap by threads.s) |=([id=@t r=thread:v] ?~(claim.r ~ `(cancel-alarm:cor id r))))
    =/  waits=(list card:agent:gall)
      (murn ~(tap by threads.s) |=([id=@t r=thread:v] ?~(claim.r ~ `(alarm:cor id r))))
    [(snoc (welp cancels waits) inbox-card:cor) this]
  ++  on-save  !>(s)
  ++  on-load
    |=  old=vase
    =.  s
      ?:  =(%1 -.q.old)  !<(state:v old)
      =/  previous=old-state:v  !<(old-state:v old)
      [%1 (~(run by threads.previous) |=(r=thread:v ?~(claim.r r r(claim `u.claim.r(until (max until.u.claim.r (add now.bowl ~h1))))))) ~ ~ ~]
    =.  s  s(inbox ~)
    on-init
  ++  on-poke
    |=  [=mark =vase]
    ?>  =(mark %json)
    =/  j=json  !<(json vase)
    ?>  ?=(%o -.j)
    =/  action=@t  (text:w j 'action')
    ?:  ?|(=(action 'checkpoint') =(action 'forget-checkpoint'))
      ?>  =(src.bowl our.bowl)
      =/  rid=@t  (text:w j 'room')
      =/  nonce=@t  (text:w j 'nonce')
      ?>  ?&((lte (met 3 rid) 64) (lte (met 3 nonce) 100))
      ?:  =(action 'forget-checkpoint')
        [~ this(s s(backups (~(del by backups.s) [rid nonce])))]
      =.  s  prune-backups:cor
      =/  old=backup:v  (~(gut by backups.s) [rid nonce] [0 %.y now.bowl ~ ''])
      =/  remaining=@ud  (number:w j 'remaining')
      ?>  (lte remaining 600.000)
      =/  lines=(list line)
        ?.  (~(has by p.j) 'lines')  lines.old
        (turn (array:w j 'lines') decode:w)
      =?  lines  (~(has by p.j) 'pending')
        =/  batch=(list line)  (turn (array:w j 'pending') decode:w)
        =/  known=(set @t)  (silt (turn lines |=(l=line id.l)))
        (welp lines (skip batch |=(l=line (~(has in known) id.l))))
      ?>  (lte (lent lines) 40.000)
      =/  text=@t  (optional-text:w j 'text' text.old)
      ?>  (lte (met 3 text) 1.200)
      =/  next=backup:v  [remaining (bo:dejs:format (field:cor j 'paused')) now.bowl lines text]
      [~ this(s s(backups (~(put by backups.s) [rid nonce] next)))]
    ::  Retire the old Friends inbox; accept in-flight legacy packets harmlessly.
    ?:  =(action 'notification')
      ?>  =(src.bowl host:v)
      [~ this]
    ?:  =(action 'read-notifications')
      ?>  =(src.bowl our.bowl)
      [~ this]
    ?>  =((slav %p (text:w j 'host')) host:v)
    ?:  !=(our.bowl host:v)
      ?>  =(src.bowl our.bowl)
      =/  request=@t  (text:w j 'request')
      ?>  (lte (met 3 request) 150)
      =.  s  (remember:cor j)
      [~[[%pass /command/[request] %agent [host:v %ursketch-voicemail] %poke %json !>(j)]] this]
    =^  cards  s  (poke:cor j)
    [(snoc cards (ack:cor (text:w j 'request') %.y)) this]
  ++  on-watch
    |=  =path
    ?:  ?=([%checkpoint @ @ @ ~] path)
      ?>  =(src.bowl our.bowl)
      =/  old=(unit backup:v)  (~(get by backups.s) [i.t.path i.t.t.path])
      =/  b=backup:v  ?~(old [0 %.y now.bowl ~ ''] u.old)
      =/  from=@ud  (slav %ud i.t.t.t.path)
      ?>  (lte from (lent lines.b))
      [~[[%give %fact ~[path] %json !>((obj:w ~[['kind' s+'voicemail-checkpoint'] ['found' b+?=(^ old)] ['remaining' (numb:w remaining.b)] ['text' s+text.b] ['from' (numb:w from)] ['count' (numb:w (lent lines.b))] ['lines' a+(turn (scag 320 (slag from lines.b)) pack:w)]]))]] this]
    ?:  ?=([%proxy @ *] path)
      ?>  ?&(=(src.bowl our.bowl) =((slav %p i.t.path) host:v))
      ?:  (unanswered:px bowl path host:v %ursketch-voicemail)  [~ this]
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
    ?>  ?=([?(%thread %asset %album %audio %audio-album) @ @ *] path)
    =/  rid=@t  i.t.path
    =/  r=thread:v  (~(got by threads.s) rid)
    =/  viewer=@p  (slav %p i.t.t.path)
    ?>  =(viewer src.bowl)
    ?:  ?=([%thread @ @ ~] path)
      ?>  ?|((joined:v r viewer) ended.r (admin:v viewer))
      [~[(view-card:cor path rid viewer)] this]
    ?:  ?=([?(%album %audio-album) @ @ @ @ ~] path)
      ?>  ended.r
      =/  step=@ud  (slav %ud i.t.t.t.path)
      ?>  (lth step (lent entries.r))
      ?:  =(%audio-album i.path)
        [~[(audio-card:cor path rid (cat 3 'entry-' (scot %ud step)) (slav %ud i.t.t.t.t.path))] this]
      [~[(asset-card:cor path (snag step entries.r) (slav %ud i.t.t.t.t.path) (~(get by clips.s) [rid (cat 3 'entry-' (scot %ud step))]))] this]
    ?>  ?=([?(%asset %audio) @ @ @ @ @ ~] path)
    =/  nonce=@t  i.t.t.t.path
    ?>  (owns:v r viewer nonce now.bowl)
    =/  kind=@tas  i.t.t.t.t.path
    ?>  ?|(=(kind %previous) =(kind %draft))
    =/  c=reservation:v  (need claim.r)
    ?:  =(%audio i.path)
      [~[(audio-card:cor path rid ?:(=(kind %previous) (cat 3 'entry-' (scot %ud (dec (lent entries.r)))) nonce) (slav %ud i.t.t.t.t.t.path))] this]
    =/  item=entry:t
      ?:  =(kind %previous)
        (need (last-entry:t entries.r))
      =/  p=person:v  (~(got by people.r) viewer)
      [viewer name.p avatar.p %drawing text.draft.c lines.draft.c width.draft.c height.draft.c]
    [~[(asset-card:cor path item (slav %ud i.t.t.t.t.t.path) (~(get by clips.s) [rid ?:(=(kind %previous) (cat 3 'entry-' (scot %ud (dec (lent entries.r)))) nonce)]))] this]
  ++  on-leave
    |=  =path
    ?:  ?=([%proxy @ *] path)
      ?:  (unanswered:px bowl path host:v %ursketch-voicemail)  [~ this]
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
      %watch-ack  [(answer:px bowl wire %ursketch-voicemail ?=(^ p.sign)) this]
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
    =.  s  s(threads (~(put by threads.s) rid next), clips (~(del by clips.s) [rid nonce.u.claim.r]))
    [(welp (publish:cor rid) (available:cor rid next %.n)) this]
  ++  on-peek  |=(path ~)
  ++  on-fail  |=([term tang] [~ this])
--
|_  =bowl:gall
++  field
  |=  [j=json key=@t]
  ^-  json
  ?>  ?=(%o -.j)
  (need (~(get by p.j) key))
++  prune-backups
  ^-  state:v
  s(backups (~(gas by *(map [room=@t nonce=@t] backup:v)) (skim ~(tap by backups.s) |=([k=[room=@t nonce=@t] b=backup:v] (gth (add at.b ~h2) now.bowl)))))
++  remember
  |=  j=json
  ^-  state:v
  =/  action=@t  (text:w j 'action')
  ?.  (lien `(list @t)`~['draw' 'undo' 'text'] |=(a=@t =(a action)))  s
  =/  rid=@t  (text:w j 'room')
  =/  nonce=@t  (text:w j 'nonce')
  =/  old=backup:v  (~(gut by backups.s) [rid nonce] [0 %.n now.bowl ~ ''])
  =/  lines=(list line)  lines.old
  =?  lines  =(action 'draw')
    =/  batch=(list line)  (turn (array:w j 'lines') decode:w)
    ?>  (lte (lent batch) 160)
    =/  known=(set @t)  (silt (turn lines |=(l=line id.l)))
    (welp lines (skip batch |=(l=line (~(has in known) id.l))))
  =?  lines  =(action 'undo')
    =/  key=@t  (text:w j 'undoAction')
    (skip lines |=(l=line (has-key:g id.l key)))
  ?>  (lte (lent lines) 40.000)
  =/  text=@t  ?:(=(action 'text') (text:w j 'text') text.old)
  s(backups (~(put by backups.s) [rid nonce] old(lines lines, text text, at now.bowl)))
++  ack
  |=  [request=@t ok=?]
  ^-  card:agent:gall
  [%give %fact ~[/events] %json !>((obj:w ~[['kind' s+'voicemail-ack'] ['request' s+request] ['ok' b+ok]]))]
++  inbox-card
  ^-  card:agent:gall
  [%give %fact ~[/inbox] %json !>((obj:w ~[['kind' s+'voicemail-inbox'] ['entries' a+~]]))]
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
++  cancel-alarm
  |=  [rid=@t r=thread:v]
  ^-  card:agent:gall
  =/  c=reservation:v  (need claim.r)
  [%pass /turn/[rid]/[(scot %ud token.r)]/[(scot %da (expiry:v c))] %arvo %b %rest (expiry:v c)]
++  alarm-reset
  |=  [rid=@t r=thread:v]
  ^-  (list card:agent:gall)
  =/  c=reservation:v  (need claim.r)
  =/  path=wire  /turn/[rid]/[(scot %ud token.r)]/[(scot %da (expiry:v c))]
  ~[[%pass path %arvo %b %rest (expiry:v c)] [%pass path %arvo %b %wait (expiry:v c)]]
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
    (welp fields ~[['audio' ?~((~(get by clips.s) [rid nonce.c]) ~ (clip-json (~(got by clips.s) [rid nonce.c])))] ['claimUntil' (numb:w (clock-ms:t until.c))] ['nonce' s+nonce.c] ['need' (numb:w need.c)] ['hash' (numb:w hash.c)] ['draftCount' (numb:w (lent lines.draft.c))] ['text' s+text.draft.c] ['deadline' (numb:w ?:(=(deadline.c ~2000.1.1) 0 (clock-ms:t deadline.c)))]])
  [%give %fact ~[path] %json !>((obj:w fields))]
++  asset-card
  |=  [path=path e=entry:t offset=@ud found=(unit clip:v)]
  ^-  card:agent:gall
  ?>  (lte offset (lent lines.e))
  =/  raw=json  (json-entry:t e(lines ~))
  ?>  ?=(%o -.raw)
  =/  descriptor=json  [%o (~(put by p.raw) 'audio' ?~(found ~ (clip-json u.found)))]
  [%give %fact ~[path] %json !>((obj:w ~[['kind' s+'voicemail-asset'] ['entry' descriptor] ['from' (numb:w offset)] ['count' (numb:w (lent lines.e))] ['lines' a+(turn (scag 320 (slag offset lines.e)) pack:w)]]))]
++  clip-json
  |=  c=clip:v
  ^-  json
  (obj:w ~[['mime' s+mime.c] ['size' (numb:w size.c)] ['voice' s+voice.c] ['lang' s+lang.c] ['text' s+text.c] ['complete' b+=(size.c (met 3 data.c))]])
++  audio-card
  |=  [p=path rid=@t key=@t offset=@ud]
  ^-  card:agent:gall
  =/  c=clip:v  (~(got by clips.s) [rid key])
  ?>  ?&(=(size.c (met 3 data.c)) (lte offset size.c))
  =/  chunk=@t  (cut 3 [offset (min 32.000 (sub size.c offset))] data.c)
  [%give %fact ~[p] %json !>((obj:w ~[['kind' s+'voicemail-audio'] ['from' (numb:w offset)] ['count' (numb:w size.c)] ['data' s+chunk]]))]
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
  |=  [rid=@t r=thread:v completed=?]
  ^-  (list card:agent:gall)
  ?:  ?|(ended.r ?=(^ claim.r))  ~
  %+  murn  ~(tap by people.r)
  |=  [who=@p p=person:v]
  ?.  (eligible:v r who)  ~
  `[%pass /notice/[rid]/[(scot %ud token.r)]/[(scot %p who)] %agent [our.bowl %chat] %poke %chat-dm-action !>((turn-notification:v r our.bowl who now.bowl completed))]
++  poke
  |=  j=json
  ^-  (quip card:agent:gall state:v)
  =/  action=@t  (text:w j 'action')
  =/  rid=@t  (text:w j 'room')
  ?>  ?&((gth (met 3 rid) 0) (lte (met 3 rid) 64) (levy (trip rid) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-')))))
  ?:  ?|(=(action 'create') =(action 'seed'))
    ?:  (~(has by threads.s) rid)
      ?>  =(owner:(~(got by threads.s) rid) src.bowl)
      [~ s]
    ?>  (lth ~(wyt by threads.s) 512)
    =/  title=@t  (text:w j 'title')
    ?>  (levy (trip title) |=(c=@tD (gte c 32)))
    =/  r=thread:v  (fresh:v title src.bowl (identity j) (number:w j 'hops') (number:w j 'writing') (number:w j 'drawing') (number:w j 'guessing') now.bowl)
    =?  r  =(action 'seed')
      ?>  ?|((admin:v src.bowl) =(our.bowl src.bowl))
      =/  prompt=@t  (text:w j 'prompt')
      ?>  ?&((gth (met 3 prompt) 0) (lte (met 3 prompt) 1.200) (levy (trip prompt) |=(ch=@tD (gte ch 32))))
      =/  creator=person:v  (identity j)
      r(entries ~[[src.bowl name.creator avatar.creator %text prompt ~ 1.000 700]], used (silt ~[src.bowl]), token 1)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(publish rid) s]
  =/  r=thread:v  (~(got by threads.s) rid)
  ?:  =(action 'delete')
    ?>  (admin:v src.bowl)
    =.  s  s(threads (~(del by threads.s) rid), clips (~(gas by *(map [room=@t key=@t] clip:v)) (skip ~(tap by clips.s) |=([k=[room=@t key=@t] c=clip:v] =(room.k rid)))))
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
    =?  clips.s  ?=(^ claim.r)
      (~(del by clips.s) [rid nonce.u.claim.r])
    =.  r  r(ended %.y, claim ~, token +(token.r))
    =.  s  s(threads (~(put by threads.s) rid r))
    [(publish rid) s]
  ?:  =(action 'remove')
    ?>  ?|(=(owner.r src.bowl) (admin:v src.bowl))
    =/  who=@p  (slav %p (text:w j 'player'))
    ?>  ?&(!=(who owner.r) !(admin:v who))
    =/  releases=?  ?~(claim.r %.n =(who who.u.claim.r))
    =?  clips.s  releases
      =/  c=reservation:v  (need claim.r)
      (~(del by clips.s) [rid nonce.c])
    =.  r  r(people (~(del by people.r) who), removed (~(put in removed.r) who))
    =.  r  ?:(?~(claim.r %.n =(who who.u.claim.r)) (release:v r) r)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(welp (publish rid) ?:(releases (available rid r %.n) ~)) s]
  =/  nonce=@t  (text:w j 'nonce')
  ?:  =(action 'claim')
    =.  r  ?:(?~(claim.r %.n (lte (expiry:v u.claim.r) now.bowl)) (release:v r) r)
    =.  r  (reserve:v r src.bowl nonce now.bowl)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(welp (publish rid) (alarm-reset rid r)) s]
  ?>  (owns:v r src.bowl nonce now.bowl)
  ?:  =(action 'loaded')
    =.  r  (loaded:v r src.bowl nonce (number:w j 'upto') (number:w j 'hash') now.bowl)
    [(alarm-reset rid r) s(threads (~(put by threads.s) rid r))]
  ?:  =(action 'ready')
    =.  r  (ready:v r src.bowl nonce now.bowl)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(welp (publish rid) (alarm-reset rid r)) s]
  ?:  =(action 'release')
    =.  clips.s  (~(del by clips.s) [rid nonce])
    =.  r  (release:v r)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(welp (publish rid) (available rid r %.n)) s]
  =/  c=reservation:v  (need claim.r)
  ?>  !=(deadline.c ~2000.1.1)
  ?:  =(action 'clear-audio')
    [~ s(clips (~(del by clips.s) [rid nonce]))]
  ?:  =(action 'audio')
    ?>  =((task:v r) 'describe')
    =/  mime=@t  (text:w j 'mime')
    ?>  (lien `(list @t)`~['speech' 'audio/webm' 'audio/webm;codecs=opus' 'audio/ogg' 'audio/ogg;codecs=opus' 'audio/mp4'] |=(v=@t =(v mime)))
    =/  chunk=@t  (text:w j 'data')
    =/  offset=@ud  (number:w j 'offset')
    =/  size=@ud  (number:w j 'size')
    =/  voice=@t  (text:w j 'voice')
    =/  lang=@t  (text:w j 'lang')
    =/  text=@t  (text:w j 'text')
    ?>  ?&((lte (met 3 chunk) 32.000) (lte size 2.000.000) (lte (met 3 voice) 150) (lte (met 3 lang) 40) (lte (met 3 text) 1.200))
    ?>  (levy (trip chunk) |=(ch=@tD ?|(?&((gte ch 'A') (lte ch 'Z')) ?&((gte ch 'a') (lte ch 'z')) ?&((gte ch '0') (lte ch '9')) =(ch '+') =(ch '/') =(ch '='))))
    ?>  ?:(=(mime 'speech') ?&(=(size 0) (gth (met 3 text) 0)) (gth size 0))
    =/  upload=@t  (text:w j 'upload')
    ?>  ?&((gth (met 3 upload) 0) (lte (met 3 upload) 100))
    =/  cached=(unit clip:v)  (~(get by clips.s) [rid nonce])
    =/  prior=clip:v
      ?:  ?&(?=(^ cached) =(upload upload.u.cached))  u.cached
      ?>  =(offset 0)
      [upload mime '' size voice lang text]
    ?>  ?&(=(size size.prior) =(mime mime.prior) (lte offset (met 3 data.prior)))
    =/  next=@t
      ?:  (lth offset (met 3 data.prior))
        ?>  =(chunk (cut 3 [offset (met 3 chunk)] data.prior))
        data.prior
      (cat 3 data.prior chunk)
    ?>  (lte (met 3 next) size)
    [~ s(clips (~(put by clips.s) [rid nonce] prior(data next)))]
  ?:  =(action 'done')
    =/  clip=(unit clip:v)  (~(get by clips.s) [rid nonce])
    ?>  ?~(clip %.y =(size.u.clip (met 3 data.u.clip)))
    =/  index=@t  (cat 3 'entry-' (scot %ud (lent entries.r)))
    =.  r  (finish-spoken:v r src.bowl nonce now.bowl ?=(^ clip))
    =?  clips.s  ?=(^ clip)
      (~(put by (~(del by clips.s) [rid nonce])) [rid index] u.clip)
    =.  s  s(threads (~(put by threads.s) rid r))
    [(welp (publish rid) (available rid r %.y)) s]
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
      ?>  (lte (add before (lent batch)) 40.000)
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
