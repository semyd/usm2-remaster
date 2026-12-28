# Negotiating a sale · Build 244

Open **Transfers → Sell**, choose a player and select **List Player**. When another club bids, select **Offers** in the Sell screen or open **Fax Machine**. Use **Previous** and **Next** to compare bids. Exiting the fax leaves the offer pending.

| Button | Result |
| --- | --- |
| View Player | Check the player's record, then return to the same bid. |
| Accept Offer | Sell immediately for the displayed amount. The sale closes all competing bids. |
| Reject Offer | Turn down this price. The buyer may immediately offer more or walk away. Rejecting a final bid ends negotiations. |
| Reject Transfer | End this negotiation immediately. Other clubs' bids remain open and the player stays listed. |

**Reject Offer replaces the manual Counteroffer control from build 243.** Buyers can increase their offer up to four times. Each retry uses the previous unrounded bid. The displayed price and actual payment are truncated to three significant digits. The random state is stored per offer so that reloading or reading a different fax does not change the next reply.

## Rules and limits

- Opening bids use the DOS valuation formula and the time spent on the transfer list. Each ten listing ticks reduces the initial amount by one percentage point of the calculated base, capped at 20 points. Removing and relisting a player resets the count.
- A retry raises the internal amount by 2–11% after truncating the old amount to hundreds. Offers above valuation face an extra check. The chance of a new bid falls with each retry. A club cannot improve its bid past its spending limit.
- The spending limits use the 21 values from the v1.07 research save, indexed by club rating. The annual adjustment truncates the previous limit to hundreds before adding 8%. The opening candidate filter uses 115% of that truncated limit.
- On acceptance, the buyer gives the player a one-, two- or three-year contract. The existing season-end expiry rules apply.
- Offers saved in build 243 retain their exact prices, including agreed counteroffers. A legacy final offer stays final. Existing listings without an age counter start at zero.

The [DOS research notes](market243.md) describe the original code and evidence. The web version uses one listing tick per league round. The fax inbox, three-round deadline, 12% interest roll and two-buyer limit remain web rules. Full AI recruitment and out-of-contract tribunals are still open. No rejection triggers a forced sale in this build.

## Verification

Run `node .dev/re/tools/test_sales.cjs .` with local assets for pricing, retry boundaries, withdrawals, saved offers, contracts, finances and squad changes. On the Synology test host, `sh .dev/re/tools/test_sales_ui.sh` exercises both entry points, the two rejection paths, saving, reloading and accepting a revised offer.
