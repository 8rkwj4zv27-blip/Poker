# Changelog

Every release of Poker Faces, newest first. The version shows in the main
menu's footer (`BUILD_VERSION`, `js/02-support-systems.js`) and in the
offline cache name (`CACHE_NAME`, `sw.js`). Dates are when the release
reached `main`. Releases before v0.39.8 are recorded in
`docs/career/HISTORY.md`.

## Unreleased: codebase audit (no change to the game)

- Phase 0 baseline and the pre-audit checkpoint branch
  `checkpoint/pre-audit-v0.64.4` (`docs/audit/PHASE0_BASELINE.md`).
- `npm test` runs every suite; GitHub runs it on every pull request.
- New suites: offline-list checks (`index.html` vs `sw.js`) and hand
  evaluation against all 2,598,960 five-card hands.
- `npm run play-test`: real hands, real taps, three iPhone sizes.
- README, this changelog, LICENSE, a docs index; `AGENTS.md` now points to
  `CLAUDE.md`.
- Unused art out of `assets/`: the old chip images deleted; the owner's
  blue, purple and yellow face sets kept as originals in `art-source/faces/`.
- 23 finished labs and the 75 files only they used (23,606 lines) archived
  to the protected branch `checkpoint/labs-archive-2026-10`.
- GitHub tidy: ten superseded branches kept on the protected branch
  `checkpoint/old-branches-2026-10` and deleted, along with the branches
  already merged into `main`. Backups and restore steps are listed in
  `docs/audit/PHASE0_BASELINE.md`.
- Housekeeping rules in `CLAUDE.md` to keep the repo tidy; a one-page
  `docs/QUICKMAP.md` read before the long code map; a new suite,
  `version-checks.js`, fails if `BUILD_VERSION`, `CACHE_NAME` and the
  newest changelog entry disagree.
- A handover note, `docs/HANDOVER.md`: one screen each session reads first
  and updates last; `version-checks.js` fails if it names another build.
  Stale plans and audits (the 25 September visual audit, the P.I.P. audit
  and seven shipped plans) marked Historical; `career/STATUS.md` brought
  up to v0.66.1.
- 8 more shipped labs and the 19 files only they used archived
  (bank-load, end-screens, workshop-skins, pip-report, coach
  brain/face/rig/voice); restore from `e64b215`.
- The events rework planned with the owner (`docs/career/EVENTS_PLAN.md`)
  and a tool that plays whole Career events to measure it
  (`validation/tools/event-sim.js`).

## v0.74 · Machine skins

- **v0.74.3** — Release Original, Studio, Atomic and Analogue to the installed game. Machine selection travels with settings backups.
- **v0.74.2** — Machine consistency pass, inset header keys, linear Studio fader and corrected capped wager prompts.
- **v0.74.1** — Match action, result and shop keys to the selected machine. Original gets the Pack-o-Mat key finish.
- **v0.74.0** — Machine skins in Settings with live hardware controls and a separate device preference.

## v0.73 · Series 01

- **v0.73.1** — 18 December 2026. Pack-o-Mat in Career with multi-buy, manual collection and a swipeable stash of sealed Series 01 packets.
- **v0.73.0** — 17 December 2026. New Career gets 100 illustrated editions, 16 packets, permanent album records, duplicate entries and paid replays using the existing formats.

## v0.72 · The Winning Hand

- **v0.72.0** The winning five fly into a recessed plate. Gilt and Prism highlight the hand before the dealer collects. Fixed misleading kicker labels and the Career clock covering the board.

## v0.71 — 13 October to 5 November 2026

