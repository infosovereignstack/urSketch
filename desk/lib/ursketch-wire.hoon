/+  *ursketch-types
|%
::  Lossless compact vector commands. Kinds are stable wire-protocol indices.
::
::  Version-2 room streams carry draw batches as typed nouns (%ursketch-draw)
::  instead of JSON nouns. Commands of one action share a key, so each group
::  carries its key once and each command only the text after the first colon.
+$  stroke
  $:  code=@ud
      rgb=@ud
      width=@ud
      x1=@ud
      y1=@ud
      x2=@ud
      y2=@ud
      opacity=@ud
      filled=?
      seed=@ud
  ==
+$  piece  [rest=(unit @t) =stroke]
+$  group  [key=@t pieces=(list piece)]
+$  draw
  $:  %draw
      actor=@p
      artists=(list @p)
      mosaic=(list @ud)
      host-now=@ud
      token=@ud
      from=@ud
      count=@ud
      seconds=@ud
      remaining=@ud
      groups=(list group)
  ==
++  kinds
  ^-  (list draw-kind)
  ~[%stroke %brush %eraser %spray %rectangle %ellipse %fill %clear]
++  kind-code
  |=  kind=draw-kind
  ^-  @ud
  ?-  kind
    %stroke     0
    %brush      1
    %eraser     2
    %spray      3
    %rectangle  4
    %ellipse    5
    %fill       6
    %clear      7
  ==
::  '#rrggbb' (validated lowercase hex) to a 24-bit number.
++  rgb-of
  |=  color=@t
  ^-  @ud
  =/  i=@ud  1
  =/  acc=@ud  0
  |-  ^-  @ud
  ?:  (gth i 6)  acc
  =/  c=@  (cut 3 [i 1] color)
  $(i +(i), acc (add (mul acc 16) ?:((lte c '9') (sub c '0') (add 10 (sub c 'a')))))
++  color-of
  |=  rgb=@ud
  ^-  @t
  =/  digits=(list @)
    %+  turn  (gulf 0 5)
    |=  i=@ud
    (cut 3 [(end [2 1] (rsh [2 (sub 5 i)] rgb)) 1] '0123456789abcdef')
  (cat 3 '#' (rep 3 digits))
++  to-stroke
  |=  l=line
  ^-  stroke
  [(kind-code kind.l) (rgb-of color.l) width.l x1.l y1.l x2.l y2.l opacity.l filled.l seed.l]
++  stroke-json
  |=  [s=stroke id=@t]
  ^-  json
  :-  %a
  :~  (numb code.s)
      (numb rgb.s)
      (numb width.s)
      (numb x1.s)
      (numb y1.s)
      (numb x2.s)
      (numb y2.s)
      (numb opacity.s)
      b+filled.s
      (numb seed.s)
      s+id
  ==
++  pack
  |=  l=line
  ^-  json
  (stroke-json (to-stroke l) id.l)
++  expand
  |=  j=json
  ^-  json
  ?>  ?=(%a -.j)
  ?>  =(11 (lent p.j))
  =/  code=@ud  (ni:dejs:format (snag 0 p.j))
  ?>  (lth code 8)
  =/  rgb=@ud  (ni:dejs:format (snag 1 p.j))
  ?>  (lte rgb 0xff.ffff)
  %-  obj
  :~  ['kind' s+(snag code kinds)]
      ['color' s+(color-of rgb)]
      ['width' (snag 2 p.j)]
      ['x1' (snag 3 p.j)]
      ['y1' (snag 4 p.j)]
      ['x2' (snag 5 p.j)]
      ['y2' (snag 6 p.j)]
      ['opacity' (snag 7 p.j)]
      ['filled' (snag 8 p.j)]
      ['seed' (snag 9 p.j)]
      ['id' (snag 10 p.j)]
  ==
