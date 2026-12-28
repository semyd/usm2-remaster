# Build 231 · Scouting and interface coverage

The comparison combined 24 existing DOS toolbar references with nine captures from one DOSBox session. Chrome exercised the entire toolbar and recorded 179 of 287 available action names. Multiple screens or arguments can reuse an action. [Build 232](build-232.md) followed up on the remaining 108 names, including bank, tactics and calendar routes.

- Clicking the pitch opens the changing room directly by design. DOS opens Team Selection first and reaches the changing room on Exit. Transparent parts of stand sprites allow clicks through to the grass.
- Click a skill in Team Selection to display comparison bars. Right-click remains available for swapping players.
- Both goalkeeper searches found Peter Schmeichel. The web game retains up to 12 match observations, including other divisions and cups. The limit, scout accuracy and button availability are estimates. DOS verification stopped at the start of observation.
- Transfer List reuses a valuation within each refresh. Across eleven scroll steps, median time fell from 65.5 to 16.1 ms on the test server. The first and last groups of 23 players were unchanged. Timings depend on load.

See [scout tests](../tools/test_scouts.cjs) and [scroll measurements](../tools/test_speed.cjs).
