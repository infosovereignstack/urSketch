/+  *ursketch-types, ursketch-game
|%
+$  options  [capacity=@ud away=(set @p) locked=?]
++  defaults  ^-  options  [10 ~ %.n]
++  available
  |=  [r=room away=(set @p)]
  ^-  ?
  (lien players.r |=(p=player !(~(has in away) who.p)))
++  select-drawer
  |=  [r=room away=(set @p)]
  ^-  room
  ?.  ?=(%drawing phase.r)  r
  =/  ready=(list player)  (skip players.r |=(p=player (~(has in away) who.p)))
  ?~  ready
    r(phase %waiting, deadline ~2000.1.1, answer '', lines ~)
  =/  artist=@p  who.i.ready
  =/  order=(list @p)  (rotate-order:ursketch-game (turn players.r |=(p=player who.p)) artist)
  r(players (murn order |=(who=@p (seat:ursketch-game players.r who))), artist artist, order (rotate-order:ursketch-game order.r artist))
++  rounds
  |=  [r=room count=@ud extend=?]
  ^-  room
  ?>  ?&((gte count 10) (lte count 1.000) ?|(!extend (gte count +(turn.r))))
  ?>  ?|(!extend (gte count rounds.r))
  ?>  ?|(?=(%waiting phase.r) ?=(%drawing phase.r) ?=(%reveal phase.r))
  r(rounds count)
--
