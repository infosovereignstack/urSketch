/+  *ursketch-types
|%
+$  archive-state-4  [%4 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) packed=(map @t @) trusted=(set [@p @t]) views=(map @t json) games=(map @t [round=@ud game=@t last=@t]) shares=(map @t [request=@ta at=@da])]
+$  archive-state  [%5 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) packed=(map @t @) trusted=(set [@p @t]) views=(map @t json) games=(map @t [round=@ud game=@t last=@t]) shares=(map @t [request=@ta at=@da]) metas=(map @t json)]
+$  v1-state  [%1 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  legacy-state  [%0 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json)]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-gallery/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~sarhut, src ~sarhut, now now)
=/  active=agent:gall  ~(. app bowl)
=/  saved=agent:gall  active
::  Explicit sharing stores immutable PNG bytes separately from vector records.
=/  inbound=inbound-request:eyre  *inbound-request:eyre
=.  inbound  inbound(authenticated %.y, request request.inbound(method %'POST', url '/apps/ursketch-gallery/upload', header-list ~[['X-UrSketch-Gallery' '1'] ['X-UrSketch-Image' 'aaaaaaaaaaaaaaaaaaaa']], body `[8 0xa1a.0a0d.474e.5089]))
=/  uploaded  (on-poke:saved %handle-http-request !>([%test-upload inbound]))
=/  uploaded-agent=agent:gall  +.uploaded
=/  image-state=archive-state  !<(archive-state on-save:uploaded-agent)
?>  (~(has by images.image-state) 'aaaaaaaaaaaaaaaaaaaa')
=/  reloaded  (on-load:uploaded-agent on-save:uploaded-agent)
?>  =(on-save:uploaded-agent on-save:+.reloaded)
?>  ?=(~ (mole |.((on-poke:uploaded-agent %handle-http-request !>([%test-upload inbound])))))
=.  inbound  inbound(authenticated %.n, request request.inbound(method %'GET', url '/apps/ursketch-gallery/png/aaaaaaaaaaaaaaaaaaaa'))
=/  public-image  (on-poke:uploaded-agent %handle-http-request !>([%test-download inbound]))
?>  ?=(^ -.public-image)
::  v0 archives, artist indexes, old public PNGs and retry queue migrate intact.
=/  legacy=legacy-state  [%0 archives.image-state mine.image-state images.image-state proxies.image-state pending.image-state]
=/  migrated  (on-load:active !>(legacy))
=/  migrated-agent=agent:gall  +.migrated
=/  migrated-state=archive-state  !<(archive-state on-save:migrated-agent)
?>  ?&(=(archives.image-state archives.migrated-state) =(mine.image-state mine.migrated-state) =(images.image-state images.migrated-state) =(pending.image-state pending.migrated-state))
::  Existing v1 installations keep images and records through this upgrade.
=/  v1=v1-state  [%1 archives.image-state mine.image-state images.image-state proxies.image-state pending.image-state ~]
=/  v1-loaded  (on-load:active !>(v1))
=/  v1-agent=agent:gall  +.v1-loaded
=/  v1-result=archive-state  !<(archive-state on-save:v1-agent)
?>  ?&(=(archives.image-state archives.v1-result) =(images.image-state images.v1-result))
::  The shared host namespaces immutable images by authenticated sender.
=/  image=[%share id=@t data=octs]  [%share 'bbbbbbbbbbbbbbbbbbbb' [8 0xa1a.0a0d.474e.5089]]
=/  raw=*  image
=/  accepted  (on-poke:saved %noun !>(raw))
=/  image-host=agent:gall  +.accepted
=/  host-state=archive-state  !<(archive-state on-save:image-host)
?>  (~(has by images.host-state) '~sarhut-bbbbbbbbbbbbbbbbbbbb')
=/  malformed=*  [%share 'bbbbbbbbbbbbbbbbbbbb' 0]
?>  ?=(~ (mole |.((on-poke:saved %noun !>(malformed)))))
=/  repeated  (on-poke:image-host %noun !>(image))
?>  =(on-save:image-host on-save:+.repeated)
=/  not-host=agent:gall  ~(. active bowl(our ~zod, src ~zod))
?>  ?=(~ (mole |.((on-poke:not-host %noun !>(image)))))
::  A localhost client queues an Ames transfer; success, failure and timeout
::  finish the original HTTP request and never manufacture a Groups post.
=.  inbound  inbound(authenticated %.y, request request.inbound(method %'POST', url '/apps/ursketch-gallery/share', header-list ~[['X-UrSketch-Gallery' '1'] ['X-UrSketch-Image' 'cccccccccccccccccccc']], body `[8 0xa1a.0a0d.474e.5089]))
=/  queued  (on-poke:not-host %handle-http-request !>([%relay-upload inbound]))
=/  relay-client=agent:gall  +.queued
=/  client-state=archive-state  !<(archive-state on-save:relay-client)
?>  (~(has by shares.client-state) 'cccccccccccccccccccc')
=/  relay-reload  (on-load:relay-client on-save:relay-client)
?>  ?=(^ -.relay-reload)
=/  delivered  (on-agent:relay-client /share/cccccccccccccccccccc [%poke-ack ~])
=/  delivered-agent=agent:gall  +.delivered
=/  delivered-state=archive-state  !<(archive-state on-save:delivered-agent)
?>  ?&(?=(^ -.delivered) !(~(has by shares.delivered-state) 'cccccccccccccccccccc'))
=/  rejected  (on-agent:relay-client /share/cccccccccccccccccccc [%poke-ack `~])
?>  ?=(^ -.rejected)
=/  expired  (on-arvo:relay-client /share-timeout/cccccccccccccccccccc/[(scot %da (add now ~m3))] [%behn %wake ~])
?>  ?=(^ -.expired)
[%noun 'PASS: explicit PNG sharing, immutable public images, legacy image migration, localhost relay acknowledgement/failure/timeout; no network cards executed']
