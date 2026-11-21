:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] *]
=/  convert=tube:clay  .^(tube:clay %cc /[(scot %p p.bek)]/groups/[(scot %da now)]/json/channel-action)
=/  join=json  (need (de:json:html '{"channel":{"nest":"chat/~sarhut/vjf1fsu","action":{"join":"~sarhut/v1ptuanl"}}}'))
=/  joined=vase  (convert !>(join))
=/  post=json  (need (de:json:html '{"channel":{"nest":"chat/~sarhut/vjf1fsu","action":{"post":{"add":{"content":[{"inline":["hello"]}],"author":"~zod","sent":1795000000000,"kind-data":{"chat":null}}}}}}'))
=/  parsed=vase  (convert !>(post))
[%noun 'PASS: native installed Groups JSON mark accepts exact Lounge channel join and plain-text post payloads; no posts sent']
