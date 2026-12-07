/+  *ursketch-types, aw=ursketch-wire
|%
+$  prior-state  [%3 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  archive-state-4  [%4 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) packed=(map @t @) trusted=(set [@p @t]) views=(map @t json) games=(map @t [round=@ud game=@t last=@t]) shares=(map @t [request=@ta at=@da])]
+$  archive-state  [%5 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) packed=(map @t @) trusted=(set [@p @t]) views=(map @t json) games=(map @t [round=@ud game=@t last=@t]) shares=(map @t [request=@ta at=@da]) metas=(map @t json)]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-gallery/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~sarhut, src ~sarhut, now now)
=/  initial=agent:gall  ~(. app bowl)
::  Each contributor saves locally; spectators cannot save someone else's copy.
=/  shared-capture=json  (need (de:json:html '{"action":"local-capture","entry":{"id":"shared-free-0","host":"~sarhut","roomHost":"~nec","artist":"~zod","artists":[{"ship":"~zod","name":"First"},{"ship":"~sarhut","name":"Second"}],"room":"shared","round":0,"at":4000,"answer":"Free Draw","name":"First, Second","players":[{"ship":"~bud"}],"lines":[],"guesses":[]}}'))
=/  shared-result  (on-poke:initial %json !>(shared-capture))
?>  ?=(~ -.shared-result)
=/  saved=archive-state  !<(archive-state on-save:+.shared-result)
?>  (~(has by packed.saved) 'shared-free-0')
?>  ?=(~ transfers.saved)
=/  spectator=agent:gall  ~(. app bowl(our ~bud, src ~bud))
?>  ?=(~ (mole |.((on-poke:spectator %json !>(shared-capture)))))
[%noun 'PASS: contributor-local Free Draw save, no host delivery or spectator archive, compact vectors retained']
