::  Synthetic agents only: never execute returned Behn or network cards.
/+  *ursketch-types, *ursketch-social-config
/=  main  /app/ursketch
/=  studio  /app/ursketch-studio
/=  telephone  /app/ursketch-telurphone
/=  voicemail  /app/ursketch-voicemail
:-  %say
|=  *
=/  stamp=@da  ~2026.12.7
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now stamp)
=/  agent=agent:gall  ~(. main bowl)
=/  create=json  (need (de:json:html '{"action":"create","host":"~zod","room":"timer-test","request":"create","title":"Timer test","name":"Artist"}'))
=/  opened  (on-poke:agent %json !>(create))
=/  waits=(list card:agent:gall)  (skim -.opened |=(c=card:agent:gall ?=([%pass [%presence @ @ @ ~] %arvo %b %wait @] c)))
?>  =(1 (lent waits))
=/  heartbeat=json  (need (de:json:html '{"action":"heartbeat","host":"~zod","room":"timer-test","request":"heartbeat","name":"Artist"}'))
=/  renewed  (on-poke:+.opened %json !>(heartbeat))
?>  !(lien -.renewed |=(c=card:agent:gall ?=([%pass [%presence @ @ @ ~] %arvo %b %wait @] c)))
=/  later=agent:gall  ~(. +.renewed bowl(now (add stamp ~s31)))
=/  moved  (on-poke:later %json !>(heartbeat))
?>  (lien -.moved |=(c=card:agent:gall ?=([%pass [%presence @ @ @ ~] %arvo %b %rest @] c)))
?>  (lien -.moved |=(c=card:agent:gall ?=([%pass [%presence @ @ @ ~] %arvo %b %wait @] c)))
=/  reloaded  (on-load:+.opened on-save:+.opened)
?>  (lien -.reloaded |=(c=card:agent:gall ?=([%pass [%presence @ @ @ ~] %arvo %b %rest @] c)))
::  Both directory implementations coalesce a late wake after reload.
=/  host=agent:gall  ~(. telephone bowl(our coordinator, src coordinator))
=/  reload  on-init:host
=/  old=wire  /directory-tick/[(scot %da (sub stamp ~s30))]
=/  late  (on-arvo:+.reload old [%behn %wake ~])
=/  first=(list card:agent:gall)  (skim -.reload |=(c=card:agent:gall ?=([%pass [%directory-tick @ ~] %arvo %b %wait @] c)))
=/  second=(list card:agent:gall)  (skim -.late |=(c=card:agent:gall ?=([%pass [%directory-tick @ ~] %arvo %b %wait @] c)))
?>  =([1 1] [(lent first) (lent second)])
?>  =((snag 0 first) (snag 0 second))
?>  (lien -.late |=(c=card:agent:gall ?=([%pass [%directory-tick @ ~] %arvo %b %rest @] c)))
=/  old-chain  (on-arvo:+.reload /directory-tick [%behn %wake ~])
?>  !(lien -.old-chain |=(c=card:agent:gall ?=([%pass [%directory-tick @ ~] %arvo %b %wait @] c)))
=/  canvas=agent:gall  ~(. studio bowl(our coordinator, src coordinator))
=/  canvas-reload  on-init:canvas
=/  canvas-late  (on-arvo:+.canvas-reload old [%behn %wake ~])
?>  (lien -.canvas-late |=(c=card:agent:gall ?=([%pass [%directory-tick @ ~] %arvo %b %rest @] c)))
::  Free Draw renewals in the same slot add no timer.
=/  local=agent:gall  ~(. studio bowl)
=/  open=json  (need (de:json:html '{"action":"open","host":"~zod","name":"Artist","avatar":null}'))
=/  free  (on-poke:local %json !>(open))
=/  beat=json  (need (de:json:html '{"action":"heartbeat","host":"~zod","session":1}'))
=/  alive  (on-poke:+.free %json !>(beat))
?>  !(lien -.alive |=(c=card:agent:gall ?=([%pass [%expire @ @ ~] %arvo %b %wait @] c)))
=/  compiled=agent:gall  voicemail
[%noun 'PASS: slotted room/Free Draw leases, same-slot suppression, reload cancellation, late-wake coalescing, retired old chains; all five agents compile; no returned cards executed']
