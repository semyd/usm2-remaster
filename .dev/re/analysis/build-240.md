# Build 240 · Throw-ins

Open **Tactics Editor → Set Piece → Set Pieces → Throw-In**. Choose Short or Long and select Save Routines. The career retains the choice. Older careers default to Short. Reports shows the throw-in count for each side.

A misplaced pass can cross either touchline. The opponent gets the throw. The engine selects an available nearby outfield player and a different receiver. Throwing ability affects long-throw range. The receiver starts the next pass unless another event changes possession. The throw itself is excluded from pass totals.

Each team’s attempts equal completions plus passes out plus opposing interceptions. Each pass out produces one opposing throw. Events record the touchline, location, taker and receiver.

The chance of going out, distance and player selection are estimates. Animation places players at the restart. Only misplaced passes over the touchline are modelled here. Instant uses its own result simulation.

## Checks

Across 128 simulations there were 1,651 short and 651 long throws, split across the near and far touchlines 1,156 to 1,146. The test checks the team, location and visible receiver. Chrome selects Long, saves, reloads and finishes the match with a substitution.

Run `node .dev/re/tools/test_throwins.cjs .`, `node .dev/re/tools/test_possession_rules.cjs .` and `sh .dev/re/tools/test_possession.sh`.
