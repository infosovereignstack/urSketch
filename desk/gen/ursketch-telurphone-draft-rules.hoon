::  Pure simulated bowls. Network and timer cards are inspected, never executed.
/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-telurphone/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now now, eny eny, sup (~(put by sup.bowl) *duct [~zod /stream/phone-test/~zod]))
=/  initial=agent:gall  ~(. app bowl)
=/  person=person:t  ['Artist' ['orange' 'neutral' 'none'] %.y]
=/  r=room:t  (fresh:t 'Draft test' ~zod person)
=.  r  r(players ~[~zod ~nec], people (~(put by people.r) ~nec person), describing 40)
=/  previous=state-2:t  *state-2:t
=.  previous  previous(rooms (~(put by rooms.previous) 'phone-test' r))
=/  loaded  (on-load:initial !>(previous))
=/  agent=agent:gall  +.loaded
=/  s=state:t  !<(state:t on-save:agent)
?>  =(60 describing:(~(got by rooms.s) 'phone-test'))
::  Migration runs once; later intentional custom 40-second settings persist.
=.  s  s(rooms (~(put by rooms.s) 'phone-test' r))
=/  restored  (on-load:initial !>(s))
=/  restored-agent=agent:gall  +.restored
=/  kept=state:t  !<(state:t on-save:restored-agent)
?>  =(40 describing:(~(got by rooms.kept) 'phone-test'))
::  The already-published v3 state upgrades without reapplying default migration.
=/  v3=state-3:t  [%3 rooms.kept leases.kept last.kept joins.kept delivered.kept closing.kept proxies.kept directory.kept]
=/  v3-loaded  (on-load:initial !>(v3))
=/  v3-agent=agent:gall  +.v3-loaded
=/  v4=state:t  !<(state:t on-save:v3-agent)
?>  =(rooms.kept rooms.v4)
?>  ?=(~ text-clients.v4)

=/  r=room:t  (start:t r now 42)
=.  s  s(rooms (~(put by rooms.s) 'phone-test' r))
=/  loaded  (on-load:initial !>(s))
=/  active=agent:gall  +.loaded
=/  hello=json  (obj:w ~[['action' s+'join'] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'client-capability'] ['name' s+'Artist'] ['avatar' (avatar-json:t avatar.person)] ['textFlush' b+%.y]])
=/  joined  (on-poke:active %json !>(hello))
=/  active=agent:gall  +.joined
=/  capable=state:t  !<(state:t on-save:active)
?>  (~(has in text-clients.capable) ['phone-test' ~zod])

=/  clock=agent:gall  ~(. active bowl(now deadline.r))
=/  expired  (on-arvo:clock /turn/phone-test/[(scot %ud token.r)]/[(scot %da deadline.r)] [%behn %wake ~])
=/  closed=agent:gall  +.expired
=/  saved=state:t  !<(state:t on-save:closed)
=/  closing=room:t  (~(got by rooms.saved) 'phone-test')
?>  =(token.r token.closing)
?>  (~(has in closing.saved) ['phone-test' token.r])
::  A closing turn accepts the last text even after its original timer elapsed.
=/  late=agent:gall  ~(. closed bowl(now (add deadline.closing ~s1)))
=/  partial=@t  'A fuzzy kitten sleeping on a'
=/  message=json  (obj:w ~[['action' s+'text'] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'last-draft'] ['token' (numb:w token.r)] ['text' s+partial]])
=/  received  (on-poke:late %json !>(message))
=/  writer=agent:gall  +.received
=/  written=state:t  !<(state:t on-save:writer)
?>  =(partial text:(~(got by drafts:(~(got by rooms.written) 'phone-test')) ~zod))
?>  !done:(~(got by drafts:(~(got by rooms.written) 'phone-test')) ~zod)
=/  message=json  (obj:w ~[['action' s+'done'] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'expiry-done'] ['token' (numb:w token.r)]])
=/  submitted  (on-poke:writer %json !>(message))
=/  next-agent=agent:gall  +.submitted
=/  saved=state:t  !<(state:t on-save:next-agent)
=/  next=room:t  (~(got by rooms.saved) 'phone-test')
?>  =(1 round.next)
?>  =(partial text:(head (~(got by albums.next) (assigned:t r ~zod))))
::  Older streaming clients do not implement final text flush: never wait on them.
=/  legacy=state:t  s(text-clients ~)
=/  old-loaded  (on-load:initial !>(legacy))
=/  old-clock=agent:gall  ~(. +.old-loaded bowl(now deadline.r))
=/  old-expired  (on-arvo:old-clock /turn/phone-test/[(scot %ud token.r)]/[(scot %da deadline.r)] [%behn %wake ~])
=/  old-agent=agent:gall  +.old-expired
=/  old-saved=state:t  !<(state:t on-save:old-agent)
?>  =(1 round:(~(got by rooms.old-saved) 'phone-test'))
::  Non-streaming clients still pass unfinished nonblank drafts on timeout.
=/  draft=draft:t  empty-draft:t
=/  direct=room:t  r(drafts (~(put by drafts.r) ~zod draft(text partial)))
=/  carried=room:t  (advance:t direct now)
?>  =(partial text:(head (~(got by albums.carried) (assigned:t r ~zod))))
[%noun 'PASS: one-time 40-to-60 default migration, later custom timers preserved, timed final-draft flush, unfinished partial prompts retained, legacy timeout drafts retained; no cards executed']
