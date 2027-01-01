# Development notes · USM2 HD Remaster

[Project overview](../../../README.md) · [Screenshots](../../../README.md#screenshots) · [Test scripts](../tools/)

These notes record the behaviour tested in each build. Later entries supersede earlier ones. For instance, [build 243](build-243.md) introduced a manual counteroffer. [Build 244](build-244.md) replaced it with two distinct rejection actions.

## Build index

| Build | Area | Main check |
| --- | --- | --- |
| [265](build-265.md) | Hybrid engine | Transfer negotiations, bank accounts, modular JavaScript and career checks |
| [264](build-264.md) | Careers and competitions | League schedules, cup dates, manager reviews and player history |
| [263](build-263.md) | Live and Instant | Typed match events, statistics and replay comparison |
| [262](build-262.md) | Match engine modules | Strict TypeScript checks, reproducible bundle and 736 replay comparisons |
| [261](build-261.md) | Match simulation | Identical outcomes across commentary packs in Live and Instant |
| [260](build-260.md) | Assistant Manager and chairman | Team advice, formation, training and sponsor warnings |
| [259](build-259.md) | Player history | Season records, appearances, awards, transfers and career totals |
| [258](build-258.md) | Roads and office | Click positions, player files, opponent reports, chairman and transfers |
| [257](build-257.md) | Ticket desk | Highbury, seven DOS saves, price controls and ticket settings exchange |
| [256](build-256.md) | Local multiplayer | Two to eight managers, shared fixtures, saved turns and season decisions |
| [255](build-255.md) | Training, accounts and saves | Coaching, camp expenses, wages, loan payments, passes and eight named careers |
| [254](build-254.md) | CPU transfers and tribunals | Squad changes, fee settlement, fax warning and SERRATEXT page 440 |
| [253](build-253.md) | Manager careers | Renewal, outside offers, dismissal, resignation, retirement and promotion |
| [252](build-252.md) | DOS compatibility checklist | Original screens, executable, saves and browser rules |
| [251](build-251.md) | HD match animations | Diving saves, interceptions, kick follow-through and celebrations |
| [250](build-250.md) | Match reports | Pitch, home capacity, saves, Instant penalties and extra-time statistics |
| [249](build-249.md) | HD soundtrack | Music previews, room changes, muting and mode switching |
| [248](build-248.md) | HD match day | Live position map, weather, player movement and switching modes while paused |
| 247 | Top bar graphics selector | Switch modes on desktop and mobile while keeping the team selection screen and save intact |
| [246](build-246.md) | Animated HD rooms | Pointer motion, mode switching, reduced motion and click handling |
| [245](build-245.md) | Graphics modes | Switch during team selection and compare saves after a match |
| [244](build-244.md) | Negotiating sales | Repeat bids, withdrawal, fees and contract duration |
| [243 research](market243.md) | DOS transfer and career logic | Squad counts, buyer limits, tribunal and job offers |
| [243](build-243.md) | Incoming bids | Competing offers, acceptance and sale accounting |
| [242](build-242.md) | Ground construction | Placement, completion, demolition and shop revenue |
| [241](build-241.md) | Cup decisions | Extra time, penalties and stored results |
| [240](build-240.md) | Throw-ins | Short and long routines, touchlines and reports |
| [239](build-239.md) | Possession | Passing, interceptions and saves |
| [238](build-238.md) | Match log | Shots, restarts and designated takers |
| [237](build-237.md) | Live simulation | Tactical changes, minutes played and substitutions |
| [236](build-236.md) | Phone | Bets, rigging options and settlement |
| [235](build-235.md) | Team Talk | Instructions, bonuses and accounts |
| [234](build-234.md) | Tactics Editor | Movement sequences and passing instructions |
| [233](build-233.md) | Friendlies | Scheduling, cancellation and fitness |
| [232](build-232.md) | Navigation | Follow-up on 108 outstanding actions |
| [231](build-231.md) | Scouting | Observations, comparison bars and transfer list speed |
| 230 | Typography | Bitmap heading shadows, highlights and spacing |
| [229](build-229.md) | Staff and SERRATEXT | Contracts, scouting, player cards, telephone and page navigation |
| [228](build-228.md) | Changing room | Hotspot coordinates and pre-match controls |
| [227](build-227.md) | Club management | Fax, stadium, prices, fixtures, sponsorship and training |

## How to interpret the checks

Run `sh .dev/re/tools/test_startup.sh` and `sh .dev/re/tools/test_menu.sh` on the configured Synology host. They use isolated browser profiles. The first runs the 640 × 480 setup screens, starts an Aston Villa career, reloads it and clicks the toolbar. The second checks the English launcher and media. Each run prints the capture directory.

A successful navigation check means Chrome reached the expected screen. Visual accuracy, game rules, different inputs and return paths require separate checks. The DOS reference sessions often use Arsenal, while browser tests use several clubs. Compare layout and controls independently of names, prices and capacities.

## Build 215 · Starting and loading

The original reference sequence covered the following checks.

| Reference | Exercised in Chrome | Limits at this stage |
| --- | --- | --- |
| start_02–04 | Both start buttons, empty load window, quit prompt, cancelling load and deletion | One browser save slot. DOS saves cannot be loaded. |
| start_05–06 | Select 1–8 managers, enter and reuse names | One active manager in the simulation. |
| start_07 | Browse 114 clubs and choose Aston Villa | The full sort order still needed comparison. |
| start_08–09 | Edit stadium and tackling, save a dataset, restore defaults and reload | Character and Nationality disabled. Datasets stay in the browser. |
| start_10–11 | Six budgets, £1 million selection, Rigging switch and ground entry | Effects of individual options needed separate checks. |
| ground_00 | Stadium and 24 hotspots | See builds 216 and 217. |

## Build 216 · Toolbar reference

The numbers match the original capture IDs, starting at zero on the left. Each destination was clicked. The final column records follow-up work identified at the time.

| ID | Destination and test | Follow-up |
| ---: | --- | --- |
| 0 | Office to stadium | Manager, club and date |
| 1 | Stands, ten building types, stats, placement, cancellation and demolition | Executive boxes and combined improvements |
| 2 | Manager’s office | Build 218 |
| 3 | SERRATEXT P300 | Page numbers and return paths |
| 4 | Players file over office | Build 218 |
| 5 | Business Rates fax with no next message | Multiple messages |
| 6 | Empty notice board stays closed | First actual notice |
| 7 | Empty day, desk, toolbar, result and Exit | Build 220 |
| 8 | Transfer filter, player card, cancellation, counteroffer and signing | Sales and DOS terms |
| 9 | Fixtures | Pagination and team selection |
| 10 | Chairman and shirt sponsor | Conversations and offer calculation |
| 11 | Ticket prices | Sections, charts and amounts |
| 12 | Advertising contract, weekly income and expiry | Assistant behaviour |
| 13 | Changing room, first aid and office door | Other hotspots |
| 14 | Tactics, tabs, dragging and undo | Patterns of play |
| 15 | Training focus and assistant with and without a coach | Intensity |
| 16 | Team selection, sort, swap, view and team talk | Printing and starting a match here |
| 17 | Empty injury message and return | Injured and fatigued players |
| 18 | Scout selection, criteria, recommendations, viewing and watching | Match observations and foreign players |
| 19 | Bank | Transactions, loan and overdraft |
| 20 | Accounts, weekly and annual views, details | Financial rules |
| 21 | Match screen | Details and kick-off |
| 22 | Stay at ground or return from Players and Transfers via office | Other submenus and dialogues |
| 23 | Save | Multiple slots, restart and quit |

## Build 217 · Status line and navigation

Hovering replaces the date with a button label. The test checks its position and disappearance on buttons 1, 6, 7, 20 and 23. The toolbar uses bitmap lettering. The stadium begins below the toolbar. Tooltip timing and the remaining labels still needed comparison.

Aston Villa’s next fixture gave a start date of 17 August 1996. The Arsenal DOS capture showed 3 August 1996. Recheck using identical clubs and calendars.

Escape and button 22 first close the building panel or fax. In the office both return to the stadium. At the stadium button 22 does nothing and Escape opens the quit prompt. These are Chrome observations.

## Build 218 · Manager’s office

- Hovering over the fax replaces the date. Clicking the plant opens nothing. An empty notice board shows No Messages Received. Team photo colours are approximate for some clubs.
- The machine opens its menu. The toolbar opens unread mail. Reading the last message disables the shortcut. View Faxes then shows an empty inbox.
- The phone has five buttons. Place Bet opens the betting slip. With Rigging off, Answerphone shows No Phone Calls Received. Rig Match and Offer 'Bung' were inactive in this build.
- The four drawers open Players, Club, Manager and Misc. Toolbar button 4 matches the first drawer.
- Check Wages, Stats, Apprs, Morale, player details, listing and unlisting. Only the wage page had a direct reference. Position was estimated. Missing nationality and contract length showed dashes. The wage demand stood in for unknown wages.

## Build 219 · Changing room, tactics and training

The first-aid cabinet opens injuries. The door opens the office. The extra web button bar was removed. All checks use the same isolated browser profile.

The four tactics modes open separate panels. Select shirt 4, open Save and exit. The formation list scrolls above fixed controls. Later builds added step editing and set pieces.

Every training row is selectable. The test sets Fitness for the second player, opens Team and returns. Focus uses web training choices. DOS intensity effects need verification.

Team Selection sorts by name while preserving shirt numbers. The test opens View, confirms a swap, verifies the new numbers and opens Team Talk. It stops before the full match. Missing scout region lists found during this run were restored before repeating the toolbar checks.

## Build 220 · Office newspaper

The source uses NEWS.PIC with palette 4 from ALL.PAL, the desk layer from MANAICON.ANM and the two upper-left frames of storyboard 14. The desk image occupies 252 × 92 pixels at (46, 386).

Chrome simulates two rounds in a temporary career, opens the newspaper via the desk and button 7, compares the latest score and returns with Exit and Escape. The [pixel test](../tools/test_newspaper.py) uses Pillow to compare the decoded background and visible masthead and stadium photo.

Web results drive the story. Text positions come from the reference. Match editions carry the following morning’s date. Arrow-key browsing is a web addition. Availability follows web news items.

## Build 221 · Return paths

Chrome follows each route without resetting through the main screen. DOSBox used Arsenal and the browser used Aston Villa.

| Start | Action | Destination |
| --- | --- | --- |
| Transfer List | Exit | Manager’s office |
| Team Selection | Exit or toolbar 22 | Changing room |
| Changing room | Toolbar 22 | Stadium |
| Advertising | Toolbar 22 | Chairman |
| Chairman | Toolbar 22 | Stadium |
| Accounts | OK or toolbar 22 | Bank |

After loading or leaving Transfers, office mouse and Escape behaviour should match entry through BOSS. Player details should return to the open loan or offer window. A refreshed list must keep selection within the visible rows. These tests avoid submitting a bid. Exact DOS keyboard routes still need checking, particularly Training, Tactics and Physio.

## Build 222 · Scouts and stadium

Select a scout to enable New Search. Criteria appear in the selected row. Defender prioritises TA, PS and ST. Changing position updates priorities. Escape or Cancel returns to the scout. Search opens a recommendation. View Player returns to it. Watch starts with no observations and a second scout can search independently. Exit, Escape and button 22 return to the changing room.

The web ranking weights skills 3, 2 and 1. Scout accuracy and the timing of Approach Player are estimates. This build lacked foreign candidates and per-match observations. Assignments use staff IDs. Legacy careers start without assignments.

Ground Improvements shows stands and ten building options. The test changes stands, cancels a proposal, cancels placement by Escape and right-click, opens Stats and returns. Prices are per tile and confirmation shows the total. Only user-placed buildings can be demolished. The simulation allowed one stand project at a time and no separate executive box changes.

## Build 223 · Filing cabinet

The four drawers and matching tabs open the same files. Chrome compares tab positions and dimensions after each transition, including the return to Players.

- Club Records switches pages through 1/2 and 2/2. Select Club changes only the viewed club. Arrows switch divisions.
- Graph plots league position by round. Clicking it returns to Club Records. Exit from Transfer History does the same.
- The Manager file used the web game’s three-year contract. Exit closes the file. Clicking Misc information returns to the office.

Historical records use matches retained in the career. Missing data stays blank or shows a dash. Ground capacity and season ticket sales are separate figures.

## Builds 224–226 · Careers, cups and contracts

- **224** — The [career test](../tools/test_career.cjs) checks promotion, relegation and season rollover. Button 21 opens the summary after the final round. The Club and Manager files show earlier finishes. The career retains five divisions and the managed club’s transfers.
- **225** — The [cup test](../tools/test_cups_ui.cjs) checks dates, draws, results, groups and the return from a tie. Newly generated seasons use the revised schedule.
- **226** — The [transfer test](../tools/test_transfers.cjs) follows a purchase, loan and renewal through a reload. Exact DOS terms still require comparison.

## Further checks

Compare remaining button names, return paths, training intensity and play patterns against DOSBox. Include news, injuries and transfers. Reproduce each difference with the same club, date and squad. Record the initial state, click, expected result and screenshot before adding a regression test.
