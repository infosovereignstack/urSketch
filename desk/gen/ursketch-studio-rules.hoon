/+  *ursketch-types
|%
+$  studio  [%0 lines=(list line) prompt=@t revision=@ud recent=(list @t)]
--
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-studio/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now now)
=/  initial=agent:gall  ~(. app bowl)
=/  draw=json  (need (de:json:html '{"action":"draw","lines":[[0,0,3,10,10,100,100,100,false,0,"solo-a:1"]]}'))
=/  drawn  (on-poke:initial %json !>(draw))
=/  artist=agent:gall  +.drawn
=/  data=studio  !<(studio on-save:artist)
?>  =(1 (lent lines.data))
=/  choose=json  (need (de:json:html '{"action":"prompt"}'))
=/  prompted  (on-poke:artist %json !>(choose))
=/  inspired=agent:gall  +.prompted
=/  prompt-state=studio  !<(studio on-save:inspired)
?>  !=('' prompt.prompt-state)
?>  =(lines.data lines.prompt-state)
=/  undo=json  (need (de:json:html '{"action":"undo","undoAction":"solo-a"}'))
=/  undone  (on-poke:inspired %json !>(undo))
=/  restored=agent:gall  +.undone
=/  empty=studio  !<(studio on-save:restored)
?>  ?=(~ lines.empty)
=/  loaded  (on-load:inspired on-save:inspired)
?>  =(on-save:inspired on-save:+.loaded)
=/  stranger=agent:gall  ~(. artist bowl(src ~nec))
?>  ?=(~ (mole |.((on-poke:stranger %json !>(draw)))))
?>  ?=(~ (mole |.((on-watch:stranger /studio))))
[%noun 'PASS: private solo strokes, prompts preserve canvas, author undo, reload persistence, and rejection of remote reads/writes; no cards executed']
