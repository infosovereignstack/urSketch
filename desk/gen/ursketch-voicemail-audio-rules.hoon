::  Private voice chunks and local checkpoints on synthetic agents only.
/+  *ursketch-types, v=ursketch-voicemail, t=ursketch-telurphone, w=ursketch-wire
/=  vm  /app/ursketch-voicemail
:-  %say
|=  *
|^
=/  stamp=@da  ~2026.12.13
=/  p=person:v  ['Player' ['white' 'neutral' 'none']]
=/  ink=line  ['#000000' 3 0 0 100 100 %stroke 100 %.n 0 'one:1']
=/  r=thread:v  (fresh:v 'Voice test' ~zod p 10 120 420 120 stamp)
=.  r  (join:v (join:v r ~nec p) ~bud p)
=.  r  r(entries ~[[~zod 'A' avatar.p %text 'A cat on a bicycle' ~ 1.000 700] [~nec 'B' avatar.p %drawing '' ~[ink] 1.000 700]], used (silt ~[~zod ~nec]))
=.  r  (ready:v (loaded:v (reserve:v r ~bud 'voice' stamp) ~bud 'voice' 1 (mug ~[ink]) stamp) ~bud 'voice' stamp)
?>  (owns:v r ~bud 'voice' (add stamp ~m10))
?>  !(owns:v r ~bud 'voice' (add stamp ~h1))
=/  b=bowl:gall  *bowl:gall
=.  b  b(our host:v, src ~bud, now stamp)
=/  a=agent:gall  ~(. vm b)
=/  state=state:v  [%1 (~(put by *(map @t thread:v)) 'vm-audio' r) ~ ~ ~]
=/  loaded  (on-load:a !>(state))
=/  first=json  (need (de:json:html '{"action":"audio","host":"~picter-dozzod-sarhut","room":"vm-audio","request":"a","nonce":"voice","upload":"take-1","mime":"audio/webm","data":"AQID","size":8,"offset":0,"voice":"","lang":"","text":""}'))
=/  sent  (on-poke:+.loaded %json !>(first))
?>  ?=(%o -.first)
=/  rest=json  [%o (~(put by (~(put by p.first) 'offset' (numb:w 4))) 'data' s+'BA==')]
=/  second  (on-poke:+.sent %json !>(rest))
=/  retry  (on-poke:+.second %json !>(first))
=/  saved=state:v  !<(state:v on-save:+.retry)
?>  =('AQIDBA==' data:(~(got by clips.saved) ['vm-audio' 'voice']))
=/  viewed  (on-watch:+.retry /audio/vm-audio/~bud/voice/draft/0)
?>  ?=(^ -.viewed)
=/  stranger=agent:gall  ~(. +.retry b(src ~wes))
?>  ?=(~ (mole |.((on-watch:stranger /audio/vm-audio/~bud/voice/draft/0))))
?>  ?=(~ (mole |.((on-watch:+.retry /audio/vm-audio/~bud/wrong/draft/0))))
=/  done=json  (need (de:json:html '{"action":"done","host":"~picter-dozzod-sarhut","room":"vm-audio","request":"d","nonce":"voice"}'))
=/  finished  (on-poke:+.retry %json !>(done))
=/  after=state:v  !<(state:v on-save:+.finished)
?>  ?&(=(3 (lent entries:(~(got by threads.after) 'vm-audio'))) (~(has by clips.after) ['vm-audio' 'entry-2']) !(~(has by clips.after) ['vm-audio' 'voice']))
::  Local checkpoints never forward to the coordinator.
=/  own=agent:gall  ~(. vm b(our ~bud, src ~bud))
=/  cp=json  (need (de:json:html '{"action":"checkpoint","room":"vm-local","nonce":"claim","remaining":321000,"paused":true,"pending":[[0,0,3,0,0,100,100,100,false,0,"one:1"]],"text":"draft"}'))
=/  checkpoint  (on-poke:own %json !>(cp))
?>  ?=(~ -.checkpoint)
=/  local=state:v  !<(state:v on-save:+.checkpoint)
?>  =(1 (lent lines:(~(got by backups.local) ['vm-local' 'claim'])))
=/  recovered  (on-load:own on-save:+.checkpoint)
=/  own-view  (on-watch:+.recovered /checkpoint/vm-local/claim/0)
?>  ?=(^ -.own-view)
=/  intruder=agent:gall  ~(. +.recovered b(our ~bud, src ~wes))
?>  ?=(~ (mole |.((on-watch:intruder /checkpoint/vm-local/claim/0))))
=/  legacy=old-state:v  [%0 threads.state ~]
=/  migrated  (on-load:a !>(legacy))
=/  upgraded=state:v  !<(state:v on-save:+.migrated)
?>  =(threads.state threads.upgraded)
[%noun 'PASS: one-hour claims, private bounded audio, reordered retries retain complete data, audio-only completion, local checkpoint/reload privacy, and v0 migration; no cards executed']
--
