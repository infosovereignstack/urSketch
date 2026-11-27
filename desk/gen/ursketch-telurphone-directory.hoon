::  Isolated directory and dedicated-room tests; returned cards are never executed.
/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire, *ursketch-social-config
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  result
  %-  mule
  |.
  =/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-telurphone/hoon))
  =/  bowl=bowl:gall  *bowl:gall
  =.  bowl  bowl(our coordinator, src ~nec, now now)
  =/  registry=agent:gall  ~(. app bowl)
  =/  j=json  (need (de:json:html '{"action":"advertise","host":"~zod","rooms":[{"host":"~zod","id":"phone-test","title":"Public game","count":2,"capacity":14,"phase":"lobby","round":1,"rounds":2,"lines":["secret"],"prompt":"secret"}]}'))
  =/  registered  (on-poke:registry %json !>(j))
  =/  saved=state:t  !<(state:t on-save:+.registered)
  ?>  (~(has by directory.saved) ~nec)
  ?>  !(~(has by directory.saved) ~zod)
  =/  record=[until=@da rooms=(list json)]  (~(got by directory.saved) ~nec)
  =/  row=json  (head rooms.record)
  ?>  ?=(%o -.row)
  ?>  ?&(=((text:w row 'host') '~nec') !(~(has by p.row) 'lines') !(~(has by p.row) 'prompt'))
  =/  refreshed  (on-poke:+.registered %json !>(j))
  ?>  ?=(~ -.refreshed)
  =/  future=agent:gall  ~(. +.refreshed bowl(now (add now ~m2)))
  =/  expired  (on-arvo:future /directory-tick [%behn %wake ~])
  =/  pruned=state:t  !<(state:t on-save:+.expired)
  ?>  ?=(~ directory.pruned)
  =/  withdrawn=json  (need (de:json:html '{"action":"advertise","rooms":[]}'))
  =/  removed  (on-poke:+.registered %json !>(withdrawn))
  =/  removed-state=state:t  !<(state:t on-save:+.removed)
  ?>  ?=(~ directory.removed-state)
  =/  non-coordinator=agent:gall  ~(. app bowl(our ~zod))
  ?>  ?=(~ (mole |.((on-poke:non-coordinator %json !>(j)))))
  ?>  ?=(~ (mole |.((on-watch:non-coordinator /directory))))
  ::  Dedicated infrastructure does not consume a seat; first joiner controls the game.
  =/  host=@p  ~picter-dozzod-sarhut
  =/  server=agent:gall  ~(. app bowl(our host, src host))
  =/  booted  on-init:server
  =/  seeded=state:t  !<(state:t on-save:+.booted)
  =/  r=room:t  (~(got by rooms.seeded) 'phone-00000001')
  ?>  ?&(=(title.r 'Telurphone 1') ?=(~ players.r) ?=(%lobby phase.r))
  =/  guest=agent:gall  ~(. +.booted bowl(our host, src ~nec))
  =/  join=json  (need (de:json:html '{"action":"join","host":"~picter-dozzod-sarhut","room":"phone-00000001","request":"join","name":"First player","avatar":{"body":"orange","face":"neutral","hat":"none"}}'))
  =/  joined  (on-poke:guest %json !>(join))
  =/  joined-state=state:t  !<(state:t on-save:+.joined)
  =/  active=room:t  (~(got by rooms.joined-state) 'phone-00000001')
  ?>  ?&(=(owner.active ~nec) =(players.active ~[~nec]))
  =/  leave=json  (need (de:json:html '{"action":"leave","host":"~picter-dozzod-sarhut","room":"phone-00000001","request":"leave"}'))
  =/  left  (on-poke:+.joined %json !>(leave))
  =/  empty=state:t  !<(state:t on-save:+.left)
  =/  reset=room:t  (~(got by rooms.empty) 'phone-00000001')
  ?>  ?&(?=(~ players.reset) ?=(~ albums.reset) ?=(~ drafts.reset) ?=(%lobby phase.reset) =(title.reset 'Telurphone 1'))
  ::  Existing version-1 saved rooms and delivery receipts migrate losslessly.
  =/  old=prior-state:t  [%1 rooms.joined-state leases.joined-state last.joined-state joins.joined-state delivered.joined-state closing.joined-state proxies.joined-state]
  =/  reloaded  (on-load:+.joined !>(old))
  =/  upgraded=state:t  !<(state:t on-save:+.reloaded)
  ?>  ?&(=(rooms.joined-state rooms.upgraded) =(leases.joined-state leases.upgraded) =(last.joined-state last.upgraded) =(delivered.joined-state delivered.upgraded))
  'PASS: authenticated automatic discovery, metadata-only registration, quiet renewals, expiry, withdrawal, dedicated provisioning, first-player control, empty-server reset and saved-state migration; no cards executed'
[%noun result]
