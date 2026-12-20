/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] [[desk=@tas ~] *]]
=/  app=agent:gall  !<(agent:gall .^(vase %ca /[(scot %p p.bek)]/[desk]/[(scot %da now)]/app/ursketch-telurphone/hoon))
=/  bowl=bowl:gall  *bowl:gall
=.  bowl  bowl(our ~zod, src ~zod, now now, eny eny)
=/  initial=agent:gall  ~(. app bowl)
=/  send
  |=  [a=agent:gall who=@p action=@t token=@ud extra=(list [@t json])]
  ^-  (quip card:agent:gall agent:gall)
  =/  caller=agent:gall  ~(. a bowl(src who))
  =/  message=json  (obj:w (welp ~[['action' s+action] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'test-request'] ['name' s+(scot %p who)] ['avatar' (obj:w ~[['body' s+'orange'] ['face' s+'neutral'] ['hat' s+'none']])] ['token' (numb:w token)]] extra))
  (on-poke:caller %json !>(message))
=/  created  (send initial ~zod 'create' 0 ~[['title' s+'Telephone test']])
=/  active=agent:gall  +.created
::  Leaving the last occupied seat deletes the room; a join cannot resurrect it.
=/  emptied  (send active ~zod 'leave' 0 ~)
=/  empty-agent=agent:gall  +.emptied
=/  empty-state=state:t  !<(state:t on-save:empty-agent)
?>  !(~(has by rooms.empty-state) 'phone-test')
?>  ?=(~ last.empty-state)
?>  ?=(~ (mole |.((send empty-agent ~nec 'join' 0 ~))))
=/  players=(list @p)  ~[~nec ~bud ~wes]
=/  active=agent:gall
  =/  rest=(list @p)  players
  =/  a=agent:gall  active
  |-  ^-  agent:gall
  ?~  rest  a
  =/  result  (send a i.rest 'join' 0 ~)
  $(rest t.rest, a +.result)
::  Room chat has no effect on game state and rejects nonparticipants/control text.
=/  chatted  (send active ~nec 'chat' 0 ~[['text' s+'Hello room']])
=/  unchanged=agent:gall  +.chatted
?>  =(on-save:active on-save:unchanged)
=/  watched=bowl:gall
  bowl(sup (~(gas by sup.bowl) ~[[~[/one] [~zod /stream/phone-test/~zod]] [~[/two] [~nec /room/phone-test/~nec]] [~[/other] [~bud /stream/another-room/~bud]] [~[/outsider] [~sampel /stream/phone-test/~sampel]]]))
=/  watched-agent=agent:gall  ~(. active watched)
=/  delivered  (on-poke:watched-agent %json !>((obj:w ~[['action' s+'chat'] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'chat-test'] ['text' s+'Hello friends']])))
::  Two authorized room streams and the sender ACK; no drawing or task payloads.
?>  =(3 (lent -.delivered))

