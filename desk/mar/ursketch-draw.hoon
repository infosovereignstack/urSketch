::  Version-2 room-stream draw batch: a typed noun between ships.
::  Browsers still receive the version-1 JSON, through +grow:json.
/+  ursketch-wire
|_  d=draw:ursketch-wire
++  grad  %noun
++  grow
  |%
  ++  noun  d
  ++  json  (draw-json:ursketch-wire d)
  --
++  grab
  |%
  ++  noun  draw:ursketch-wire
  --
--
