::  Generated from wordlists/telurphone-prompts.md.
|%
++  prompts
  ^-  (list @t)
  :~  'A fuzzy kitten with a pink bow sleeping on top of a dalmatian.'
      'A penguin delivering a pizza on a skateboard.'
      'A raccoon washing dishes in a bathtub.'
      'A pirate teaching a parrot how to play chess.'
      'A robot walking a goldfish on a leash.'
      'A frog wearing a crown and riding a bicycle.'
      'A bear trying to fit inside a small tent.'
      'An astronaut planting flowers on the moon.'
      'A dinosaur politely waiting at a bus stop.'
      'A witch using a vacuum cleaner instead of a broom.'
      'A fox roasting marshmallows over a campfire.'
      'A jellyfish wearing a raincoat and boots.'
      'A snowman relaxing on a sunny beach.'
      'A duck playing a trumpet in the rain.'
      'A cat steering a spaceship made from a cardboard box.'
      'A squirrel hiding an enormous acorn under a tiny rug.'
      'A shark brushing its teeth in front of a mirror.'
      'A cowboy riding a very surprised ostrich.'
      'A rabbit pulling a magician out of a hat.'
      'A panda balancing a stack of pancakes on its head.'
      'A ghost afraid of a small spider.'
      'A lobster serving tea to an octopus.'
      'A giraffe peeking through a second-story window.'
      'A mushroom sheltering a family of ants from the rain.'
      'A hedgehog carefully hugging a balloon.'
      'A crocodile playing the piano.'
      'A goat eating the instructions for a lawn mower.'
      'A seal balancing the moon on its nose.'
      'A monkey building a sandcastle in a sandbox on Mars.'
      'A butterfly helping a caterpillar choose shoes.'
      'A tree wearing sunglasses.'
      'A kangaroo carrying groceries in its pouch.'
      'A sheep knitting a sweater.'
      'A crab decorating a Christmas tree underwater.'
      'A horse wearing roller skates at a disco.'
      'A bat reading a book upside down.'
      'A chef trying to cook a cloud in a frying pan.'
      'A dog that dug up a treasure chest full of tennis balls.'
      'A frog enjoying a bubble bath.'
      'A dragon blowing bubbles instead of fire.'
      'A cat painting a portrait of itself.'
  ==
++  pick
  |=  seed=@
  ^-  @t
  (snag (mod (mug seed) (lent prompts)) prompts)
--
