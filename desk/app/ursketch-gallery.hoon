/+  *ursketch-types, gh=ursketch-gallery-host
|%
+$  card  card:agent:gall
+$  state-0  [%0 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json)]
+$  state-1  [%1 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) shares=(map @t [request=@ta at=@da])]
--
=|  state-1
=*  state  -
^-  agent:gall
=<
|_  =bowl:gall
  +*  this  .
      cor  ~(. +> bowl)
  ++  on-init
    =/  cards=(list card)
      (welp ~[[%pass /bind %arvo %e %connect [~ /apps/ursketch-gallery] %ursketch-gallery]] (turn ~(tap by pending) |=([id=@t entry=json] (receipt-card:cor id entry))))
    [(welp cards (turn ~(tap by shares) |=([id=@t job=[request=@ta at=@da]] (share-timer:cor id at.job)))) this]
  ++  on-save  !>(state)
  ++  on-load
    |=  old=vase
    =/  current=(unit state-1)  (mole |.(!<(state-1 old)))
    =.  state
      ?^  current  u.current
      =/  previous=state-0  !<(state-0 old)
      [%1 archives.previous mine.previous images.previous proxies.previous pending.previous ~]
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
    ?:  =(path /mine)
      ?>  =(src.bowl our.bowl)
      [~[(fact:cor path)] this]
    ?>  ?=([@ @ @ ~] path)
    ?>  ?|(=(i.path %room) =(i.path %entry))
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
    ?:  ?=([%receipt @ ~] wire)
      ?.  ?=(%poke-ack -.sign)  [~ this]
      ?~  p.sign
        =.  pending  (~(del by pending) i.t.wire)
        [~ this]
      [~[[%pass /receipt-retry/[i.t.wire] %arvo %b %wait (add now.bowl ~m5)]] this]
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
    ?.  ?&(?=([%receipt-retry @ ~] wire) ?=([%behn %wake *] sign-arvo))  [~ this]
    =/  entry=(unit json)  (~(get by pending) i.t.wire)
    ?~  entry  [~ this]
    [~[(receipt-card:cor i.t.wire u.entry)] this]
  ++  on-fail  |=([term tang] [~ this])
--
|_  =bowl:gall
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
  [%o (~(del by (~(del by (~(del by p.entry) 'lines')) 'guesses')) 'players')]
++  sorted
  |=  entries=(map @t json)
  ^-  (list json)
  (sort (turn ~(tap by entries) |=([id=@t j=json] j)) |=([a=json b=json] (gth (number a 'at') (number b 'at'))))
++  room-entries
  |=  rid=@t
  ^-  (list json)
  (skim (sorted archives) |=(j=json =((text j 'room') rid)))
++  allowed
  |=  [entry=json who=@p]
  ^-  ?
  ?:  ?|(=(who our.bowl) =(who (slav %p (text entry 'artist'))))  %.y
  =/  players=json  (field entry 'players')
  ?>  ?=(%a -.players)
  (lien p.players |=(p=json =((text p 'ship') (scot %p who))))
++  read
  |=  p=path
  ^-  json
  ?:  =(p /mine)
    (obj ~[['kind' s+'archive-list'] ['entries' a+(sorted mine)]])
  ?:  ?=([%room @ @ ~] p)
    (obj ~[['kind' s+'archive-list'] ['entries' a+(turn (scag 100 (skim (room-entries i.t.p) |=(entry=json (allowed entry (slav %p i.t.t.p))))) summary)]])
  ?>  ?=([%entry @ @ ~] p)
  =/  entry=json  (need (~(get by archives) i.t.p))
  ?>  (allowed entry (slav %p i.t.t.p))
  (obj ~[['kind' s+'archive'] ['entry' entry]])
++  fact
  |=  p=path
  ^-  card
  [%give %fact ~[p] %json !>((read p))]
