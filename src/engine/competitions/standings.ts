interface Standing { p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }

export function blankRow() {
  return { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
}

export function applyResult(table: Record<number, Standing>, homeId: number, awayId: number, homeGoals: number, awayGoals: number) {
  const h = table[homeId] || (table[homeId] = blankRow());
  const a = table[awayId] || (table[awayId] = blankRow());
  h.p++; a.p++;
  h.gf += homeGoals; h.ga += awayGoals;
  a.gf += awayGoals; a.ga += homeGoals;
  if (homeGoals > awayGoals) { h.w++; h.pts += 3; a.l++; }
  else if (homeGoals < awayGoals) { a.w++; a.pts += 3; h.l++; }
  else { h.d++; a.d++; h.pts++; a.pts++; }
}
