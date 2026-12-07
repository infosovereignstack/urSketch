::  Mixed stream protocols on synthetic agents; no emitted cards executed.
/+  *ursketch-types, w=ursketch-wire
/=  main  /app/ursketch
:-  %say
|=  *
|^
=/  b=bowl:gall  *bowl:gall
=.  b  b(our ~zod, src ~zod, now ~2026.12.7)
=/  a=agent:gall  ~(. main b)
=/  create=json  (need (de:json:html '{"action":"create","host":"~zod","room":"stream-test","title":"Streams","name":"Artist"}'))
=/  made  (on-poke:a %json !>(create))
=/  guest=agent:gall  ~(. +.made b(src ~nec))
=/  join=json  (need (de:json:html '{"action":"join","host":"~zod","room":"stream-test","name":"Guesser"}'))
=/  joined  (on-poke:guest %json !>(join))
=/  owner=agent:gall  ~(. +.joined b)
=/  start=json  (need (de:json:html '{"action":"start","host":"~zod","room":"stream-test"}'))
=/  started  (on-poke:owner %json !>(start))
=/  p1=path  /stream/stream-test/~zod
=/  p2=path  /stream/stream-test/~nec/v2
=/  p3=path  /room/stream-test/~bud
=/  artist=json  (view +.started b p1)
=/  guesser=json  (view +.started b(src ~nec) p2)
?>  !=('' (text:w artist 'answer'))
?>  =('' (text:w guesser 'answer'))
=/  forged=agent:gall  ~(. +.started b(src ~bud))
?>  ?=(~ (mole |.((on-watch:forged p2))))
=.  b  b(sup (~(gas by sup.b) ~[[~[/v1] [~zod p1]] [~[/v2] [~nec p2]] [~[/legacy] [~bud p3]]]))
=/  live=agent:gall  ~(. +.started b)
=/  token=@ud  (number:w artist 'token')
=/  draw=json
  (obj:w ~[['action' s+'draw'] ['host' s+'~zod'] ['room' s+'stream-test'] ['token' (numb:w token)] ['lines' a+~[(pack:w ['#123456' 3 0 0 100 100 %stroke 100 %.n 0 'stroke:0'])]]])
=/  drawn  (on-poke:live %json !>(draw))
=/  typed=(list card:agent:gall)  (skim -.drawn |=(c=card:agent:gall ?=([%give %fact * %ursketch-draw *] c)))
?>  =(1 (lent typed))
=/  c=card:agent:gall  (head typed)
?>  ?=([%give %fact * %ursketch-draw *] c)
=/  fact=[%give %fact paths=(list path) %ursketch-draw payload=vase]  !<([%give %fact paths=(list path) %ursketch-draw payload=vase] !>(c))
?>  =(paths.fact ~[p2])
=/  packet=json  (draw-json:w !<(draw:w payload.fact))
?>  =('draw' (text:w packet 'kind'))
?>  =(1 (number:w packet 'count'))
?>  =(2 (lent (skim -.drawn |=(c=card:agent:gall ?=([%give %fact * %json *] c)))))
[%noun 'PASS: mixed v1/v2/legacy streams, typed draw delivery, private answer isolation and forged viewer rejection; no emitted cards executed']
++  view
  |=  [a=agent:gall b=bowl:gall p=path]
  ^-  json
  =/  v=agent:gall  ~(. a b)
  =/  result  (on-watch:v p)
  =/  facts=(list card:agent:gall)  (skim -.result |=(c=card:agent:gall ?=([%give %fact * %json *] c)))
  =/  c=card:agent:gall  (head facts)
  ?>  ?=([%give %fact * %json *] c)
  =/  event=[%give %fact paths=(list path) %json payload=vase]  !<([%give %fact paths=(list path) %json payload=vase] !>(c))
  !<(json payload.event)
--
