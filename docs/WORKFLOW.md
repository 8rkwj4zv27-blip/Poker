# Build and review workflow

The lead owns the decision. The designer or implementer owns the fix.
A different agent verifies it. Follow [the project rules](../CLAUDE.md).
Review the requested work without expanding scope or changing the owner's
creative direction. Questions and status updates need no review round.

## 1. Plan what could go wrong

Before building, identify the current game entry point, approved reference,
player goal and things to preserve. Record checkable acceptance criteria
and affected states in the stage plan or task notes. Include the states
before and after the change, alternate paths, and at least one failure case.
For substantial work, have the relevant specialists challenge the plan
before implementation. Check a playable slice before repeating it across
all skins, events or opponents.

## 2. Assign independent reviewers

The lead selects reviewers by risk. Use separate agents for different
disciplines, in parallel where possible. Cover every affected discipline even for a small fix. Use one
reviewer only when a single discipline is involved. Run reviews in waves
if there are fewer slots than roles. A documentation
change needs a fresh reader to try following the instructions. Only the
lead assigns reviews. Review agents are read-only and do not delegate.

| Change | Reviewer | What they must examine |
| --- | --- | --- |
| Artwork or skin | Art director | Compare the rendered work to the approved reference at phone size. Check visual weight, centre line, materials, coloured outlines, contrast and preservation of the owner's art. |
| Controls or navigation | UI/UX designer | Try the player task without coaching. Check discoverability, spacing including pressed shadows, large values, active and disabled states, touch targets and return paths. |
| Motion or sound | Animation or audio designer | Watch or listen at normal speed, then inspect transitions. Check stationary sockets, travel, impact, timing, interruption, repeated input, mute and reduced motion. |
| Modes, rules or opponents | Game designer and poker rules reviewer | Play representative decisions. Check incentives, blind pressure, legal actions, side pots, ties, eliminations, event endings and opponent behaviour. |
| Rewards or progression | Economy reviewer | Trace starting funds, entry, duplicate cards, payouts, loss, recovery and repeat play. Measure expected returns and test for unlimited loops and dead ends. |
| Runtime, data or shared systems | Technical QA | Check actual integration, dynamic mounts, stale state, save compatibility, pause, reload, offline behaviour, performance and relevant regression suites. |

Give each reviewer the same revision and acceptance criteria. For a first
impression, use a fresh context where supported. Supply references and
constraints without the maker's rationale or other verdicts. Collect first
reads independently before discussion. Never present role-play by the
maker as a separate review.

**Reviewer brief**

> Try to find a reason to send this back. Start with the player's experience.
> What did you notice first? What felt wrong, even if it technically worked?
> Then test the assigned criteria. For each finding give severity, location,
> reproduction steps, observed versus expected behaviour, evidence, player
> impact and a retest condition. Separate taste from defects. State what you
> could not inspect. Return pass, revise or unverified for your scope.

## 3. Require evidence that matches the claim

Run the repository checks required by CLAUDE.md. Exercise changes through
the actual game on an emulated iPhone with touch input. Use a disposable
profile. Record build, skin, viewport, game mode and relevant settings.
A fixture can isolate a problem. Verify its fix in the integrated flow too.
Screenshots establish appearance. Motion needs playback or a timed sequence.
Rule and economy claims need reproducible hands, calculations or simulations.

For timed events, specify the clock, pause, background and mid-hand expiry
rules before building. Test immediately before, at and after expiry, including
a hand in progress. Try repeat taps during the transition. Reload before and
after settlement, resume and re-enter. Reconcile the ledger against the rules
to verify each applicable entry debit, ticket use and prize occurs exactly once.

For a shared UI change, inventory actual control hosts, including generated
elements, shadow roots and controls moved between panels. Test all affected
skins, including Original. Include 320×700, 375×745 and 430×932 where
layout is affected. Use the [touch harness](../validation/tools/touch-harness.js)
and [pattern book checks](../validation/pattern-book-checks.js) alongside
visual review. Where present, also run the skin-specific layout and key checks.
Record results by state so that checking one button never clears a whole screen.

- Home, resume, Custom Game, Settings, all affected Workshop tabs and back keys.
- Career entry, tray, album, inspection, shop, hold to buy, stash and opening.
- Table, seat counts, long stacks, blinds, Raise, opponent cap, presets,
  cancel, all-in confirmation and switching skins during play.
- Fold to Quick Resolve, locked Showdown, Award Pot, Next Hand, rebuy,
  elimination, event result, secondary key and Back to the Hub.
- Affected P.I.P., tutorial, history, accessibility and confirmation overlays.

For instance, Quick Resolve, Showdown, Award Pot and Next Hand may appear
on distinct controls or reuse controls across states. A screenshot
of Fold, Call and Raise cannot establish coverage of any of those states.

## 4. Return, revise and verify

Consolidate findings after independent reads. Reproduce disagreements on the
same revision and resolve against the player goal and references. Send the
maker a prioritised list with evidence. Block sign-off for broken play, data
risk, wrong amounts, unreadable or overlapping controls, missing required
states and departures from approved design. Record discretionary polish
separately with the decision and reason.

The maker fixes the cause and checks related instances. Add a regression
check for repeatable misses. The reviewer replays the original steps and
neighbouring states against the revised build. Reopen failures. For major
changes use a fresh reviewer for a final player journey. Repeat while there
is a useful next fix. If blocked, record the exact gap and continue other
checks. Only mark a finding verified after retesting.

## 5. Keep a short review record

Use the task notes, stage plan or pull request. Each row identifies a real
check. Carry unresolved and newly recurring issues into the handover and
update this checklist when a pattern of misses emerges.

| Revision and state | Reviewer | Evidence and finding | Maker and fix | Retest and status |
| --- | --- | --- | --- | --- |
| Build, device, path | Agent and role | Expected, observed, impact | Owner, change | Revision, pass / revise / unverified |

If a reviewer, device or tool is unavailable, do the feasible checks and
label the gap. Do not claim independent sign-off or complete coverage.
Distinguish pre-existing failures from new ones using a baseline. Report
what changed after review, what passed and what remains open. End with how
the owner can try the result. Each affected discipline must independently pass the final relevant
revision. A missing review or unverified required check blocks readiness.
The lead cannot approve their own implementation. Recheck affected work
after later edits. Only call the stage ready when all required checks pass
and no blocking finding remains.
