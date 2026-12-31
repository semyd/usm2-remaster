# Build 260 · Assistant Manager and chairman speech

## Team Selection

In the English DOS game, **Asst Manager** hides the player table and opens a four-button window in the changing room. The original 640 × 480 window starts at (199,159) and measures 242 × 158 pixels. The browser now uses the same position, actions and return path.

- **Suggest Team Change** displays one recommendation. In the Altrincham DOS session, the assistant named Kelly. Clicking the message returned to the unchanged team. The browser compares available reserves against starters using role ratings and excludes injured and suspended players.
- **Suggest Team Formation** displayed a no-game message on 3 August and a 4-4-2 proposal against Morecambe on 17 August. Accept returned to Team Selection. The browser uses its next match day, which can include a friendly or cup tie. A starting eleven more than four rating points stronger gets 4-3-3, one more than four points weaker gets 5-3-2, and other teams get 4-4-2. Cancel leaves the formation unchanged.
- **Suggest Training** showed a no-coach message in the DOS session. With coaches available, the browser offers its existing weekly plan and returns to Team Selection after Yes or No.
- **Exit** returns to the squad.

The recommendation formulas are browser estimates. The separate tactics board still offers Auto Pick.

## Shirt sponsor

Click the shirt or its caption after six league rounds without a sponsor. The browser uses D70 at a chairman opinion of 65 or above, D71 from 45 to below 65 and D72 below 45. These are remaster thresholds. Older saves use the current league round as an initial estimate when no contract exists. Signing a deal resets the counter.

The short opening status has no matching recording. Later warnings display the original speech text even with Speech off. Advancing to the offer, leaving the room or pressing Escape stops the warning.

## Verification

Run the [rules test](../tools/test_sponsor.cjs) with Node. The Synology Chrome tests cover [assistant navigation](../tools/test_assistant_ui.sh) and [chairman playback](../tools/test_sponsor_ui.sh). Use HD=1 for the HD version.
