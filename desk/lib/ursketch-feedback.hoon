::  Host-authored feedback, using Groups' backwards-compatible v3 DM action.
|%
+$  key  [who=@p nonce=@t]
+$  report
  [at=@da room=@t word=@t reason=@t note=@t user=@t title=@t stage=?(%pending %queued %failed) error=@t]
+$  reports  (map key report)
+$  dm-action
  [recipient=@p id=[author=@p sent=@da] %add memo=[content=(list [%inline (list @t)]) author=@p sent=@da] kind=~ time=(unit @da)]
++  valid-note
  |=  note=@t
  ^-  ?
  ?&  (lte (met 3 note) 2.000)
      (lte (lent (skip (trip note) |=(c=@tD ?&((gte c 128) (lth c 192))))) 500)
      (levy (trip note) |=(c=@tD ?|(=(c 10) =(c 9) ?&((gte c 32) !=(c 127)))))
  ==
++  accept
  |=  [old=reports k=key rid=@t word=@t reason=@t note=@t user=@t title=@t now=@da]
  ^-  [records=reports value=report send=?]
  ?>  ?&((gth (met 3 word) 0) (lte (met 3 word) 64) (levy (trip word) |=(c=@tD ?&((gte c 32) !=(c 127)))) (valid-note note))
  ?>  ?|(=(reason 'hard') =(reason 'misspelled') ?&(=(reason 'other') (gth (met 3 note) 0)))
  =/  existing=(unit report)  (~(get by old) k)
  ?^  existing
    ?>  =([rid word reason note] [room.u.existing word.u.existing reason.u.existing note.u.existing])
    ?:  !=(stage.u.existing %failed)  [old u.existing %.n]
    =/  retried=report  u.existing(stage %pending, error '')
    [(~(put by old) k retried) retried %.y]
  ?>  !(lien ~(tap by old) |=([prior=key r=report] ?&(=(who.prior who.k) (gth (add at.r ~s5) now))))
  =/  newest=@da  (roll ~(tap by old) |=([[prior=key r=report] acc=@da] (max at.r acc)))
  =/  stamp=@da  (max now +(newest))
  =/  records=reports  old
  =.  records
    ?:  (lth ~(wyt by records) 512)  records
    =/  finished=(list [key report])  (skim ~(tap by records) |=([k=key r=report] !=(stage.r %pending)))
    ?>  ?=(^ finished)
    =/  oldest=[k=key r=report]  (head (sort finished |=([a=[k=key r=report] b=[k=key r=report]] (lth at.r.a at.r.b))))
    (~(del by records) k.oldest)
  =/  r=report  [stamp rid word reason note user title %pending '']
  [(~(put by records) k r) r %.y]
++  digits
  |=  n=@ud
  ^-  @t
  (crip (skip (trip (scot %ud n)) |=(c=@tD =(c '.'))))
++  two
  |=  n=@ud
  ^-  @t
  ?:((lth n 10) (cat 3 '0' (digits n)) (digits n))
++  lines
  |=  [host=@p who=@p r=report]
  ^-  (list @t)
  =/  d=date  (yore at.r)
  =/  day=@t  (rap 3 ~[(digits y.d) '-' (two m.d) '-' (two d.t.d)])
  =/  clock=@t  (rap 3 ~[(two h.t.d) ':' (two m.t.d) ':' (two s.t.d) ' UTC'])
  =/  label=@t  ?:(=(reason.r 'hard') 'This word is too hard' ?:(=(reason.r 'misspelled') 'Misspelled' note.r))
  :~  (cat 3 'Date: ' day)
      (cat 3 'Time: ' clock)
      (rap 3 ~['User: ' user.r ' (' (scot %p who) ')'])
      (cat 3 'Room: ' title.r)
      (cat 3 'Room host: ' (scot %p host))
      (rap 3 ~['Feedback: [' word.r '] ' label])
  ==
++  message
  |=  [host=@p who=@p r=report]
  ^-  dm-action
  =/  story=(list [%inline (list @t)])  (turn (lines host who r) |=(line=@t [%inline ~[line]]))
  [~sarhut [host at.r] %add [story host at.r] ~ ~]
--
