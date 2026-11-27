/+  t=ursketch-telurphone, c=ursketch-telurphone-catalog
|%
++  configured
  |=  [host=@p rid=@t]
  ^-  ?
  (lien servers:c |=([who=@p id=@t title=@t] ?&(=(host who) =(rid id))))
++  provision
  |=  [rooms=(map @t room:t) host=@p]
  ^-  (map @t room:t)
  =/  entries=(list server:c)  servers:c
  |-  ^-  (map @t room:t)
  ?~  entries  rooms
  =/  entry=server:c  i.entries
  ?:  !=(host host.entry)  $(entries t.entries)
  =/  prior=(unit room:t)  (~(get by rooms) id.entry)
  =/  r=room:t
    ?^  prior  u.prior(title title.entry)
    =/  blank=room:t  (fresh:t title.entry host [title.entry ['orange' 'neutral' 'none'] %.n])
    blank(players ~, people ~)
  $(entries t.entries, rooms (~(put by rooms) id.entry r))
--
