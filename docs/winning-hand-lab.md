# Winning Hand Lab · 8c7ba74

Acceptance before review

- Use production v0.71.4-dev for all four staged endings and its original award flow for A. Never load showdown-beats.js.
- Same board, stake, seats and real evaluator per comparison. Check all 12 endings, zero pot and expected chips including one rival KO.
- Compare B's direct verdict and clean deposit with C's loaded key, delayed physical response, face acting and bank closure.
- Replay discards the frame, sound follows the switch, lab saves stay in memory. Check touch portrait, shorter viewport and interruption.
- No service worker, production changes, clock or kicker fixes. Stop at creative review.

Build from the project root with `node validation/tools/build-winning-hand.cjs`. Open `Winning-Hand.html` directly. The template is build input. The standalone file includes the production scripts, fonts and portraits, the existing showdown storage shim and a single comparison frame. No server or package install is needed. Replay replaces the frame. The lab bar stays outside the table to keep it available during animations.

Checks run: node validation/showdown-checks.js (8), node validation/winning-hand-checks.cjs (12 nonvisual cases). Browser and listening checks pending. The loss is a full-stack bust. Production runs from a staged final decision with auto-deal disabled and audio routed through the lab's user-activated context.
