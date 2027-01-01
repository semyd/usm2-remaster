import type { Role } from "../../models/player";
import { clamp } from "../../core/math";

declare global {
  interface Window {
    USM2_FORMATIONS?: Record<string, {label: string; slots: [number, number][]}>;
  }
}

// Formation labels come from the 18 USME0001..0018.FOR headers (bytes 0..5).
export const FORMATIONS = [
  { label: "4 4 2", def: 4, mid: 4, fwd: 2 },
  { label: "4 1 5", def: 4, mid: 1, fwd: 5 },
  { label: "4 2 4", def: 4, mid: 2, fwd: 4 },
  { label: "4 3 3", def: 4, mid: 3, fwd: 3 },
  { label: "4 5 1", def: 4, mid: 5, fwd: 1 },
  { label: "5 1 4", def: 5, mid: 1, fwd: 4 },
  { label: "5 2 3", def: 5, mid: 2, fwd: 3 },
  { label: "5 3 2", def: 5, mid: 3, fwd: 2 },
  { label: "5 4 1", def: 5, mid: 4, fwd: 1 },
  { label: "6 1 3", def: 6, mid: 1, fwd: 3 },
  { label: "6 2 2", def: 6, mid: 2, fwd: 2 },
  { label: "6 3 1", def: 6, mid: 3, fwd: 1 },
  { label: "3 1 6", def: 3, mid: 1, fwd: 6 },
  { label: "3 2 5", def: 3, mid: 2, fwd: 5 },
  { label: "3 3 4", def: 3, mid: 3, fwd: 4 },
  { label: "3 4 3", def: 3, mid: 4, fwd: 3 },
  { label: "3 5 2", def: 3, mid: 5, fwd: 2 },
  { label: "3 6 1", def: 3, mid: 6, fwd: 1 }
];
export const MENTALITIES = ["defensive", "balanced", "attacking"];
export const DEFAULT_FORMATION = "4 4 2";

export function formationDef(label: string) {
  return FORMATIONS.find((f) => f.label === label) || FORMATIONS[0];
}

export function formationEffect(formationLabel: string, mentality: string) {
  const f = formationDef(formationLabel);
  let attack = clamp(0.94 + (f.fwd - 3) * 0.03 + (f.mid - 4) * 0.012, 0.86, 1.22);
  let defense = clamp(0.94 + (f.def - 4) * 0.03 + (f.mid - 4) * 0.012, 0.86, 1.22);
  if (mentality === "attacking") { attack *= 1.08; defense *= 0.94; }
  else if (mentality === "defensive") { attack *= 0.94; defense *= 1.08; }
  return {
    attack: Math.round(attack * 100) / 100,
    defense: Math.round(defense * 100) / 100
  };
}

// Real slot positions from the 18 original USME0001..0018.FOR files.
// Each .FOR holds 11 (x,y) slots: x = pitch length (own goal 0..400 opponent
// goal), y = pitch width (touchline 0..212). Slot 0 is always the goalkeeper.
// We normalize to 0..1 (fx = length, fy = width) so the renderer can map to
// screen space; home plays left→right, away is mirrored.
function formationSlots(label: string) {
  const f = formationDef(label);
  const table = (typeof window !== "undefined" && window.USM2_FORMATIONS) || {};
  const norm = (s: string) => String(s || "").replace(/\x00.*$/, "").trim();
  const entry = Object.keys(table).map((k) => table[k]).find((e) => e && norm(e.label) === norm(label));
  if (!entry || !Array.isArray(entry.slots) || entry.slots.length < 11) {
    // Fallback: hand-placed positions (own-goal keeper + DEF/MID/FWD lines).
    const positions = [{ role: "GK", x: 21, y: 98 }];
    const lines = [
      { role: "DEF", count: f.def, y0: 28, y1: 185 },
      { role: "MID", count: f.mid, y0: 16, y1: 200 },
      { role: "FWD", count: f.fwd, y0: 55, y1: 150 }
    ];
    const xstep: Record<string, number> = { DEF: 143, MID: 197, FWD: 251 };
    for (const line of lines) {
      for (let i = 0; i < line.count; i++) {
        const y = line.count === 1 ? 98 : line.y0 + (i * (line.y1 - line.y0)) / (line.count - 1);
        positions.push({ role: line.role, x: xstep[line.role], y: Math.round(y) });
      }
    }
    return positions.map((p) => ({ role: p.role, fx: p.x / 400, fy: p.y / 212 }));
  }
  return entry.slots.slice(0, 11).map(([x, y]) => ({ role: "F", fx: x / 400, fy: y / 212 }));
}

export function formationPositions(label: string): {role: Role | "F"; x: number; y: number}[] {
  const slots = formationSlots(label);
  const f = formationDef(label);
  const roles: Role[] = [];
  roles.push("GK");
  for (let i = 0; i < f.def; i++) roles.push("DEF");
  for (let i = 0; i < f.mid; i++) roles.push("MID");
  for (let i = 0; i < f.fwd; i++) roles.push("FWD");
  return slots.map((s, i) => ({ role: roles[i] || "F", x: Math.round(s.fx * 100), y: Math.round(s.fy * 100) }));
}
