/+  *ursketch-types, t=ursketch-telurphone, fp=ursketch-telurphone-prompts
:-  %say
|=  *
=/  now=@da  ~2026.11.26
=/  avatar=avatar  ['orange' 'neutral' 'none']
=/  players=(list @p)  ~[~zod ~nec ~bud ~wes]
=/  base=room:t  (fresh:t 'Prompt tests' ~zod ['Artist' avatar %.y])
=.  base  base(players players, people (~(gas by *(map @p person:t)) (turn players |=(who=@p [who [(scot %p who) avatar %.y]]))))
=/  first=room:t  (start:t base now 123)
=/  custom=draft:t  empty-draft:t
=.  custom  custom(text 'Keep this exact player phrase.')
=.  first  first(drafts (~(put by drafts.first) ~nec custom))
=/  drawings=room:t  (advance:t first now)
=/  blank=entry:t  (head (~(got by albums.drawings) ~zod))
?>  (lien prompts:fp |=(text=@t =(text text.blank)))
?>  =('Keep this exact player phrase.' text:(head (~(got by albums.drawings) ~nec)))
=/  descriptions=room:t  (advance:t drawings now)
?>  ?=(%playing phase.descriptions)
?>  =(text:(snag 1 (~(got by albums.descriptions) ~zod)) '')
=.  descriptions  descriptions(drafts (~(put by drafts.descriptions) ~zod custom(text '    ')))
=/  next=room:t  (advance:t descriptions now)
=/  album=@p  (assigned:t descriptions ~zod)
=/  replacement=entry:t  (snag 2 (~(got by albums.next) album))
?>  (lien prompts:fp |=(text=@t =(text text.replacement)))
?>  (levy prompts:fp |=(text=@t ?&((gth (met 3 text) 0) (lte (met 3 text) 300))))
[%noun 'PASS: blank initial prompts and whitespace-only descriptions receive fallback phrases; player text and drawing entries remain intact']
