# Manager careers · Build 253

[Feature checklist](build-252.md) · [DOS research](market243.md) · [Engine](../../../engine.js#L3341)

## Playing a career

Open the filing cabinet and select **Manager** to see your joining date, remaining contract years and yearly salary. **Resign** asks for confirmation. A resignation ends the contract immediately, even if no club is interested.

Select **Start New Season** after the season review. An approach during an active contract lets you stay or accept the other job. At expiry you can renew if the board offers terms, accept a different offer or retire. With no offer you have to retire. Retirement returns you to the start screen and leaves the previous manual save intact.

Changing clubs keeps your name, the league calendar, squads, competitions and completed seasons. The previous club retains its ground, finances, staff and tactics. A new employer uses its own defaults or its last stored club record. Inactive club accounts and building projects do not advance in the background. Outstanding loans end on a move. Mid-season offers are limited to the current division. Summer moves can cross divisions.

### Original
![Contract renewal and outside offers in Original mode](../../../docs/screenshots/contracts-original.png)

### HD Remaster
![The same decision in HD Remaster mode](../../../docs/screenshots/contracts-hd.png)

## Evidence and estimates

- The English DOS Arsenal record shows five years and £75,000 per year. Other opening terms use club rating. Salary is displayed and saved. There is no separate manager payroll deduction.
- With more than one year remaining, DOS routine `0x813b0` requires a score of at least 150 and a draw of at least 20 out of 0–49. The browser uses that gate with approximate inputs from club rating and confidence. Offers are deterministic across reloads.
- Renewal requires at least 40% job security. A league loss leaving security at 20% or less triggers dismissal. Those thresholds, the shortlist and willingness to hire are browser estimates. The original dismissal sequence remains unverified.
- Older saves retain the existing manager name and salary when available. They use the initial club terms less completed seasons, with at least one season remaining. The initial appointment date defaults to 3 August 1996. Summer appointments use the new season's first fixture date.

## Verification

Run `node .dev/re/tools/test_manager.cjs .` with local assets. [Manager tests](../tools/test_manager.cjs) cover legacy saves, forced retirement, dismissal on a loss, repeatable offers, renewal, resignation, job changes and a full season after moving divisions.

The [browser test](../tools/test_manager_ui.cjs) runs both graphics modes with isolated storage. It checks resignation and cancellation, accepting another job, save and reload, renewal, a dismissal fixture and retirement. The [promotion test](../tools/test_career_ui.cjs) uses seed 25 for Altrincham, renews on promotion and checks the archive and first match after reloading. The former eight-season search did not produce a promotion with the current simulation.
