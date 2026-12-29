# Build 250 · Match reporting and goalkeeper ratings

Match Details, Match Info and the artwork now use one pitch description. The five settings are Good, Wet, Muddy, Icy and Firm. Good and Firm share the dry pitch. Match Info reads the host ground, including improvements at your own stadium. Away clubs use the same stadium templates as friendly matches.

## Live matches

Historical reports count only passes, interceptions, throw-ins, saves and possession frames up to the requested minute. A report at 90 minutes excludes extra time. An emergency replacement who makes a save now counts towards team saves.

## Instant matches

Instant retains the separate scoring calculation described in [build 237](build-237.md). Save highlights now credit the defending goalkeeper and are limited to shots on target minus goals. This also prevents unearned goalkeeper rating bonuses.

The penalty description is an estimate. Instant generates totals before the commentary. If the existing penalty roll succeeds, the report can describe an existing unassisted goal or save as a penalty. A selected penalty taker must match the attempt and players who have already left through injury or dismissal are excluded. If there is no eligible attempt, the report omits the announcement. This preserves the random sequence and adds no goal or shot. Live penalties continue to use the [live set-piece rules](build-238.md).

## Verification

Run `node .dev/re/tools/test_match_reports.cjs .` for seeded Instant and Live checks, including reports at half-time and the end of regulation in extra-time matches. On the NAS, `sh .dev/re/tools/test_match_info.sh` opens Match Details, starts the match and checks Match Info for each pitch setting.

A comparison of 704 opening-round fixtures against build 249 found identical scores and team statistics. Ratings differed in 47 fixtures after removing unsupported save bonuses. This comparison checks regression against the browser build. Exact DOS penalty frequencies and player rating weights remain unverified.
