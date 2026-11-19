|%
++  game-admin
  |=  who=@p
  ^-  ?
  ?|(=(who ~sarhut) =(who ~tansyr-tilbus))
++  permanent-room-admin
  |=  who=@p
  ^-  ?
  ?|(=(who ~lormun-timfer-tildex-tagtyv--midnyx-racrys-macmyn-wanzod) =(who ~macrep-racdec))
++  allowed
  |=  [who=@p owner=@p revoked=(set @p)]
  ^-  ?
  ?|((game-admin who) ?&(!(~(has in revoked) who) ?|(=(who owner) (permanent-room-admin who))))
++  revoke
  |=  [actor=@p who=@p disabled=? revoked=(set @p)]
  ^-  (set @p)
  ?>  ?&((game-admin actor) !(game-admin who))
  ?:  disabled  (~(put in revoked) who)
  (~(del in revoked) who)
--
