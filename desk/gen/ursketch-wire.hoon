/+  *ursketch-types, ursketch-wire
:-  %say
|=  *
=/  l=line  ['#00000f' 3 0 1 999 700 %brush 25 %.n 0 'test-1']
?>  =(l (decode:ursketch-wire (pack:ursketch-wire l)))
?>  =('' id:(decode:ursketch-wire (pack:ursketch-wire l(id ''))))
?>  (levy kinds:ursketch-wire |=(kind=draw-kind =(l(kind kind) (decode:ursketch-wire (pack:ursketch-wire l(kind kind))))))
=/  extreme=line  l(color '#ffffff', width 40, x1 1.000, y1 700, filled %.y, seed 4.294.967.295)
?>  =(extreme (decode:ursketch-wire (pack:ursketch-wire extreme)))
?>  ?=(~ (mole |.((decode:ursketch-wire (pack:ursketch-wire l(width 0))))))
=/  initial=json
  %-  obj:ursketch-wire
  :~  ['kind' s+'room']
      ['token' (numb:ursketch-wire 2)]
      ['count' (numb:ursketch-wire 0)]
      ['lines' a+~]
      ['seconds' (numb:ursketch-wire 80)]
  ==
=/  patch=json
  %-  obj:ursketch-wire
  :~  ['kind' s+'draw']
      ['token' (numb:ursketch-wire 2)]
      ['from' (numb:ursketch-wire 0)]
      ['count' (numb:ursketch-wire 1)]
      ['lines' a+~[(pack:ursketch-wire l)]]
      ['seconds' (numb:ursketch-wire 79)]
  ==
=/  cached=json  (need (merge:ursketch-wire `initial patch))
?>  =(1 (lent (array:ursketch-wire (materialize:ursketch-wire cached) 'lines')))
?>  =(`cached (merge:ursketch-wire `cached patch))
=/  colored=json  patch
?>  ?=(%o -.colored)
=.  colored  [%o (~(gas by p.colored) ~[['mosaic' a+~[n+'1122867']] ['hostNow' n+'1795000000000']])]
=/  with-color=json  (need (merge:ursketch-wire `initial colored))
?>  ?=(%o -.with-color)
?>  ?&(=(1 (lent (array:ursketch-wire (materialize:ursketch-wire with-color) 'lines'))) =([%a ~[n+'1122867']] (~(got by p.with-color) 'mosaic')) =([%n '1795000000000'] (~(got by p.with-color) 'hostNow')))
=/  metadata=json
  %-  obj:ursketch-wire
  :~  ['kind' s+'state']
      ['token' (numb:ursketch-wire 2)]
      ['count' (numb:ursketch-wire 1)]
      ['lines' a+~]
      ['seconds' (numb:ursketch-wire 70)]
  ==
=/  combined=json  (need (merge:ursketch-wire `cached metadata))
?>  =((array:ursketch-wire (materialize:ursketch-wire cached) 'lines') (array:ursketch-wire (materialize:ursketch-wire combined) 'lines'))
?>  =('room' (text:ursketch-wire combined 'kind'))
?>  =(70 (number:ursketch-wire combined 'seconds'))
?>  ?=(~ (merge:ursketch-wire ~ patch))
=/  bad=json  (obj:ursketch-wire ~[['kind' s+'draw'] ['token' (numb:ursketch-wire 3)]])
?>  ?=(~ (merge:ursketch-wire `cached bad))
::  Version 2: typed-noun batches rebuild the exact version-1 JSON.
=/  batch=(list line)
  :~  l(id 'abc-1:1')
      l(id 'abc-1:2', kind %spray, seed 77)
      l(id 'abc-2:1', color '#a0b1c2')
      l(id 'loose')
      l(id '')
      l(id 'tail:')
  ==
=/  groups=(list group:ursketch-wire)  (pack-groups:ursketch-wire batch)
?>  =(5 (lent groups))
?>  =((turn batch pack:ursketch-wire) (draw-lines:ursketch-wire groups))
?>  =(batch (turn (draw-lines:ursketch-wire groups) decode:ursketch-wire))
?>  =('#a0b1c2' (color-of:ursketch-wire (rgb-of:ursketch-wire '#a0b1c2')))
?>  =(['abc-1' `'1'] (split-id:ursketch-wire 'abc-1:1'))
?>  =(['loose' ~] (split-id:ursketch-wire 'loose'))
::  A full log snapshot, then a protocol-2 update carrying only new entries.
=/  entry  |=(n=@ud (obj:ursketch-wire ~[['id' (numb:ursketch-wire n)] ['text' s+'hi']]))
=/  logged=json
  %-  obj:ursketch-wire
  :~  ['kind' s+'room']
      ['token' (numb:ursketch-wire 2)]
      ['count' (numb:ursketch-wire 0)]
      ['lines' a+~]
      ['messages' a+~[(entry 1) (entry 2) (entry 3)]]
  ==
=/  recent=json
  %-  obj:ursketch-wire
  :~  ['kind' s+'state']
      ['token' (numb:ursketch-wire 2)]
      ['count' (numb:ursketch-wire 0)]
      ['messages' a+~[(entry 3) (entry 4)]]
      ['messageFrom' (numb:ursketch-wire 2)]
      ['messageComplete' b+%.n]
  ==
=/  merged=json  (need (merge:ursketch-wire `logged recent))
?>  =(~[(entry 1) (entry 2) (entry 3) (entry 4)] (array:ursketch-wire merged 'messages'))
?>  ?=(%o -.merged)
?>  !(~(has by p.merged) 'messageFrom')
=/  gap=json
  %-  obj:ursketch-wire
  :~  ['kind' s+'state']
      ['token' (numb:ursketch-wire 2)]
      ['count' (numb:ursketch-wire 0)]
      ['messages' a+~[(entry 9)]]
      ['messageFrom' (numb:ursketch-wire 8)]
      ['messageComplete' b+%.n]
  ==
?>  ?=(~ (merge:ursketch-wire `logged gap))
::  Protocol-2 lobby patches update one room in the proxy's cached list.
=/  row  |=([id=@t n=@ud] (obj:ursketch-wire ~[['id' s+id] ['count' (numb:ursketch-wire n)]]))
=/  lobby=json  (obj:ursketch-wire ~[['kind' s+'lobby'] ['rooms' a+~[(row 'a' 1) (row 'b' 2)]]])
=/  moved=json  (need (merge-lobby:ursketch-wire `lobby (obj:ursketch-wire ~[['kind' s+'lobby-room'] ['room' (row 'b' 3)]])))
?>  =(2 (lent (array:ursketch-wire moved 'rooms')))
?>  (lien (array:ursketch-wire moved 'rooms') |=(j=json =(j (row 'b' 3))))
=/  gone=json  (need (merge-lobby:ursketch-wire `moved (obj:ursketch-wire ~[['kind' s+'lobby-room'] ['id' s+'a'] ['removed' b+%.y]])))
?>  =(~[(row 'b' 3)] (array:ursketch-wire gone 'rooms'))
[%noun 'PASS: compact vector round trips, typed-noun batches, proxy snapshots, log windows, lobby patches, duplicate patches, and gap rejection']
