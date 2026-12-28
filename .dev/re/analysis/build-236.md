# Build 236 · Office phone and betting

Choose **Manager’s Office → Phone → Place Bet**. Outcomes use your team’s perspective. Only one stake is allowed per league or cup fixture. The game refuses bets on friendlies and free rounds. Legacy slips without payment status cannot pay out.

The original image contains thirteen fractional odds rows at virtual address `0xf1d8c`. The web game estimates team strength using division, league position and the last six league results. The stake limit starts at £300,000 and scales with the season. Payment locks the odds. A winner receives the stake plus profit rounded down using the fraction at `0x1f254`. The web cup rule uses the score after extra time and excludes shootouts.

Cash and Miscellaneous record the stake immediately. League settlements enter the weekly accounts and cup settlements enter pending transactions. Results appear in match and club news.

## Rigging

The career stores the start option and defaults to off for older saves. Only accepted offers cost money.

- **Rig Match** applies to the selected fixture. Instant lowers the opposing score category by one. If already zero, it increases your category up to four. An intervening friendly does not consume the agreement.
- **Offer 'Bung'** selects a club for preferential transfer terms. The advantage ends after the first successful purchase from that club or at season end.

The acceptance threshold uses club strength and the game seed. The 35% reduction in live attacking chances and 10% asking-price reduction are provisional. A rigged match can still be lost. DOS willingness, league rank and corruption checks need further research.

Run `node .dev/re/tools/test_phone_rules.cjs .` and `sh .dev/re/tools/test_phone.sh`. Chrome starts careers with the option off and on and checks balances after saving, loading and playing.
