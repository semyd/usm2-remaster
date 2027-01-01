import { roundSignificant } from "../../core/format";
import { clamp, truncDiv } from "../../core/math";
import { playerAttr, type Player, type PlayerState } from "../../models/player";

// Full English executable tables used by FUN_0002d400 (the complete-copy
// equivalent of the older FUN_0002cbe4 player evaluator). The tables were
// dumped from Game/USM2E.EXE / usm2e_full_flat.elf; several values changed
// between the trimmed and complete English releases, so these are the
// authoritative full-release constants.
export const PLAYER_EVAL = {
  ageValue: [14, 14, 15, 16, 16, 17, 18, 18, 19, 20, 20, 20, 19, 18, 15, 12, 9, 7, 6, 5, 4, 3, 2, 2, 1, 1, 1],
  ageWage: [4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 10, 9, 9, 8, 8, 8, 7, 7, 7, 6, 5, 4, 3, 2, 1, 1],
  ageClass: [10, 9, 7, 6, 6, 4, 2, 2, 2, 4, 4, 4, 6, 8, 8, 8, 8, 8, 9, 10, 10, 10, 10, 10, 10, 10, 10],
  valueBase: [[50000, 2000000], [30000, 1700000], [10000, 900000], [1000, 700000], [1000, 400000]],
  wageBase: [[400, 5000], [250, 2150], [200, 1200], [120, 850], [100, 550]],
  classThresholds: [
    [120, 200, 260, 280],
    [140, 220, 290, 280],
    [150, 230, 270, 280],
    [150, 235, 265, 280],
    [170, 250, 265, 280]
  ],
  threshold: [90, 80, 60, 50, 45],
  roleMult: [180, 180, 180, 180],
  ratingTable: [
    20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20,
    22, 26, 30, 30, 30, 30, 30, 30, 30, 30, 34, 38, 40, 42, 44, 46, 48, 50,
    52, 56, 60, 64, 68, 72, 74, 76, 78, 80, 80, 82, 84, 86, 88, 90, 90, 90,
    90, 90, 92, 94, 96, 98, 99, 100, 100, 100, 100, 100, 101, 102, 103, 103,
    104, 105, 105, 105, 105, 105, 106, 107, 108, 110, 120, 130, 140, 150,
    160, 170, 180, 190, 200, 210, 210, 220, 220, 230, 230, 240, 240, 240,
    240, 240, 240
  ]
};

// Exact port of the full English FUN_0002d400 (older address
// FUN_0002cbe4): evaluates a player's four role ratings, transfer
// valuation, wage demand, signing fee and contract/wage class.
interface ValueState extends PlayerState {
  ageDelta?: number;
  contractWeeks?: number;
  wage?: number;
}

