/+  fb=ursketch-feedback
:-  %say
|=  [[now=@da eny=@uvJ bek=beak:clay] *]
=/  first  (accept:fb *reports:fb [~zod 'one'] 'english-easy-1' 'stamp' 'misspelled' '' 'Alice' 'English US 1' ~2026.11.19..17.05.09)
?>  ?&(send.first ?=(%pending stage.value.first))
?>  =((lines:fb ~habryl-ragdus-dozzod-sarhut ~zod value.first) ~['Date: 2026-11-19' 'Time: 17:05:09 UTC' 'User: Alice (~zod)' 'Room: English US 1' 'Room host: ~habryl-ragdus-dozzod-sarhut' 'Feedback: [stamp] Misspelled'])
=/  repeated  (accept:fb records.first [~zod 'one'] 'english-easy-1' 'stamp' 'misspelled' '' 'Alice' 'English US 1' ~2026.11.19..17.05.10)
?>  ?&(!send.repeated =(records.first records.repeated))
?>  ?=(~ (mole |.((accept:fb records.first [~zod 'one'] 'english-easy-1' 'other' 'misspelled' '' 'Alice' 'English US 1' ~2026.11.19..17.05.10))))
?>  ?=(~ (mole |.((accept:fb records.first [~zod 'two'] 'english-easy-1' 'stamp' 'hard' '' 'Alice' 'English US 1' ~2026.11.19..17.05.10))))
?>  (valid-note:fb (rap 3 (reap 500 'é')))
?>  !(valid-note:fb (rap 3 (reap 501 'x')))
?>  !(valid-note:fb 'bad\01text')
=/  failed=report:fb  value.first(stage %failed)
=/  old=reports:fb  (~(put by records.first) [~zod 'one'] failed)
=/  retried  (accept:fb old [~zod 'one'] 'english-easy-1' 'stamp' 'misspelled' '' 'Alice' 'English US 1' ~2026.11.19..17.06.10)
?>  ?&(send.retried =(at.value.first at.value.retried))
=/  action=dm-action:fb  (message:fb ~habryl-ragdus-dozzod-sarhut ~zod value.first)
?>  ?&(=(recipient.action ~sarhut) =(author.id.action ~habryl-ragdus-dozzod-sarhut) =(author.memo.action ~habryl-ragdus-dozzod-sarhut))
::  Convert through the installed Groups mark without executing any message.
=/  convert=tube:clay  .^(tube:clay %cc /[(scot %p p.bek)]/groups/[(scot %da now)]/noun/chat-dm-action)
=/  checked=vase  (convert !>(action))
?>  =(q.checked action)
[%noun 'PASS: feedback format, host sender, fixed recipient, native Groups mark compatibility, duplicate suppression, retries, rate limit and 500-character Unicode-safe text']
