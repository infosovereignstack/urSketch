::  Simulated Gall bowls only. Returned network/timer/archive cards are not executed.
/+  *ursketch-types, t=ursketch-telurphone, d=ursketch-telurphone-delivery, w=ursketch-wire
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-telurphone/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now now, eny eny, sup (~(put by sup.bowl) *duct [~zod /stream/phone-test/~zod]))
=/  initial=agent:gall  ~(. app bowl)
=/  person=person:t  ['Artist' ['orange' 'neutral' 'none'] %.y]
=/  seats=(list @p)  ~[~zod ~nec ~bud ~wes]
=/  ink=(list line)
  %+  turn  (gulf 0 599)
  |=  i=@ud
  ['#000000' 3 (mod i 1.000) (mod i 700) (mod +(i) 1.000) (mod +(i) 700) %stroke 100 %.n 0 (cat 3 'stroke:' (scot %ud i))]
=/  r=room:t  (fresh:t 'Preload test' ~zod person)
=/  people=(map @p person:t)  (~(gas by people.r) (turn seats |=(who=@p [who person])))
=/  albums=(map @p (list entry:t))
  (~(gas by *(map @p (list entry:t))) (turn seats |=(who=@p [who ~[[who 'Artist' avatar.person %text 'A sleepy cat' ~ 1.000 700]]])))
=/  draft=draft:t  empty-draft:t
=.  r  r(players seats, people people, phase %playing, round 1, token 2, deadline (add now ~s150), offsets ~[0 1 2 3], albums albums, drafts (~(put by drafts.r) ~wes draft(lines ink)))
=/  state=state:t  *state:t
=.  state  state(rooms (~(put by rooms.state) 'phone-test' r))
=/  loaded  (on-load:initial !>(state))
=/  active=agent:gall  +.loaded
=/  send
  |=  [a=agent:gall who=@p action=@t token=@ud extra=(list [@t json])]
  ^-  (quip card:agent:gall agent:gall)
  =/  caller=agent:gall  ~(. a bowl(src who))
  =/  message=json  (obj:w (welp ~[['action' s+action] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'preload-test'] ['name' s+'Artist'] ['avatar' (avatar-json:t avatar.person)] ['token' (numb:w token)]] extra))
  (on-poke:caller %json !>(message))
