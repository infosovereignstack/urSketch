:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] *]
=/  convert=tube:clay  .^(tube:clay %cc /[(scot %p p.bek)]/groups/[(scot %da now)]/json/channel-action)
=/  join=json  (need (de:json:html '{"channel":{"nest":"chat/~sarhut/vjf1fsu","action":{"join":"~sarhut/v1ptuanl"}}}'))
=/  joined=vase  (convert !>(join))
=/  post=json  (need (de:json:html '{"channel":{"nest":"chat/~sarhut/vjf1fsu","action":{"post":{"add":{"content":[{"inline":["hello"]}],"author":"~zod","sent":1795000000000,"kind-data":{"chat":null}}}}}}'))
=/  parsed=vase  (convert !>(post))
=/  gallery=json  (need (de:json:html '{"channel":{"nest":"heap/~sarhut/v11s4925","action":{"post":{"add":{"content":[{"inline":["wire by Artist (~zod)"]},{"block":{"image":{"src":"https://example.invalid/art.png","width":1600,"height":850,"alt":"wire"}}}],"author":"~zod","sent":1795000000000,"kind-data":{"heap":""}}}}}}'))
=/  shared=vase  (convert !>(gallery))
=/  reply=json  (need (de:json:html '{"channel":{"nest":"heap/~sarhut/v11s4925","action":{"post":{"reply":{"id":"170.141.184.508.269.452.524.174.693.541.670.289.408","action":{"add":{"content":[{"inline":["A funny drawing"]}],"author":"~zod","sent":1795000000000,"blob":null}}}}}}}'))
=/  commented=vase  (convert !>(reply))
[%noun 'PASS: installed Groups JSON mark accepts Lounge joins, chat, Gallery image posts and comments; no posts sent']
