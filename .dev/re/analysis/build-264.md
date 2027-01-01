# Build 264 · Careers and competitions

The Classic and HD interfaces still use the same JavaScript API. The browser loads the compiled engine directly. Existing saves keep their original field names and array order.

| TypeScript module | Responsibilities |
| --- | --- |
| [Calendar](../../../src/engine/competitions/calendar.ts) | Generate home and away fixtures, reuse league date offsets, schedule cup ties and list provisional dates. League and cup draws share the same shuffle and preserve the random draw order. |
| [Manager](../../../src/engine/career/manager.ts) | Restore older contracts, evaluate renewals and approaches, and exclude clubs already reserved by another local manager. |
| [History](../../../src/engine/career/history.ts) | Convert match ratings to player totals, archive completed seasons and calculate career averages from appearances. |

The [JavaScript entry point](../../../src/engine.js) still coordinates season rollover, job changes, promotion, relegation and cup progression. It also handles transfers, finance and stadium construction. The menu and game interface remain in JavaScript.

## Repeat the checks

Run `npm run check` to verify strict types and the generated bundle. With the English game assets installed, run `npm test` for the [match comparison](../tools/test_engine_parity.cjs) and [career comparison](../tools/test_career_parity.cjs).

The career test checks home and away pairings across five divisions. It then plays one club through a full season, saving and reloading after each advance. It compares 200 manager reviews, the next season's opening save and player histories against a digest recorded with Build 263. The digest covers browser behaviour. The manager thresholds and offer weights remain estimates.
