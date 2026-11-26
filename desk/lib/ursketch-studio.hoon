/+  *ursketch-types
|%
+$  peer  [name=@t avatar=json active=? seen=@da joined=@da]
+$  old-state  [%0 lines=(list line) prompt=@t revision=@ud recent=(list @t)]
+$  prior-state  [%1 lines=(list line) prompt=@t revision=@ud recent=(list @t) access=@t session=@ud until=@da active=? members=(map @p peer) invited=(set @p) authors=(map @t @p) incoming=(map @p json) directory=(map @p json)]
+$  state  [%2 lines=(list line) prompt=@t revision=@ud recent=(list @t) access=@t session=@ud until=@da active=? members=(map @p peer) invited=(set @p) authors=(map @t @p) incoming=(map @p json) directory=(map @p json) proxies=(map path json)]
+$  pals-records  [outgoing=(map @p (set @ta)) incoming=(set @p) receipts=(map @p ?)]
++  empty
  ^-  state
  [%2 ~ '' 0 ~ 'private' 1 ~2000.1.1 %.n ~ ~ ~ ~ ~ ~]
++  expired
  |=  [s=state now=@da]
  ^-  ?
  ?&((gth until.s ~2000.1.1) (lte until.s now))
++  reset
  |=  s=state
  ^-  state
  s(lines ~, prompt '', revision +(revision.s), access 'private', session +(session.s), until ~2000.1.1, active %.n, members ~, invited ~, authors ~)
++  allowed
  |=  [s=state owner=@p who=@p friend=?]
  ^-  ?
  ?|(=(owner who) (~(has in invited.s) who) =(access.s 'public') ?&(=(access.s 'friends') friend))
++  present
  |=  [p=peer now=@da]
  ^-  ?
  ?&(active.p (gth (add seen.p ~s45) now))
--
