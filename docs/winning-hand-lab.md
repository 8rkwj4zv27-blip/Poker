# Winning Hand Lab · Round 2

Isolated audition on v0.71.4-dev · Every chip colour (8c7ba74). Build from the repository root with `node validation/tools/build-winning-hand.cjs`. Open Winning-Hand-R2.html in a browser. All art, sound generation, fonts and scripts are included. Replay replaces the isolated game frame.

One heads-up all-in at a four-seat table. Kings beat aces when the river makes kings full of sevens. The 1,600 pot includes the player's 800 stake. Each treatment must finish with the same chips, zero pot and one rival KO.

- A retains the game's original award flow for the staged hand.
- B lifts the winning five into a fan. Tap Collect to fold it down into the payout.
- C rolls the pot into a cabinet display. Tap or hold the red key and release. Charging affects the celebration only.

Run `node validation/showdown-checks.js` and `node validation/winning-hand-checks.cjs`. The latter uses the game evaluator, production render function and showdown settlement with simulated DOM, audio, coin flights and time. It steps both new canvas scenes and presses their keys. Browser playback, real touch response and sound still need review. No production inclusion or service worker. Clock and kicker issues remain separate in winning-hand-maintenance.md.
