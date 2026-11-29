/+  *ursketch-types, ursketch-game
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] *]
=/  r=room  (fresh:ursketch-game 'English US 1' ~zod)
=.  r  (rejoin:ursketch-game r ~nec)
?>  =(1.713 (lent words:ursketch-game))
?>  !(lien words:ursketch-game |=(w=@t ?|(=(w 'delivery van') =(w 'fire engine'))))
=/  disabled=room  r(settings settings.r(difficulty 'hard', enabled ~['easy' 'hard' 'urbit' 'milady'], seconds 180, individual (~(put by individual.settings.r) ~zod 'easy')))
?>  =((available-lists:ursketch-game disabled) ~['default'])
=/  assigned=room  (choose:ursketch-game disabled ~2026.11.21)
?>  ?&((lien words:ursketch-game |=(w=@t =(w answer.assigned))) =(deadline.assigned (add ~2026.11.21 ~s180)) =(title.assigned 'English US 1'))
=/  custom=(list @t)  (turn (gulf 0 100) |=(i=@ud (cat 3 'custom ' (scot %ud i))))
=/  uploaded=room  disabled(settings settings.disabled(custom (~(put by custom.settings.disabled) 'custom-test' custom), enabled ~['custom-test']))
?>  =((word-pool:ursketch-game uploaded) ~(tap in (silt custom)))
[%noun 'PASS: Default-only built-in bank, disabled lists unavailable, legacy difficulty ignored, safe fallback, custom lists retained, round duration and room name preserved']
