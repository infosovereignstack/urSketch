/+  *ursketch-types
|%
+$  prior-state  [%2 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
+$  archive-state  [%3 archives=(map @t json) mine=(map @t json) images=(map @t octs) proxies=(map path json) pending=(map @t json) transfers=(map @t json) snapshots=(map @t json) shares=(map @t [request=@ta at=@da])]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-gallery/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now now)
=/  initial=agent:gall  ~(. app bowl)
=/  save=json  (need (de:json:html '{"action":"local-capture","entry":{"id":"solo-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","host":"~zod","artist":"~zod","room":"solo","round":0,"at":1000,"answer":"Free Draw","name":"Artist","players":[],"lines":[],"guesses":[],"snapshot":"data:image/png;base64,iVBORw0KGgo=","thumbnail":"data:image/png;base64,iVBORw0KGgo="}}'))
=/  saved  (on-poke:initial %json !>(save))
=/  owner=agent:gall  +.saved
=/  data=archive-state  !<(archive-state on-save:owner)
?>  (~(has by archives.data) 'solo-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
?>  ?&(?=(~ images.data) ?=(~ transfers.data) ?=(~ snapshots.data))
=/  reloaded  (on-load:owner on-save:owner)
=/  reloaded-agent=agent:gall  +.reloaded
=/  again=archive-state  !<(archive-state on-save:reloaded-agent)
?>  ?=(~ transfers.again)
?>  =(archives.data archives.again)
::  Existing v2 archives upgrade without losing entries or changing ownership.
=/  old=prior-state  [%2 archives.data mine.data images.data proxies.data pending.data transfers.data snapshots.data shares.data]
=/  upgraded  (on-load:owner !>(old))
=/  upgraded-agent=agent:gall  +.upgraded
=/  upgraded-state=archive-state  !<(archive-state on-save:upgraded-agent)
?>  =(archives.data archives.upgraded-state)
=/  foreign=agent:gall  ~(. initial bowl(src ~nec))
?>  ?=(~ (mole |.((on-poke:foreign %json !>(save)))))
[%noun 'PASS: explicit solo saves stay in the local archive and survive reload without transfer or public PNG storage; remote forged saves rejected']
