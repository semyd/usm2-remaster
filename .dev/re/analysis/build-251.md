# Build 251 · HD match animations

Choose **HD Remaster** and play a live match. The shooter follows through, the keeper dives towards the shot and the scorer jumps while teammates raise their arms. Defenders extend a leg to cut out intercepted passes.

The renderer reads flight time and the existing goal pause from the match scene. It keeps the last contact for the recovery movement. Pausing stops the animations and kick-off clears the previous contact. The HD renderer adjusts the visible ball to meet a glove, boot or goal net. The simulation and the position map retain the original coordinates.

A sliding interception illustrates an existing change of possession. It does not award a foul or change tackle success. The separate shootout and replay screens retain their previous presentation.

## Animation checks

The following frames use controlled events in the browser test. Each row runs from left to right and shows a high save, a low save, an interception or a celebration.

![Five frames of each HD action](../../../docs/screenshots/hd-actions.png)

Run the following checks on the NAS.

- `sh .dev/re/tools/test_hd_actions.sh` renders these frames, checks normal passes and wide shots, and checks that drawing leaves scene data intact.
- `sh .dev/re/tools/test_match_hd.sh` plays a match and checks pause, mode switching, numbers and weather.
- `sh .dev/re/tools/test_modes.sh` compares saved careers after Instant matches.
