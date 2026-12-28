# Build 239 · Possession and interceptions

Open **… → Reports** during a live match. The columns show team totals and ratings for your players. Saved careers retain the latest team totals and omit individual passing movements.

DOS counts possession by frame. The web simulation makes four decisions per minute, or 360 in regular time. A successful pass transfers possession to the receiver. An interception gives it to the opponent. Restarts set the next owner. Possession is the percentage of steps held by each team, rounded to whole points.

Passing considers distance, formation, style, ball control and opponents in the lane. Possession affects chances each minute. Goalkeeper ability affects goals and saves from open play. Instant and shootouts use separate calculations.

Fast playback can combine passes into one visible movement. Animated positions can differ from simulated lines. The four-step model and weights are approximations. This build treated every failed pass as an interception. [Build 240](build-240.md) separates passes out of play.

## Historical tests

- A substitution after 40 minutes preserved the first 40 minutes in 256 matches covering 92,160 decisions. Each failed pass produced one opposing interception.
- Across 48 matched pairs, keeper ratings of 10 and 95 yielded 192 and 107 goals conceded respectively. This tests sensitivity at extreme values.
- Changing style and using Demand More at half-time preserved all 128 first halves. Events changed in 64 cases and scores in 44.
- [Browser checks](../tools/test_possession.cjs) cover the 640 × 480 report, a tactical change, a substitution and saved totals. See also [the rule tests](../tools/test_possession_rules.cjs).
