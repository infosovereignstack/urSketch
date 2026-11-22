/+  *ursketch-types, aw=ursketch-wire, gh=ursketch-gallery-host
|%
+$  card  card:agent:gall
+$  state-0  [%0 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json)]
+$  state-1  [%1 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  state-3  [%3 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  state-4  [%4 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) packed=(map @t @) trusted=(set [@p @t]) views=(map @t json) games=(map @t [round=@ud game=@t last=@t]) shares=(map @t [request=@ta at=@da])]
+$  state-2  [%2 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
--
=|  state-4
=*  state  -
^-  agent:gall
=<
|_  =bowl:gall
  +*  this  .
      cor  ~(. +> bowl)
  ++  on-init
    ::  Retire automatic central uploads. Preserve legacy data for recovery.
    =.  archives  (~(uni by archives) transfers)
    =.  transfers  ~
    =.  snapshots  ~
    =.  pending  ~
    =^  migrated  state  localize:cor
    =/  cards=(list card)
      ~[[%pass /bind %arvo %e %connect [~ /apps/ursketch-gallery] %ursketch-gallery]]
    [(welp cards (turn ~(tap by shares) |=([id=@t job=[request=@ta at=@da]] (share-timer:cor id at.job)))) this]
  ++  on-save  !>(state)
  ++  on-load
    |=  old=vase
    =/  latest=(unit state-4)  (mole |.(!<(state-4 old)))
    ?^  latest
      =.  state  u.latest
      ::  Delivery queue resumes only to the artist, never the central host.
      =/  cards=(list card)  (turn ~(tap by transfers) |=([id=@t entry=json] (transfer-card:cor id entry)))
      [(welp cards (turn ~(tap by shares) |=([id=@t job=[request=@ta at=@da]] (share-timer:cor id at.job)))) this]
    =/  newest=(unit state-3)  (mole |.(!<(state-3 old)))
    =.  state
      ?^  newest
        =/  v=state-3  u.newest
        [%4 archives.v mine.v images.v proxies.v pending.v transfers.v snapshots.v ~ ~ ~ ~ shares.v]
      =/  previous-2=(unit state-2)  (mole |.(!<(state-2 old)))
      ?^  previous-2
        =/  v=state-2  u.previous-2
        [%4 archives.v mine.v images.v proxies.v pending.v transfers.v snapshots.v ~ ~ ~ ~ shares.v]
      =/  current=(unit state-1)  (mole |.(!<(state-1 old)))
      ?^  current
        =/  v=state-1  u.current
        [%4 archives.v mine.v images.v proxies.v pending.v ~ ~ ~ ~ ~ ~ shares.v]
      =/  previous=state-0  !<(state-0 old)
      [%4 archives.previous mine.previous images.previous proxies.previous pending.previous ~ ~ ~ ~ ~ ~ ~]
    on-init
  ++  on-poke
    |=  [=mark =vase]
    =^  cards  state  (poke:cor mark vase)
    [cards this]
  ++  on-watch
    |=  =path
    ?:  ?=([%http-response *] path)  [~ this]
    ?:  ?=([%proxy @ *] path)
      ?>  =(src.bowl our.bowl)
      =/  target=@p  (slav %p i.t.path)
      ?>  !=(target our.bowl)
      [~[[%pass path %agent [target %ursketch-gallery] %watch t.t.path]] this]
    ?:  ?=([%mine @ ~] path)
      ?>  =(src.bowl (slav %p i.t.path))
      [~[(fact:cor path)] this]
    ?:  =(path /mine)
      ?>  =(src.bowl our.bowl)
      [~[(fact:cor path)] this]
    ?>  ?=([@ @ @ ~] path)
    ?>  ?|(=(i.path %room) =(i.path %entry) =(i.path %thumbnail))
    ?>  =(src.bowl (slav %p i.t.t.path))
    [~[(fact:cor path)] this]
  ++  on-leave
    |=  =path
    ?.  ?=([%proxy @ *] path)  [~ this]
    ?:  (lien ~(tap by sup.bowl) |=([d=duct who=ship p=(list @ta)] =(p path)))  [~ this]
    [~[[%pass path %agent [(slav %p i.t.path) %ursketch-gallery] %leave ~]] this]
  ++  on-peek  |=(path ~)
  ++  on-agent
    |=  [=wire =sign:agent:gall]
    ?:  ?=([%share @ ~] wire)
      ?.  ?=(%poke-ack -.sign)  [~ this]
      =/  job=(unit [request=@ta at=@da])  (~(get by shares) i.t.wire)
      ?~  job  [~ this]
      =.  shares  (~(del by shares) i.t.wire)
      =^  cards  state
        ?:  ?=(~ p.sign)
          (respond-json:cor request.u.job 200 (obj:cor ~[['url' s+(shared-url:cor our.bowl i.t.wire)]]))
        (respond-json:cor request.u.job 502 (obj:cor ~[['error' s+'The Lounge image host rejected the upload. Make sure your ship has joined the Lounge, then retry.']]))
      [cards this]
    ?:  ?=([%delivery @ ~] wire)
      ?.  ?=(%poke-ack -.sign)  [~ this]
      ?~  p.sign
        =.  transfers  (~(del by transfers) i.t.wire)
        [~ this]
      [~[[%pass /delivery-retry/[i.t.wire] %arvo %b %wait (add now.bowl ~m1)]] this]
    ?.  ?=([%proxy @ *] wire)  [~ this]
    ?+  -.sign  [~ this]
      %fact  [~[[%give %fact ~[wire] %json !>(!<(json q.cage.sign))]] this]
      %kick  [~[[%give %kick ~[wire] ~]] this]
      %watch-ack  ?~(p.sign [~ this] [~[[%give %kick ~[wire] ~]] this])
    ==
  ++  on-arvo
    |=  [=wire =sign-arvo]
    ?:  ?=([%share-timeout @ @ ~] wire)
      ?.  ?=([%behn %wake *] sign-arvo)  [~ this]
      =/  job=(unit [request=@ta at=@da])  (~(get by shares) i.t.wire)
      ?~  job  [~ this]
      ?.  =((add at.u.job ~m3) (slav %da i.t.t.wire))  [~ this]
      =.  shares  (~(del by shares) i.t.wire)
      =^  cards  state  (respond-json:cor request.u.job 504 (obj:cor ~[['error' s+'The Lounge image host has not confirmed this upload yet. Please retry.']]))
      [cards this]
    ?.  ?&(?=([%delivery-retry @ ~] wire) ?=([%behn %wake *] sign-arvo))  [~ this]
    =/  entry=(unit json)  (~(get by transfers) i.t.wire)
    ?~  entry  [~ this]
    [~[(transfer-card:cor i.t.wire u.entry)] this]
  ++  on-fail  |=([term tang] [~ this])
--
|_  =bowl:gall
::  Persistent drawing = metadata plus jammed, typed drawing commands.
::  Neither SVG markup nor PNG screenshots are stored for new drawings.
++  seal
  |=  entry=json
  ^-  [meta=json commands=@]
  ?>  ?=(%o -.entry)
  =/  lines=(list line)  (turn (array:aw entry 'lines') decode:aw)
  =/  meta=json  [%o (~(del by (~(del by (~(del by p.entry) 'lines')) 'snapshot')) 'thumbnail')]
  [meta (jam lines)]
++  unseal
  |=  [meta=json commands=@]
  ^-  json
  ?>  ?=(%o -.meta)
  =/  lines=(list line)  ;;((list line) (cue commands))
  [%o (~(put by p.meta) 'lines' a+(turn lines pack:aw))]
++  all-entries
  ^-  (map @t json)
  (~(uni by (~(run by packed) |=(value=@ meta:;;([meta=json commands=@] (cue value))))) archives)
++  store
  |=  entry=json
  ^-  (quip card state-4)
  ?>  ?&((is-artist entry our.bowl) (lte (met 3 (en:json:html entry)) 8.000.000))
  ?>  ?=(%o -.entry)
  =/  id=@t  (text entry 'id')
  =.  entry  [%o (~(gas by p.entry) ~[['captureVersion' n+'3'] ['localOnly' b+%.y]])]
  =/  view=(unit json)  (~(get by views) id)
  =.  entry
    ?~  view  entry
    ?>  ?=(%o -.u.view)
    [%o (~(uni by p.u.view) p.entry)]
  =/  record=[meta=json commands=@]  (seal entry)
  =.  packed  (~(put by packed) id (jam record))
  =.  archives  (~(del by archives) id)
  =.  mine  (~(put by mine) (cat 3 (scot %p our.bowl) (cat 3 '/' id)) (summary meta.record))
  [publish state]
++  localize
  ^-  (quip card state-4)
  =/  old=(list [@t json])  ~(tap by archives)
  |-  ^-  (quip card state-4)
  ?~  old  [~ state]
  =/  entry=json  +.i.old
  ?>  ?=(%o -.entry)
  ?.  ?&((is-artist entry our.bowl) (~(has by p.entry) 'lines'))  $(old t.old)
  =.  entry  [%o (~(gas by p.entry) ~[['host' s+(scot %p our.bowl)] ['roomHost' (~(gut by p.entry) 'roomHost' s+(scot %p our.bowl))] ['game' (~(gut by p.entry) 'game' (field entry 'id'))]])]
  =^  ignored  state  (store entry)
  $(old t.old)
++  valid-local-id
  |=  id=@t
  ^-  ?
  ?&((gte (met 3 id) 20) (lte (met 3 id) 80) (levy (trip id) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-')))))
++  local-only
  |=  entry=json
  ^-  ?
  ?>  ?=(%o -.entry)
  =([~ b+%.y] (~(get by p.entry) 'localOnly'))
++  obj
  |=  pairs=(list [@t json])
  ^-  json
  [%o (malt pairs)]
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
++  field
  |=  [j=json key=@t]
  ^-  json
  ?>  ?=(%o -.j)
  (need (~(get by p.j) key))
++  summary
  |=  entry=json
  ^-  json
  ?>  ?=(%o -.entry)
  [%o (~(del by (~(del by (~(del by (~(del by (~(del by p.entry) 'lines')) 'guesses')) 'players')) 'snapshot')) 'thumbnail')]
++  sorted
  |=  entries=(map @t json)
  ^-  (list json)
  (sort (turn ~(tap by entries) |=([id=@t j=json] j)) |=([a=json b=json] (gth (number a 'at') (number b 'at'))))
++  room-entries
  |=  rid=@t
  ^-  (list json)
  (skim (sorted all-entries) |=(j=json =((text j 'room') rid)))
++  is-artist
  |=  [entry=json who=@p]
  ^-  ?
  ?:  =((text entry 'artist') (scot %p who))  %.y
  ?>  ?=(%o -.entry)
  =/  artists=(unit json)  (~(get by p.entry) 'artists')
  ?~  artists  %.n
  ?>  ?=(%a -.u.artists)
  (lien p.u.artists |=(p=json =((text p 'ship') (scot %p who))))
++  allowed
  |=  [entry=json who=@p]
  ^-  ?
  ?:  ?|(=(who our.bowl) (is-artist entry who) =(who (slav %p (text entry 'roomHost'))))  %.y
  =/  players=json  (field entry 'players')
  ?>  ?=(%a -.players)
  (lien p.players |=(p=json =((text p 'ship') (scot %p who))))
++  read
  |=  p=path
  ^-  json
  ?:  ?=([%mine @ ~] p)
    (obj ~[['kind' s+'archive-list'] ['entries' a+(turn (skim (sorted mine) |=(j=json (is-artist j (slav %p i.t.p)))) summary)]])
  ?:  =(p /mine)
    (obj ~[['kind' s+'archive-list'] ['entries' a+(sorted mine)]])
  ?:  ?=([%room @ @ ~] p)
    (obj ~[['kind' s+'archive-list'] ['entries' a+(turn (scag 100 (skim (room-entries i.t.p) |=(entry=json (allowed entry (slav %p i.t.t.p))))) summary)]])
  ?>  ?=([@ @ @ ~] p)
  ?>  ?|(=(i.p %entry) =(i.p %thumbnail))
  =/  compact=(unit @)  (~(get by packed) i.t.p)
  =/  found=(unit json)
    ?~  compact  (~(get by archives) i.t.p)
    `(unseal ;;([meta=json commands=@] (cue u.compact)))
  ?~  found  (obj ~[['kind' s+'archive'] ['entry' ~]])
  =/  entry=json  u.found
  ?>  (allowed entry (slav %p i.t.t.p))
  ?:  =(i.p %thumbnail)
    ?>  ?=(%o -.entry)
    =/  preview=json
      ?:  (~(has by p.entry) 'snapshot')  (obj ~[['thumbnail' (field entry 'thumbnail')]])
      ?:  (~(has by p.entry) 'captureVersion')  (obj ~[['lines' (field entry 'lines')]])
      (obj ~[['lines' (field entry 'lines')]])
    (obj ~[['kind' s+'thumbnail'] ['entry' preview]])
  (obj ~[['kind' s+'archive'] ['entry' entry]])
++  fact
  |=  p=path
  ^-  card
  [%give %fact ~[p] %json !>((read p))]
++  publish
  ^-  (list card)
  =/  paths=(set path)  (silt (turn ~(tap by sup.bowl) |=([d=duct who=ship p=path] p)))
  (turn (skim ~(tap in paths) |=(p=path ?|(?=([%room @ @ ~] p) ?=([%mine @ ~] p) ?=([%entry @ @ ~] p) ?=([%thumbnail @ @ ~] p) =(p /mine)))) fact)
++  transfer-card
  |=  [id=@t entry=json]
  ^-  card
  [%pass /delivery/[id] %agent [(slav %p (text entry 'host')) %ursketch-gallery] %poke %noun !>([%drawing (seal entry)])]
++  shared-key
  |=  [who=@p id=@t]
  ^-  @t
  (cat 3 (scot %p who) (cat 3 '-' id))
++  shared-url
  |=  [who=@p id=@t]
  ^-  @t
  (cat 3 origin:gh (cat 3 '/apps/ursketch-gallery/png/' (shared-key who id)))
++  share-timer
  |=  [id=@t at=@da]
  ^-  card
  =/  until=@da  (add at ~m3)
  [%pass /share-timeout/[id]/[(scot %da until)] %arvo %b %wait until]
++  valid-image
  |=  [id=@t data=octs]
  ^-  ?
  ?&  (gte (met 3 id) 20)
      (lte (met 3 id) 100)
      (levy (trip id) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-'))))
      (lte p.data 4.194.304)
      (gte p.data 8)
      (lte (met 3 q.data) p.data)
      =((cut 3 [0 8] q.data) 0xa1a.0a0d.474e.5089)
  ==
++  may-share
  |=  who=@p
  ^-  ?
  ?:  =(who our.bowl)  %.y
  =/  rights=(unit [admin=? roles=(set @tas)])
    .^((unit [admin=? roles=(set @tas)]) %gx /[(scot %p our.bowl)]/groups/[(scot %da now.bowl)]/v2/groups/~sarhut/v1ptuanl/channels/heap/~sarhut/v11s4925/can-write/[(scot %p who)]/noun)
  ?=(^ rights)
++  accept-image
  |=  [id=@t data=octs]
  ^-  state-4
  ?>  ?&((valid-image id data) =(our.bowl host:gh) (may-share src.bowl))
  =/  key=@t  (shared-key src.bowl id)
  =/  previous=(unit octs)  (~(get by images) key)
  ?^  previous
    ?>  =(data u.previous)
    state
  state(images (~(put by images) key data))
++  respond-json
  |=  [id=@ta code=@ud value=json]
  ^-  (quip card state-4)
  =/  body=@t  (en:json:html value)
  (respond id code 'application/json; charset=utf-8' [(met 3 body) body] %.n)
++  poke
  |=  [=mark =vase]
  ^-  (quip card state-4)
  ?:  =(mark %noun)
    ?:  ?=([%drawing *] +.vase)
      =/  incoming=[%drawing meta=json commands=@]  !<([%drawing meta=json commands=@] vase)
      ?>  (lte (met 3 commands.incoming) 8.000.000)
      =/  entry=json  (unseal [meta.incoming commands.incoming])
      =/  origin=@p  (slav %p (text entry 'roomHost'))
      ?>  ?&(=(src.bowl origin) (is-artist entry our.bowl))
      ?>  ?|(=(origin our.bowl) (~(has in trusted) [origin (text entry 'sourceRoom')]))
      ?>  =(our.bowl (slav %p (text entry 'host')))
      (store entry)
    ?>  ?=([%share id=@t data=octs] +.vase)
    =/  incoming=[%share id=@t data=octs]  +.vase
    [~ (accept-image id.incoming data.incoming)]
  ?:  =(mark %handle-http-request)
    =/  req  !<([id=@ta req=inbound-request:eyre] vase)
    =/  url=@t  url.request.req.req
    ?:  =(url '/apps/ursketch-gallery/hosting')
      (respond-json id.req 200 (obj ~[['host' s+(scot %p host:gh)] ['origin' s+origin:gh] ['acceptsImages' b+=(our.bowl host:gh)] ['imageProtocol' n+'1'] ['archiveProtocol' n+'2']]))
    ?:  =((cut 3 [0 27] url) '/apps/ursketch-gallery/png/')
      =/  image=(unit octs)  (~(get by images) (cut 3 [27 (met 3 url)] url))
      ?~  image  (respond id.req 404 'text/plain' [(met 3 'Image not found.') 'Image not found.'] %.n)
      (respond id.req 200 'image/png' u.image %.y)
    ?.  ?&(authenticated.req.req =(method.request.req.req 'POST') ?|(=(url '/apps/ursketch-gallery/upload') =(url '/apps/ursketch-gallery/share')))
      (respond id.req 403 'text/plain' [9 'Forbidden'] %.n)
    ?>  (lien header-list.request.req.req |=([key=@t value=@t] ?&(=((crip (cass (trip key))) 'x-ursketch-gallery') =(value '1'))))
    =/  image-id=@t
      =/  headers=(list [@t @t])  header-list.request.req.req
      |-  ^-  @t
      ?~  headers  ~|('missing image ID' !!)
      ?:  =((crip (cass (trip -.i.headers))) 'x-ursketch-image')  +.i.headers
      $(headers t.headers)
    ?>  ?&((gte (met 3 image-id) 20) (lte (met 3 image-id) 100) (levy (trip image-id) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) =(c '-')))))
    =/  data=octs  (need body.request.req.req)
    ?>  ?&((lte p.data 4.194.304) (gte p.data 8) =((cut 3 [0 8] q.data) 0xa1a.0a0d.474e.5089))
    ?:  ?|(=(url '/apps/ursketch-gallery/share') !=(our.bowl host:gh))
      ?:  =(our.bowl host:gh)
        =.  state  (accept-image image-id data)
        (respond-json id.req 200 (obj ~[['url' s+(shared-url our.bowl image-id)]]))
      ?>  !(~(has by shares) image-id)
      =.  shares  (~(put by shares) image-id [id.req now.bowl])
      :_  state
      :~  [%pass /share/[image-id] %agent [host:gh %ursketch-gallery] %poke %noun !>([%share image-id data])]
          (share-timer image-id now.bowl)
      ==
    ?>  !(~(has by images) image-id)
    =.  images  (~(put by images) image-id data)
    =/  body=@t  (en:json:html (obj ~[['url' s+(cat 3 '/apps/ursketch-gallery/png/' image-id)]]))
    (respond id.req 200 'application/json' [(met 3 body) body] %.n)
  ?>  =(mark %json)
  =/  j=json  !<(json vase)
  =/  act=@t  (text j 'action')
  ?:  =(act 'authorize')
    ?>  =(src.bowl our.bowl)
    =/  origin=@p  (slav %p (text j 'host'))
    =.  trusted  (~(put in trusted) [origin (text j 'room')])
    [~ state]
  ?:  =(act 'presentation')
    ?>  =(src.bowl our.bowl)
    =/  id=@t  (text j 'id')
    ?>  ?&((lte (met 3 id) 200) (gth (number j 'width') 0) (gth (number j 'height') 0) (lte (number j 'width') 16.384) (lte (number j 'height') 16.384) (lte (met 3 (text j 'theme')) 100))
    =/  view=json  (obj ~[['width' (field j 'width')] ['height' (field j 'height')] ['theme' (field j 'theme')]])
    =.  views  (~(put by views) id view)
    =/  prior=(unit @)  (~(get by packed) id)
    ?~  prior  [~ state]
    (store (unseal ;;([meta=json commands=@] (cue u.prior))))
  ::  Old clients must not restart automatic PNG uploads.
  ?:  =(act 'snapshot')  [~ state]
  =/  entry=json  (field j 'entry')
  =/  id=@t  (text entry 'id')
  =/  artist=@p  (slav %p (text entry 'artist'))
  ?:  =(act 'local-capture')
    ?>  ?&(=(our.bowl src.bowl) =(artist our.bowl) =((text entry 'host') (scot %p our.bowl)))
    ?>  ?&((valid-local-id id) (lte (met 3 (en:json:html entry)) 8.000.000))
    ?>  ?=(%o -.entry)
    =.  entry  [%o (~(gas by p.entry) ~[['roomHost' s+(scot %p our.bowl)] ['localOnly' b+%.y] ['game' s+id]])]
    ?:  (~(has by archives) id)  [~ state]
    (store entry)
  ?:  =(act 'import')
    ?>  ?&(=(src.bowl our.bowl) (is-artist entry our.bowl))
    ?>  ?=(%o -.entry)
    =.  entry  [%o (~(put by p.entry) 'host' s+(scot %p our.bowl))]
    (store entry)
  ::  Legacy remote archive writes and receipts are retired.
  ?>  ?&(=(act 'capture') =(src.bowl our.bowl))
  ?>  =((text entry 'host') (scot %p our.bowl))
  =/  original=@t  (scot %p our.bowl)
  =/  nid=@t  (cat 3 original (cat 3 '-' id))
  ?>  ?=(%o -.entry)
  =.  entry  [%o (~(gas by p.entry) ~[['id' s+nid] ['roomHost' s+original] ['sourceRoom' (field entry 'room')] ['room' s+(cat 3 original (cat 3 '-' (text entry 'room')))]])]
  =/  prior=(unit [round=@ud game=@t last=@t])  (~(get by games) (text entry 'room'))
  =/  game=@t
    ?~  prior  nid
    ?:  =(last.u.prior nid)  game.u.prior
    ?:  (lte (number entry 'round') round.u.prior)  nid
    game.u.prior
  =.  games  (~(put by games) (text entry 'room') [(number entry 'round') game nid])
  =.  entry  [%o (~(put by p.entry) 'game' s+game)]
  =/  recipients=(set @p)
    =/  more=(unit json)  (~(get by p.entry) 'artists')
    ?~  more  (silt ~[artist])
    ?>  ?=(%a -.u.more)
    (silt (turn p.u.more |=(person=json (slav %p (text person 'ship')))))
  =/  people=(list @p)  ~(tap in recipients)
  =/  cards=(list card)  ~
  |-  ^-  (quip card state-4)
  ?~  people  [cards state]
  =/  who=@p  i.people
  =/  copy=json  [%o (~(put by p.entry) 'host' s+(scot %p who))]
  ?:  =(who our.bowl)
    =^  updates  state  (store copy)
    $(people t.people, cards (welp cards updates))
  =/  delivery=@t  (cat 3 (scot %p who) (cat 3 '/' nid))
  =.  transfers  (~(put by transfers) delivery copy)
  $(people t.people, cards (snoc cards (transfer-card delivery copy)))

++  respond
  |=  [id=@ta code=@ud mime=@t body=octs public=?]
  ^-  (quip card state-4)
  =/  headers=(list [@t @t])
    ~[['Content-Type' mime] ['Cache-Control' ?:(public 'public, max-age=31536000, immutable' 'no-store')] ['X-Content-Type-Options' 'nosniff'] ['Access-Control-Allow-Origin' '*']]
  :_  state
  :~  [%give %fact ~[/http-response/[id]] %http-response-header !>([code headers])]
      [%give %fact ~[/http-response/[id]] %http-response-data !>(`body)]
      [%give %kick ~[/http-response/[id]] ~]
  ==
--
