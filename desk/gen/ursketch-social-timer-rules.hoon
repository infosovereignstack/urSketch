/+  ursketch-server-catalog, *ursketch-social-config
/=  social  /app/ursketch-social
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
=/  stamp=@da  now
=/  who=@p  ~nec
=/  p=contact  ['Friend' ~ %.y %.y 'friend' '' '' 0 stamp stamp ~]
=/  old=state-1  *state-1
=.  old  old(peers (~(put by peers.old) who p))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our p.bek, src p.bek, now stamp, wex (~(put by wex.bowl) [/friend/~nec who %ursketch-social] [%.n /presence/[(scot %p p.bek)]]))
=/  initial=agent:gall  ~(. social bowl)
=/  loaded  (on-load:initial !>(old))
=/  before=state-1  !<(state-1 on-save:+.loaded)
?>  (gte tick-at.before ~2000.1.1)
=/  disconnected=agent:gall  ~(. +.loaded bowl(wex (~(del by wex.bowl) [/friend/~nec who %ursketch-social])))
=/  kicked  (on-agent:disconnected /friend/~nec [%kick ~])
=/  after=state-1  !<(state-1 on-save:+.kicked)
?>  ?&((gth probe:(~(got by peers.after) who) stamp) (gth tick-at.after stamp))
?>  (lien `(list card:agent:gall)`-.kicked |=(c=card:agent:gall ?=([%pass * %arvo %b %wait @] c)))
[%noun 'PASS: a disconnected friend schedules its own recovery without browser heartbeat; no friendship cards executed.']
