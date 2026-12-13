::  Curated thread setup on synthetic state only; no emitted cards executed.
/+  v=ursketch-voicemail, w=ursketch-wire
/=  vm  /app/ursketch-voicemail
:-  %say
|=  *
=/  b=bowl:gall  *bowl:gall
=.  b  b(our host:v, src host:v, now ~2026.12.13)
=/  a=agent:gall  ~(. vm b)
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-voicemail-1","title":"Voicemail 1","prompt":"A dragon blowing bubbles instead of fire.","request":"0","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-voicemail-2","title":"Voicemail 2","prompt":"A lobster serving tea to an octopus.","request":"1","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-voicemail-3","title":"Voicemail 3","prompt":"A butterfly helping a caterpillar choose shoes.","request":"2","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-voicemail-4","title":"Voicemail 4","prompt":"A horse wearing roller skates at a disco.","request":"3","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-voicemail-5","title":"Voicemail 5","prompt":"A frog wearing a crown and riding a bicycle.","request":"4","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-christmas-1","title":"Christmas Voicemail 1","prompt":"An elf is trapped on the shelf. The other elves are trying to help him, and their elf-sized ladder is still too small for the shelf.","request":"5","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-christmas-2","title":"Christmas Voicemail 2","prompt":"A reindeer munching on a gingerbread house while the gingerbread man tries to shoo it off.","request":"6","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-christmas-3","title":"Christmas Voicemail 3","prompt":"Three children in snow gear jumping in the snow and making snow angels in the middle of a heavy blizzard.","request":"7","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-christmas-4","title":"Christmas Voicemail 4","prompt":"A father bringing in an armful of logs to feed the fire for his family in the family room. There is a Christmas tree.","request":"8","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  body=json  (need (de:json:html '{"action":"seed","host":"~picter-dozzod-sarhut","room":"vm-christmas-5","title":"Christmas Voicemail 5","prompt":"Rudolf the Red Nosed reindeer using his nose as a flashlight while playing hide and seek with the other reindeer.","request":"9","name":"urSketch","avatar":{"body":"white","face":"neutral","hat":"none"},"hops":10,"writing":120,"drawing":420,"guessing":120}'))
=/  result  (on-poke:a %json !>(body))
=.  a  +.result
=/  state=state:v  !<(state:v on-save:a)
?>  =(10 ~(wyt by threads.state))
?>  (levy ~(tap by threads.state) |=([rid=@t r=thread:v] ?&(=(hops.r 10) =(1 (lent entries.r)) =((task:v r) 'draw') ?=(~ claim.r))))
[%noun 'PASS: ten curated threads, ten hops each, private starting prompt, first human task is drawing, no claims or network effects']
