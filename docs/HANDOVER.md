# Handover

The note one session leaves for the next. **Read this first; update it last**,
in the same pull request as the change (rules in `CLAUDE.md`, "Handover
note"). Keep it to one screen: replace old lines rather than adding to them.
If this note and the code disagree, the code wins.

Build: `v0.73.0-dev · Series 01`
Updated: 17 December 2026

## Where the game is

All of it is live and played on the owner's iPhone: Quick Deal (the
endless table run, called "Single Player" in code) and Custom Game, which
the owner rarely uses; Career, which the owner thinks of as *the* game:
since v0.69.0 the new Career (invitation cards, packets, the hub; its own
save) by default, the classic one (six venues, the ticket-reader Hub,
buy-in feed, Table Intro, end screens) under Settings → Career; opponents with personalities, moods and sparse table
talk; P.I.P. the coach (tap only, with the end-of-hand report); Settings and
the Workshop (skins); save data (back up, restore, start over).

Checked 13 Oct (v0.71.0): all 25 suites (`npm test`) and the nine
browser checks (`npm run browser-checks`: the play-test, the scenarios,
the table sweep, the lab suites) pass.

## Recent changes (newest first)

- 17 Dec (v0.73.0) Series 01. Keep legacy cards and packets. Bespoke rules and machine redesign still to come.
- 16 Dec (v0.72.0 preview) Machine showdown, dealer return, Career clock and kicker fixes.
- 5 Nov (v0.71.4): every chip colour: a white chip is worth 2 at any
  blinds (`CW.OPT.white`), so bets show all six colours (Chip Colours Lab).
- 4 Nov (v0.71.3): the bank piles up: wins land on top (`pileAdd`), no
  re-sort after a win, hand or bet (owner liked the towers building).
- 4 Nov (v0.71.2): the pot's towers stand until their chips fly (AWARD
  no longer jitters them into a heap); the fold-win SHOW key removed.

## Open items (verified, not scheduled)

- New Career: the opening reads sound/motion/haptics once per load (a
  Settings change applies after a reload); packets added to a felt that
  already has one can land on it; lab-only code still ships inside
  `pack-opening.js` and `vending-machine.js` (unreachable in the game).
- New Career economy (plan, Stage 7): a House Packet returns 1.4-1.8× its
  price and money has nothing else to buy. The opponents don't know about
  a hand limit (no sitting on a lead, no late desperate shoves).
- Career: reloading between hands replays the hand just finished (the
  end-of-hand save is its start checkpoint; never counted twice).
- Career Hub on small iPhones (375x667, SE/8): BUY IN sits below the
  screen. Fine on the owner's Pro Max.
- Stale code comments still name archived labs or say "not loaded by the
  game" (`js/coach-report.js`, `css/coach-report.css`, `js/bank-load.js`).
  Fix them in the next release that touches those files.
- GitHub: about 27 merged and 19 unmerged `claude/` branches are still on
  the remote. The owner chose (7 Oct) to leave them: several unmerged
  ones are not backed up. Don't delete branches unasked.
- Rare engine errors under heavy CPU load at 320x700 (audit finding F1,
  `PHASE0_BASELINE.md`): never pinned or fixed.
- Unmeasured: minutes per hand on the phone (the duels aim at ~18 hands).

## Parked by the owner (don't start unasked)

Career Phases 5/7/8 (smart event picks, resident relationships, boss
seats); "Ask P.I.P." question keys, P.I.P. memory and stages; opponents'
own speech bubbles (`claude/tender-dijkstra-zso8dm`).

## Next

Series 01 uses the existing playable formats. Review the mobile vending machine, opening, album and inspection before the special event rules. The baseline AI tier benchmark needs separate attention (19 bb/100 in the Back Room).
Workflow: [`WORKFLOW.md`](WORKFLOW.md).
