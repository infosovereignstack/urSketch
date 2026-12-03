/+  *ursketch-types, t=ursketch-telurphone, w=ursketch-wire
:-  %say
|=  *
=/  now=@da  ~2026.11.22
=/  avatar=avatar  ['orange' 'neutral' 'none']
=/  base=room:t  (fresh:t 'Telephone test' ~zod ['First' avatar %.y])
=/  players=(list @p)  ~[~zod ~nec ~bud ~wes]
=/  people=(map @p person:t)
  (~(gas by *(map @p person:t)) (turn players |=(who=@p [who [(scot %p who) avatar %.y]])))
=.  base  base(players players, people people)
=/  r=room:t  (start:t base now 42)
?>  =(4 (lent offsets.r))
?>  =(4 (lent ~(tap in (silt offsets.r))))
?>  =(60 (duration:t r))
=/  another=room:t  (start:t base(offsets offsets.r) now 42)
?>  !=((snag 1 offsets.r) (snag 1 offsets.another))
?>  =(4 (lent ~(tap in (silt offsets.another))))
::  Each album sees all four authors exactly once, despite shuffled handoffs.
=/  stage=@ud  0
|-
?:  (lth stage 4)
  ?>  =(stage round.r)
  ?>  =(?:(=(stage 0) 60 ?:(=(1 (mod stage 2)) 150 60)) (duration:t r))
  =/  assigned=(list @p)  (turn players |=(who=@p (assigned:t r who)))
  ?>  =(4 (lent ~(tap in (silt assigned))))
  ?.  ?|(=(stage 0) (levy players |=(who=@p !=(who (assigned:t r who)))))  !!
  =/  drafts=(map @p draft:t)
    %-  ~(gas by *(map @p draft:t))
    %+  turn  players
    |=  who=@p
    =/  text=@t  (cat 3 'secret-' (scot %p who))
    =/  lines=(list line)  ?:(=(1 (mod stage 2)) ~[['#000000' 3 10 10 200 200 %stroke 100 %.n 0 'stroke-1']] ~)
    [who [text lines ~ %.n 1.000 700]]
  =.  r  r(drafts drafts)
  =/  visible=json  (view:t r ~zod now %.y)
  ?>  ?=(%o -.visible)
  ?>  !(~(has by p.visible) 'albums')
  =/  text=@t  (en:json:html visible)
  ::  Only the assigned predecessor can occur in the private prompt; drafts
  ::  from other albums are never exposed as a public room state.
  =/  status=json  (view:t r ~zod now %.n)
  ?>  ?=(%o -.status)
  ?>  !(~(has by p.status) 'lines')
  ?>  !(~(has by p.status) 'prompt')
  =/  next=room:t  (advance:t r now)
  $(r next, stage +(stage))
?>  ?=(%exhibit phase.r)
?>  !running.r
?>  =(0 shown.r)
?>  =(4 (lent ~(tap by albums.r)))
=/  chains=(list (list entry:t))  (turn ~(tap by albums.r) |=([who=@p chain=(list entry:t)] chain))
?>  (levy chains |=(chain=(list entry:t) ?&(=(4 (lent chain)) =(4 (lent ~(tap in (silt (turn chain |=(e=entry:t author.e)))))))))
?>  (levy chains |=(chain=(list entry:t) =((turn chain |=(e=entry:t kind.e)) ~[%text %drawing %text %drawing])))
::  Leaving mid-game retains the seat/album; the host transfers to someone present.
=/  active=room:t  (start:t base now 123)
=/  left=room:t  (depart:t active ~zod)
?>  =(4 (lent players.left))
?>  !=(~zod owner.left)
?>  !present:(~(got by people.left) ~zod)
::  Exhibit views expose no entries until the host explicitly starts the reveal.
=/  hidden=json  (view:t r ~zod now %.y)
?>  ?=(%o -.hidden)
?>  =((~(got by p.hidden) 'entries') a+~)
=/  r=room:t  r(running %.y, automatic %.n)
=/  once=room:t  (reveal-step:t r now)
?>  =(1 shown.once)
?>  =(1 (lent (exhibition:t once)))
=/  reversed=room:t  r(reverse %.y, shown 1)
?>  =(kind:(snag 0 (exhibition:t reversed)) %drawing)
[%noun 'PASS: shuffled unique handoffs, one turn per player, alternating tasks, 60/150/60-second defaults, unfinished drafts, private views, persistent seats, host transfer, and controlled forward/reverse album reveals']
