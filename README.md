# USM2 HD Remaster

**Build 265 · 1996/97 season · English interface**

A browser-based adaptation of *Ultimate Soccer Manager 2*. Take charge of an English club, pick your starting eleven and coach the team through each match. Between fixtures, negotiate transfers, hire staff, sign sponsors and expand your ground.

Choose **Original** for the classic presentation or **HD Remaster** for new scenery, toolbar icons, restyled menus and [HD match graphics](.dev/re/analysis/build-248.md) with [diving saves, interceptions and celebrations](.dev/re/analysis/build-251.md). Switch directly in the top bar beside **Menu**. The gold button shows the active mode. Both modes use the same match engine and save slot. [Hover over HD room objects](.dev/re/analysis/build-246.md) to open drawers, feed the fax or trace a pass on the tactics board. Some panels still use classic graphics. [Graphics and compatibility notes](.dev/re/analysis/build-245.md)

[Feature status](#feature-status) · [Screenshots](#screenshots) · [Setup](#local-setup) · [Controls](#controls-and-saves) · [Tests](#running-tests) · [Development notes](.dev/re/analysis/menu_parity.md)

> [!IMPORTANT]
> **This is a source release.** You need the separately prepared `assets/` directory for build 245 to play. The repository includes screenshots, code, tests and research notes. It does not include the game data, media pack or DOS executable. An original DOS installation cannot be used directly.

## Feature status

**[Build 265](.dev/re/analysis/build-265.md)** separates the engine into modules shared by Classic and HD. Transfers, contracts, player pricing and banking now use strict TypeScript. The release passed two 20-season simulations.

**[Build 264](.dev/re/analysis/build-264.md)** moves competition calendars, manager reviews and player records into TypeScript. The new career test compares a full season and the start of the next one with Build 263.

**[Build 263](.dev/re/analysis/build-263.md)** moves both match simulation loops to strict TypeScript. All 672 Instant fixtures, 64 Live fixtures and eight career steps matched the Build 261 baseline.

**[Build 262](.dev/re/analysis/build-262.md)** separates Live and Instant into source modules and adds strict TypeScript checks for shared match rules. A replay comparison covers 736 matches and eight save-and-reload steps.

**[Build 261](.dev/re/analysis/build-261.md)** keeps Live and Instant results reproducible when commentary is missing or shortened. The comparison covers 74 matches.

**[Build 260](.dev/re/analysis/build-260.md)** restores the Assistant Manager menu in Team Selection. Ask about a player, formation or training plan. After six league rounds without a shirt sponsor, click the shirt to hear one of three chairman warnings.

**[Build 259](.dev/re/analysis/build-259.md)** adds career totals to player cards. Records follow transfers and include the current season and up to three previous seasons. Older saves can only show statistics they retained.

**[Build 258](.dev/re/analysis/build-258.md)** adds connected road placement, player files, opponent reports and new transfer screens. **Fast Sell** immediately sells a player at a discount. Use **Set** to wait for offers.

**[Build 257](.dev/re/analysis/build-257.md)** restores the ticket desk and Highbury's opening layout. Use **Ticket Prices → DOS .SVE** to exchange prices and free school allocations with a local English v1.07 single-manager DOS save.

**[Build 256](.dev/re/analysis/build-256.md)** adds local multiplayer for two to eight managers. Pick different clubs, prepare your teams and use **Play Match** to pass the controls. Save between turns and resume in Original or HD.

**[Build 255](.dev/re/analysis/build-255.md)** adds coach assignments, camp costs, matchday ticket sales, staff payroll and eight named browser saves. See the [DOS compatibility checklist](.dev/re/analysis/build-252.md) for remaining differences.

You can start a solo or shared career, play multiple seasons and save your progress. The tables below distinguish working browser features from rules still being compared with the English DOS v1.07 release.

### Fully implemented browser workflows

Each row describes a complete, tested sequence. The scope is the sequence shown here. Exact DOS behaviour is tracked separately below.

| Feature | What works from start to finish |
| --- | --- |
| [Main menu](.dev/re/tools/test_menu.cjs) | Browse videos, sounds, music and the changelog, then launch the game. |
| [Single-manager career](.dev/re/tools/test_career.cjs) | Choose a club, play through five English divisions, review promotion, relegation and play-offs, start another season and reload a saved career. |
| [Team selection](.dev/re/tools/test_rooms_ui.cjs) | Sort the squad, inspect players, swap positions and set a starting eleven. |
| [Match day](.dev/re/analysis/build-237.md) | Play live or choose Instant. In live play, pause, adjust tactics, substitute players and review reports and results. |
| [Cup competitions](.dev/re/analysis/build-241.md) | Follow domestic and European draws, groups, replays and two-legged ties. Resolve decisive draws with extra time and penalties. |
| [Transfers](.dev/re/analysis/build-244.md) | Buy, borrow, renew or list a player. Compare incoming bids, negotiate, complete a sale and see the updated squad and accounts. |
| [Ground improvements](.dev/re/analysis/build-242.md) | Place a building, track construction, open an outlet, change prices and collect matchday income. |

### Playable with differences from DOS

| Area | What still differs or needs verification |
| --- | --- |
| [Local multiplayer](.dev/re/analysis/build-256.md) | The last manager due controls the live match. Other games resolve automatically. Human clubs cannot trade players, arrange loans or book friendlies with each other. DOS turn order still needs verification. |
| [Manager careers](.dev/re/analysis/build-253.md) | Contract lengths outside Arsenal, offer selection, board thresholds and salary estimates need DOS comparisons. |
| Match simulation | Passing, player movement, goalkeeping, tactical effects and penalty conversion use estimated weights. Live and Instant use separate calculations. [Instant penalty highlights](.dev/re/analysis/build-250.md) are estimates. Shootouts show each result without a dedicated kick animation. |
| [Transfers and tribunals](.dev/re/analysis/build-254.md) | CPU recruitment frequency and target selection are estimates. Opening prices and repeat offers use [recovered DOS rules](.dev/re/analysis/market243.md). The fax inbox, three-round deadline, interest probability and two-buyer limit are browser choices. |
| Training and scouting | Weekly plans, coaching, search and match observations work. Training intensity, skill gains, scout accuracy and observation limits need further comparison. |
| Club finances | Banking, tickets, advertising, shirt deals, bonuses and shop revenue work. Sponsor offers, sales demand, attendance and construction times use estimates. |
| Office and navigation | The office, changing room, filing cabinet, newspaper and SERRATEXT are usable. Some pages, keyboard paths, staff details and historical records remain incomplete. |

### Still missing

- **DOS saves** — Full career import and export remain open. [Ticket settings](.dev/re/analysis/build-257.md) can be transferred separately.

The [development notes](.dev/re/analysis/menu_parity.md) explain the checks behind these assessments. [Navigation coverage](.dev/re/analysis/build-232.md) counts observed actions and does not measure overall completion.

## Screenshots

The launcher comes from build 265 and the match views from build 248. The HD office and team views come from build 247. The classic gameplay examples come from build 244. Open any image for the full-size capture.

| Assistant Manager | Formation suggestion |
| :---: | :---: |
| ![Assistant menu](docs/screenshots/assistant.png) | ![Formation advice](docs/screenshots/assistant-formation.png) |

![Player history in the transfer list](docs/screenshots/player-history.png)

| Player offer | Opposition report |
| :---: | :---: |
| ![Transfer offer](docs/screenshots/offer.png) | ![Fixture opponent](docs/screenshots/opponent.png) |

| HD kick-off | HD live match |
| :---: | :---: |
| [![Fixture card and starting positions](docs/screenshots/hd-prematch.jpg)](docs/screenshots/hd-prematch.jpg) | [![Live match with player positions and ball on the map](docs/screenshots/hd-live.jpg)](docs/screenshots/hd-live.jpg) |

| HD manager’s office | HD team selection |
| :---: | :---: |
| [![Manager’s office with HD artwork](docs/screenshots/hd-office.jpg)](docs/screenshots/hd-office.jpg) | [![HD squad and team selection controls](docs/screenshots/hd-team.jpg)](docs/screenshots/hd-team.jpg) |

| Manager’s office | Live match at Moss Lane |
| :---: | :---: |
| [![Altrincham office with the desk, fax and filing cabinet](docs/screenshots/office.png)](docs/screenshots/office.png) | [![Altrincham playing Woking with live commentary](docs/screenshots/live-match.png)](docs/screenshots/live-match.png) |
| **Team selection** | **Tactics editor** |
| [![Altrincham player ratings and team selection controls](docs/screenshots/selection.png)](docs/screenshots/selection.png) | [![Aston Villa kick-off positions and tactical movement controls](docs/screenshots/tactics.png)](docs/screenshots/tactics.png) |
| **Stadium overview** | **Transfer negotiations** |
| [![Isometric view of Altrincham’s stadium](docs/screenshots/ground.png)](docs/screenshots/ground.png) | [![Sunderland and Wimbledon bids for Fernando Nelson](docs/screenshots/transfer-offers.png)](docs/screenshots/transfer-offers.png) |

<details>
<summary>View the ticket desk at Highbury</summary>

![Ticket desk with the DOS price changes](docs/screenshots/tickets-original.png)

</details>

<details>
<summary>View a local multiplayer handoff</summary>

![Passing the controls to Aston Villa](docs/screenshots/local-turn.png)

</details>

<details>
<summary>View the build 265 main menu</summary>

![Main menu with Original, HD Remaster, Videos, Sounds, Music and Changelog](docs/screenshots/main-menu.jpg)

</details>

## Local setup

You need Git, a modern browser and a local web server. The examples use Python 3. The browser loads the HTML, CSS and JavaScript directly, so you can skip package installation and compilation.

### 1. Clone the repository

```sh
git clone https://github.com/semyd/usm2-remaster.git
cd usm2-remaster
```

### 2. Add the game assets

For the optional HD artwork, put your copy of the demo in `assets/openusm/OpenUSM Demo.html` and run `node .dev/re/tools/prepare_hd.cjs` from the repository root. Run `node .dev/re/tools/prepare_music.cjs` to import the two [HD music tracks](.dev/re/analysis/build-249.md) from the same file. The live server already has both packs. [Asset preparation and fallback](.dev/re/analysis/build-245.md#prepare-the-optional-artwork)

Place the complete `assets/` directory alongside `index.html`. If you already have a working copy of web build 244, use its asset directory. Check these example paths to confirm the layout.

```text
usm2-remaster/
├── index.html
├── app.js
├── engine.js
└── assets/
    ├── data.js
    ├── fonts_data.js
    ├── ground_data.js
    ├── match_sprites_data.js
    └── classic/
        └── start.png
```

The game also needs the remaining data files, images, sounds and videos. Git ignores the local `assets/` directory.

### 3. Start the server

Run this command from the directory containing `index.html`.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) and select **Original** or **HD Remaster**, then **Start New Game**. Press **Ctrl+C** in the terminal to stop the server.

## Controls and saves

- **Main menu** — Browse videos, sounds and eight music tracks, or open **Changelog** to see what changed in each build.
- **Team Selection** — Right-click a player to pick up their name. Click another player to swap positions. Press **Esc** to cancel.
- **Follow transfers** — Open **SERRATEXT → 400 → 440**. Click a deal for player details.
- **Sell a player** — Open **Transfers → Sell → List Player**. After a league round, check **Fax Machine** or the selected player's **Offers** button. **Reject Offer** may prompt a higher bid. **Reject Transfer** ends talks with that club. Only **Accept Offer** completes a sale. See [negotiation rules and deadlines](.dev/re/analysis/build-244.md).
- **Stadium** — Click the pitch to enter the changing room. Click a construction site to check the time remaining.
- **Manager contract** — Open the filing cabinet and select **Manager** for your contract and **Resign**. Select **Start New Season** to review offers when available.
- **Resume a career** — Choose either graphics mode, then **Load Old Game** in the same browser profile at the same address.

> [!WARNING]
> Slot 1 uses `usm2-hd-save` in localStorage. Slots 2–8 use IndexedDB. All saves belong to this browser profile and site address. Clearing site data deletes them.

## Source code

| File or directory | Purpose |
| --- | --- |
| [index.html](index.html) and [menu.js](menu.js) | Start screen, media library and changelog |
| [app.js](app.js) | Screens, mouse controls, match display and browser storage |
| [hd-match.js](hd-match.js) | HD pitch, players, ball and position map |
| [src/engine.js](src/engine.js) | Browser API shared by both interfaces |
| [Career](src/engine/career/) and [competitions](src/engine/competitions/) | Season progression, shared careers, manager reviews, league tables, fixtures and cups |
| [Players](src/engine/players/) and [transfers](src/engine/transfers/) | Player values, training, squad selection, offers, loans, contracts and CPU transfers |
| [Finance](src/engine/finance/) and [ground](src/engine/ground/) | Accounts, tickets, sponsors, retail, construction and map placement |
| [Club](src/engine/club/) | Staff, board confidence, team talks and phone actions |
| [src/engine/match/](src/engine/match/) | Live, Instant, tactics, formations, passing, ratings and shootouts |
| [src/core/](src/core/) and [src/models/](src/models/) | Random numbers, arithmetic and player types |
| [engine.js](engine.js) | Generated browser bundle shared by Original and HD |
| [fonts.js](fonts.js) | Bitmap font rendering |
| [app.css](app.css), [career.css](career.css) and [menu.css](menu.css) | Game and main menu styles |
| [.dev/re/tools/](.dev/re/tools/) | Simulation tests, browser checks and analysis tools |
| [Development notes](.dev/re/analysis/menu_parity.md) | Comparisons with the DOS game and known differences by build. |

### Editing the engine

To play, use the included browser bundle. To change the engine, edit [src/](src/) and use Node.js 24 with npm.

```sh
npm ci
npm run build
npm test
```

Commit the regenerated engine.js with your source changes. Without the private assets, use `npm run check` to verify the TypeScript modules, JavaScript integration and bundle. The [migration notes](.dev/re/analysis/build-265.md) describe the checks and remaining JavaScript modules.

## Running tests

With the game assets installed, run `python3 -B .dev/re/tools/audit_features.py` to run the 28 rules suites. Add `--careers` for two 20-season simulations. The [audit notes](.dev/re/analysis/build-252.md#repeat-the-checks) describe the optional private DOS checks.

Use Node.js to check JavaScript syntax without the game assets.

```sh
node --check app.js
node --check engine.js
node --check menu.js
node --check fonts.js
```

With `assets/` in place, run these simulations from the repository root. The final dot tells each test to load the build from the current directory.

```sh
node .dev/re/tools/test_extratime_rules.cjs .
node .dev/re/tools/test_building_rules.cjs .
node .dev/re/tools/test_sales.cjs .
```

The first test simulates 64 second-leg cup ties and checks when extra time applies. The second covers ten construction types, including completion, income, saving and demolition. The third checks incoming offers, squad limits, payments and next-season squads.

The full [career test suite](.dev/re/tools/test_career.sh) uses the Synology test environment with Docker, the local `dk` command and fixed paths. DOS research scripts also require private analysis files and save captures. The Python inspectors now use English JSON and CSV field names and accept `--format text` for plain text in the save inspector. This changes the analysis reports only. Game saves retain their existing format.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| The game fails to start or images are missing | Open [assets/data.js](http://127.0.0.1:8000/assets/data.js). A 404 usually means the server started in the wrong directory or the processed assets are missing. Check for an accidental `assets/assets/` directory. |
| Your saved career is missing | Use the same browser profile, hostname and port you used when saving. |
| The wrong build appears after an update | Check the build number in the main menu and reload without the browser cache. Make sure the game assets match the build. |
