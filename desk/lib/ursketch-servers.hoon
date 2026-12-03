/+  *ursketch-types, ursketch-game, ursketch-server-catalog
|%
++  configured
  |=  [host=@p rid=@t]
  ^-  ?
  (lien servers:ursketch-server-catalog |=([ship=@p id=@t title=@t bank=@t capacity=@ud] ?&(=(host ship) =(rid id))))
++  capacity
  |=  [host=@p rid=@t fallback=@ud]
  ^-  @ud
  =/  entries=(list server:ursketch-server-catalog)
    (skim servers:ursketch-server-catalog |=(s=server:ursketch-server-catalog ?&(=(host host.s) =(rid id.s))))
  ?~  entries  fallback
  capacity.i.entries
++  provision
  |=  [rooms=(map @t room) host=@p]
  ^-  (map @t room)
  =/  entries=(list server:ursketch-server-catalog)  servers:ursketch-server-catalog
  |-  ^-  (map @t room)
  ?~  entries  rooms
  =/  server=server:ursketch-server-catalog  i.entries
  ?:  !=(host host.server)  $(entries t.entries)
  =/  existing=(unit room)  (~(get by rooms) id.server)
  ?^  existing
    ?:  =(title.u.existing title.server)  $(entries t.entries)
    =/  renamed=room
      u.existing(title title.server, settings settings.u.existing(difficulty 'default', enabled ~[bank.server], individual ~))
    $(entries t.entries, rooms (~(put by rooms) id.server renamed))
  =/  r=room  (fresh:ursketch-game title.server host)
  =.  r  r(players ~, order ~, settings [120 'default' ~ ~[bank.server] ~])
  $(entries t.entries, rooms (~(put by rooms) id.server r))
++  idle
  |=  r=room
  ^-  room
  ?^  players.r  r
  r(absent ~, phase %waiting, started %.n, turn 0, deadline ~2000.1.1, answer '', choices ~, lines ~, hints 0, revealed ~, solves 0, solvers ~, outcome ~, order ~, finish-clock %.n)
--