++  publish
  ^-  (list card)
  =/  paths=(set path)  (silt (turn ~(tap by sup.bowl) |=([d=duct who=ship p=path] p)))
  (turn (skim ~(tap in paths) |=(p=path ?|(?=([%room @ @ ~] p) =(p /mine)))) fact)
++  receipt-card
  |=  [id=@t entry=json]
  ^-  card
  [%pass /receipt/[id] %agent [(slav %p (text entry 'artist')) %ursketch-gallery] %poke %json !>((obj ~[['action' s+'receipt'] ['entry' entry]]))]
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
  ^-  state-1
  ?>  ?&((valid-image id data) =(our.bowl host:gh) (may-share src.bowl))
  =/  key=@t  (shared-key src.bowl id)
  =/  previous=(unit octs)  (~(get by images) key)
  ?^  previous
    ?>  =(data u.previous)
    state
  state(images (~(put by images) key data))
++  respond-json
  |=  [id=@ta code=@ud value=json]
  ^-  (quip card state-1)
  =/  body=@t  (en:json:html value)
  (respond id code 'application/json; charset=utf-8' [(met 3 body) body] %.n)
++  poke
  |=  [=mark =vase]
  ^-  (quip card state-1)
  ?:  =(mark %noun)
    ?>  ?=([%share id=@t data=octs] +.vase)
    =/  incoming=[%share id=@t data=octs]  +.vase
    [~ (accept-image id.incoming data.incoming)]
  ?:  =(mark %handle-http-request)
    =/  req  !<([id=@ta req=inbound-request:eyre] vase)
    =/  url=@t  url.request.req.req
    ?:  =(url '/apps/ursketch-gallery/hosting')
      (respond-json id.req 200 (obj ~[['host' s+(scot %p host:gh)] ['origin' s+origin:gh] ['acceptsImages' b+=(our.bowl host:gh)] ['imageProtocol' n+'1']]))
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
    ?:  =(url '/apps/ursketch-gallery/share')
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
  =/  entry=json  (field j 'entry')
  =/  id=@t  (text entry 'id')
  =/  artist=@p  (slav %p (text entry 'artist'))
  ?:  =(act 'receipt')
    ?>  ?&(!=(src.bowl our.bowl) =(src.bowl (slav %p (text entry 'host'))) =(artist our.bowl))
    =.  mine  (~(put by mine) (cat 3 (text entry 'host') (cat 3 '/' id)) (summary entry))
    [publish state]
  ?>  ?&(=(act 'capture') =(src.bowl our.bowl) =((text entry 'host') (scot %p our.bowl)))
  ?:  (~(has by archives) id)  [~ state]
  =/  prior=(list json)  (room-entries (text entry 'room'))
  =/  game=@t
    ?~  prior  id
    ?:  (lte (number entry 'round') (number i.prior 'round'))  id
    (text i.prior 'game')
  ?>  ?=(%o -.entry)
  =.  entry  [%o (~(put by p.entry) 'game' s+game)]
  =.  archives  (~(put by archives) id entry)
  =/  meta=json  (summary entry)
  ?:  =(artist our.bowl)
    =.  mine  (~(put by mine) (cat 3 (scot %p our.bowl) (cat 3 '/' id)) meta)
    [publish state]
  =.  pending  (~(put by pending) id meta)
  [(snoc publish (receipt-card id meta)) state]
++  respond
  |=  [id=@ta code=@ud mime=@t body=octs public=?]
  ^-  (quip card state-1)
  =/  headers=(list [@t @t])
    ~[['Content-Type' mime] ['Cache-Control' ?:(public 'public, max-age=31536000, immutable' 'no-store')] ['X-Content-Type-Options' 'nosniff'] ['Access-Control-Allow-Origin' '*']]
  :_  state
  :~  [%give %fact ~[/http-response/[id]] %http-response-header !>([code headers])]
      [%give %fact ~[/http-response/[id]] %http-response-data !>(`body)]
      [%give %kick ~[/http-response/[id]] ~]
  ==
--
