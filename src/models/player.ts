export interface Player {
  id: number;
  attrs: readonly number[];
}

export interface PlayerState {
  attrBoosts?: readonly number[];
  condition?: number;
  form?: number;
}

export type Role = "GK" | "DEF" | "MID" | "FWD";

export function avgAttrs(attrs: readonly number[]) {
  if (!attrs || !attrs.length) return 0;
  let sum = 0;
  for (let i = 0; i < attrs.length; i++) sum += attrs[i];
  return Math.round(sum / attrs.length);
}
export function playerAttr(player: Player, index: number, fallback: number, state?: PlayerState | null) {
  const attrs = player && player.attrs;
  const base = attrs && attrs[index];
  const boost = state && Array.isArray(state.attrBoosts) ? Number(state.attrBoosts[index]) || 0 : 0;
  const v = Number.isFinite(base) ? base + boost : (Number.isFinite(fallback) ? fallback : 0);
  return Number.isFinite(v) ? v : fallback;
}
