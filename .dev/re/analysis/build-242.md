# Build 242 · Ground construction

Open **Ground Improvements**, choose a building and click a free plot. Press Escape to stop placement. Click the construction site to see time remaining. After completion a shop opens its price list.

The DOS reference shows a temporary site. The web game uses atlas tiles 129–138. The layout and durations are approximations. Like stand work, construction advances by one week per league round. Friendlies and cup matches do not advance it.

| Facility | League rounds |
| --- | ---: |
| Road | 0 |
| Programmes, Stalls, Burger Bars | 1 |
| Cafes, Carpark | 2 |
| Small Shops, Bars | 3 |
| Large Shops, Restaurants | 4 |

Payment occurs on placement. The site reserves its plot and counts towards the building limit. Demolition cancels construction without a refund. The newspaper announces completion. Revenue begins at the next home league match. Existing buildings in older careers stay open.

Run `node .dev/re/tools/test_building_rules.cjs .` to check all ten types, mid-build saves, income, overlapping plots, simultaneous projects and demolition. The [browser test](../tools/test_rooms_ui.cjs) places a shop, checks remaining time, advances construction three times, reloads and changes a price.
