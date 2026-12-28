# Build 248 · HD match presentation

Choose **HD Remaster** in the top bar to see the new pitch and players. The button also works mid-match. The match controller still supplies team positions, ball coordinates and height, player facing, animation timing, commentary and the score.

- The renderer draws a textured field, goals, crowd and shadows. It keeps one cached pitch for the current weather and uses a separate seed for grass and spectators.
- The players use articulated limbs and the team colours from the score strip. When both shirts match, the away side uses a contrasting colour in the HD view.
- The pre-match card shows both shirts, the competition, the stadium and the fixture date. The live position map follows the players and ball when the instruction and event panels are closed.
- The HD view retains the existing event cutscenes, replay screens and results. The engine, save format and Original sprite sheets are unchanged.

Run `sh .dev/re/tools/test_match_hd.sh` on the NAS to check a live match, graphics switching while paused, shirt numbers and four pitch backgrounds. The weather check changes the background reference in the test browser. Run `sh .dev/re/tools/test_modes.sh` to compare saved careers after Instant matches.
