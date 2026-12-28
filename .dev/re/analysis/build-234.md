# Build 234 · Tactics board and movement

In **Tactics Editor**, select the situation at the bottom, then Move or Set Piece. Select a player and assign an instruction. Advance with the arrow next to Current Step and move the player on the pitch. Save the career to retain instructions. Matches use the boards for the selected formation.

- Restarts use attack or defence zones for kick-off, corners on either side, goal kicks and penalties. Set Piece steps take precedence over Move. The plan changes on loss of possession. Away coordinates rotate.
- Open play uses Move from the kick-off zone, then Attack Posn or Defend Posn. A step lasts 1.15 seconds at normal speed. Players run at their usual speed and may need several steps to reach a distant target. Receivers move towards the ball first.
- Wait holds position. Dribble keeps possession and Move sets a target. Pass and Shoot require possession. Passes have no fixed recipient. The display favours a teammate running into space or preparing to shoot.
- Instant and Live use forward movement and passing or shooting instructions to weight scorers and assists. Instant retains its score table. Live adjusts chance frequency by up to 10% according to line depth.

At this stage events were calculated in advance. Isolated shot animations did not change results or statistics. Separate restart patterns affected the display without an independent scoring formula. Timing and weights are estimates. See [build 237](build-237.md) for subsequent live simulation changes.

See [board rules](../tools/test_board_rules.cjs) and [browser checks](../tools/test_board.cjs).
