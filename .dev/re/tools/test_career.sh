#!/bin/sh
# Use isolated careers to preserve the player's save.
set -eu
cd /volume1/docker/usm2
case "${1:-live}" in
  live) build=. ;;
  stage) build=.dev/re/build/ronde255 ;;
  *) echo "Usage: sh .dev/re/tools/test_career.sh [live|stage]" >&2; exit 2 ;;
esac
node --check "$build/engine.js"
node --check "$build/app.js"
node .dev/re/tools/test_development.cjs "$build"
node .dev/re/tools/test_market.cjs "$build"
node .dev/re/tools/test_manager.cjs "$build"
node .dev/re/tools/test_rooms.cjs "$build"
node .dev/re/tools/test_building_rules.cjs "$build"
node .dev/re/tools/test_scouts.cjs "$build"
node .dev/re/tools/test_transfers.cjs "$build"
node .dev/re/tools/test_sales.cjs "$build"
node .dev/re/tools/test_cup_rules.cjs "$build"
node .dev/re/tools/test_extratime_rules.cjs "$build"
node .dev/re/tools/test_friendly_rules.cjs "$build"
node .dev/re/tools/test_board_rules.cjs "$build"
node .dev/re/tools/test_talk_rules.cjs "$build"
node .dev/re/tools/test_phone_rules.cjs "$build"
node .dev/re/tools/test_live_rules.cjs "$build"
node .dev/re/tools/test_possession_rules.cjs "$build"
node .dev/re/tools/test_throwins.cjs "$build"
node .dev/re/tools/test_setpieces.cjs "$build"
for club in 0 2; do
  node .dev/re/tools/test_career.cjs 20 "$club" "$build"
done
sh .dev/re/tools/test_rooms_ui.sh "${1:-live}"
sh .dev/re/tools/test_transfers_ui.sh "${1:-live}"
sh .dev/re/tools/test_sales_ui.sh "${1:-live}"
sh .dev/re/tools/test_cups_ui.sh "${1:-live}"
sh .dev/re/tools/test_prematch_ui.sh "${1:-live}"
sh .dev/re/tools/test_routes229.sh "${1:-live}"
sh .dev/re/tools/test_serra.sh "${1:-live}"
sh .dev/re/tools/test_slots_ui.sh "${1:-live}"
sh .dev/re/tools/test_market_ui.sh "${1:-live}"
sh .dev/re/tools/test_manager_ui.sh "${1:-live}"
sh .dev/re/tools/test_career_ui.sh "${1:-live}"
sh .dev/re/tools/test_friendlies.sh "${1:-live}"
sh .dev/re/tools/test_board.sh "${1:-live}"
sh .dev/re/tools/test_talk.sh "${1:-live}"
sh .dev/re/tools/test_phone.sh "${1:-live}"
sh .dev/re/tools/test_live.sh "${1:-live}"
sh .dev/re/tools/test_possession.sh "${1:-live}"
sh .dev/re/tools/test_extratime.sh "${1:-live}"
sh .dev/re/tools/test_startup.sh "${1:-live}"
