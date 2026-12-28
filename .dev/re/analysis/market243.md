# Incoming transfers and manager contracts in English DOS v1.07

Research after web build 243. These findings describe the original executable. See [the build 243 rules](bediening243.md) for what the browser currently does.

## How to read the evidence

Addresses below refer to the full English ELF image made from the supplied game. The older function archive uses different addresses. For example, the older AI offer handler at `0x2bd0c` corresponds to `0x2c4c0` in the full image. I checked the relevant instructions in the full image and compared fields with local DOSBox save captures. This is static analysis and saved-state verification. A complete interactive DOS negotiation remains to be captured.

Run `python3 -B .dev/re/tools/check_market.py` from the local research workspace. This uses the existing save reader, which verifies the ELF hash. It requires the private analysis image and the DOSBox captures under `.dev/re/build/ronde210` through `ronde212`. The public repository excludes these inputs.

## What happens when a club bids

The AI handler draws **View Player**, **Accept Offer**, **Reject Offer** and **Reject Transfer**. The two rejection paths differ. The action table at `0x2c4b0` dispatches to acceptance, a possible improved offer, ending the negotiation, or viewing the player. The retry path loops back to the same dialogue. It does not need another league match to pass.

| Rule | Evidence in the full build | Difference from web build 243 |
| --- | --- | --- |
| Minimum squad | Signed count at club offset `+0xae` must exceed 16 before a sale. Three checks at `0x2ca3e`, `0x6984b`, `0x6fd34`. | Supports the current minimum. How loans affect that count needs a separate capture. |
| Buyer selection | Around `0x2b8a0`, a random club must clear a 4-in-10 gate. Its squad must be below 26 and the sum of fields `+0xae` and `+0xf0` below 28. A further size-based gate applies. | The web game rolls a fixed 12% per listed player. These two probabilities measure different events. |
| Opening bid | The valuation routine at `0x2d400` supplies output slot 3. The bid uses two random draws and a listing-age discount around `0x2c56a`. | The web range of roughly 80–130% is too wide for this AI path. |
| Revised offers | At `0x2cb32` the buyer increases the previous amount and tests whether to continue. | The web game lets the seller name one price and makes the reply final. |
| Accepted fee | At `0x2ca52` the game calls `0x2d390` with precision 3. That helper truncates to three significant digits. | Preserve the internal bid separately from its displayed and settled value. |
| New contract | At `0x2cae0` the receiving club assigns 52, 104 or 156 weeks. | Web sales always assign three years. |

### Opening price

For a listed player let V be output slot 3 and A the listing counter. For positive values, the observed integer operations are equivalent to the following calculation. Each draw uses the remainder routine at `0x9d920`.

```text
base = floor(V / 100) × (90 + draw from 0 to 7)
     + floor(V / 1000) × (draw from 0 to 2)
bid  = floor(base / 100) × (100 − floor(A / 10))
```

For a £1,000,000 valuation, a fresh listing yields £900,000 to £972,000 before any further negotiation. At 20 ticks the endpoints fall to £882,000 and £952,560 before display truncation. For a single example, £952,560 becomes £952,000 at three significant digits.

The listing counter starts at zero and saturates at 200. Its price effect changes in steps of ten ticks. This measures time on the transfer list. No evidence here establishes a three-round lifetime for a particular bid.

### What Reject Offer does

1. Increase the attempt counter from zero. Calculate the revised amount as the previous internal bid divided by 100, truncated, then multiplied by a random integer from 102 through 111.
2. If the result exceeds the valuation, only a zero on a draw from 0 through 3 lets the negotiation continue.
3. Attempt five ends this path. Attempts one through four compare a draw from 0 through 99 with 90, 70, 50 and 20 respectively. The comparison is inclusive. Those gates alone therefore pass 91%, 71%, 51% and 21% of equally likely draws. Other conditions can still end the bid.
4. The revised amount must fit a buyer limit indexed by the club field at `+0x50`. The 21 saved limits at `0x1c3590` ranged from £46,664 to £10,000,000 in capture 15. These are sample values, not universal constants.

The threshold table at `0xdc530` begins with 100. The first retry uses index 1. At most four improved bids can follow the opening bid in this path. **Reject Transfer** skips the retry calculation.

### Out-of-contract exception

The exit path checks the contract word at player offset `+0x28`. A zero value can enter a tribunal branch. At `0x2cbd6` the threshold is 50, rising to 80 when the form byte at `+0x3e` is below 40. A draw below the threshold enters a fee calculation using 60–79 times the truncated valuation divided by 100. A departure can therefore occur without ordinary acceptance in this specific case. Verify the complete outcome with a controlled DOS save before enabling forced departures in the browser.

## Cross-checks against saved games

- Across 14 captures, the squad field matched the player records for all 114 clubs, giving 1,596 matches. A capture with 15 players also shows why the sale restriction should not be treated as an unconditional guarantee of squad size.
- Between captures 12 and 13, all 49 retained listings advanced by one tick when matched by player ID. The list itself changed from 74 to 76 entries. Matching by row would have mixed up players.
- The board check and retry constants are checked directly in the executable by [check_market.py](../tools/check_market.py). The price formula and career path above and below were traced manually.

## Manager career

The full career routine at `0x813b0` distinguishes a club approach while under contract from contract expiry. The older caller at `0x37e48` invokes this flow for each manager during the season transition. The full image references the approach message at `0x81844`, expiry at `0x818b7`, interested clubs at `0x818fe` and the club picker at `0x81c13`.

The opening calculation takes the signed club field at `+0x54`, subtracts 50 and adds the truncated mean of four manager bytes at `+0xba47` through `+0xba4a`. When the contract field at `+0x15` exceeds one, the score must reach 150 and a draw from 0 through 49 must reach 20 to proceed. This is an eligibility check, not a guaranteed job offer. The candidate search and current-club renewal decision follow it.

The original Arsenal screens show a five-year contract and £75,000 yearly pay. The manager record in the local captures holds 5 at `+0x15` and 75000 at `+0x17`. The career flow includes a no-club retirement outcome. It does not establish a mid-season dismissal threshold. Keep dismissal, contract expiry and voluntary club changes separate.

## Next DOS checks

1. Capture Reject Offer and Reject Transfer from the same saved negotiation, including the displayed and settled amounts.
2. Repeat the squad check with 16 permanent players and one loan. Identify the buyer field at `+0xf0`.
3. Capture a zero-week contract with the form byte on both sides of 40. Check the tribunal fee and player destination.
4. Compare a manager renewal, an outside approach and an expiry without interested clubs. Trace dismissal separately.
