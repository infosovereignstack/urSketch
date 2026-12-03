::  Normal telurphone: private simultaneous turns and shuffled album handoffs.
/+  *ursketch-types, w=ursketch-wire, fp=ursketch-telurphone-prompts
|%
+$  person  [name=@t avatar=avatar present=?]
+$  draft  [text=@t lines=(list line) redo=(list (list line)) done=? width=@ud height=@ud]
+$  entry  [author=@p name=@t avatar=avatar kind=?(%text %drawing) text=@t lines=(list line) width=@ud height=@ud]
+$  room  [title=@t owner=@p players=(list @p) people=(map @p person) phase=?(%lobby %playing %exhibit) round=@ud token=@ud deadline=@da capacity=@ud writing=@ud drawing=@ud describing=@ud offsets=(list @ud) albums=(map @p (list entry)) drafts=(map @p draft) album=@ud shown=@ud automatic=? voice=? reverse=? running=?]
+$  old-state  [%0 rooms=(map @t room) leases=(map [@t @p] @da) last=(unit [host=@p room=@t]) joins=(map @t [host=@p room=@t])]
+$  prior-state  [%1 rooms=(map @t room) leases=(map [@t @p] @da) last=(unit [host=@p room=@t]) joins=(map @t [host=@p room=@t]) delivered=(set [room=@t album=@p step=@ud hash=@ud viewer=@p]) closing=(set [room=@t token=@ud]) proxies=(map path json)]
+$  state-2  [%2 rooms=(map @t room) leases=(map [@t @p] @da) last=(unit [host=@p room=@t]) joins=(map @t [host=@p room=@t]) delivered=(set [room=@t album=@p step=@ud hash=@ud viewer=@p]) closing=(set [room=@t token=@ud]) proxies=(map path json) directory=(map @p [until=@da rooms=(list json)])]
+$  state-3  [%3 rooms=(map @t room) leases=(map [@t @p] @da) last=(unit [host=@p room=@t]) joins=(map @t [host=@p room=@t]) delivered=(set [room=@t album=@p step=@ud hash=@ud viewer=@p]) closing=(set [room=@t token=@ud]) proxies=(map path json) directory=(map @p [until=@da rooms=(list json)])]
+$  state  [%4 rooms=(map @t room) leases=(map [@t @p] @da) last=(unit [host=@p room=@t]) joins=(map @t [host=@p room=@t]) delivered=(set [room=@t album=@p step=@ud hash=@ud viewer=@p]) closing=(set [room=@t token=@ud]) proxies=(map path json) directory=(map @p [until=@da rooms=(list json)]) text-clients=(set [room=@t who=@p])]
++  empty-draft  ^-  draft  ['' ~ ~ %.n 1.000 700]
++  fresh
  |=  [title=@t owner=@p who=person]
  ^-  room
  [title owner ~[owner] (~(put by *(map @p person)) owner who) %lobby 0 0 ~2000.1.1 14 60 150 60 ~ ~ ~ 0 0 %.y %.n %.n %.n]
++  playing-draw
  |=  r=room
  ^-  ?
  ?&(?=(%playing phase.r) =(1 (mod round.r 2)))
++  duration
  |=  r=room
  ^-  @ud
  ?:  =(round.r 0)  writing.r
  ?:  (playing-draw r)  drawing.r
  describing.r
++  present
  |=  r=room
  ^-  (list @p)
  (skim players.r |=(who=@p present:(~(got by people.r) who)))
++  assigned
  |=  [r=room who=@p]
  ^-  @p
  =/  index=@ud
    =/  rest=(list @p)  players.r
    =/  n=@ud  0
    |-  ^-  @ud
    ?>  ?=(^ rest)
    ?:  =(i.rest who)  n
    $(rest t.rest, n +(n))
  =/  offset=@ud  (snag round.r offsets.r)
  (snag (mod (sub (add index (lent players.r)) offset) (lent players.r)) players.r)