?>  ?=(~ (mole |.((send active ~sampel 'chat' 0 ~[['text' s+'Not a member']]))))
?>  ?=(~ (mole |.((send active ~nec 'chat' 0 ~[['text' s+'bad\0atext']]))))
?>  ?=(~ (mole |.((send active ~nec 'start' 0 ~))))
=/  begun  (send active ~zod 'start' 0 ~)
=/  active=agent:gall  +.begun
=/  saved=state:t  !<(state:t on-save:active)
=/  room=room:t  (~(got by rooms.saved) 'phone-test')
?>  ?&(?=(%playing phase.room) =(0 round.room) =(4 (lent players.room)))
::  A player who missed a handoff receives a complete private task on heartbeat.
::  Matching clients get only the lease renewal and ACK, without retransmitting art.
=/  caught-up  (send active ~zod 'heartbeat' token.room ~[['lineCount' n+'0']])
?>  =(2 (lent -.caught-up))
=/  behind  (send active ~zod 'heartbeat' 0 ~[['lineCount' n+'0']])
?>  =(3 (lent -.behind))
=/  restored  (on-load:active on-save:active)
=/  restored-agent=agent:gall  +.restored
?>  =(on-save:active on-save:restored-agent)
=/  first  (send active ~zod 'done' token.room ~)
=/  edited  (send +.first ~zod 'edit' token.room ~)
=/  edit-agent=agent:gall  +.edited
=/  edit-state=state:t  !<(state:t on-save:edit-agent)
?>  =(0 (ready:t (~(got by rooms.edit-state) 'phone-test')))
::  Four complete rounds, with private simultaneous drafts and automatic handoff.
=/  active=agent:gall  edit-agent
=/  round=@ud  0
|-
?:  (lth round 4)
  =/  saved=state:t  !<(state:t on-save:active)
  =/  before=room:t  (~(got by rooms.saved) 'phone-test')
  ::  Timeout passes unfinished ink even if nobody clicked Done.
  =/  timeout-proof=?
    ?:  !=(round 1)  %.y
    =/  unfinished  (send active ~zod 'draw' token.before ~[['lines' a+~[a+~[n+'0' n+'0' n+'3' n+'10' n+'10' n+'100' n+'100' n+'100' b+%.n n+'0' s+'first:1']]] ['width' n+'1600'] ['height' n+'900']])
    =/  writer=agent:gall  +.unfinished
    =/  undone  (send writer ~zod 'undo' token.before ~[['undoAction' s+'first']])
    =/  redone  (send +.undone ~zod 'redo' token.before ~)
    =/  writer=agent:gall  +.redone
    =/  ink-state=state:t  !<(state:t on-save:writer)
    =/  ink=room:t  (~(got by rooms.ink-state) 'phone-test')
    ?>  =(1 (lent lines:(~(got by drafts.ink) ~zod)))
    =/  clock=agent:gall  ~(. writer bowl(now deadline.before))
    =/  expired  (on-arvo:clock /turn/phone-test/[(scot %ud token.before)]/[(scot %da deadline.before)] [%behn %wake ~])
    =/  expired-agent=agent:gall  +.expired
    =/  expired-state=state:t  !<(state:t on-save:expired-agent)
    =/  carried=room:t  (~(got by rooms.expired-state) 'phone-test')
    ?>  =(2 round.carried)
    =/  chain=(list entry:t)  (~(got by albums.carried) (assigned:t before ~zod))
    =/  last=entry:t  (snag 1 chain)
    ?&(=(1 (lent lines.last)) =(width.last 1.600) =(height.last 900))
  ?>  timeout-proof
  =/  done
    =/  rest=(list @p)  ~[~zod ~nec ~bud ~wes]
    =/  a=agent:gall  active
    =/  cards=(list card:agent:gall)  ~
    |-  ^-  (quip card:agent:gall agent:gall)
    ?~  rest  [cards a]
    =/  lines=json  a+~[a+~[n+'0' n+'0' n+'3' n+'10' n+'10' n+'100' n+'100' n+'100' b+%.n n+'0' s+'stroke-1']]
    =/  draft
      ?:  =(1 (mod round 2))  (send a i.rest 'draw' token.before ~[['lines' lines]])
      (send a i.rest 'text' token.before ~[['text' s+(cat 3 'secret-' (scot %p i.rest))]])
    =/  ready  (send +.draft i.rest 'done' token.before ~)
    =/  ready
      ?.  ?&((playing-draw:t before) =(i.rest ~zod))  ready
      ::  Edit remains possible until the last participant submits.
      =/  reopened  (send +.ready ~zod 'edit' token.before ~)
      =/  amended  (send +.reopened ~zod 'draw' token.before ~[['lines' a+~[a+~[n+'0' n+'0' n+'3' n+'20' n+'20' n+'120' n+'120' n+'100' b+%.n n+'0' s+'edit:1']]]])
      (send +.amended ~zod 'done' token.before ~)
    $(rest t.rest, a +.ready, cards (welp cards -.ready))
  =/  completion  done
  =/  next-agent=agent:gall  +.completion
  =/  next=state:t  !<(state:t on-save:next-agent)
  =/  after=room:t  (~(got by rooms.next) 'phone-test')
  ?>  =(+(token.before) token.after)
  ?:  =(1 (mod round 2))
    ?>  =(0 (lent (skim -.completion |=(card=card:agent:gall ?=([%pass [%archive *] %agent * %poke %json *] card)))))
    $(active next-agent, round +(round))
  $(active next-agent, round +(round))
=/  saved=state:t  !<(state:t on-save:active)
=/  room=room:t  (~(got by rooms.saved) 'phone-test')
?>  ?&(?=(%exhibit phase.room) !running.room =(0 shown.room))
?>  ?=(~ (mole |.((send active ~nec 'reveal-start' token.room ~))))
=/  reveal  (send active ~zod 'reveal-start' token.room ~)
=/  active=agent:gall  +.reveal
=/  saved=state:t  !<(state:t on-save:active)
=/  room=room:t  (~(got by rooms.saved) 'phone-test')
?>  running.room
::  Automatic reveal advances from the host's persisted timer.
=/  clock=agent:gall  ~(. active bowl(now deadline.room))
=/  tick  (on-arvo:clock /turn/phone-test/[(scot %ud token.room)]/[(scot %da deadline.room)] [%behn %wake ~])
=/  active=agent:gall  +.tick
=/  saved=state:t  !<(state:t on-save:active)
?>  =(1 shown:(~(got by rooms.saved) 'phone-test'))
::  Impersonating another watch identity and stale-round writes are rejected.
=/  foreign=agent:gall  ~(. active bowl(src ~nec))
?>  ?=(~ (mole |.((on-watch:foreign /room/phone-test/~bud))))
?>  ?=(~ (mole |.((send active ~zod 'text' 1 ~[['text' s+'late']]))))
::  A remote join is remembered only after the room host acknowledges it.
=/  proxy=agent:gall  ~(. initial bowl(our ~nec, src ~nec))
=/  request=json  (obj:w ~[['action' s+'join'] ['host' s+'~zod'] ['room' s+'phone-test'] ['request' s+'remote-join']])
=/  relayed  (on-poke:proxy %json !>(request))
=/  proxy=agent:gall  +.relayed
=/  pending=state:t  !<(state:t on-save:proxy)
?>  ?=(~ last.pending)
=/  confirmed  (on-agent:proxy /command/remote-join [%poke-ack ~])
=/  proxy=agent:gall  +.confirmed
=/  remembered=state:t  !<(state:t on-save:proxy)
?>  =(`[~zod 'phone-test'] last.remembered)
[%noun 'PASS: actual phone agent creates/joins, enforces host controls, persists state, supports Done/Edit, completes four rounds, never archives or delivers artwork from the host, starts protected timed reveals, and rejects forged/private watches and stale actions; no network cards executed']
