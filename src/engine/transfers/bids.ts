import { clamp, truncDiv } from "../../core/math";
import { roundSignificant } from "../../core/format";
import type { Bid, State } from "./types";

type Draw = { int(n: number): number };

// English DOS v1.07, AI sale dialogue at 0x2c4c0. Keep the unrounded
// amount for the next attempt, but display and settle three significant digits.
const BUYER_LIMITS=[46664,80000,93332,266664,333332,400000,466664,533332,666664,
  733332,933332,1266664,1333332,1600000,1666664,2000000,4000000,5333332,6666664,8000000,10000000];
export const RETRY_LIMITS=[90,70,50,20];

export function buyerLimit(game: {season: number}, buyer: {ratingA: number}) {
  let limit=BUYER_LIMITS[buyer.ratingA];
  for (let season=1;season<game.season;season++) limit=truncDiv(limit,100)*108;
  return limit;
}

export function openingBid(value: number, ticks: number, rng: Draw) {
  const base=truncDiv(value,100)*(90+rng.int(8))+truncDiv(value,1000)*rng.int(3);
  return truncDiv(base,100)*(100-truncDiv(clamp(ticks,0,200),10));
}

export function revisedBid(bid: Bid, value: number, limit: number, rng: Draw) {
  const attempt=bid.attempts || 0;
  if (bid.final || attempt>=RETRY_LIMITS.length) return 0;
  const raw=truncDiv(bid.rawFee ?? bid.fee,100)*(102+rng.int(10));
  if (raw>value && rng.int(4)!==0) return 0;
  if (rng.int(100)>RETRY_LIMITS[attempt] || raw>limit || roundSignificant(raw,3)<=bid.fee) return 0;
  return raw;
}

// English DOS 0x2cbc8..0x2cd7b. The decision uses the original valuation,
// not the negotiated fee. Only Reject Transfer enters this branch.
export function tribunalFee(value: number, state: Pick<State, "contractWeeks" | "form">, rng: Draw) {
  if (state.contractWeeks !== 0 || rng.int(100) >= (state.form < 40 ? 80 : 50)) return 0;
  return roundSignificant(truncDiv(value,100)*(60+rng.int(20)),3);
}
