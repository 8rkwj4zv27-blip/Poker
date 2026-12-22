# Quick map

**Series 01 · v0.73.0** — New Career uses the 100 editions and 16 packet tables in `js/04-modes-and-scoring.js`. The seven lossless atlases under `assets/series01/` contain five face sheets, backs and wrappers. `js/07-ui-wiring.js` stores permanent records separately from free entries. Legacy saves and the original seated formats remain supported. Custom event rules are pending.


The short version of [`CODEMAP.md`](CODEMAP.md). Read it after
[`HANDOVER.md`](HANDOVER.md), before searching the code. Open
`CODEMAP.md` only for the section about the file you are about to change
(its headings are the file names). Last checked: 13 October 2026 (v0.71.0).

## How the game is put together

Plain HTML/CSS/JS, no build step, no modules: every script is global and
loads in the order `index.html` lists, and later files call earlier ones.
`sw.js` precaches the same list (`APP_SHELL`, with matching `?v=` tags)
so the installed iPhone app plays offline. A file not in `index.html` and
`sw.js` is not shipped.

## Where things live (`js/`, in load order)

| File | Owns |
| --- | --- |
| `01-poker-math.js` | Deck, shuffle, hand evaluation. Pure; no DOM, no state |
| `02-support-systems.js` | Faces, `Store` (localStorage), settings, sound, haptics, `BUILD_VERSION` |
| `03-opponents.js` | The AI: personalities, `aiDecide()` |
| `04-modes-and-scoring.js` | Formats, blinds, the Career event catalogue, scoring |
| `05-game-engine.js` | The game state machine: `game`, `newGame()`, `applyAction()`, the hand lifecycle |
| `06-presentation.js` | Rendering and animation only (`render()`); never changes poker state |
| `coin-world.js`, `coin-table.js`, `coin-bank.js`, `bank-load.js` | Chips: the coin physics, the pot, your bank and how it fills |
| `07-ui-wiring.js` | Screen changes, and all Career money and transactions |
| `career-hub-live.js`, `career-motion-live.js`, `ticket-feed.js` | The classic Career Hub, its motion and the buy-in |
| `event-clock.js` | The event clock on the felt in a Career invitation: HAND n/N or the time played; finds a clear spot, can be picked up, moved and flicked (`settings.eventClock`) |
| `machine-wheel.js`, `table-intro.js` | The screen-change rolls (every screen, the new Career's hub and shop included: `careerScreenEl()`), and the table powering up |
| `08-dev-mode.js` | The DEV panel (`?dev`) |
| `09-controls.js` | `wireUI()`: the main menu and every button. Must load right after 08 |
| `home-cast.js`, `home-boot.js` | The title screen's faces, and its switch-on |
| `dashboard.js`, `table-room.js`, `enemy-cards.js` | Your console's frame, room for bets, opponents' seat cards |
| `knockout.js`, `showdown.js`, `winning-hand.js`, `event-tape.js` | K.O. and game over, the end of a hand, Career results |
| `crt.js`, `finishes.js`, `press-feel.js` | CRT screens, screen finishes, how every button presses |
| `dealer-deck.js`, `deal-styles.js`, `card-holder.js` | The deck, how cards fly, the lip your cards sit in |
| `action-drum.js`, `knock-check.js`, `award-key.js` | The action-key drum, knock to check, the AWARD POT key |
| `coach-set.js`, `coach-talk.js`, `coach-brain.js`, `coach-lines.js`, `coach-report.js` | P.I.P.: his TV, his voice, his judgement, his lines, his report |
| `tutorial.js` | The first-run tour |
| `workshop-rack.js`, `workshop.js` | Settings and the Workshop (skins) |
| `save-data.js` | Settings → Save data: back up, restore, reset stats, start over |
| `career-link.js` | The new Career (Settings → Career, `NEW_CAREER`): the hub's own screen (`#hub`), every way in and out on the drum; loads the hub's parts below and hands them the real save (`CareerLink`, `CareerHub`) |
| (loaded by `career-link.js`) `career-main.js`, `vending-machine.js`, `pack-opening*.js`, `collection-book.js`, `invitation-cards.js`, `invitation-art.js`, `event-cards.js`, `card-inspect.js`, `pack-ritual-art.js`, `pack-ritual-cards.js` | The new Career's hub: the wooden table, the packet machine, the opening, the album, the invitation cards. Each also runs alone in its lab |

Stylesheets in `css/` share these names. `01-` to `06-` are the base
layers, and `career-hub-cabinet.css` and `result-cabinet.css` lay out the
Hub and the end screens.

## Everything else

| Where | What |
| --- | --- |
| `*-lab.html` (root) and their `*-lab*.js/css` | Labs: prototyping pages, never shipped. Finished ones are archived (`CODEMAP.md`, "Archived labs") |
| `pack-ritual-lab.html`, `js/pack-ritual*.js`, `css/pack-ritual*.css` | Superseded pack opening study (reference; art and faces reused by V3); current-game components. See `career/PACK_RITUAL_HANDOVER.md` |
| `pack-opening-lab.html`, `js/pack-opening*.js`, `css/pack-opening.css` | Pack Opening V3 lab (isolated): core motion, pixel-canvas packet, scene and the card reveal (faces from `js/pack-ritual-cards.js`). Plan `career/PACK_OPENING_V3_PLAN.md`; checks `validation/pack-opening-checks.cjs` |
| `career-hub-lab.html`, `js/career-desk.js`, `css/career-desk.css`, `js/career-hub-lab-boot.js` | Career desk lab (isolated): Career's main screen as a felt desk, hosted by the pack scene. Plan `career/CAREER_HUB_DESK_PLAN.md`; checks `validation/career-hub-checks.cjs` |
| `career-main-lab.html`, `js/career-main.js`, `css/career-main.css` | The Career hub (its lab; live in the new Career): a wooden tray on the felt that keeps the cards you put on it (`career.tray`), REDEAL onto the felt, the feeder and PLAY; packets from the shop lie on it to open, their cards ADDed to your case |
| `vending-lab.html`, `js/vending-machine.js`, `css/vending-machine.css` | Original lab and shared opener. In new Career, SHOP mounts `js/pack-o-mat.js` and returns purchases to the felt |
| `collection-book-lab.html`, `js/collection-book.js`, `css/collection-book.css` | The card album (its lab; live in the new Career): CARDS brings a leather-bound book over the hub's table; three rows of three, bright / dim / empty slots, page turns (flat or curl), numbered tabs, tap to light and take out, hold to carry a card into the reader; corners or sleeves. Plan `career/COLLECTION_BOOK_PLAN.md` |
| `invitation-cards-lab.html`, `js/invitation-cards*.js`, `js/invitation-art.js`, `css/invitation-cards*.css` | Lab: the invitation cards (the hub's card, coloured and finished by rarity, placeholder pixel art per event) over the game. Plan `career/INVITATIONS_PLAN.md` |
| `js/event-cards.js`, `js/card-inspect.js`, `css/card-inspect.css` | Live in the new Career (and its labs): what an event card is (an invitation's event and its opponents; the prize is the event's own), and the one shared card object and inspect screen (pack opening, album, hub) |
| `pattern-book.html`, `docs/ui/PATTERN_BOOK.md` | The visual rule book |
| `validation/*.js` | `npm test` runs them all; one suite per feature. `validation/tools/` holds the play-test, the touch harness, the scenarios, the table sweep, the browser-checks runner, and the AI, event and invitation-economy simulators |
| `art-source/` | The owner's original art; the game does not load it |
| `docs/` | Rules, plans, history: [`docs/README.md`](README.md) says which are current |

## Saved data (never rename or reformat)

`felt.settings`, `felt.stats`, `felt.table`, `felt.career`,
`felt.career.table`, `felt.career.new` and `felt.career.new.table` (the
new Career's own save; Settings → Career), `felt.arcade`, `felt.finishes`,
`felt.gameplay.metrics.v1`, `pip.coach`.

A new saved key also joins `SaveData.KEYS` (`js/save-data.js`) so backups
carry it; `save-data-checks.js` fails until it does.

## Machine skins · 0.74
Settings and display binding live in js/skins.js and css/skins.css. The skin-keys, skin-rotor and skin-collection scripts handle travel, wagers and shop presentation. Matching rotor, collection and overlay styles live in css/skin-*.css. The machine selection lives in `felt.settings.machineSkin` and is included in Save Data. The legacy preview preference is migrated once.

### Machine QA · 0.74.3

Run validation/tools/machine-layout.html from a disposable local preview. It cycles the skin setting, temporarily opens panels and measures headers, text and key housings at 320×700, 375×745 and 430×932. Inspect flagged rectangles at the actual viewport. Run validation/machine-keys.js for live host coverage. Neither check tests motion.

For release review, play through each skin from the menu and from a resumed table. Verify the initial Career mount, album, shop and confirmation prompts. At the table inspect live blinds, stack, presets, slider ends, capped opponent, all-in, cancel, folded Quick Resolve, locked Showdown, award and secondary actions, then Next Hand and return to the Hub. Repeat switching with reduced motion. Record anything skipped or blocked separately from passes.
