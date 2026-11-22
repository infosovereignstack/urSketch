/+  *ursketch-types
|%
+$  archive-state  [%3 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  v1-state  [%1 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  legacy-state  [%0 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json)]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-gallery/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~sarhut, src ~sarhut, now now)
=/  active=agent:gall  ~(. app bowl)
=/  capture=json  (need (de:json:html '{"action":"capture","entry":{"id":"room-1","host":"~sarhut","artist":"~sarhut","room":"room","round":1,"at":1000,"answer":"wire","name":"Artist","lines":[[0,0,5,1,2,3,4,100,false,0,"a:1"]],"guesses":[{"name":"Guesser","text":"spaghetti"}]}}'))
=/  captured  (on-poke:active %json !>(capture))
=/  saved=agent:gall  +.captured
=/  data=archive-state  !<(archive-state on-save:saved)
?>  ?&((~(has by archives.data) '~sarhut-room-1') (~(has by mine.data) '~sarhut/~sarhut-room-1'))
=/  duplicated  (on-poke:saved %json !>(capture))
?>  ?&(?=(~ -.duplicated) =(on-save:saved on-save:+.duplicated))
=/  restored  (on-load:saved on-save:saved)
?>  =(on-save:saved on-save:+.restored)
=/  foreign=agent:gall  ~(. saved bowl(src ~zod))
?>  ?=(~ (mole |.((on-poke:foreign %json !>(capture)))))
?>  ?=(~ (mole |.((on-watch:foreign /mine))))
=/  receipt=json  (need (de:json:html '{"action":"receipt","entry":{"id":"remote-1","host":"~zod","artist":"~sarhut","room":"remote","round":1,"at":2000,"game":"remote-1","answer":"cat","name":"Artist"}}'))
=/  received  (on-poke:foreign %json !>(receipt))
=/  receiver=agent:gall  +.received
=/  received-state=archive-state  !<(archive-state on-save:receiver)
?>  (~(has by mine.received-state) '~zod/remote-1')
=/  forged=agent:gall  ~(. active bowl(src ~nec))
?>  ?=(~ (mole |.((on-poke:forged %json !>(receipt)))))
::  Receipts for another artist survive reload and retry agent rejection.
=/  remote-capture=json  (need (de:json:html '{"action":"capture","entry":{"id":"remote-2","host":"~sarhut","artist":"~zod","room":"room","round":2,"at":3000,"answer":"cat","name":"Other","players":[],"lines":[],"guesses":[]}}'))
=/  waiting  (on-poke:active %json !>(remote-capture))
=/  sender=agent:gall  +.waiting
=/  pending-state=archive-state  !<(archive-state on-save:sender)
?>  (~(has by pending.pending-state) '~sarhut-remote-2')
=/  resumed  (on-load:sender on-save:sender)
?>  ?=(^ -.resumed)
=/  failed  (on-agent:sender /receipt/['~sarhut-remote-2'] [%poke-ack `~])
?>  ?=(^ -.failed)
=/  retried  (on-arvo:sender /receipt-retry/['~sarhut-remote-2'] [%behn %wake ~])
?>  ?=(^ -.retried)
=/  acknowledged  (on-agent:sender /receipt/['~sarhut-remote-2'] [%poke-ack ~])
=/  confirmed=agent:gall  +.acknowledged
=/  confirmed-state=archive-state  !<(archive-state on-save:confirmed)
?>  !(~(has by pending.confirmed-state) '~sarhut-remote-2')
::  Unpublished records require a participant's authenticated watch path.
?>  ?=(~ (mole |.((on-watch:foreign /entry/['~sarhut-room-1']/~nec))))
?>  ?=(~ (mole |.((on-watch:foreign /entry/['~sarhut-room-1']/~zod))))
=/  own-watch=agent:gall  ~(. saved bowl(src ~sarhut))
=/  viewed  (on-watch:own-watch /entry/['~sarhut-room-1']/~sarhut)
?>  ?=(^ -.viewed)
::  Only the authenticated artist may attach the frozen screen; its first
::  frame is immutable and is not part of publicly distributed PNG storage.
=/  screen=json  (need (de:json:html '{"action":"snapshot","id":"~sarhut-room-1","png":"data:image/png;base64,iVBORw0KGgo=","thumbnail":"data:image/png;base64,iVBORw0KGgo=","theme":"terminal","width":1280,"height":720}'))
=/  attached  (on-poke:saved %json !>(screen))
=/  framed=agent:gall  +.attached
=/  frame-state=archive-state  !<(archive-state on-save:framed)
?>  ?=(~ images.frame-state)
?>  ?=(~ (mole |.((on-poke:foreign %json !>(screen)))))
=/  screen-again  (on-poke:framed %json !>(screen))
?>  =(on-save:framed on-save:+.screen-again)
::  An ordinary host only queues a durable transfer. It holds no canonical
::  archive; a successful central acknowledgement deletes migration copies.
=/  host-agent=agent:gall  ~(. app bowl(our ~zod, src ~zod))
=/  local-record=json  (need (de:json:html '{"action":"capture","entry":{"id":"local-1","host":"~zod","artist":"~nec","room":"local","round":1,"at":4000,"answer":"cat","name":"Friend","players":[],"lines":[],"guesses":[]}}'))
=/  transfer  (on-poke:host-agent %json !>(local-record))
=/  transferring=agent:gall  +.transfer
=/  transfer-state=archive-state  !<(archive-state on-save:transferring)
?>  ?&(?=(~ archives.transfer-state) (~(has by transfers.transfer-state) 'local-1') ?=(^ -.transfer))
=/  acknowledged-transfer  (on-agent:transferring /transfer/local-1 [%poke-ack ~])
=/  transferred=agent:gall  +.acknowledged-transfer
=/  transferred-state=archive-state  !<(archive-state on-save:transferred)
?>  ?=(~ transfers.transferred-state)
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
::  Screens wait durably on the artist's ship until the archive host accepts.
=/  queued-screen  (on-poke:host-agent %json !>(screen))
=/  screen-client=agent:gall  +.queued-screen
=/  screen-state=archive-state  !<(archive-state on-save:screen-client)
?>  (~(has by snapshots.screen-state) '~sarhut-room-1')
=/  screen-retry  (on-agent:screen-client /snapshot/['~sarhut-room-1'] [%poke-ack `~])
?>  ?=(^ -.screen-retry)
=/  screen-wake  (on-arvo:screen-client /snapshot-retry/['~sarhut-room-1'] [%behn %wake ~])
?>  ?=(^ -.screen-wake)
=/  screen-delivered  (on-agent:screen-client /snapshot/['~sarhut-room-1'] [%poke-ack ~])
=/  screen-cleared=agent:gall  +.screen-delivered
=/  screen-clear-state=archive-state  !<(archive-state on-save:screen-cleared)
?>  ?=(~ snapshots.screen-clear-state)
::  The shared host namespaces immutable images by authenticated sender.
=/  sharing=json  capture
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
[%noun 'PASS: durable vector/guess archives, duplicate capture idempotency, state reload, artist receipts, forged-host rejection private library/records, immutable PNG storage, v0/v1 migration, central archive transfers, immutable private artist screens, thumbnail permissions, durable screenshot retries and localhost relay completion/failure/timeout; no cards executed']
