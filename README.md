# USM2 HD Remaster

**Build 244 · 1996/97 season · English interface**

A browser-based adaptation of *Ultimate Soccer Manager 2*. Take charge of an English club, pick your starting eleven and coach the team through each match. Between fixtures, negotiate transfers, hire staff, sign sponsors and expand your ground.

[Setup](#local-setup) · [Controls and saves](#controls-and-saves) · [Source code](#source-code) · [Tests](#running-tests) · [Development notes](.dev/re/analysis/menu_parity.md)

> [!IMPORTANT]
> This repository contains the source code, tests and development notes. **Playing the game requires the separately maintained `assets/` directory for web build 244.** The original DOS installation uses a different file layout and cannot be used directly.

## Features

| Area | What you can do |
| --- | --- |
| Career | Manage a club across five English divisions, compete for promotion and play domestic and European cups. |
| Match day | Watch live or simulate instantly, make substitutions, adjust tactics and follow extra time and penalty shootouts. |
| Changing room | Pick a team, plan training, review scouting reports and give team talks and individual instructions. |
| Boardroom | Buy or borrow players, renew contracts, secure sponsorship and manage club finances. |
| Stadium | Improve stands, build shops and car parks, set prices and track sales. |

The JavaScript match engine approximates some DOS rules. For example, construction takes up to four league rounds and each shootout attempt has a 75% chance of success. The original formulas remain unconfirmed. See the notes on [construction](.dev/re/analysis/bediening242.md) and [penalty shootouts](.dev/re/analysis/bediening241.md).

## Local setup

You need Git, a modern browser and a local web server. The examples use Python 3. The browser loads the HTML, CSS and JavaScript directly, so you can skip package installation and compilation.

### 1. Clone the repository

```sh
git clone https://github.com/semyd/usm2-remaster.git
cd usm2-remaster
```

### 2. Add the game assets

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

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) and select **Start Game → Start New Game**. Press **Ctrl+C** in the terminal to stop the server.

## Controls and saves

- **Main menu** — Browse videos, sounds and music, or open **Changelog** to see what changed in each build.
- **Team Selection** — Right-click a player to pick up their name. Click another player to swap positions. Press **Esc** to cancel.
- **Sell a player** — Open **Transfers → Sell → List Player**. After a league round, check **Fax Machine** or the selected player's **Offers** button. **Reject Offer** may prompt a higher bid. **Reject Transfer** ends talks with that club. Only **Accept Offer** completes a sale. See [negotiation rules and deadlines](.dev/re/analysis/bediening244.md).
- **Stadium** — Click the pitch to enter the changing room. Click a construction site to check the time remaining.
- **Resume a career** — Choose **Start Game → Load Old Game** in the same browser profile at the same address.

> [!WARNING]
> The game stores one career in browser local storage under `usm2-hd-save`. Saving again overwrites that slot. Clearing site data deletes the save. The browser keeps separate saves for `localhost` and `127.0.0.1`, and for different port numbers.

## Source code

| File or directory | Purpose |
| --- | --- |
| [index.html](index.html) and [menu.js](menu.js) | Start screen, media library and changelog |
| [app.js](app.js) | Screens, mouse controls, match display and browser storage |
| [engine.js](engine.js) | Match simulation, competitions, players, finances and stadium construction |
| [fonts.js](fonts.js) | Bitmap font rendering |
| [app.css](app.css) and [menu.css](menu.css) | Game and main menu styles |
| [.dev/re/tools/](.dev/re/tools/) | Simulation tests, browser checks and analysis tools |
| [Development notes](.dev/re/analysis/menu_parity.md) | Comparisons with the DOS game and known differences by build. Earlier notes are in Dutch. |

## Running tests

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

The full [career test suite](.dev/re/tools/test_career.sh) uses the Synology test environment with Docker, the local `dk` command and fixed paths. Some development notes link to screenshots and DOS captures stored outside this repository.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| The game fails to start or images are missing | Open [assets/data.js](http://127.0.0.1:8000/assets/data.js). A 404 usually means the server started in the wrong directory or the processed assets are missing. Check for an accidental `assets/assets/` directory. |
| Your saved career is missing | Use the same browser profile, hostname and port you used when saving. |
| The wrong build appears after an update | Check the build number in the main menu and reload without the browser cache. Make sure the game assets match the build. |
