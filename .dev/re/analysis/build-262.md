# Build 262 · Match engine modules

## Source layout

The [engine entry point](../../../src/engine.js) owns the shared player registry, competition state and public browser API. It supplies team lookup, squad strength, team state and match-fixing rules to the two simulators. Both graphics modes call the same API. The build does not introduce classes into saved data.

| Source | Responsibility |
| --- | --- |
| [Instant](../../../src/engine/match/instant.ts) | Scores, incidents, ratings and match reports |
| [Live](../../../src/engine/match/live.ts) | Match clock, events, substitutions and extra time |
| [Passing](../../../src/engine/match/passing.ts) | Positions, interceptions and throw-ins |
| [Board](../../../src/engine/match/board.ts) and [formations](../../../src/engine/match/formations.ts) | Tactical instructions, positions and weights |
| [Player](../../../src/models/player.ts) and [ratings](../../../src/engine/match/ratings.ts) | Player attributes, role scores and result adjustments |
| [Tables](../../../src/engine/match/tables.ts) and [shootouts](../../../src/engine/match/shootout.ts) | Score distributions, officials and penalty kicks |
| [Core](../../../src/core/) | Integer arithmetic and random number generators |

Strict TypeScript checking covers the TypeScript modules. [Build 263](build-263.md) subsequently moved both simulation loops to TypeScript. The entry point remains JavaScript. The team, career, financial, transfer and ground systems still share that entry point. The interface remains in app.js.

## How to verify a change

Run `npm ci`, then `npm run check` to check the types and compare a fresh in-memory build with the tracked engine.js. Run `npm run build` after source edits and commit the regenerated file alongside the sources. The browser does not need Node.js or TypeScript installed.

With the English release assets installed, `npm test` also runs the [Build 261 replay comparison](../tools/test_engine_parity.cjs). Its fingerprints cover the public API names, formation coordinates, 672 Instant fixtures, 64 Live fixtures at half time and full time including passes and random state, and eight serialized career steps with reloads. They were recorded before extracting modules, using Node.js 24.22.3. Changing assets or simulation rules can change these fingerprints. Investigate any differences before updating expectations.

These comparisons verify the migration against the earlier browser engine. DOS match accuracy remains a separate research task.