::  The ID before its first colon (same rule as +action-key in ursketch-game).
++  id-key
  |=  id=@t
  ^-  @t
  =/  size=@ud  (met 3 id)
  =/  i=@ud  0
  |-  ^-  @t
  ?:  =(i size)  id
  ?:  =(':' (cut 3 [i 1] id))  (end [3 i] id)
  $(i +(i))
++  split-id
  |=  id=@t
  ^-  [key=@t rest=(unit @t)]
  =/  key=@t  (id-key id)
  ?:  =((met 3 key) (met 3 id))  [key ~]
  [key `(rsh [3 +((met 3 key))] id)]
++  unsplit
  |=  [key=@t rest=(unit @t)]
  ^-  @t
  ?~  rest  key
  (rap 3 ~[key ':' u.rest])
++  pack-groups
  |=  batch=(list line)
  ^-  (list group)
  =|  out=(list group)
  |-  ^-  (list group)
  ?~  batch
    (flop (turn out |=(g=group g(pieces (flop pieces.g)))))
  =/  [key=@t rest=(unit @t)]  (split-id id.i.batch)
  =/  =piece  [rest (to-stroke i.batch)]
  ?:  ?&(?=(^ out) =(key key.i.out))
    $(batch t.batch, out [i.out(pieces [piece pieces.i.out]) t.out])
  $(batch t.batch, out [[key ~[piece]] out])
++  draw-lines
  |=  groups=(list group)
  ^-  (list json)
  %-  zing
  %+  turn  groups
  |=  g=group
  %+  turn  pieces.g
  |=  p=piece
  (stroke-json stroke.p (unsplit key.g rest.p))
::  The exact JSON the version-1 stream sends for the same batch.
++  draw-json
  |=  d=draw
  ^-  json
  %-  obj
  :~  ['kind' s+'draw']
      ['actor' s+(scot %p actor.d)]
      ['freeDrawArtists' a+(turn artists.d |=(who=@p s+(scot %p who)))]
      ['mosaic' a+(turn mosaic.d numb)]
      ['hostNow' (numb host-now.d)]
      ['encoding' (numb 1)]
      ['token' (numb token.d)]
      ['from' (numb from.d)]
      ['count' (numb count.d)]
      ['seconds' (numb seconds.d)]
      ['remainingMs' (numb remaining.d)]
      ['lines' a+(draw-lines groups.d)]
  ==
::  Proxies cache a complete snapshot while forwarding only incoming patches.
::
::    The cache keeps lines newest-first under '_rev' with their count in
::    '_n', so each patch prepends its batch instead of copying the canvas.
::    +materialize restores the ordinary snapshot before it is given out.
++  cache-lines
  |=  cached=json
  ^-  [n=@ud rev=(list json)]
  ?>  ?=(%o -.cached)
  =/  rev=(unit json)  (~(get by p.cached) '_rev')
  ?^  rev
    ?>  ?=(%a -.u.rev)
    [(number cached '_n') p.u.rev]
  =/  lines=(list json)  (array cached 'lines')
  [(lent lines) (flop lines)]
++  with-lines
  |=  [fields=(map @t json) n=@ud rev=(list json)]
  ^-  (map @t json)
  %-  ~(gas by fields)
  :~  ['_rev' a+rev]
      ['_n' (numb n)]
      ['lines' a+~]
  ==
++  materialize
  |=  j=json
  ^-  json
  ?.  ?=(%o -.j)  j
  =/  rev=(unit json)  (~(get by p.j) '_rev')
  ?~  rev  j
  ?>  ?=(%a -.u.rev)
  [%o (~(put by (~(del by (~(del by p.j) '_rev')) '_n')) 'lines' a+(flop p.u.rev))]
++  merge
  |=  [cached=(unit json) update=json]
  ^-  (unit json)
  =/  kind=@t  (text update 'kind')
  ?:  ?|(=(kind 'room') =(kind 'removed'))  `update
  ?~  cached  ~
  =/  old=json  u.cached
  ?.  =((text old 'kind') 'room')  ~
  =/  prior=[n=@ud rev=(list json)]  (cache-lines old)
  =/  same=?  =((number old 'token') (number update 'token'))
  ?:  =(kind 'draw')
    ?.  same  ~
    =/  start=@ud  (number update 'from')
    =/  finish=@ud  (number update 'count')
    ?:  (lte finish n.prior)  cached
    ?.  =(start n.prior)  ~
    =/  added=(list json)  (array update 'lines')
    ?.  =(finish (add start (lent added)))  ~
    ?>  ?=(%o -.old)
    =/  fields=(map @t json)  (with-lines p.old finish (weld (flop added) rev.prior))
    =.  fields  (~(put by fields) 'count' (numb finish))
    =.  fields  (~(put by fields) 'seconds' (numb (number update 'seconds')))
    =.  fields  (~(put by fields) 'remainingMs' (numb (optional-number update 'remainingMs' (mul 1.000 (number update 'seconds')))))
    =.  fields
      %-  ~(gas by fields)
      %+  murn  `(list @t)`~['mosaic' 'hostNow']
      |=  key=@t
      ?>  ?=(%o -.update)
      =/  value=(unit json)  (~(get by p.update) key)
      ?~  value  ~
      `[key u.value]
    `[%o fields]
  ?.  =(kind 'state')  ~
  =/  count=@ud  (number update 'count')
  ?.  ?|(=(count 0) ?&(same =(count n.prior)))  ~
  ?>  ?=(%o -.update)
  =/  fields=(map @t json)  (~(put by p.update) 'kind' s+'room')
  =.  fields  ?:(=(count 0) (with-lines fields 0 ~) (with-lines fields n.prior rev.prior))
  ?.  (~(has by p.update) 'messageFrom')  `[%o fields]
  =/  messages=(unit json)  (merge-messages old update)
  ?~  messages  ~
  =.  fields  (~(put by fields) 'messages' u.messages)
  `[%o (~(del by (~(del by fields) 'messageFrom')) 'messageComplete')]
::  Version-2 state updates carry only recent log entries: every visible
::  entry with an ID above 'messageFrom', or the whole log when
::  'messageComplete' is set. Version 1 always carries the whole log.
++  merge-messages
  |=  [old=json update=json]
  ^-  (unit json)
  ?>  ?=(%o -.update)
  =/  fresh=json  (~(gut by p.update) 'messages' a+~)
  =/  from=(unit json)  (~(get by p.update) 'messageFrom')
  ?~  from  `fresh
  ?:  =([~ b+%.y] (~(get by p.update) 'messageComplete'))  `fresh
  ?>  ?=(%a -.fresh)
  =/  floor=@ud  (ni:dejs:format u.from)
  ?>  ?=(%o -.old)
  =/  prior=json  (~(gut by p.old) 'messages' a+~)
  ?>  ?=(%a -.prior)
  ::  Without the entry at or above the floor, older entries may be missing.
  ?~  p.prior  ~
  ?:  (lth (number (rear p.prior) 'id') floor)  ~
  =/  kept=(list json)  (skim `(list json)`p.prior |=(m=json (lte (number m 'id') floor)))
  =/  all=(list json)  (weld kept p.fresh)
  =/  size=@ud  (lent all)
  `a+(slag (sub size (min size 160)) all)
::  Version-2 lobbies send one full list, then single-room patches.
++  merge-lobby
  |=  [cached=(unit json) update=json]
  ^-  (unit json)
  =/  kind=@t  (text update 'kind')
  ?:  =(kind 'lobby')  `update
  ?.  =(kind 'lobby-room')  cached
  ?~  cached  ~
  ?>  ?=(%o -.update)
  =/  rid=@t
    =/  room=(unit json)  (~(get by p.update) 'room')
    ?~  room  (text update 'id')
    (text u.room 'id')
  =/  others=(list json)
    (skip (array u.cached 'rooms') |=(row=json =(rid (text row 'id'))))
  =/  room=(unit json)  (~(get by p.update) 'room')
  `(obj ~[['kind' s+'lobby'] ['rooms' a+?~(room others [u.room others])]])
++  obj
  |=  pairs=(list [@t json])
  ^-  json
  [%o (~(gas by *(map @t json)) pairs)]
++  numb
  |=  n=@ud
  ^-  json
  (numb:enjs:format n)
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
::  Validate bounded replay commands before accepting an artist update.
++  decode
  |=  j=json
  ^-  line
  ?:  ?=(%a -.j)  (decode-array p.j)
  ?>  ?=(%o -.j)
  =/  color=@t  (text j 'color')
  ?>  =(7 (lent (trip color)))
  ?>  =('#' (snag 0 (trip color)))
  ?>  (levy (slag 1 (trip color)) |=(c=@tD ?|(?&((gte c '0') (lte c '9')) ?&((gte c 'a') (lte c 'f')))))
  =/  width=@ud  (number j 'width')
  ?>  ?&((gte width 1) (lte width 40))
  =/  x1=@ud  (number j 'x1')
  =/  y1=@ud  (number j 'y1')
  =/  x2=@ud  (number j 'x2')
  =/  y2=@ud  (number j 'y2')
  ?>  ?&((lte x1 1.000) (lte x2 1.000) (lte y1 700) (lte y2 700))
  =/  kind=@tas  (slav %tas (optional-text j 'kind' 'stroke'))
  ?>  ?=(?(%stroke %brush %eraser %spray %rectangle %ellipse %fill %clear) kind)
  =/  opacity=@ud  (optional-number j 'opacity' 100)
  ?>  ?&((gth opacity 0) (lte opacity 100))
  =/  filled=?  (bo:dejs:format (~(gut by p.j) 'filled' b+%.n))
  =/  seed=@ud  (optional-number j 'seed' 0)
  ?>  (lte seed 0xffff.ffff)
  =/  ident=@t  (optional-text j 'id' '')
  ?>  (lte (met 3 ident) 128)
  [color width x1 y1 x2 y2 kind opacity filled seed ident]
::  The compact array form, checked with the same bounds as +decode's
::  object form, without first expanding it into a JSON object.
++  decode-array
  |=  a=(list json)
  ^-  line
  ?>  =(11 (lent a))
  =/  code=@ud  (ni:dejs:format (snag 0 a))
  ?>  (lth code 8)
  =/  rgb=@ud  (ni:dejs:format (snag 1 a))
  ?>  (lte rgb 0xff.ffff)
  =/  width=@ud  (ni:dejs:format (snag 2 a))
  ?>  ?&((gte width 1) (lte width 40))
  =/  x1=@ud  (ni:dejs:format (snag 3 a))
  =/  y1=@ud  (ni:dejs:format (snag 4 a))
  =/  x2=@ud  (ni:dejs:format (snag 5 a))
  =/  y2=@ud  (ni:dejs:format (snag 6 a))
  ?>  ?&((lte x1 1.000) (lte x2 1.000) (lte y1 700) (lte y2 700))
  =/  opacity=@ud  (ni:dejs:format (snag 7 a))
  ?>  ?&((gth opacity 0) (lte opacity 100))
  =/  filled=?  (bo:dejs:format (snag 8 a))
  =/  seed=@ud  (ni:dejs:format (snag 9 a))
  ?>  (lte seed 0xffff.ffff)
  =/  ident=@t  (so:dejs:format (snag 10 a))
  ?>  (lte (met 3 ident) 128)
  [(color-of rgb) width x1 y1 x2 y2 (snag code kinds) opacity filled seed ident]
++  optional-text
  |=  [j=json key=@t fallback=@t]
  ^-  @t
  ?>  ?=(%o -.j)
  (so:dejs:format (~(gut by p.j) key s+fallback))
++  optional-number
  |=  [j=json key=@t fallback=@ud]
  ^-  @ud
  ?>  ?=(%o -.j)
  (ni:dejs:format (~(gut by p.j) key (numb fallback)))
--
