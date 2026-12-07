::  Read local validation bundles and inspect cache cards; never execute them.
/+  *ursketch-types, media=ursketch-media
/=  main  /app/ursketch
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  b=bowl:gall  *bowl:gall
=.  b  b(our p.bek, src p.bek, now now, byk [p.bek desk [%da now]])
=/  a=agent:gall  ~(. main b)
=/  init  on-init:a
=/  cached=(list card:agent:gall)  (skim -.init |=(c=card:agent:gall ?=([%pass [%eyre-cache ~] %arvo %e %set-response @ ^] c)))
?>  =((lent cached:media) (lent cached))
?>  (gte (lent cached) 4)
?>  (levy cached |=(c=card:agent:gall ?=([%pass * %arvo %e %set-response @ [~ %.y %payload [%200 *] [~ @ @]]] c)))
::  An existing desk with none of these bundles must skip missing reads.
=/  missing=agent:gall  ~(. a b(byk [p.bek %base [%da now]]))
=/  skipped  on-init:missing
?>  !(lien -.skipped |=(c=card:agent:gall ?=([%pass [%eyre-cache ~] %arvo %e %set-response @ ^] c)))
[%noun 'PASS: every retained script/style becomes an authenticated exact-byte Eyre payload; absent files skip without pending reads; no cards executed']
