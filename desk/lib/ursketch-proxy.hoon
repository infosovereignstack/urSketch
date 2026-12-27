::  Following another ship's lobby or room for our own browser.
::
::  Ames never drops a message: a watch sent to a ship that is away waits,
::  resent every couple of minutes, until it answers. Browsers give up after
::  a minute and try again, so passing on each %leave and %watch left
::  thousands waiting for one silent host. Instead the first watch stays out
::  until it is answered, and every later try joins it.
::
|%
::  +unanswered: our watch on this wire is out, and the host has yet to answer
++  unanswered
  |=  [=bowl:gall =wire who=ship app=term]
  ^-  ?
  =/  out  (~(get by wex.bowl) [wire who app])
  ?=([~ %| *] out)
::  +unread: no browser of ours follows this path
++  unread
  |=  [=bowl:gall =path]
  ^-  ?
  !(lien ~(val by sup.bowl) |=([who=ship p=^path] =(p path)))
::  +answer: the host's answer to a watch. A refusal closes the path; a yes
::  that comes after every browser gave up is let go at once.
++  answer
  |=  [=bowl:gall =wire app=term refused=?]
  ^-  (list card:agent:gall)
  ?:  refused  ~[[%give %kick ~[wire] ~]]
  ?.  (unread bowl wire)  ~
  ?>  ?=([%proxy @ *] wire)
  ~[[%pass wire %agent [(slav %p i.t.wire) app] %leave ~]]
--
