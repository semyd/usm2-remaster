const DATA = window.USM2_DATA;

const DAY = 86400000;
const VERSION = 1;
const TEAM_BY_ID = new Map((DATA?.teams ?? []).map((t) => [t.id, t]));
const PLAYER_BY_ID = new Map((DATA?.players ?? []).map((p) => [p.id, p]));
const COACHES = Array.isArray(DATA?.coaches) ? DATA.coaches : [];
const COACH_BY_ID = new Map(COACHES.map((c) => [c.id, c]));

function teamById(id) {
  return TEAM_BY_ID.get(Number(id)) || null;
}

export { COACHES, COACH_BY_ID, DATA, PLAYER_BY_ID, teamById, TEAM_BY_ID, DAY,
  VERSION };
