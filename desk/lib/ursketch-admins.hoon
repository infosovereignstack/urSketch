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
  (allowed-with-grants who owner revoked ~)
++  allowed-with-grants
  |=  [who=@p owner=@p revoked=(set @p) granted=(set @p)]
  ^-  ?
  ?|((game-admin who) ?&(!(~(has in revoked) who) ?|(=(who owner) (permanent-room-admin who) (~(has in granted) who))))
++  revoke
  |=  [actor=@p who=@p disabled=? revoked=(set @p)]
  ^-  (set @p)
  ?>  ?&((game-admin actor) !(game-admin who))
  ?:  disabled  (~(put in revoked) who)
  (~(del in revoked) who)
--