export function calculateValue(
  player: Player & {age: number; club: number},
  state: ValueState | null,
  team: {ratingA: number; division: number} | null,
  division: number | undefined
) {
  const attrs = [];
  for (let i = 0; i < 11; i++) attrs.push(playerAttr(player, i, 0, state));
  const a0 = attrs[0], a1 = attrs[1], a2 = attrs[2], a3 = attrs[3];
  const a4 = attrs[4], a6 = attrs[6], a7 = attrs[7], a8 = attrs[8], a9 = attrs[9];
  const condition = clamp(Math.round(state && state.condition != null ? state.condition : (attrs[5] != null ? attrs[5] : 100)), 0, 100);
  const form = clamp(Math.round(state && state.form != null ? state.form : 50), 0, 100);
  const ageDelta = state && Number.isFinite(Number(state.ageDelta)) ? Number(state.ageDelta) : 0;
  const age = Math.max(0, Math.round((Number(player.age) || 0) + ageDelta));
  const ageIdxRaw = age - 16;
  const ageIdx = clamp(ageIdxRaw, 0, PLAYER_EVAL.ageValue.length - 1);
  const club = Number(player.club);
  let tier;
  let teamRating;
  if (club < 0 || !team) {
    // Original raw club id 0 (unowned / free agent) uses tier 4, rating 2.
    tier = 4;
    teamRating = 2;
  } else if (Number(team.division) === 255) {
    // Foreign clubs use division tier 0 and their ratingA byte.
    tier = 0;
    teamRating = Number(team.ratingA) || 20;
  } else {
    tier = clamp(Math.round(Number(division) || 0), 0, 4);
    teamRating = Number(team.ratingA) || 20;
  }
  const contractWord = state && Number.isFinite(Number(state.contractWeeks))
    ? Math.max(0, Math.round(Number(state.contractWeeks)))
    : 104;
  // Full release scales the stored condition byte through (cond+1900)/20.
  const conditionScaled = truncDiv(condition + 1900, 20);
  const level = truncDiv((a7 + 100) * (conditionScaled - (10 - truncDiv(form, 10))), 200);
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
  const roleRatings = [
    truncDiv((gkRaw + x5 + truncDiv(tech, 8) + truncDiv(pace, 4) + truncDiv(strength, 15)) * 100, 163),
    truncDiv((truncDiv(tech, 10) + defRaw + x5 + truncDiv(local54, 15) + truncDiv(pace, 15) + truncDiv(strength, 15)) * 100, 148),
    truncDiv((truncDiv(strength, 10) + midRaw + truncDiv(fwdBase, 4) + truncDiv(local54, 8) + truncDiv(defBase, 6) + truncDiv(tech, 4)) * 100, 188),
    truncDiv((truncDiv(strength, 6) + truncDiv(tech, 4) + truncDiv(local54, 7) + fwdRaw + x5) * 100, 175)
  ];
  let bestRating = roleRatings[0];
  let roleIndex = 0;
  for (let i = 1; i < 4; i++) {
    if (bestRating < roleRatings[i]) {
      bestRating = roleRatings[i];
      roleIndex = i;
    }
  }
  const cappedRating = Math.min(bestRating, 100);
  const ratingAdj = truncDiv(PLAYER_EVAL.ratingTable[cappedRating] * cappedRating, 180);
  const valueRange = PLAYER_EVAL.valueBase[tier];
  let esi = truncDiv(truncDiv(valueRange[1] - valueRange[0], 1000) * (teamRating + 80), 100);
  esi = truncDiv(esi * PLAYER_EVAL.ageValue[ageIdx], 20);
  esi = truncDiv(esi * ratingAdj, 100);
  esi = truncDiv(esi * PLAYER_EVAL.roleMult[roleIndex], 100);
  const exceptional = [a0, a1, a2, a3].some((v) => v > PLAYER_EVAL.threshold[tier]);
  if (exceptional) esi = truncDiv(esi * 15, 10);
  const worldclass = [a0, a1, a2, a3, a8].some((v) => v > 95);
  if (worldclass) esi = truncDiv(esi * 19, 10);
  esi += truncDiv(valueRange[0], 1000);
  esi = truncDiv(esi * (100 + truncDiv(contractWord - 104, 10)), 100);
  if (contractWord === 0) esi = truncDiv(esi * 9, 10);
  let value = truncDiv(4 * esi, 3) * 1000;
  value = roundSignificant(value, 2);
  if (value === 0 && club >= 0) value = 1000;
  const wageRange = PLAYER_EVAL.wageBase[tier];
  let wageCost = truncDiv(value, 100) * (truncDiv(bestRating, 20) + 4);
  if (wageCost < 100) wageCost = 100;
  let wageDemandRaw = truncDiv((wageRange[1] - wageRange[0]) * PLAYER_EVAL.ageWage[ageIdx] * ratingAdj, 1000);
  if (exceptional) wageDemandRaw = truncDiv(wageDemandRaw * 13, 10);
  if (worldclass) wageDemandRaw = truncDiv(wageDemandRaw * 13, 10);
  wageDemandRaw += wageRange[0];
  const wageDemandRounded = roundSignificant(wageDemandRaw, 2);
  const currentWage = state && Number.isFinite(Number(state.wage)) ? Number(state.wage) : 0;
  let offeredRaw = wageDemandRaw;
  if (wageDemandRounded <= currentWage && age < 33) {
    offeredRaw = truncDiv(currentWage * (120 - truncDiv(ageIdxRaw, 2)), 100);
  }
  const wageDemand = roundSignificant(offeredRaw, 2);
  const signingFee = roundSignificant(truncDiv(offeredRaw * (truncDiv(bestRating, 7) + 90), 100), 2);
  const classScore = ((a0 % 6) + PLAYER_EVAL.ageClass[ageIdx]) * 18;
  const row = PLAYER_EVAL.classThresholds[tier];
  let contractClass;
  if (classScore < row[0]) {
    contractClass = 1;
    wageCost = truncDiv(wageCost, 2);
  } else if (classScore < row[1]) {
    contractClass = 2;
  } else if (classScore < row[2]) {
    contractClass = 3;
    wageCost = truncDiv(wageCost * 3, 2);
  } else {
    contractClass = 4;
    wageCost *= 2;
  }
  wageCost = roundSignificant(wageCost, 2);
  const valuation = club < 0 || !team ? 0 : value;
  return {
    rating: bestRating,
    roleIndex,
    role: ["GK", "DEF", "MID", "FWD"][roleIndex],
    roleRatings,
    effectiveLevel: level,
    valuation,
    valueBeforeFree: value,
    wage: wageCost,
    wageDemand,
    signingFee,
    contractClass,
    weeklyWage: truncDiv(value, 5200),
    exceptional,
    worldclass,
    ageIndex: ageIdx,
    tier
  };
}
