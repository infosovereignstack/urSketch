::  Synthetic regression checks; returned cards are never executed.
/+  *ursketch-types, st=ursketch-studio, t=ursketch-telurphone, *ursketch-social-config
/=  studio  /app/ursketch-studio
/=  telephone  /app/ursketch-telurphone
:-  %say
|=  *
=/  now=@da  ~2026.12.7
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now now)
=/  first=line  ['#000000' 3 10 10 100 100 %stroke 100 %.n 0 'old:0']
=/  tail=(list line)
  (turn (gulf 1 1.099) |=(n=@ud first(id (cat 3 'new:' (scot %ud n)))))
=/  s=state:st  empty:st
=.  s  s(lines [first tail], until (add now ~m2), active %.y, members (~(put by members.s) ~zod ['Artist' ~ %.y now now]), authors (~(gas by authors.s) ~[['old' ~zod] ['new' ~zod]]))
=/  base=agent:gall  ~(. studio bowl)
=/  loaded  (on-load:base !>(s))
=/  draw=json  (need (de:json:html '{"action":"draw","host":"~zod","session":1,"lines":[[0,0,3,10,10,100,100,100,false,0,"old:0"]]}'))
=/  retry  (on-poke:+.loaded %json !>(draw))
=/  result=state:st  !<(state:st on-save:+.retry)
?>  =(1.100 (lent lines.result))
[%noun 'PASS: retrying a retained stroke after 1,099 newer commands leaves the Free Draw intact; no cards executed']
