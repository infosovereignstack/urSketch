/+  *ursketch-types
|%
+$  entry  [id=@ud at=@da value=message]
+$  book  [sequence=@ud baseline=(list message) entries=(list entry) seen=(map @p @ud)]
+$  books  (map @t book)
++  empty  ^-  book  [0 ~ ~ ~]
++  chat
  |=  m=message
  ^-  ?
  ?|  =(kind.m 'chat')
      =(kind.m 'chat-close')
      =(kind.m 'warning')
      =(kind.m 'kick')
      =(kind.m 'rename')
      =(kind.m 'team')
      ?&(=(kind.m 'system') ?|(=((cut 3 [0 15] text.m) 'joined the room') =((cut 3 [0 13] text.m) 'left the room') =((cut 3 [0 12] text.m) 'disconnected')))
  ==
++  live
  |=  [e=entry now=@da]
  ^-  ?
  ?|(!(chat value.e) (gth (add at.e ~h1) now))
++  prune
  |=  [b=book now=@da]
  ^-  book
  b(entries (skim entries.b |=(e=entry (live e now))))
++  seed
  |=  [messages=(list message) players=(list player)]
  ^-  book
  [0 messages ~ (~(gas by *(map @p @ud)) (turn players |=(p=player [who.p 0])))]
++  sync
  |=  [b=book messages=(list message) now=@da minimum=@ud]
  ^-  book
  =/  overlap=@ud  (min (lent baseline.b) (sub (lent messages) (min minimum (lent messages))))
  =.  overlap
    |-  ^-  @ud
    ?:  =(overlap 0)  0
    ?:  =((scag overlap baseline.b) (slag (sub (lent messages) overlap) messages))  overlap
    $(overlap (dec overlap))
  =/  fresh=(list message)  (flop (scag (sub (lent messages) overlap) messages))
  |-  ^-  book
  ?~  fresh
    =.  b  (prune b now)
    b(baseline messages, entries (scag 160 entries.b))
  =/  m=message  i.fresh
  $(fresh t.fresh, b b(sequence +(sequence.b), entries [[+(sequence.b) now m] entries.b]))
++  join
  |=  [b=book who=@p]
  ^-  book
  b(seen (~(put by seen.b) who sequence.b))
++  retain
  |=  [b=book players=(list player)]
  ^-  book
  b(seen (~(gas by *(map @p @ud)) (skim ~(tap by seen.b) |=([who=@p floor=@ud] (lien players |=(p=player =(who.p who)))))))
++  visible
  |=  [b=book who=@p now=@da]
  ^-  (list entry)
  =/  floor=(unit @ud)  (~(get by seen.b) who)
  ?~  floor  ~
  (flop (skim entries.b |=(e=entry ?&((gth id.e u.floor) (live e now) ?~(audience.value.e %.y =(u.audience.value.e who))))))
++  milliseconds
  |=  at=@da
  ^-  @ud
  (div (mul 1.000 (sub at ~1970.1.1)) ~s1)
--
