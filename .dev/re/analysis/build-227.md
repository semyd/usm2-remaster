# Build 227 · Office, ground and team controls

The DOSBox reference uses Arsenal in the English release. Chrome uses Aston Villa. Compare the controls and layout separately from club names, capacities and prices.

| Area | Observations and checks |
| --- | --- |
| Fax | Reading the last message disables the toolbar button after reload. The office machine still opens. |
| Stadium | Placement stays active after a click. A second click on the same spot cannot create a duplicate. Select a stand to open Ground Improvements. |
| Shops | The DOS bar shows goods, prices and sales charts. The browser test changes a price for one outlet, then opens the list of outlets. |
| Fixtures | The DOS page shows 22 dates or results. Cups is an addition. Home fixture distribution changes only for newly generated seasons. |
| Chairman | Check no sponsor, no offer, a live offer and a signed contract separately. |
| Advertising | Franks Motors occupies three boards for seven weeks at £750 per board per week. There are 24 slots. Legacy contracts already paid in advance do not pay twice. |
| Tactics | Click, drag, undo, save and reload board positions. |
| Training | Compare the assistant with and without a coach. The proposed week applies only after Yes. |
| Selection | Carry the name to a second player and click to swap. Escape or another right-click cancels. |

## Assumptions in this build

Without an active sponsor, the web game offers a deal every six league rounds. The offer lasts three rounds. The deal lasts 26 rounds and pays five times an advertiser’s board rate. The advertising assistant tries to sign one suitable deal per round.

Some goods and prices come from DOS. Demand, sales volumes, product ranges and training gains are estimates. Sales charts cover up to 40 home league games. The new-season council fax uses a sample amount and the web calendar.

This build applied kick-off positions and saved steps. [Build 234](build-234.md) added movement sequences. Buildings originally opened immediately. [Build 242](build-242.md) added construction sites. Older misplaced buildings remain in their saved positions.

Run `node .dev/re/tools/test_rooms.cjs .` and `sh .dev/re/tools/test_rooms_ui.sh`. The latter uses isolated browser storage.
