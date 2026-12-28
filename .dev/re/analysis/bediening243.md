# Incoming transfer offers · Build 243

## Selling a player

1. Open **Transfers → Sell**, choose a player and select **List Player**.
2. Play league rounds. Clubs can bid, but a listing does not guarantee an offer.
3. Open **Fax Machine** or select the player under **Sell** and choose **Offers**. Use **Previous** and **Next** to browse the inbox. A competing bid appears on the same player's fax.
4. Choose **View Player** to check the player's record. Exit returns to the bid. Use the minus and plus buttons to set an asking price and choose **Counteroffer** to send it.
5. The buyer either meets the asking price or replies with a final bid. **Accept Offer** completes the sale immediately. **Reject Offer** removes just that bid. Exiting leaves the offer available until its deadline.

The inbox retains active bids after viewing. Saving the career retains submitted counteroffers. An unsent price adjustment is only a draft. Removing a player from the list or renewing his contract cancels all his bids.

## Evidence and simulation choices

The supplied DOS executable includes the labels View Player, Accept Offer and Reject Offer and a warning that the board can prevent a sale when the squad is too small. The local string index places these messages around offsets `0xd0854`–`0xd0890` and `0xd4d6f`–`0xd4d99`. The fax layout and negotiation model are web adaptations. The following values have not been verified against DOS.

- Each listed permanent player has a 12% chance per league round of attracting interest. A second club can bid immediately or in a later round. The maximum is two active buyers from the same division per player.
- Opening bids range from roughly 80% to 130% of the valuation. Each buyer has a fixed limit about 5% to 25% above its initial fee. You can make one counteroffer per bid.
- Offers expire after three league rounds or at the end of the league season, whichever comes first. A counteroffer does not extend the deadline. Cup ties and friendlies do not consume rounds.
- A sale must leave at least 16 permanent players. Loan players cannot be sold. Clubs with 30 players cannot buy another player.

On acceptance the player moves to the buyer on a three-year deal. The seller's cash balance, transfer budget and transfer fee ledger each reflect the agreed fee once. The wage bill is recalculated, the player is removed from training and assigned roles, and the engine attempts to fill any vacancy in the starting eleven. All rival bids for the player close.

## Checks

Run `node .dev/re/tools/test_sales.cjs .` with local assets to check bids, deadlines, duplicate clicks, finances and next-season squads. The Synology browser test `sh .dev/re/tools/test_sales_ui.sh` exercises both entry points, player details, competing bids, cancellation, counteroffers, saving, reloading and acceptance in an isolated career.