- **v0.71.4** Every chip colour. A white chip is now worth 2 whatever the blinds (it was one small blind), so bets, the pot and your bank show red, green, black and purple chips instead of mostly white and red, with about as many chips thrown as before. As the blinds rise the same bets bring in the richer colours. Picked in the Chip Colours Lab.
- **v0.71.3** The bank piles up. Your winnings land on top of the chips already in your bank, building towers where they fall, and the bank no longer re-sorts itself into neat rows after every win, hand and bet. A bet takes chips off the tops; tap the bank to tidy it into a pyramid.
- **v0.71.2** The pot's towers stand until their chips fly: pressing AWARD POT no longer knocks every tower askew into a loose heap first (each chip's little nudge now comes as it leaves). The SHOW key after a fold win is gone; the award key is the only one.
- **v0.71.1** Dashboard tidy. The lit rim round your console runs straight into its glow: the thin green strip between them is gone, corners included. No more thin lines across the console above FOLD / CALL / RAISE, or under the SB / BB lamps.
- **v0.71.0** Event clock, duels and the curated tray. The HAND n/10 plate that sat on the opponent's face in head-to-head and six-player games is gone: invitations get a little CRT clock that finds a clear spot by itself (HAND n/10, or the time played in a knock-out), and you can pick it up, put it anywhere or flick it across the felt; it remembers where you left it. Hand-count events now raise the blinds as they go (every 3 hands; every 5 in the 20-hand ones) and pay $1 for every 100 chips you finish with on top of your place, so every hand counts to the end. Face to Face is a winner-takes-all duel to the last chip ($60, 2,000 chips, blinds up every 4 hands); Last Stack Wins is a knock-out. The hub's tray is yours to curate: let a card go half or more over it and it's kept there (up to twelve, saved); REDEAL deals three onto the felt beneath it; a double tap clears the felt but not the tray; carry a card out of the album past the book's edge and it's on the felt. The album marks events whose cards are all out on the table. Playing cards show their rank and suit in the corner again with the new Career on (since v0.69 the album's card viewer shared their corner's class name and pulled it to the middle).

## v0.70 — 13 October 2026