++  previous
  |=  [r=room who=@p]
  ^-  (unit entry)
  =/  chain=(list entry)  (~(gut by albums.r) (assigned r who) ~)
  ?~  chain  ~
  =/  chain=(list entry)  chain
  `(snag (dec (lent chain)) chain)
++  last-entry
  |=  chain=(list entry)
  ^-  (unit entry)
  ?~  chain  ~
  =/  chain=(list entry)  chain
  `(snag (dec (lent chain)) chain)
++  start
  |=  [r=room now=@da entropy=@]
  ^-  room
  ?>  ?=(%lobby phase.r)
  =/  r=room  r
  =/  seats=(list @p)  (present r)
  ?>  (gte (lent seats) 2)
  =/  offsets=(list @ud)
    (sort (gulf 1 (dec (lent seats))) |=([a=@ud b=@ud] ?:(=((mug [entropy a]) (mug [entropy b])) (lth a b) (lth (mug [entropy a]) (mug [entropy b])))))
  ::  Keep the first handoff fresh across games when at least two alternatives exist.
  =.  offsets
    ?:  ?&((gth (lent offsets) 1) (gth (lent offsets.r) 1) =((head offsets) (snag 1 offsets.r)))
      (welp (slag 1 offsets) (scag 1 offsets))
    offsets
  =.  r  r(players seats, phase %playing, round 0, token +(token.r), offsets [0 offsets], albums ~, drafts ~, album 0, shown 0, running %.n)
  r(deadline (add now (mul writing.r ~s1)))
++  ready
  |=  r=room
  ^-  @ud
  (lent (skim players.r |=(who=@p done:(~(gut by drafts.r) who empty-draft))))
++  advance
  |=  [r=room now=@da]
  ^-  room
  ?>  ?=(%playing phase.r)
  =/  r=room  r
  =/  albums=(map @p (list entry))  albums.r
  =/  people=(list @p)  players.r
  |-
  ?~  people
    =.  r  r(albums albums, drafts ~, token +(token.r))
    ?:  (gte +(round.r) (lent players.r))
      r(phase %exhibit, deadline ~2000.1.1, album 0, shown 0, running %.n)
    =.  r  r(round +(round.r))
    r(deadline (add now (mul (duration r) ~s1)))
  =/  who=@p  i.people
  =/  d=draft  (~(gut by drafts.r) who empty-draft)
  =/  p=person  (~(got by people.r) who)
  =/  text=@t
    ?:  (playing-draw r)  text.d
    ?:  !(levy (trip text.d) |=(c=@tD =(c ' ')))  text.d
    (pick:fp (mug [now token.r who]))
  =/  e=entry  [who name.p avatar.p ?:(=(1 (mod round.r 2)) %drawing %text) text lines.d width.d height.d]
  =/  owner=@p  (assigned r who)
  =.  albums  (~(put by albums) owner (snoc (~(gut by albums) owner ~) e))
  $(people t.people)
++  depart
  |=  [r=room who=@p]
  ^-  room
  =/  p=(unit person)  (~(get by people.r) who)
  ?~  p  r
  =.  r  r(people (~(put by people.r) who u.p(present %.n)))
  =.  r  ?:(!=(phase.r %lobby) r r(players (skip players.r |=(peer=@p =(peer who)))))
  =/  active=(list @p)  (present r)
  ?:  ?|(!=(owner.r who) ?=(~ active))  r
  r(owner i.active)
++  exhibition
  |=  r=room
  ^-  (list entry)
  =/  chain=(list entry)  (~(gut by albums.r) (snag album.r players.r) ~)
  (scag shown.r ?:(reverse.r (flop chain) chain))
++  reveal-step
  |=  [r=room now=@da]
  ^-  room
  ?>  ?&(?=(%exhibit phase.r) running.r)
  =.  r  r(shown (min (lent players.r) +(shown.r)), token +(token.r))
  r(deadline ?:(?&(automatic.r (lth shown.r (lent players.r))) (add now ~s6) ~2000.1.1))
++  json-person
  |=  [r=room who=@p]
  ^-  json
  =/  p=person  (~(got by people.r) who)
  (obj:w ~[['ship' s+(scot %p who)] ['name' s+name.p] ['avatar' (avatar-json avatar.p)] ['present' b+present.p] ['host' b+=(who owner.r)] ['ready' b+done:(~(gut by drafts.r) who empty-draft)]])
