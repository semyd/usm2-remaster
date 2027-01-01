# Build 265 · Shared engine modules

[The entry point](../../../src/engine.js) now exposes the browser API for both graphics modes. Edit the source under [src/engine](../../../src/engine/) and run `npm run build` to regenerate the single browser bundle. The interface and save format are unchanged.

## Where to make changes

- [Transfers](../../../src/engine/transfers/) handles bids, sale replies, CPU deals, squad moves, contracts, wages and loans. Each negotiation keeps its own random state. The JavaScript adapter passes in the roster, competition and account functions.
- [Player pricing](../../../src/engine/players/pricing.ts) calculates valuations, signing fees and wages using the player's current club, division and contract. The registry and development rules remain in JavaScript.
- [Banking](../../../src/engine/finance/bank.ts) owns the ledger, overdrafts, deposits, borrowing and repayments. Ticketing, retail and sponsorship are separate JavaScript modules.
- [Ground placement](../../../src/engine/ground/map.ts) defines map geometry and occupied cells. The [construction module](../../../src/engine/ground/construction.js) applies upgrades and advances work each week.
- [Career](../../../src/engine/career/), [competitions](../../../src/engine/competitions/) and [club](../../../src/engine/club/) contain season progression, cup draws, management, training coordination and staff rules. Match simulations stay in the shared [match modules](../../../src/engine/match/).

## Verification

Run `npm run check` without private assets. The first compiler pass checks TypeScript in strict mode. The second checks JavaScript imports and calls across the engine using inferred types and the browser declarations. It uses less strict settings for JavaScript. The final step compares the generated bundle with the committed file.

With the English assets installed, `npm test` runs the Build 261 match comparison, Build 263 career comparison and [Build 264 banking and transfers comparison](../tools/test_business.cjs). The latter checks all five divisions, including rejected terms, a successful signing, a renewal, listing and a save round trip.

Run `python3 -B .dev/re/tools/audit_features.py --careers` for all 28 suites and two 20-season simulations. Both careers completed during release testing. These checks cover browser behaviour. Estimated transfer and financial rules still need independent comparison with the DOS game.
