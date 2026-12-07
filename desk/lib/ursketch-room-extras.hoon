/+  *ursketch-types, ursketch-game
|%
+$  team-score  [name=@t score=@ud]
+$  extra  [token=@ud teams=(map @p @t) authors=(map @t @p) final=(unit (list team-score))]
++  empty  ^-  extra  [0 ~ ~ ~]
++  scores
  |=  [r=room e=extra]
  ^-  (list team-score)
  =/  totals=(map @t @ud)
    %+  roll  players.r
    |=  [p=player acc=(map @t @ud)]
    =/  name=(unit @t)  (~(get by teams.e) who.p)
    ?~  name  acc
    (~(put by acc) u.name (add score.p (~(gut by acc) u.name 0)))
  (sort ~(tap by totals) |=([a=team-score b=team-score] ?:(!=(score.a score.b) (gth score.a score.b) (lth name.a name.b))))
++  leaders
  |=  [r=room e=extra]
  ^-  (list team-score)
  =/  ranked=(list team-score)  (scores r e)
  ?~  ranked  ~
  =/  top=@ud  score.i.ranked
  =/  ranked=(list team-score)  ranked
  (skim ranked |=(t=team-score =(score.t top)))
++  sync
  |=  [r=room e=extra]
  ^-  extra
  =.  e
    e(teams (~(gas by *(map @p @t)) (skim ~(tap by teams.e) |=([who=@p name=@t] (member:ursketch-game r who)))), authors ?:(=(token.r token.e) authors.e ~), token token.r)
  e(final ?:(!=(phase.r %finished) ~ ?~(final.e `(leaders r e) final.e)))
++  team
  |=  [e=extra who=@p name=@t]
  ^-  extra
  ?>  ?&((lte (met 3 name) 96) (lte (lent (trip name)) 30))
  ?>  (levy (trip name) |=(c=@tD (gte c 32)))
  ?:  =(name '')  e(teams (~(del by teams.e) who))
  =/  same=(list [ship=@p label=@t])
    (skim ~(tap by teams.e) |=([ship=@p label=@t] =((cuss (trip name)) (cuss (trip label)))))
  =/  label=@t  ?~(same name label.i.same)
  e(teams (~(put by teams.e) who label))
++  claim
  |=  [e=extra who=@p batch=(list line)]
  ^-  extra
  =/  rest=(list line)  batch
  =/  authors=(map @t @p)  authors.e
  |-  ^-  extra
  ?~  rest  e(authors authors)
  =/  key=@t  (action-key:ursketch-game id.i.rest)
  ::  Legacy ID-less commands remain drawable but have no trustworthy undo owner.
  ?:  =(key '')  $(rest t.rest)
  ?>  =(who (~(gut by authors) key who))
  $(rest t.rest, authors (~(put by authors) key who))

::  Keys of consecutive commands repeat, so only key changes need a lookup.
++  prune
  |=  [r=room e=extra]
  ^-  extra
  =/  live=(set @t)  ~
  =/  lines=(list line)  lines.r
  =/  last=(unit @t)  ~
  |-  ^-  extra
  ?~  lines
    e(authors (~(gas by *(map @t @p)) (skim ~(tap by authors.e) |=([key=@t who=@p] (~(has in live) key)))))
  ?:  ?&(?=(^ last) (has-key:ursketch-game id.i.lines u.last))  $(lines t.lines)
  =/  key=@t  (action-key:ursketch-game id.i.lines)
  $(lines t.lines, last `key, live (~(put in live) key))
::  Newest-first lines: the first line whose action this player owns.
++  own-key
  |=  [r=room e=extra who=@p]
  ^-  (unit @t)
  =/  lines=(list line)  lines.r
  =/  last=(unit @t)  ~
  |-  ^-  (unit @t)
  ?~  lines  ~
  ?:  ?&(?=(^ last) (has-key:ursketch-game id.i.lines u.last))  $(lines t.lines)
  =/  key=@t  (action-key:ursketch-game id.i.lines)
  ?:  =(`who (~(get by authors.e) key))  `key
  $(lines t.lines, last `key)
++  undo
  |=  [r=room e=extra who=@p]
  ^-  room
  =/  key=(unit @t)  (own-key r e who)
  ?~  key  r
  r(lines (skip lines.r |=(l=line (has-key:ursketch-game id.l u.key))))
++  undo-action
  |=  [r=room e=extra who=@p key=@t]
  ^-  room
  ?>  ?&((gth (met 3 key) 0) (lte (met 3 key) 128))
  ?.  =(key (action-key:ursketch-game key))  r
  ?.  (lien lines.r |=(l=line (has-key:ursketch-game id.l key)))  r
  ?>  =(`who (~(get by authors.e) key))
  r(lines (skip lines.r |=(l=line (has-key:ursketch-game id.l key))))
--
