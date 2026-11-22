::  A private, ship-local solo canvas. No remote rooms, clocks, or publication.
/+  *ursketch-types, ursketch-wire, ursketch-game, ursketch-words
|%
+$  state-0  [%0 lines=(list line) prompt=@t revision=@ud recent=(list @t)]
--
=|  state-0
=*  state  -
^-  agent:gall
|_  =bowl:gall
+*  this  .
++  on-init  [~ this]
++  on-save  !>(state)
++  on-load
  |=  old=vase
  [~ this(state !<(state-0 old))]
++  on-poke
  |=  [=mark =vase]
  ?>  ?&(=(our.bowl src.bowl) =(mark %json))
  =/  j=json  !<(json vase)
  ?>  ?=(%o -.j)
  =/  action=@t  (so:dejs:format (need (~(get by p.j) 'action')))
  =.  state
    ?+  action  !!
      %draw
        =/  raw=json  (need (~(get by p.j) 'lines'))
        ?>  ?=(%a -.raw)
        ?>  ?&((gth (lent p.raw) 0) (lte (lent p.raw) 80) (lte (add (lent lines) (lent p.raw)) 12.000))
        state(lines (welp lines (turn p.raw decode:ursketch-wire)))
      %undo
        =/  target=(unit json)  (~(get by p.j) 'undoAction')
        =/  last=(unit line)  ?~(lines ~ `(head (flop lines)))
        ?~  last  state
        =/  key=@t  ?~(target (action-key:ursketch-game id.u.last) (so:dejs:format u.target))
        state(lines (skip lines |=(l=line =((action-key:ursketch-game id.l) key))))
      %prompt
        =/  bank=(list @t)  default:ursketch-words
        ?>  (gth (lent bank) 0)
        =/  index=@ud  (mod (mug [now.bowl revision]) (lent bank))
        state(prompt (snag index bank))
    ==
  =.  revision  +(revision)
  [~[[%give %fact ~[/studio] %json !>([%o (~(gas by *(map @t json)) ~[['kind' s+'solo'] ['revision' n+(scot %ud revision)] ['prompt' s+prompt] ['lines' a+(turn lines pack:ursketch-wire)]])])]] this]
++  on-watch
  |=  =path
  ?>  ?&(=(our.bowl src.bowl) =(path /studio))
  [~[[%give %fact ~[path] %json !>([%o (~(gas by *(map @t json)) ~[['kind' s+'solo'] ['revision' n+(scot %ud revision)] ['prompt' s+prompt] ['lines' a+(turn lines pack:ursketch-wire)]])])]] this]
++  on-leave  |=(path [~ this])
++  on-peek  |=(path ~)
++  on-agent  |=([wire sign:agent:gall] [~ this])
++  on-arvo  |=([wire sign-arvo] [~ this])
++  on-fail  |=([term tang] [~ this])
--
