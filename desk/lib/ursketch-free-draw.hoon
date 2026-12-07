::  Shared-canvas contributors come from authenticated action ownership.
/+  *ursketch-types, ursketch-game, re=ursketch-room-extras
|%
++  contributors
  |=  [r=room e=extra:re]
  ^-  (list @p)
  =/  authors=(set @p)  ~
  =/  lines=(list line)  lines.r
  ::  Consecutive commands of one action share a key: look up each key once.
  =/  last=(unit @t)  ~
  |-  ^-  (list @p)
  ?~  lines  ~(tap in authors)
  ::  Clear hides every earlier mark. A clear-only canvas has no artists.
  ?:  =(kind.i.lines 'clear')  ~(tap in authors)
  ?:  ?&(?=(^ last) (has-key:ursketch-game id.i.lines u.last))  $(lines t.lines)
  =/  key=@t  (action-key:ursketch-game id.i.lines)
  =/  who=(unit @p)  (~(get by authors.e) key)
  $(lines t.lines, last `key, authors ?~(who authors (~(put in authors) u.who)))
++  ended
  |=  [before=room after=(unit room)]
  ^-  ?
  ?.  ?&(?=(%waiting phase.before) !started.before)  %.n
  ?~  after  %.y
  ?.  ?=(%waiting phase.u.after)  %.y
  ?|(started.u.after ?=(~ players.u.after))
--