=/  facts
  |=  [cards=(list card:agent:gall) kind=@t]
  ^-  (list json)
  %+  murn  cards
  |=  c=card:agent:gall
  ?.  ?=([%give %fact * %json *] c)  ~
  =/  value=json  !<(json +.+.+.+.c)
  ?.  =((text:w value 'kind') kind)  ~
  `value
::  A missed Edit status is repaired by a small submitted-state heartbeat.
=/  repair  (send active ~zod 'heartbeat' 2 ~[['submitted' n+'1']])
?>  =(1 (lent (facts -.repair 'telephone-status')))
?>  =(0 (lent (facts -.repair 'telephone-room')))
::  The next participant is ~zod; a different participant cannot request the asset.
=/  preview=source:d  (need (preview:d r ~zod))
?>  ?&(=(album.preview ~bud) =(author.value.preview ~wes))
?>  !(allowed:d r ~nec ~bud 1)
?>  ?=(~ (mole |.((send active ~nec 'asset' 2 ~[['album' s+'~bud'] ['step' n+'1'] ['from' n+'0']]))))
::  Unsealed drawings cannot be acknowledged as final.
?>  ?=(~ (mole |.((send active ~zod 'asset-ready' 2 ~[['album' s+'~bud'] ['step' n+'1'] ['hash' (numb:w (fingerprint:d preview))] ['count' n+'600']]))))
=/  added  (send active ~wes 'draw' 2 ~[['lines' a+~[a+~[n+'0' n+'0' n+'3' n+'10' n+'10' n+'20' n+'20' n+'100' b+%.n n+'0' s+'last:1']]]])
=/  patches=(list json)  (facts -.added 'telephone-asset')
?>  =(1 (lent patches))
=/  patch=json  (head patches)
?>  ?&(=(600 (number:w patch 'from')) =(1 (lent (array:w patch 'lines'))))
=/  active=agent:gall  +.added
=/  finished  (send active ~wes 'done' 2 ~)
=/  active=agent:gall  +.finished
=/  state=state:t  !<(state:t on-save:active)
=/  r=room:t  (~(got by rooms.state) 'phone-test')
=/  item=source:d  (need (preview:d r ~zod))
=/  hash=@ud  (fingerprint:d item)
::  Repair is bounded to 1024 commands and resumes from the requested offset.
=/  first  (send active ~zod 'asset' 2 ~[['album' s+'~bud'] ['step' n+'1'] ['hash' (numb:w hash)] ['from' n+'0']])
=/  first-json=json  (head (facts -.first 'telephone-asset'))
?>  =(601 (lent (array:w first-json 'lines')))
=/  reset  (send active ~zod 'asset' 2 ~[['album' s+'~bud'] ['step' n+'1'] ['hash' n+'0'] ['from' n+'512']])
?>  =(0 (number:w (head (facts -.reset 'telephone-asset')) 'from'))
=/  last  (send active ~zod 'asset' 2 ~[['album' s+'~bud'] ['step' n+'1'] ['hash' (numb:w hash)] ['from' n+'512']])
?>  =(89 (lent (array:w (head (facts -.last 'telephone-asset')) 'lines')))
::  A matching preloaded receipt survives the draw-to-description handoff.
=/  received  (send active ~zod 'asset-ready' 2 ~[['album' s+'~bud'] ['step' n+'1'] ['hash' (numb:w hash)] ['count' n+'601']])
?>  =(0 (lent (facts -.received 'telephone-status')))
=/  recipient=agent:gall  +.received
=/  received-state=state:t  !<(state:t on-save:recipient)
?>  (~(has in delivered.received-state) ['phone-test' ~bud 1 hash ~zod])
=/  next=room:t  (advance:t r now)
=.  received-state  received-state(rooms (~(put by rooms.received-state) 'phone-test' next))
=/  resumed  (on-load:initial !>(received-state))
=/  recipient=agent:gall  +.resumed
=/  full  (on-watch:recipient /stream/phone-test/~zod)
=/  full-json=json  (head (facts -.full 'telephone-room'))
?>  ?=(%o -.full-json)
::  A new watch invalidates the previous browser receipt and asks for reconfirmation.
?>  (bo:dejs:format (need (~(get by p.full-json) 'loading')))
=/  recipient=agent:gall  +.full
::  Composition is accepted while the global receipt barrier is still closed.
=/  early-text  (send recipient ~zod 'text' 3 ~[['text' s+'I can type while other ships load']])
?>  =('I can type while other ships load' (text:w (head (facts -.early-text 'telephone-text')) 'text'))
=/  recipient=agent:gall  +.early-text
=/  late=agent:gall  ~(. recipient bowl(now (add now ~s30)))
=/  confirmation=json  (obj:w ~[['action' s+'asset-ready'] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'late-receipt'] ['token' n+'3'] ['album' s+'~bud'] ['step' n+'1'] ['hash' (numb:w hash)] ['count' n+'601']])
=/  confirming  (on-poke:late %json !>(confirmation))
=/  recipient=agent:gall  +.confirming
=/  started=state:t  !<(state:t on-save:recipient)
=/  current=room:t  (~(got by rooms.started) 'phone-test')
?>  =(deadline.current (add now ~s90))
=/  status-json=json  (head (facts -.confirming 'telephone-status'))
?>  ?=(%o -.status-json)
?>  !(bo:dejs:format (need (~(get by p.status-json) 'loading')))
::  Saving a description sends small metadata, never the predecessor's commands.
=/  text  (send recipient ~zod 'text' 3 ~[['text' s+'An astronaut cat']])
=/  text-json=json  (head (facts -.text 'telephone-text'))
?>  ?=(%o -.text-json)
?>  (lth (met 3 (en:json:html text-json)) 5.000)
?>  =('An astronaut cat' (text:w text-json 'text'))
?>  !(~(has by p.text-json) 'prompt')
?>  !(~(has by p.text-json) 'lines')
::  Without the receipt, a deadline wake holds the task instead of advancing it.
=.  state  state(rooms (~(put by rooms.state) 'phone-test' next), delivered ~)
=/  blocked  (on-load:initial !>(state))
=/  blocked-agent=agent:gall  +.blocked
=/  clock=agent:gall  ~(. blocked-agent bowl(now deadline.next))
=/  delayed  (on-arvo:clock /turn/phone-test/3/[(scot %da deadline.next)] [%behn %wake ~])
=/  delayed-agent=agent:gall  +.delayed
=/  delayed-state=state:t  !<(state:t on-save:delayed-agent)
=/  held=room:t  (~(got by rooms.delayed-state) 'phone-test')
?>  ?&(=(3 token.held) =(2 round.held) (gth deadline.held deadline.next))
?>  !(~(has in closing.delayed-state) ['phone-test' 3])
::  Expired drawing input closes, but accepted late uploads drain before archiving.
=/  upload-state=state:t  state(rooms (~(put by rooms.state) 'phone-test' r), delivered ~, closing ~)
=/  upload-loaded  (on-load:initial !>(upload-state))
=/  uploading=agent:gall  +.upload-loaded
=/  upload-clock=agent:gall  ~(. uploading bowl(now deadline.r))
=/  draining  (on-arvo:upload-clock /turn/phone-test/2/[(scot %da deadline.r)] [%behn %wake ~])
=/  uploading=agent:gall  +.draining
=/  draining-state=state:t  !<(state:t on-save:uploading)
?>  (~(has in closing.draining-state) ['phone-test' 2])
?>  ?=(~ (mole |.((send uploading ~zod 'edit' 2 ~))))
?>  ?=(~ (mole |.((send uploading ~nec 'finish-uploads' 2 ~))))
=/  batch=(list json)  (turn (scag 256 ink) pack:w)
=/  late-draw=json  (obj:w ~[['action' s+'draw'] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'late-ink'] ['name' s+'Artist'] ['avatar' (avatar-json:t avatar.person)] ['token' n+'2'] ['lines' a+batch]])
=/  upload-clock=agent:gall  ~(. uploading bowl(now (add deadline.r ~s5)))
=/  uploaded  (on-poke:upload-clock %json !>(late-draw))
=/  uploading=agent:gall  +.uploaded
=/  done-json=json  (obj:w ~[['action' s+'done'] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'drained'] ['token' n+'2']])
=/  finalized  (on-poke:uploading %json !>(done-json))
=/  final-agent=agent:gall  +.finalized
=/  final-state=state:t  !<(state:t on-save:final-agent)
=/  final-room=room:t  (~(got by rooms.final-state) 'phone-test')
?>  ?&(=(2 round.final-room) =(3 token.final-room))
=/  kept=source:d  (need (find:d final-room ~wes 1))
?>  =(256 (lent lines.value.kept))
?>  !(~(has in closing.final-state) ['phone-test' 2])
::  Retrying an already accepted command remains idempotent at the drawing limit.
=/  mass=(list line)  (reap 40.000 (head ink))
=/  limit-room=room:t  r(drafts (~(put by drafts.r) ~wes draft(lines mass)))
=/  limit-state=state:t  state(rooms (~(put by rooms.state) 'phone-test' limit-room))
=/  limit-loaded  (on-load:initial !>(limit-state))
=/  limit-agent=agent:gall  +.limit-loaded
=/  retried  (send limit-agent ~wes 'draw' 2 ~[['lines' a+~[(pack:w (head ink))]]])
=/  retry-agent=agent:gall  +.retried
=/  retry-state=state:t  !<(state:t on-save:retry-agent)
=/  retry-room=room:t  (~(got by rooms.retry-state) 'phone-test')
?>  =(40.000 (lent lines:(~(got by drafts.retry-room) ~wes)))
::  A reused remote watch refreshes the snapshot instead of opening a duplicate.
=/  proxy-path=path  /proxy/~zod/stream/phone-test/~nec
=/  proxy-bowl=bowl:gall  bowl(our ~nec, src ~nec)
=/  watcher  ~(put by wex.proxy-bowl)
=.  proxy-bowl  proxy-bowl(wex (watcher [proxy-path ~zod %ursketch-telurphone] [%.y /stream/phone-test/~nec]))
=/  proxy-agent=agent:gall  ~(. initial proxy-bowl)
=/  watched  (on-watch:proxy-agent proxy-path)
?>  =(1 (lent -.watched))
=/  c=card:agent:gall  (head -.watched)
?>  ?=([%pass * %agent * %poke %json *] c)
=/  refresh=json  !<(json +.+.+.+.+.+.c)
?>  =((text:w refresh 'action') 'sync')
?>  ?=(%o -.refresh)
?>  (bo:dejs:format (need (~(get by p.refresh) 'stream')))
::  Legacy saved state upgrades without changing rooms, drafts, albums or membership.
=/  old=old-state:t  [%0 rooms.state leases.state last.state joins.state]
=/  migrated  (on-load:initial !>(old))
=/  migrated-agent=agent:gall  +.migrated
=/  migrated-state=state:t  !<(state:t on-save:migrated-agent)
?>  =(rooms.state rooms.migrated-state)
:-  %noun
:~  ['result' 'PASS: authorized hidden delta preload, final-only receipts, bounded versioned repair, reconfirmation, full timer after delayed receipt, small autosaves, paused deadlines and migration; no cards executed']
    ['description-autosave-json-bytes' (met 3 (en:json:html text-json))]
    ['native-cards-executed' %.n]
==
