# Build 263 · Live and Instant match simulation

[Live](../../../src/engine/match/live.ts) advances the clock, processes substitutions and handles extra time. [Instant](../../../src/engine/match/instant.ts) resolves a fixture in one call. Both use the same [match types](../../../src/engine/match/types.ts) for teams, selections, incidents and statistics. The [shared helpers](../../../src/engine/match/shared.ts) handle team lookup and commentary. Both graphics modes use the same browser bundle.

The [engine entry point](../../../src/engine.js) still handles career progression, finance, transfers and ground improvements in JavaScript. The interface remains in app.js. See the [module overview](build-262.md) for the other match rules.

## Verification

Run `npm run check` to type-check the modules and compare the bundle with the source. With the local game assets installed, run `npm test` to compare 672 Instant fixtures, 64 Live fixtures and eight career steps with Build 261. All matched. This measures continuity with the browser version. It does not establish that the DOS engine produces identical results.

Run `node .dev/re/tools/test_live_rules.cjs .` to check substitutions, half-time changes and repeated calls at full time. The completed result retains the pass sequence for playback. The sequence stays out of JSON saves.
