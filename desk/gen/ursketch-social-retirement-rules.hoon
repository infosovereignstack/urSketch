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
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  result
  %-  mule
  |.
  =/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-social/hoon))
  =/  bowl=bowl:gall  *bowl:gall
  =/  old-host=@p  ~livbec-pitsyd-botryp-hoshec--faltec-lavtel-firrup-marzod
  =.  bowl  bowl(our ~zod, src ~zod, now now, wex (~(put by wex.bowl) [/slate old-host %ursketch-social] [%.n /slate]))
  =/  initial=agent:gall  ~(. app bowl)
  =/  retired  on-init:initial
  ?>  (lien -.retired |=(c=card =(c [%pass /slate %agent [old-host %ursketch-social] %leave ~])))
  'PASS: legacy shared-room coordination watches close during initialization; no cards executed'
[%noun result]
