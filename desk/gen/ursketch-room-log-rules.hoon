/+  *ursketch-types, rl=ursketch-room-log
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] *]
=/  at=@da  ~2026.11.21
=/  old=message  ['Alice' 'old chat' 'chat' ~ ~]
=/  game=message  ['Alice' 'old game' 'guess' ~ ~]
=/  b=book:rl  (seed:rl ~ ~[[~zod 0 %.n]])
=.  b  (sync:rl b ~[old] at 1)
?>  =(1 (lent (visible:rl b ~zod at)))
=.  b  (join:rl b ~nec)
?>  ?=(~ (visible:rl b ~nec at))
=/  next=message  ['Alice' 'new chat' 'chat' ~ ~]
=.  b  (sync:rl b ~[next old] at 1)
?>  =((turn (visible:rl b ~nec at) |=(e=entry:rl text.value.e)) ~['new chat'])
?>  =(2 (lent (visible:rl b ~zod at)))
=/  private=message  ['' 'private word' 'found-word' `~zod ~]
=.  b  (sync:rl b ~[private game next old] at 0)
?>  !(lien (visible:rl b ~nec at) |=(e=entry:rl =(text.value.e 'private word')))
?>  =(4 (lent (visible:rl b ~zod (add at ~m59))))
?>  =((turn (visible:rl b ~zod (add at ~h1)) |=(e=entry:rl kind.value.e)) ~['guess' 'found-word'])
=/  imported=book:rl  (seed:rl ~[old game] ~[[~zod 0 %.n]])
?>  ?=(~ (visible:rl imported ~zod at))
=/  repeated=book:rl
  [160 (reap 160 old) (flop (turn (gulf 1 160) |=(id=@ud [id at old]))) (~(put by *(map @p @ud)) ~zod 0)]
=.  repeated  (join:rl repeated ~nec)
=.  repeated  (sync:rl repeated (reap 160 old) at 1)
?>  ?&(=(sequence.repeated 161) =(1 (lent (visible:rl repeated ~nec at))))
[%noun 'PASS: per-player join boundaries, old logs discarded, one-hour chat expiry, game retained, audience privacy, identical messages and bounded buffers']
