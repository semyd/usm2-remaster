# Build 259 · Player history

Open **Transfer List → View** or **Player File → Players**. The first line shows the current season. Up to three previous seasons with appearances follow. The career line includes all recorded seasons, even after older rows scroll out of the three-season list.

Appearances include substitutions, shown in parentheses. Performance averages the recorded ratings by appearance. The browser awards MOM to the highest-rated player, using the first player in match order for a tie. This is a browser rule. The DOS tie-break is unknown.

The engine records rated league games across the five divisions, cup games and promotion play-offs. Friendly games are excluded. Recording happens when results are committed, so viewing a preview or revisiting a report adds nothing. The history is separate from discipline, condition and contract payments. Transfers carry the record forward and a loan keeps the same player identity.

Older saves seed the current row from available counters. Missing counts start at zero. Historical seasons already cleared by an earlier release, discarded match ratings and pre-career statistics cannot be recreated from these saves.

The [engine test](../tools/test_history.cjs) checks a live substitution, awards, other divisions, a sale, an older save, rollover and reload. The [browser test](../tools/test_history_ui.sh) compares David Seaman in the cabinet and Andrei Kanchelskis on the transfer list with the saved totals. Run with HD=1 for the HD version.
