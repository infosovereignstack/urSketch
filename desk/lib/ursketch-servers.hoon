/+  *ursketch-types, ursketch-game, ursketch-server-catalog
|%
++  configured
  |=  [host=@p rid=@t]
  ^-  ?
  (lien servers:ursketch-server-catalog |=([ship=@p id=@t title=@t bank=@t] ?&(=(host ship) =(rid id))))
++  provision
  |=  [rooms=(map @t room) host=@p]
  ^-  (map @t room)
  =/  entries=(list server:ursketch-server-catalog)  servers:ursketch-server-catalog
  |-  ^-  (map @t room)
  ?~  entries  rooms
  =/  server=server:ursketch-server-catalog  i.entries
  ?:  ?|(!=(host host.server) (~(has by rooms) id.server))
    $(entries t.entries)
  =/  r=room  (fresh:ursketch-game title.server host)
  =.  r  r(players ~, order ~, settings [120 'default' ~ ~[bank.server] ~])
  $(entries t.entries, rooms (~(put by rooms) id.server r))
++  idle
  |=  r=room
  ^-  room
  ?^  players.r  r
  r(phase %waiting, started %.n, turn 0, deadline ~2000.1.1, answer '', choices ~, lines ~, hints 0, revealed ~, solves 0, solvers ~, outcome ~, order ~, finish-clock %.n)
--
