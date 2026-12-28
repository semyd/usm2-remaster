# Build 241 · Extra time and penalties

When a decisive cup tie is level after 90 minutes, live play continues for two 15-minute periods. Second legs include the first-leg score. The engine carries over line-ups, substitutions, fitness and statistics. Group matches, first legs and ties eligible for a replay stop at 90 minutes.

If the tie remains level after 120 minutes, the scoreboard reveals each kick. **Show Result** skips to the outcome. The simulation assumes a 75% conversion rate per attempt and uses sudden death if needed. The kicks have no dedicated pitch animation.

The [rules test](../tools/test_extratime_rules.cjs) produced 49 extra-time decisions and 15 shootouts in 64 simulated second legs. The [browser test](../tools/test_extratime.cjs) checked a replay that ended 0–0 after extra time and 4–3 after ten penalties, including the saved result.