++  avatar-json
  |=  a=avatar
  ^-  json
  (obj:w ~[['body' s+body.a] ['face' s+face.a] ['hat' s+hat.a]])
++  json-entry
  |=  e=entry
  ^-  json
  (obj:w ~[['ship' s+(scot %p author.e)] ['name' s+name.e] ['avatar' (avatar-json avatar.e)] ['kind' s+kind.e] ['text' s+text.e] ['width' (numb:w width.e)] ['height' (numb:w height.e)] ['lines' a+(turn lines.e pack:w)]])
++  clock-ms
  |=  now=@da
  ^-  @ud
  (div (mul (sub now ~1970.1.1) 1.000) ~s1)
++  view
  |=  [r=room who=@p now=@da full=?]
  (view-as r who now full %.n)
++  view-small
  |=  [r=room who=@p now=@da full=?]
  (view-as r who now full %.y)
++  view-as
  |=  [r=room who=@p now=@da full=? compact=?]
  ^-  json
  =/  d=draft  (~(gut by drafts.r) who empty-draft)
  =/  exposed=?  ?&(?=(%playing phase.r) full)
  =/  prior=(unit entry)  ?:(exposed (previous r who) ~)
  =/  owner=@p  ?:(?=(%exhibit phase.r) (snag album.r players.r) owner.r)
  =/  next-author=json
    ?.  ?&(?=(%exhibit phase.r) running.r (lth shown.r (lent players.r)))  ~
    =/  chain=(list entry)  (~(got by albums.r) (snag album.r players.r))
    (json-person r author:(snag shown.r ?:(reverse.r (flop chain) chain)))
  =/  seen=(list entry)  ?:(?=(%exhibit phase.r) (exhibition r) ~)
  =/  latest=(unit entry)  (last-entry seen)
  =/  fields=(list [@t json])
    :~  ['kind' s+?:(full 'telephone-room' 'telephone-status')]
        ['mode' s+'telurphone']
        ['title' s+title.r]
        ['host' s+(scot %p owner.r)]
        ['phase' s+phase.r]
        ['round' (numb:w +(round.r))]
        ['rounds' (numb:w (lent players.r))]
        ['token' (numb:w token.r)]
        ['deadline' (numb:w ?:(?=(%playing phase.r) (clock-ms deadline.r) 0))]
        ['hostNow' (numb:w (clock-ms now))]
        ['revision' s+(scot %ud now)]
        ['duration' (numb:w (duration r))]
        ['capacity' (numb:w capacity.r)]
        ['writeSeconds' (numb:w writing.r)]
        ['drawSeconds' (numb:w drawing.r)]
        ['describeSeconds' (numb:w describing.r)]
        ['players' a+(turn players.r |=(p=@p (json-person r p)))]
        ['readyCount' (numb:w (ready r))]
        ['done' b+done.d]
        ['task' s+?:(=(round.r 0) 'write' ?:(=(1 (mod round.r 2)) 'draw' 'describe'))]
        ['automatic' b+automatic.r]
        ['voice' b+voice.r]
        ['reverse' b+reverse.r]
        ['running' b+running.r]
        ['albumIndex' (numb:w +(album.r))]
        ['albumOwner' (json-person r owner)]
        ['nextAuthor' next-author]
        ['shown' (numb:w shown.r)]
        ['albumComplete' b+=(shown.r (lent players.r))]
        ['entry' ?:(?|(full compact) ~ ?~(latest ~ (json-entry u.latest)))]
    ==
  =.  fields
    ?:  !full  fields
    (welp fields ~[['width' (numb:w width.d)] ['height' (numb:w height.d)] ['text' s+text.d] ['lines' a+(turn lines.d pack:w)] ['prompt' ?:(?|(compact ?=(~ prior)) ~ (json-entry (need prior)))] ['entries' a+?:(?&(!compact ?=(%exhibit phase.r)) (turn (exhibition r) json-entry) ~)]])
  (obj:w fields)
--
