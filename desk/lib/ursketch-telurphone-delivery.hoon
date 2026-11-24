::  Private, versioned drawing assets for background delivery and handoff receipts.
/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire
|%
+$  source  [album=@p step=@ud value=entry:t]
+$  receipt  [room=@t album=@p step=@ud hash=@ud viewer=@p]
++  asset-key
  |=  [album=@p step=@ud]
  ^-  @t
  (cat 3 (scot %p album) (cat 3 '/' (scot %ud step)))
++  find
  |=  [r=room:t album=@p step=@ud]
  ^-  (unit source)
  ?:  ?&((playing-draw:t r) =(step round.r))
    =/  author=(unit @p)  (find-artist r album)
    ?~  author  ~
    =/  d=draft:t  (~(gut by drafts.r) u.author empty-draft:t)
    =/  p=person:t  (~(got by people.r) u.author)
    `[album step [u.author name.p avatar.p %drawing '' lines.d width.d height.d]]
  =/  chain=(list entry:t)  (~(gut by albums.r) album ~)
  ?.  (lth step (lent chain))  ~
  `[album step (snag step chain)]
++  find-artist
  |=  [r=room:t album=@p]
  ^-  (unit @p)
  =/  seats=(list @p)  players.r
  |-
  ?~  seats  ~
  ?:  =((assigned:t r i.seats) album)  `i.seats
  $(seats t.seats)
++  preview
  |=  [r=room:t viewer=@p]
  ^-  (unit source)
  ?.  ?&((playing-draw:t r) (lth +(round.r) (lent players.r)))  ~
  =/  next=room:t  r(round +(round.r))
  (find r (assigned:t next viewer) round.r)
++  allowed
  |=  [r=room:t viewer=@p album=@p step=@ud]
  ^-  ?
  ?.  (lien players.r |=(who=@p =(who viewer)))  %.n
  ?:  ?=(%exhibit phase.r)  %.y
  ?:  ?&(?=(%playing phase.r) =(+(round.r) (lent players.r)) =(album (head players.r)))  %.y
  ?:  ?&(?=(%playing phase.r) (gth round.r 0) =(step (dec round.r)) =(album (assigned:t r viewer)))  %.y
  =/  next=(unit source)  (preview r viewer)
  ?~  next  %.n
  ?&(=(album album.u.next) =(step step.u.next))
++  sealed
  |=  [r=room:t item=source]
  ^-  ?
  ?.  ?&((playing-draw:t r) =(step.item round.r))  %.y
  done:(~(gut by drafts.r) author.value.item empty-draft:t)
++  fingerprint
  |=  item=source
  ^-  @ud
  (mug [lines.value.item width.value.item height.value.item])
++  descriptor
  |=  [r=room:t item=source]
  ^-  json
  (obj:w ~[['key' s+(asset-key album.item step.item)] ['album' s+(scot %p album.item)] ['step' (numb:w step.item)] ['count' (numb:w (lent lines.value.item))] ['hash' (numb:w (fingerprint item))] ['width' (numb:w width.value.item)] ['height' (numb:w height.value.item)] ['sealed' b+(sealed r item)]])
++  info
  |=  [r=room:t item=source]
  ^-  json
  =/  e=entry:t  value.item
  (obj:w ~[['ship' s+(scot %p author.e)] ['name' s+name.e] ['avatar' (avatar-json:t avatar.e)] ['kind' s+kind.e] ['text' s+text.e] ['width' (numb:w width.e)] ['height' (numb:w height.e)] ['lines' a+~] ['asset' ?:(?=(%drawing kind.e) (descriptor r item) ~)]])
++  chain-sources
  |=  [r=room:t album=@p]
  ^-  (list source)
  =/  chain=(list entry:t)  (~(gut by albums.r) album ~)
  ?~  chain  ~
  =/  chain=(list entry:t)  chain
  (turn (gulf 0 (dec (lent chain))) |=(step=@ud [album step (snag step chain)]))
++  exhibition
  |=  r=room:t
  ^-  (list source)
  =/  chain=(list source)  (chain-sources r (snag album.r players.r))
  (scag shown.r ?:(reverse.r (flop chain) chain))
++  upcoming
  |=  r=room:t
  ^-  (unit source)
  ?.  ?&(?=(%exhibit phase.r) running.r (lth shown.r (lent players.r)))  ~
  =/  chain=(list source)  (chain-sources r (snag album.r players.r))
  =/  item=source  (snag shown.r ?:(reverse.r (flop chain) chain))
  ?.  ?=(%drawing kind.value.item)  ~
  `item
++  prompt
  |=  [r=room:t who=@p]
  ^-  (unit source)
  ?.  ?&(?=(%playing phase.r) (gth round.r 0))  ~
  (find r (assigned:t r who) (dec round.r))
++  warm
  |=  r=room:t
  ^-  (list source)
  =/  albums=(list @p)
    ?:  ?=(%exhibit phase.r)  (scag 2 (slag album.r players.r))
    ?.  ?&(?=(%playing phase.r) =(+(round.r) (lent players.r)))  ~
    ~[(head players.r)]
  =/  items=(list source)  (zing (turn albums |=(album=@p (chain-sources r album))))
  =/  live=(unit source)
    ?.  ?&((playing-draw:t r) =(+(round.r) (lent players.r)))  ~
    (find r (head players.r) round.r)
  (skim ?~(live items (snoc items u.live)) |=(item=source ?=(%drawing kind.value.item)))
++  stream-view
  |=  [r=room:t who=@p now=@da full=?]
  ^-  json
  =/  base=json  (view-small:t r who now full)
  ?>  ?=(%o -.base)
  =/  prior=(unit source)  (prompt r who)
  =/  next=(unit source)  (preview r who)
  =/  seen=(list source)  ?:(?=(%exhibit phase.r) (exhibition r) ~)
  =/  last=(unit source)
    ?~  seen  ~
    =/  seen=(list source)  seen
    `(snag (dec (lent seen)) seen)
  =/  d=draft:t  (~(gut by drafts.r) who empty-draft:t)
  =/  fields=(list [@t json])
    :~  ['protocol' n+'2']
        ['lineCount' (numb:w (lent lines.d))]
        ['lineHash' (numb:w (mug lines.d))]
        ['prompt' ?~(prior ~ (info r u.prior))]
        ['preload' ?~(next ~ (descriptor r u.next))]
        ['warm' a+(turn (warm r) |=(item=source (descriptor r item)))]
        ['entry' ?~(last ~ (info r u.last))]
    ==
  =.  fields  (snoc fields ['entries' a+(turn seen |=(item=source (info r item)))])
  [%o (~(gas by p.base) fields)]
--
