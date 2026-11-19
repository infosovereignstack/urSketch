/+  *ursketch-types, ursketch-game, ursketch-servers
:-  %say
|=  *
=/  host=@p  ~habryl-ragdus-dozzod-sarhut
=/  id=@t  'english-easy-1'
=/  previous=(map @t room)  (~(put by *(map @t room)) 'private-room' (fresh:ursketch-game 'Private room' ~nec))
=/  initial=(map @t room)  (provision:ursketch-servers previous host)
?>  =(2 ~(wyt by initial))
?>  =((~(got by previous) 'private-room') (~(got by initial) 'private-room'))
=/  r=room  (~(got by initial) id)
?>  ?&(?=(~ players.r) ?=(~ order.r) !started.r =(title.r 'English Easy 1'))
?>  ?&((configured:ursketch-servers host id) !(configured:ursketch-servers ~zod id))
?>  (~(has by initial) id)
?>  ?&(=(difficulty.settings.r 'default') =(enabled.settings.r ~['easy']) =(120 seconds.settings.r))
?>  =(initial (provision:ursketch-servers initial host))
?>  =(previous (provision:ursketch-servers previous ~zod))
=/  r=room  (rejoin:ursketch-game r(owner ~zod) ~zod)
?>  ?&((member:ursketch-game r ~zod) !(member:ursketch-game r host) =(owner.r ~zod))
=/  r=room  (rejoin:ursketch-game r ~nec)
=/  r=room  (new-game:ursketch-game r ~2026.11.17)
?>  ?&(?=(%drawing phase.r) =(2 (lent players.r)))
?>  =(r (~(got by (provision:ursketch-servers (~(put by initial) id r) host)) id))
=/  r=room  (depart:ursketch-game r ~zod ~2026.11.17)
?>  =(owner.r ~nec)
=/  r=room  (depart:ursketch-game r ~nec ~2026.11.17)
?>  ?&(?=(~ players.r) ?=(%waiting phase.r) (configured:ursketch-servers host id))
=/  idle=room  (idle:ursketch-servers r(started %.y, turn 7))
?>  ?&(!started.idle ?=(%waiting phase.idle) =(0 turn.idle) ?=(~ lines.idle))
?>  =(idle (idle:ursketch-servers idle))
[%noun 'PASS: official room only on configured host, empty without phantom players, Easy bank, idempotent provisioning, first player controls, normal game and owner succession']
