/+  ursketch-admins
:-  %say
|=  *
=/  disabled=(set @p)  ~
?>  (game-admin:ursketch-admins ~sarhut)
?>  (game-admin:ursketch-admins ~tansyr-tilbus)
?>  !(game-admin:ursketch-admins ~zod)
?>  (permanent-room-admin:ursketch-admins ~macrep-racdec)
?>  (permanent-room-admin:ursketch-admins ~lormun-timfer-tildex-tagtyv--midnyx-racrys-macmyn-wanzod)
?>  (allowed:ursketch-admins ~zod ~zod disabled)
?>  !(allowed:ursketch-admins ~nec ~zod disabled)
?>  (allowed:ursketch-admins ~macrep-racdec ~zod disabled)
=.  disabled  (revoke:ursketch-admins ~sarhut ~macrep-racdec %.y disabled)
?>  !(allowed:ursketch-admins ~macrep-racdec ~zod disabled)
?>  (allowed:ursketch-admins ~macrep-racdec ~zod *(set @p))
?>  (allowed:ursketch-admins ~sarhut ~zod disabled)
=.  disabled  (revoke:ursketch-admins ~tansyr-tilbus ~macrep-racdec %.n disabled)
?>  (allowed:ursketch-admins ~macrep-racdec ~zod disabled)
?>  ?=(~ (mole |.((revoke:ursketch-admins ~zod ~macrep-racdec %.y disabled))))
?>  ?=(~ (mole |.((revoke:ursketch-admins ~sarhut ~tansyr-tilbus %.y disabled))))
=.  disabled  (~(put in disabled) ~sarhut)
?>  (allowed:ursketch-admins ~sarhut ~zod disabled)
[%noun 'PASS: permanent game/room admin roles, owner fallback, room-scoped revoke/restore, unauthorized revocation rejected, game admins protected']