- **v0.70.0** New Career polish. The hub is a screen of its own, so every move turns the machine's drum like the rest of the game: Career from the menu, back to the menu, the shop rolling in and out (now on the same drum), PLAY to the table and back. Every invitation finish gets the full result screen in its own words (no buy-in, no events board; shared places shown as "=2ND"; OUTLASTED counts real knock-outs), and a paid knock-out keeps its game-over moment. Back at the hub the card slot says how it went. ABANDON EVENT (under the hub's MORE key) gives up an event in progress. The starter packet is green and the rock-bottom packet is a battered ON THE HOUSE with three cards; the shop's lamps no longer promise an Uncommon. The hub's back key, the table's top seats and the card viewer's back key clear the iPhone's status bar. P.I.P. gets out of the way of a result and no longer calls an event "the run". The hub's TUNE key (which opened a lab's options) is now MORE: how to play, ABANDON and START OVER. The packet machine home-screen copy is retired (the game has it).

## v0.69 — 13 October 2026

- **v0.69.0** The new Career in the game. Career on the menu now opens the new hub: invitation cards in four rarities, ten sample events, the starter, House and pity packets, the packet machine and the album. It starts fresh at $500 on its own save. Settings → Career switches back to the classic Career (venues and tickets), whose save is kept as it was; switching restarts the game. The separate New Career home-screen app from v0.68.0 is gone.

## v0.68 — 13 October 2026

- **v0.68.0** No change to the game you play. New Career (preview) gets its own home-screen app, `new-career/` (Share → Add to Home Screen), with its own save: invitation cards in four rarities, ten sample events, the starter, House and pity packets, the shop and the album. Inside the game, the invitation code sits behind DEV only (a HAND n/10 readout, prizes shared on a tie).

## v0.67 — 8 October 2026

- **v0.67.0** The Back Room builds a stack: a new 5-HAND ticket that pays 1st and 2nd, deeper stacks (1,000 chips) and slower blinds in every Back Room event, and gentler opponents there. Tickets already bought keep their terms.

## v0.66 — 6 October 2026

- **v0.66.1** The Safari tab reads just "Poker Faces" and shows the new icon (icon links versioned so browsers drop the old one).
- **v0.66.0** Developer Mode is hidden from players: its switch in Settings only appears with `?dev` in the address (or while it is already on). The build number still shows.

## v0.65 — 6 October 2026

- **v0.65.0** Save data: back up your career, stats and settings to a file or a save code, restore them on a fresh install, reset your stats, or start over (Settings → Save data, or SAVE DATA on the main menu).

## v0.64 — 5 and 6 October 2026

- **v0.64.7** New app icon: the happy face in indigo, in a gold frame whose corners follow the iPhone's icon shape.
- **v0.64.6** Dead code out, no change in play: the retired Hand Review panel's `showReview()` and three other uncalled functions, 12 unused inner helpers and 23 unused variables removed; stale code comments corrected.
- **v0.64.5** Honest file names, no change in play: the game's controls (`wireUI()`) move from `08-dev-mode.js` to their own `09-controls.js`, and the live Career Hub stylesheet loses "lab" from its name (`career-hub-v2.css`).
- **v0.64.4** Career hub: Abandon / Cash Out moves onto the paid ticket.
- **v0.64.3** One cabinet: menu screens and Settings match the main menu's size.
- **v0.64.2** The bank rack stops jumbling after a bet.
- **v0.64.1** The main menu no longer scrolls: the cabinet scales to fit the phone.
- **v0.64.0** Bank load: Count in (default) and Tray in, chosen in Workshop → Bank.

## v0.63 — 5 October 2026

- **v0.63.0** End screens: chip tape, bust-out order, the wreck stays, P.I.P. to the moon.

## v0.62 — 5 October 2026

- **v0.62.2** P.I.P. names your hand on a close call; the tour waits for him.
- **v0.62.1** A resumed hand deals the same cards.
- **v0.62.0** Friends-test pass: the tour, the Continue key, no lives or rebuys, 6-seat fixes.

## v0.61 — 4 October 2026

- **v0.61.0** Workshop skins: chip skins, card faces and four new screen looks.

## v0.60 — 4 October 2026

- **v0.60.1** Workshop fixes: the home cabinet fits; Showdown hold-to-smash.
- **v0.60.0** Settings and the Workshop arrive in the game; a bigger Showdown preview.

## v0.59 — 4 October 2026

- **v0.59.0** The P.I.P. report: an end-of-hand breakdown with a grade.

## v0.58 — 4 October 2026

- **v0.58.9** P.I.P. in plain words: no percentages until they're taught.
- **v0.58.8** P.I.P. accuracy audit, and tap-only P.I.P.

## v0.57 — 29 September to 4 October 2026

- **v0.57.6** P.I.P. is tap only.
- **v0.57.5** P.I.P. accuracy audit: full games checked against the rules.
- **v0.57.4** Bets round to nice numbers and stop at what can be called.
- **v0.57.3** Pick P.I.P. up and throw him round the screen.
- **v0.57.2** A new cache tag for `02-support-systems.js`.
- **v0.57.1** P.I.P. on time, and taps that move on.
- **v0.57.0** P.I.P. in plain English: betting, bluffing, reading the table and timing.

## v0.54 to v0.56 — 29 September 2026

- **v0.56.0** P.I.P. after the flop: calling and folding when you face a bet.
- **v0.55.2** The old Coach panel retires; P.I.P.'s key shows his face.
- **v0.55.1** P.I.P. advises before you act; tap his screen for his read.
- **v0.55.0** P.I.P. judges your decisions before the flop.
- **v0.54.0** The Coach, plugged in.

## v0.47 to v0.53 — 28 September 2026

- **v0.53.1** A clean smash.
- **v0.53.0** Opponents who play like people (the AI rebuild).
- **v0.52.0** Table room.
- **v0.51.4** One deal style a hand.
- **v0.51.3** The menu shows the build that's installed.
- **v0.51.2** Flying cards are visible again.
- **v0.51.0** Deal styles.
- **v0.50.0** NEXT HAND on the drum, and the award key.
- **v0.49.0** Card holder.
- **v0.48.0** Action drum.
- **v0.47.0** Felt.

## v0.43 to v0.46 — 27 and 28 September 2026

- **v0.46.0** Chips.
- **v0.45.0** Dealer deck.
- **v0.44.1** A taller pyramid pot; opponents' wins fly straight home.
- **v0.44.0** Gold economy.
- **v0.43.0** Coin denominations and the bank.

## v0.40 to v0.42 — 24 to 27 September 2026

- **v0.42.2** The pot tidies into shapes, coins on a grid, kept in the tray.
- **v0.42.0** K.O. and game over.
- **v0.41.0** Enemy Cards V2.
- **v0.40.8** Small tables sit right; bets never land on cards.
- **v0.40.7** Table spacing pass, release 2.
- **v0.40.6** The XP system is shelved: no score, awards, pot smash or high score.
- **v0.40.5** The bank rack always matches your stack.
- **v0.40.4** Fix the table freezing on entry after the coin release.
- **v0.40.3** Gold coins in the game.
- **v0.40.2** Dashboard V2, release 1.
- **v0.40.0** Every CRT screen rebuilt on one component.

## v0.39 — 24 September 2026

- **v0.39.9** CRT glow sized to the text, and toned down.
- **v0.39.8** CRT screens: the finish owns their text too.
