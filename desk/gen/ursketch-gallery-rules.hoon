/+  *ursketch-types
|%
+$  archive-state  [%0 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json)]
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
?>  ?&((~(has by archives.data) 'room-1') (~(has by mine.data) '~sarhut/room-1'))
=/  duplicated  (on-poke:saved %json !>(capture))
?>  ?&(?=(~ -.duplicated) =(on-save:saved on-save:+.duplicated))
=/  restored  (on-load:saved on-save:saved)
?>  =(on-save:saved on-save:+.restored)
=/  foreign=agent:gall  ~(. active bowl(src ~zod))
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
?>  (~(has by pending.pending-state) 'remote-2')
=/  resumed  (on-load:sender on-save:sender)
?>  ?=(^ -.resumed)
=/  failed  (on-agent:sender /receipt/remote-2 [%poke-ack `~])
?>  ?=(^ -.failed)
=/  retried  (on-arvo:sender /receipt-retry/remote-2 [%behn %wake ~])
?>  ?=(^ -.retried)
=/  acknowledged  (on-agent:sender /receipt/remote-2 [%poke-ack ~])
=/  confirmed=agent:gall  +.acknowledged
=/  confirmed-state=archive-state  !<(archive-state on-save:confirmed)
?>  !(~(has by pending.confirmed-state) 'remote-2')
::  Unpublished records require a participant's authenticated watch path.
?>  ?=(~ (mole |.((on-watch:foreign /entry/room-1/~nec))))
?>  ?=(~ (mole |.((on-watch:foreign /entry/room-1/~zod))))
=/  own-watch=agent:gall  ~(. saved bowl(src ~sarhut))
=/  viewed  (on-watch:own-watch /entry/room-1/~sarhut)
?>  ?=(^ -.viewed)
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
[%noun 'PASS: durable vector/guess archives, duplicate capture idempotency, state reload, artist receipts, forged-host rejection private library/records, immutable public PNG storage and reload; no cards executed']
