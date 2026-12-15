# Two independent maintenance issues · open · v0.71.4-dev

## PF-CLOCK — Community cards obscured
Fresh Career, Last Stack Wins, 430 × 932, three-way all-in. The default event clock at x168–258 y284–333 overlapped the actual #board at x91–339 y292–354. js/event-clock.js tests .ct-tray but that tray was lower on the felt. Check default, saved and user-dropped placements against the actual board on all streets, during payout and after resizing. Pass when no card is obscured without having to move the clock.

## PF-KICKER — False kicker explanation
Three-way all-in. Tony's aces and sevens beat Lucy's jacks and sevens. The correct player won, but KICKER appeared. js/showdown.js checks shared category rather than the decisive comparison. Test unequal pair ranks, unequal second pairs, true kicker differences, straights and split pots. Only describe a kicker when it decides the result. Keep settlement unchanged.

Neither issue is fixed in this experiment.
