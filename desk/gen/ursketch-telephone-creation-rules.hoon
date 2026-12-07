::  Synthetic creation checks only; returned cards are never executed.
/+  t=ursketch-telurphone
/=  phone  /app/ursketch-telurphone
:-  %say
|=  *
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now ~2026.12.6)
=/  agent=agent:gall  ~(. phone bowl)
=/  custom=json  (need (de:json:html '{"action":"create","host":"~zod","room":"phone-custom","request":"custom","title":"Custom game","name":"Artist","avatar":{"body":"white","face":"neutral","hat":"none"},"capacity":12,"writing":90,"drawing":200,"describing":75}'))
=/  created  (on-poke:agent %json !>(custom))
=/  saved=state:t  !<(state:t on-save:+.created)
=/  r=room:t  (~(got by rooms.saved) 'phone-custom')
?>  =([capacity.r writing.r drawing.r describing.r] [12 90 200 75])
=/  retried  (on-poke:+.created %json !>(custom))
?>  =(on-save:+.created on-save:+.retried)
=/  invalid=json  (need (de:json:html '{"action":"create","host":"~zod","room":"phone-invalid","request":"invalid","title":"Invalid game","name":"Artist","avatar":{"body":"white","face":"neutral","hat":"none"},"capacity":26,"writing":90,"drawing":200,"describing":75}'))
?>  ?=(~ (mole |.((on-poke:agent %json !>(invalid)))))
=/  basic=json  (need (de:json:html '{"action":"create","host":"~zod","room":"phone-basic","request":"basic","title":"Basic game","name":"Artist","avatar":{"body":"white","face":"neutral","hat":"none"}}'))
=/  normal  (on-poke:agent %json !>(basic))
=/  normal-state=state:t  !<(state:t on-save:+.normal)
=/  defaults=room:t  (~(got by rooms.normal-state) 'phone-basic')
?>  =([capacity.defaults writing.defaults drawing.defaults describing.defaults] [14 60 150 60])
[%noun 'PASS: telephone-family creation settings applied atomically, bounds validated, retries preserve rooms, legacy defaults retained; no emitted cards executed']
