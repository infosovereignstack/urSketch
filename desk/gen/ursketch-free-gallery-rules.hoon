/+  *ursketch-types
|%
+$  archive-state  [%3 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  v1-state  [%1 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  legacy-state  [%0 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json)]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-gallery/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~sarhut, src ~sarhut, now now)
=/  active=agent:gall  ~(. app bowl)
::  Every real Free Draw contributor gets the same shared drawing in their
::  library, can attach the frozen screen, and can publish it as themselves.
=/  shared-capture=json  (need (de:json:html '{"action":"capture","entry":{"id":"shared-free-0","host":"~sarhut","artist":"~zod","artists":[{"ship":"~zod","name":"First"},{"ship":"~nec","name":"Second"}],"room":"shared","round":0,"at":4000,"answer":"Free Draw","name":"First, Second","players":[{"ship":"~zod"},{"ship":"~nec"},{"ship":"~bud"}],"lines":[],"guesses":[]}}'))
=/  shared-result  (on-poke:active %json !>(shared-capture))
=/  shared-agent=agent:gall  ~(. +.shared-result bowl(src ~nec))
=/  library  (on-watch:shared-agent /mine/~nec)
?>  ?=(^ -.library)
=/  fact-card=card:agent:gall  (head -.library)
?>  ?=([%give %fact * %json *] fact-card)
=/  mine-result=json  ;;(json +.+.+.+.+.fact-card)
?>  ?=(%o -.mine-result)
=/  mine-entries=json  (~(got by p.mine-result) 'entries')
?>  ?=(%a -.mine-entries)
?>  =(1 (lent p.mine-entries))
=/  shared-screen=json  (need (de:json:html '{"action":"snapshot","id":"~sarhut-shared-free-0","png":"data:image/png;base64,iVBORw0KGgo=","thumbnail":"data:image/png;base64,iVBORw0KGgo=","theme":"classic","width":1280,"height":720}'))
=/  shared-screen-result  (on-poke:shared-agent %json !>(shared-screen))
=/  shared-framed=agent:gall  +.shared-screen-result
=/  shared-state=archive-state  !<(archive-state on-save:shared-framed)
=/  shared-entry=json  (~(got by archives.shared-state) '~sarhut-shared-free-0')
?>  ?=(%o -.shared-entry)
?>  (~(has by p.shared-entry) 'snapshot')
=/  spectator=agent:gall  ~(. +.shared-result bowl(src ~bud))
?>  ?=(~ (mole |.((on-poke:spectator %json !>(shared-screen)))))
::  A contributing player can still view it after leaving the live room.
=/  watched  (on-watch:shared-agent /entry/['~sarhut-shared-free-0']/~nec)
?>  ?=(^ -.watched)
[%noun 'PASS: every Free Draw contributor sees the shared drawing in their library and can attach its screenshot; spectator uploads are rejected']
