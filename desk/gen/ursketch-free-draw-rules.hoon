/+  *ursketch-types, ursketch-game, re=ursketch-room-extras, fd=ursketch-free-draw
:-  %say
|=  *
=/  r=room  (fresh:ursketch-game 'Free draw test' ~zod)
=/  a=line  ['#000000' 5 1 1 2 2 %stroke 100 %.n 0 'a:1']
=/  b=line  a(id 'b:1')
=/  e=extra:re  (claim:re (claim:re empty:re ~zod ~[a]) ~nec ~[b])
=.  r  r(lines ~[b a])
?>  =(2 (lent (contributors:fd r e)))
=/  undone=room  (undo:re r e ~nec)
?>  =(~[~zod] (contributors:fd undone e))
=/  cleared=room  r(lines [a(kind %clear, id 'c:1') lines.r])
?>  ?=(~ (contributors:fd cleared e))
=/  repainted=room  cleared(lines [b lines.cleared])
?>  =(~[~nec] (contributors:fd repainted e))
?>  !(ended:fd r `r)
?>  (ended:fd r `(new-game:ursketch-game (rejoin:ursketch-game r ~nec) ~2026.11.22))
?>  (ended:fd r `(depart:ursketch-game r ~zod ~2026.11.22))
?>  !(ended:fd r(started %.y) ~)
[%noun 'PASS: authenticated surviving contributors, undo/clear exclusion, start/last-leave transitions and no repeat archive of an unchanged waiting canvas']
