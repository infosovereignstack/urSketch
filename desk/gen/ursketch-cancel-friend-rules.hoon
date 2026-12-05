/+  ursketch-server-catalog, *ursketch-social-config
|%
+$  card  card:agent:gall
+$  contact
  [name=@t avatar=json incoming=? outgoing=? stage=@t mode=@t error=@t op=@ud at=@da probe=@da presence=json]
+$  shared-room
  [host=@p room=@t ready=? count=@ud round=@ud rounds=@ud until=@da]
+$  state-0  [%0 peers=(map @p contact) label=@t portrait=json title=@t room-host=@p room-id=@t presence-until=@da install-at=(unit @da) next=@ud tick-at=@da shared=(unit shared-room) waiters=(map @p @t) destination=json claim-at=(unit @da) hosting=(unit @t) hosting-ready=? lobby=json sent-at=@da]
+$  state-1  [%1 tags=(map @p (set @ta)) peers=(map @p contact) label=@t portrait=json title=@t room-host=@p room-id=@t presence-until=@da install-at=(unit @da) next=@ud tick-at=@da shared=(unit shared-room) waiters=(map @p @t) destination=json claim-at=(unit @da) hosting=(unit @t) hosting-ready=? lobby=json sent-at=@da]
+$  pals-records  [outgoing=(map @p (set @ta)) incoming=(set @p) receipts=(map @p ?)]
--
::  Synthetic agent state only: never execute emitted Pals/network cards.
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-social/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our p.bek, src p.bek, now now)
=/  initial=agent:gall  ~(. app bowl)
=/  saved=state-1  !<(state-1 on-save:initial)
=/  peer=contact  ['Pending' ~ %.n %.y 'pending' 'request' '' 4 now now ~]
=.  saved  saved(peers (~(put by peers.saved) ~nec peer), next 4)
=/  loaded  (on-load:initial !>(saved))
=/  active=agent:gall  ~(. +.loaded bowl)
=/  request=json  [%o (malt ~[['action' s+'cancel'] ['ship' s+'~nec']])]
=/  foreign=agent:gall  ~(. active bowl(src ~nec))
?>  ?=(~ (mole |.((on-poke:foreign %json !>(request)))))
=/  result  (on-poke:active %json !>(request))
=/  next=agent:gall  +.result
=/  checked=state-1  !<(state-1 on-save:next)
=/  gone=contact  (~(got by peers.checked) ~nec)
?>  ?&(!outgoing.gone !incoming.gone =(stage.gone 'cancelled') (gth op.gone 4))
=/  stale  (on-agent:next /delivered/~nec/4 [%poke-ack ~])
=/  safe=agent:gall  +.stale
?>  =(checked !<(state-1 on-save:safe))
[%noun 'PASS: local-only cancellation clears pending flags and invalidates late ACKs; no cards executed']
