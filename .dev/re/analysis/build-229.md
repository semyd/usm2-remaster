# Build 229 · Changing room, staff and SERRATEXT

The comparison uses Arsenal in DOSBox and includes Altrincham in the web tests. The clipboard reference is frame 0184 from build 228.

| Start | Interaction and expected result |
| --- | --- |
| Ground | Click the grass outside construction mode to enter the changing room. |
| Team Selection | Right-click a player, move the pointer and left-click a replacement. Escape or another right-click cancels. |
| Scouts | Clicking the same scout twice keeps the row selected and dims the others. New Search opens criteria. |
| Changing room | Open the lower-left clipboard. Existing Staff appears above Available Staff. Exit returns to the room. |
| Existing Staff | Select a staff member. Wages adjusts the offer. Contract lets you accept or decline terms. |
| Transfer List | Choose View → Approach Player → View. Escape twice returns through the offer to the first player card. |
| Phone | Place Bet shows the three outcomes and stake on match day. On a free day it shows “You have no game today”. |
| SERRATEXT | Check P300, each section, divisions and Football Extra, including four shortcuts, page numbers, rounds and clickable rows. |

## Limits at this point

- Staff records lack a full contract history. Dashes mark missing data. Wage demands and durations are estimates. The game stores agreements and asks for hiring confirmation. Separate staff expense entries were still missing.
- The initial betting slip used three observed odds and increments of £10,000. [Build 236](build-236.md) covers settlement.
- Teletext uses the web cup display and estimates awards from points per period. P316 and national squads only had empty states. P440 pages through recorded transfers. Earlier goals have no retrospective competition split.
- Missing nationalities and contract details remain blank. The home squad retains additional controls.

See [route checks](../tools/test_routes229.cjs) and [teletext checks](../tools/test_serra.cjs).
