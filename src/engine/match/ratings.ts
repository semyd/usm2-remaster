import { clamp, truncDiv } from "../../core/math";
import { playerAttr, type Player, type PlayerState, type Role } from "../../models/player";

interface Rating { rating: number }

// Role rating derived from the 11 PLAYERN ability bytes, using the
// weighting patterns recovered from FUN_00021088. The original also reads
// savegame-only form bytes (0x3e/0x62/0x80); here condition/form come from
// our persisted per-player state.
export function roleRatingFor(player: Player, role: Role | "F", state: PlayerState | null) {
  const cond = clamp(Number(state && state.condition != null ? state.condition : 100), 10, 100);
  const form = clamp(Number(state && state.form != null ? state.form : 50), 0, 100);
  // Full-release FUN_0002d400 role-score formulas (same evaluator used
  // for valuation). Uses the boosted attributes and current condition/form.
  const attrs = [];
  for (let i = 0; i < 11; i++) attrs.push(playerAttr(player, i, 0, state));
  const a0 = attrs[0], a1 = attrs[1], a2 = attrs[2], a3 = attrs[3];
  const a4 = attrs[4], a6 = attrs[6], a7 = attrs[7], a8 = attrs[8], a9 = attrs[9];
  const conditionScaled = truncDiv(Math.round(cond) + 1900, 20);
  let level = truncDiv((a7 + 100) * (conditionScaled - (10 - truncDiv(Math.round(form), 10))), 200);
  // Original match simulator temperament switch on P[0x85] (attr10):
  // 15 -> -5, 16 -> -2, 18 -> +2, 19 -> +5.
  const temperament = attrs[10];
  if (temperament === 15) level -= 5;
  else if (temperament === 16) level -= 2;
  else if (temperament === 18) level += 2;
  else if (temperament === 19) level += 5;
  level = Math.max(0, level);
  const local54 = truncDiv(a4 * level, 100);
  const local24 = truncDiv(a0 * level, 100);
  const defBase = truncDiv(a1 * level, 100);
  const level2 = level + 100;
  const midBase = truncDiv(a2 * level2, 200);
  const fwdBase = truncDiv(a3 * level2, 200);
  const pace = truncDiv(a6 * level2, 200);
  const tech = truncDiv(a9 * level2, 200);
  const strength = a8;
  const x5 = truncDiv(midBase, 5);
  const gkRaw = local24 >= Math.max(defBase, midBase, fwdBase) ? truncDiv(local24 * 6, 5) : local24;
  const defRaw = defBase >= Math.max(local24, midBase, fwdBase) ? truncDiv(defBase * 6, 5) : defBase;
  const midRaw = midBase >= Math.max(local24, defBase, fwdBase) ? truncDiv(midBase * 6, 5) : midBase;
  const fwdRaw = fwdBase >= Math.max(local24, defBase, midBase) ? truncDiv(fwdBase * 6, 5) : fwdBase;
  const scores = [
    truncDiv((gkRaw + x5 + truncDiv(tech, 8) + truncDiv(pace, 4) + truncDiv(strength, 15)) * 100, 163),
    truncDiv((truncDiv(tech, 10) + defRaw + x5 + truncDiv(local54, 15) + truncDiv(pace, 15) + truncDiv(strength, 15)) * 100, 148),
    truncDiv((truncDiv(strength, 10) + midRaw + truncDiv(fwdBase, 4) + truncDiv(local54, 8) + truncDiv(defBase, 6) + truncDiv(tech, 4)) * 100, 188),
    truncDiv((truncDiv(strength, 6) + truncDiv(tech, 4) + truncDiv(local54, 7) + fwdRaw + x5) * 100, 175)
  ];
  const idx = role === "GK" ? 0 : role === "DEF" ? 1 : role === "MID" ? 2 : 3;
  return clamp(scores[idx], 10, 99);
}

// DOS FUN_00023f14 includes substituted players.
export function scaleMatchRatings(home: Rating[], away: Rating[], homeGoals: number, awayGoals: number) {
  if (homeGoals===awayGoals) return;
  const [winners,losers]=homeGoals>awayGoals?[home,away]:[away,home];
  for (const r of winners) r.rating=Math.round(r.rating*1.10);
  if (Math.min(homeGoals,awayGoals)<2 && Math.abs(homeGoals-awayGoals)>1)
    for (const r of losers) r.rating=Math.round(r.rating*0.95);
}
