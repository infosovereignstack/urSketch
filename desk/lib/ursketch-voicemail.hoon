::  Durable, single-chain asynchronous telephone. No room leases or empty resets.
/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire, g=ursketch-game, fb=ursketch-feedback
|%
+$  person  [name=@t avatar=avatar]
+$  reservation  [who=@p nonce=@t deadline=@da until=@da loaded=@ud need=@ud hash=@ud draft=draft:t ids=(set @t)]
+$  thread  [title=@t owner=@p people=(map @p person) used=(set @p) removed=(set @p) hops=@ud writing=@ud drawing=@ud guessing=@ud entries=(list entry:t) token=@ud claim=(unit reservation) ended=? created=@da]
+$  old-state  [%0 threads=(map @t thread) inbox=(map @t json)]
+$  clip  [upload=@t mime=@t data=@t size=@ud voice=@t lang=@t text=@t]
+$  backup  [remaining=@ud paused=? at=@da lines=(list line) text=@t]
+$  state  [%1 threads=(map @t thread) inbox=(map @t json) clips=(map [room=@t key=@t] clip) backups=(map [room=@t nonce=@t] backup)]
::  Groups' native DM action, also used by the room-feedback integration.
+$  dm-action  dm-action:fb
++  turn-notification
  |=  [r=thread sender=@p recipient=@p at=@da completed=?]
  ^-  dm-action
  =/  creator=person  (~(got by people.r) owner.r)
  =/  text=@t
    (rap 3 ~[?:(completed 'A player has completed their turn in ' 'A turn has reopened in ') name.creator '\27s Voicemail thread ' title.r '. The next turn is available to be claimed!'])
  [recipient [sender at] %add [~[[%inline ~[text]]] sender at] ~ ~]
++  host  ~picter-dozzod-sarhut
++  admin  |=(who=@p ?|(=(who ~sarhut) =(who ~tansyr-tilbus)))
++  joined  |=([r=thread who=@p] (~(has by people.r) who))
++  eligible  |=([r=thread who=@p] ?&(!ended.r (joined r who) !(~(has in used.r) who) !(~(has in removed.r) who) (lth (lent entries.r) hops.r)))
++  task
  |=  r=thread
  ^-  @t
  ?:  ?=(~ entries.r)  'write'
  ?:  =(1 (mod (lent entries.r) 2))  'draw'
  'describe'
++  duration
  |=  r=thread
  ^-  @ud
  ?:  =((task r) 'write')  writing.r
  ?:  =((task r) 'draw')  drawing.r
  guessing.r
++  expiry
  |=  c=reservation
  ^-  @da
  until.c
++  owns
  |=  [r=thread who=@p nonce=@t now=@da]
  ^-  ?
  ?~  claim.r  %.n
  ?&(=(who who.u.claim.r) =(nonce nonce.u.claim.r) (gth (expiry u.claim.r) now) !ended.r)
++  fresh
  |=  [title=@t owner=@p creator=person hops=@ud writing=@ud drawing=@ud guessing=@ud now=@da]
  ^-  thread
  ?>  ?&((gth (met 3 title) 0) (lte (met 3 title) 96) (gte hops 1) (lte hops 250) (gte writing 10) (lte writing 600) (gte drawing 10) (lte drawing 600) (gte guessing 10) (lte guessing 600))
  [title owner (~(put by *(map @p person)) owner creator) ~ ~ hops writing drawing guessing ~ 0 ~ %.n now]
++  join
  |=  [r=thread who=@p p=person]
  ^-  thread
  ?>  !(~(has in removed.r) who)
  ?>  ?|((joined r who) ?&(!ended.r (lth ~(wyt by people.r) hops.r)))
  r(people (~(put by people.r) who p))
++  reserve
  |=  [r=thread who=@p nonce=@t now=@da]
  ^-  thread
  ?>  (eligible r who)
  ?>  ?&((gth (met 3 nonce) 0) (lte (met 3 nonce) 100))
  ?^  claim.r
    ?>  ?&((owns r who nonce now) =(who who.u.claim.r))
    r
  =/  previous=(unit entry:t)  (last-entry:t entries.r)
  =/  lines=(list line)  ?~(previous ~ lines.u.previous)
  r(token +(token.r), claim `[who nonce ~2000.1.1 (add now ~h1) 0 (lent lines) (mug lines) empty-draft:t ~])
++  loaded
  |=  [r=thread who=@p nonce=@t upto=@ud hash=@ud now=@da]
  ^-  thread
  ?>  (owns r who nonce now)
  =/  c=reservation  (need claim.r)
  ?>  ?&(=(hash hash.c) (lte upto need.c) (lte upto (add loaded.c 320)))
  r(claim `c(loaded (max upto loaded.c)))
++  ready
  |=  [r=thread who=@p nonce=@t now=@da]
  ^-  thread
  ?>  (owns r who nonce now)
  =/  c=reservation  (need claim.r)
  ?>  =(loaded.c need.c)
  ?:  !=(deadline.c ~2000.1.1)  r
  r(claim `c(deadline (add now (mul (duration r) ~s1))))
++  release
  |=  r=thread
  ^-  thread
  r(claim ~, token +(token.r))
++  finish
  |=  [r=thread who=@p nonce=@t now=@da]
  ^-  thread
  (finish-spoken r who nonce now %.n)
++  finish-spoken
  |=  [r=thread who=@p nonce=@t now=@da spoken=?]
  ^-  thread
  ?>  (owns r who nonce now)
  =/  c=reservation  (need claim.r)
  ?>  !=(deadline.c ~2000.1.1)
  =/  d=draft:t  draft.c
  =/  draw=?  =((task r) 'draw')
  ?>  ?:(draw ?=(^ lines.d) ?|((gth (met 3 text.d) 0) ?&(spoken =((task r) 'describe'))))
  ?>  ?|(!=((task r) 'write') !(same-title title.r text.d))
  =/  p=person  (~(got by people.r) who)
  =/  e=entry:t  [who name.p avatar.p ?:(draw %drawing %text) text.d lines.d width.d height.d]
  r(entries (snoc entries.r e), used (~(put in used.r) who), claim ~, token +(token.r), ended (gte +((lent entries.r)) hops.r))
::  Approximate-substring edit distance: at least 90% of the normalized title
::  appearing in the initial prompt is rejected, even inside a longer sentence.
++  normalize
  |=  s=@t
  ^-  tape
  (skim (cass (trip s)) |=(c=@tD ?|(?&((gte c 'a') (lte c 'z')) ?&((gte c '0') (lte c '9')) (gte c 128))))
++  same-title
  |=  [title=@t prompt=@t]
  ^-  ?
  =/  pattern=tape  (normalize title)
  =/  input=tape  (normalize prompt)
  =/  n=@ud  (lent pattern)
  ?:  =(n 0)  %.n
  =/  previous=(list @ud)  (gulf 0 n)
  =/  best=@ud  n
  |-  ^-  ?
  ?~  input  (gte (mul (sub n (min best n)) 100) (mul n 90))
  =/  next=(list @ud)
    =/  j=@ud  1
    =/  row=(list @ud)  ~[0]
    |-  ^-  (list @ud)
    ?:  (gth j n)  (flop row)
    =/  cost=@ud  ?:(=(i.input (snag (dec j) pattern)) 0 1)
    =/  value=@ud  (min (add cost (snag (dec j) previous)) (min +((snag j previous)) +((snag 0 row))))
    $(j +(j), row [value row])
  $(input t.input, previous next, best (min best (snag n next)))
--
