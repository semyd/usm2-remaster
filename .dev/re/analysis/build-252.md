# DOS compatibility checklist · Build 252

[Project overview](../../../README.md) · [Development notes](menu_parity.md) · [Audit runner](../tools/audit_features.py)

30 December 2026 · English DOS v1.07 · Original and HD Remaster share the browser engine. This build changes the launcher and documentation and adds a test runner. Save data and gameplay are unchanged.

**Manager contracts are the first priority.** In [cabinetManagerView](../../../app.js#L2532), Joined Club is fixed at 1996 and Contract is calculated as `max(0, 4 − season)`. A three-year countdown therefore reaches zero in season four. Both browser simulations continued through season 20. The [DOS Arsenal capture](market243.md) records five years and £75,000 per year. A manager needs a real contract record before renewals or club changes can work consistently.

## Reading the checklist

A checked box covers only the named workflow. **Partial** means the browser implements part of the rule. **Missing** identifies a gap in the current code. **Verify** means more DOS evidence is needed. **Intentional** records a design choice. Links to previous builds describe earlier observations. Fresh results appear below. The [295 actions](build-232.md) were a navigation inventory. Hidden events and outcomes need separate checks.

## Career, setup and persistence

- [x] Start a single-manager game, advance seasons and reload a career. See [career tests](../tools/test_career.cjs).
- [ ] **Missing** · Replace the cabinet countdown with the manager's actual start date, salary and remaining term. Check the same record after saving, reloading and changing seasons.
- [ ] **Missing** · Handle renewal, an approach while employed, acceptance, refusal, changing club and retirement without an offer. Compare each outcome with the [career routine](market243.md) at ELF address `0x813b0`. Keep club finances and squads with their clubs.
- [ ] **Missing** · Resignation and dismissal. [Board confidence](../../../engine.js#L3462) calculates job security. The Sacked video is available in the library. Neither establishes the dismissal threshold. Capture the board decision separately from contract expiry.
- [ ] **Missing** · The [manager count selector](../../../app.js#L795) accepts 1–8. Test two distinct managers taking turns, playing each other and resuming at the correct turn.
- [ ] **Missing** · Multiple named careers. The browser has [one local slot](../../../app.js#L112). DOS file import and export are separate interoperability work. The research reader cannot load a career into the game.
- [ ] **Missing** · [Editor](../../../app.js#L732) character and nationality fields. Check allowed values, persistence and effects independently.

## Players, staff and transfers

- [x] List, inspect, accept, reject an offer and end negotiations. [Build 244](build-244.md) supersedes the earlier counteroffer screen. [Sales tests](../tools/test_sales.cjs) cover the browser rules.
- [ ] **Partial** · Compare buyer selection, interest, competing bids, timing and loan counts. The browser uses a fax deadline and a two-buyer limit. [Market research](market243.md) documents the DOS squad limits.
- [ ] **Missing** · Independent recruitment between computer clubs. Compare rosters, wages, available cash and the destination of unlisted players across a transfer period.
- [ ] **Missing** · Tribunal compensation at zero contract weeks. Capture both sides of the form boundary at 40 and verify fee, destination and ledger entries against `0x2cbd6`.
- [ ] **Partial** · [Ageing and youth intake](../../../engine.js#L3289) run at season rollover. The browser renews expiring players to preserve a squad of 16. Verify retirement separately from release, youth attributes and long-term squad sizes.
- [x] Select a scout, search for a goalkeeper and assign a watch in DOS. [Browser scouting checks](../tools/test_scouts.cjs) exercise observations.
- [ ] **Partial** · Compare [scouting](build-231.md) rankings, report timing, accuracy and watch limits over several matches. The initial watch screen has no observations.
- [ ] **Partial** · Compare training intensity, coaching assignments, injuries, recovery and skill gains using paired weekly saves. Verify [staff](build-229.md) grades, hiring, dismissal and wages.

## Match day and competitions

- [x] [Team selection and pre-match controls](build-228.md), [tactical instructions](build-234.md), [team talks and bonuses](build-235.md) and [live substitutions](build-237.md) have documented workflows.
- [x] Browser suites cover [possession](build-239.md), [throw-ins](build-240.md), [set pieces](../tools/test_setpieces.cjs), [reports](build-250.md) and [extra time and shootouts](build-241.md).
- [ ] **Partial** · Compare Live and Instant separately. Record shots, saves, goals, cards, substitutions, fitness and penalties with identical line-ups. Movement, tactical weights and conversion rates are estimates. Shootouts lack individual kick animations.
- [x] [Friendlies](build-233.md), [cups](../tools/test_cup_rules.cjs) and multi-season league progression run in the browser.
- [ ] **Verify** · Compare one full DOS season including postponed fixtures, replays, play-offs, qualification, promotion and relegation. Neither long run changed the managed club's division. Add a controlled promotion and relegation case.

## Club operations and navigation

- [x] [Ground work](build-242.md) covers placement, completion and shop income. [Telephone checks](build-236.md) cover bets and settlement.
- [ ] **Partial** · Compare attendance, season tickets, banking, loans, bonuses and shop demand against weekly accounts. Check construction dates, capacity and demolition costs.
- [ ] **Partial** · Recheck [shirt and advertising deals](build-227.md) with an offer, no offer and an expiring contract. Compare renewals, payments and available advertising space.
- [ ] **Verify** · Check fax return paths, newspapers, fixtures, cabinet records, player details, keyboard shortcuts and [SERRATEXT](build-229.md) pages after a transfer and after season rollover. Check that the selected player or page survives Back.
- [x] **Intentional** · Clicking the home pitch opens Team Selection in DOS. Exit leads to the Changing Room. The browser takes the requested shortcut directly to the Changing Room.
- [x] **Intentional** · [HD scenery](build-245.md), [music](build-249.md) and [animations](build-251.md) are presentation options. Compare serialized careers when changing modes.

## Evidence collected for this build

| Check | Result | Scope |
| --- | --- | --- |
| English executable | Both copies matched SHA-256 `aa290eb01430c57b01336a5d82c2f1a0bcebf92cd5323ff3fe84a8727c404112` | Eleven file offsets checked per copy. Labels identify screens or events, never the conditions that trigger them. |
| [Save inspector](../tools/test_inspect_savegame.py) and [market checks](../tools/check_market.py) | 8 tests passed. 1,596 squad counts matched across 14 captures. All 49 retained listings advanced one tick between saves 12 and 13. | The analysis image also passed three minimum-squad checks and retry threshold checks of 90, 70, 50 and 20. |
| Fresh DOSBox session | 15 captures from startup through scouting. Altrincham, 3 August 1996. Pitch opened Team Selection. Goalkeeper search showed ages 16–38 and KP, PS, TH. The scout started watching Peter Schmeichel. | Visually checked the pitch, criteria and watch screens. No full DOS season was simulated. |
| Browser engine | 16 suites passed. Clubs 0 and 2 each completed 20 seasons and reported 49,960 league matches across the simulated leagues. | Regression and persistence checks. No comparison of random match results with DOS. |
| Live launcher | 233 media entries checked, zero failures. Started the game and resumed at player selection. | Launcher and media availability only. |

## Repeat the checks

Install the [local assets](../../../README.md#local-setup), Python 3 and Node.js. From the repository root run

```sh
python3 -B .dev/re/tools/audit_features.py --careers
```

Omit `--careers` for the 16 shorter suites. Add `--dos` only in the research workspace with the original executables under `.dev/game`, the full analysis image and the [private save fixtures](market243.md). The runner stops on failure. DOSBox screenshots and the live launcher are separate checks. No original executable, analysis image or save is distributed here.

For each follow-up, record the DOS starting state, input, visible outcome and changed save fields. Add a browser regression case and link the evidence before checking off a missing rule.
