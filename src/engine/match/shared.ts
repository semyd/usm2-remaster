import type { Team } from "./types";

declare global {
  var USM2_COMMENTARY_PLAIN: string[] | undefined;
}

export function commentary(): string[] {
  const local = typeof window !== "undefined" && window.USM2_COMMENTARY_PLAIN;
  if (Array.isArray(local)) return local;
  return Array.isArray(globalThis.USM2_COMMENTARY_PLAIN) ? globalThis.USM2_COMMENTARY_PLAIN : [];
}

export function matchTeam(teams: ReadonlyMap<number, Team>, id: number) {
  const team=teams.get(id);
  if (!team) throw new RangeError("Unknown match team "+id);
  return team;
}
