# CPU transfers and tribunals · Build 254

[Feature checklist](build-252.md) · [DOS research](market243.md) · [Manager careers](build-253.md)

## Following a transfer

Open **SERRATEXT → 400 → 440** after a league round. Select a deal to inspect the player. The list shows the latest league round. The filing cabinet's **Club → Transfer History** view also shows recent CPU business for other clubs. Scouting searches, loan lists and transfer approaches include players who have changed clubs.

![A CPU deal on page 440](../../../docs/screenshots/market-440.png)

## Rejecting an offer

An expired contract carries a risk. If you want to keep the player, renew before rejecting the transfer. The fax displays a warning at zero weeks. A successful renewal cancels the existing bids.

| Action | Outcome |
| --- | --- |
| Accept Offer | Sell at the agreed price. |
| Reject Offer | The buyer may improve the price or withdraw. |
| Reject Transfer with time remaining | Close this bid. Other bidders remain. |
| Reject Transfer at zero weeks | A tribunal can award compensation and complete the sale. Otherwise only this bid closes. |

![A controlled browser test with an expired contract](../../../docs/screenshots/tribunal-fax.png)

## Recovered rules

The English DOS analysis image maps **Reject Transfer** to the branch at `0x2cba5`. The contract check is at `0x2cbcb`. At zero weeks the threshold is 80 for form below 40 and 50 otherwise. The draw must be strictly below that threshold. The award divides the original valuation by 100, truncates, then multiplies by a random integer from 60 through 79. The call at `0x2cc31` truncates to three significant digits. After the message, `0x2cd7b` jumps to `0x2ca6f` in the sale path.

For example, a £123,499 valuation and multiplier 79 produce £97,486 before truncation and a £97,400 settlement. The browser uses the same [sale routine](../../../engine.js#L3889) for ordinary and tribunal transfers. It pays the club once, clears competing bids, updates the team selection and gives the buyer a one- to three-year contract. An offer's saved random state keeps the outcome stable on reload.

## Browser assumptions

- Computer clubs make up to three recruitment attempts per managed league round. Each attempt uses a four-in-ten gate. Clubs with 26 or more players cannot buy through this path. The browser protects a minimum of 16 at the seller and excludes the human club, injured players, loans and repeat CPU moves in one season.
- Positional need, candidate sampling, deal frequency, automatic listing at zero weeks and CPU acceptance are estimates. The full DOS buyer search and the effects of pending loans still need controlled comparisons.
- Unmanaged clubs track net transfer cash against their opening or stored budget. On appointment, the new manager receives that adjustment once. This does not simulate full weekly accounts for every club. The CPU log retains up to 100 moves in the current season.
- The tribunal branch was traced in the executable. The screenshots are browser tests. A paired DOS save before and after a tribunal is still needed to verify the complete sequence.

## Tests

Run `node .dev/re/tools/test_market.cjs .` with the local assets. [Market tests](../tools/test_market.cjs) check form 39 and 40, draw boundaries, rounding, saved decisions, expiry, seller and buyer balances, ownership and squad sizes. [Browser checks](../tools/test_market_ui.cjs) open page 440, inspect a player, then use an expired-contract fixture to settle a tribunal and inspect the save in both graphics modes.

The [fixed-club endurance test](../tools/test_career.cjs) now checks an actual refusal before installing a successor in the test fixture. Club 0 was promoted, relegated and declined renewal after season 12. Club 2 completed 20 seasons with the same manager. Both clubs completed 20 seasons of league and cup simulation. The live game still requires a valid job offer to continue. The separate browser promotion test uses seed 6 with the game’s formation and commentary assets loaded.
