import { COACHES, COACH_BY_ID } from "../database";
import { mulberry32, hashSeed } from "../../core/random";

const STAFF_LIMITS = { physio: 1, scout: 3, coach: 5 };
const STAFF_KEYS = { physio: "physios", scout: "scouts", coach: "coaches" };

function defaultStaff(teamId) {
  const rng = mulberry32(hashSeed(Number(teamId), 0x57AFF));
  const pick = (role, count) => {
    const pool = COACHES.filter((c) => c.role === role).slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, count).map((c) => c.id);
  };
  return {
    physios: pick("physio", STAFF_LIMITS.physio),
    scouts: pick("scout", 2),
    coaches: pick("coach", 3)
  };
}

function normalizeStaff(game) {
  if (!game.staff || typeof game.staff !== "object") {
    game.staff = defaultStaff(game.teamId);
    return game.staff;
  }
  const used = new Set();
  for (const role of Object.keys(STAFF_KEYS)) {
    const key = STAFF_KEYS[role];
    const ids = Array.isArray(game.staff[key]) ? game.staff[key] : [];
    game.staff[key] = ids
      .map(Number)
      .filter((id) => {
        const c = COACH_BY_ID.get(id);
        if (!c || c.role !== role || used.has(id)) return false;
        used.add(id);
        return true;
      })
      .slice(0, STAFF_LIMITS[role]);
  }
  return game.staff;
}

function getStaff(game) {
  if (!game) return { physios: [], scouts: [], coaches: [] };
  return normalizeStaff(game);
}

function staffById(id) {
  return COACH_BY_ID.get(Number(id)) || null;
}

function staffWage(coach) {
  if (!coach) return 0;
  const mult = coach.role === "coach" ? 1.2 : coach.role === "scout" ? 1.0 : 1.1;
  return Math.round((350 + coach.ability * 16) * mult / 10) * 10;
}

function otherStaff(game) {
  return new Set(Object.values(game.local?.clubs || {}).flatMap(c=>Object.values(c.staff).flat()));
}

function separateStaff(game) {
  const used=otherStaff(game);
  for (const [role,key] of Object.entries(STAFF_KEYS)) {
    const current=game.staff[key];
    const pool=COACHES.filter(c=>c.role===role && !used.has(c.id) && !current.includes(c.id));
    game.staff[key]=current.map(id=>used.has(id) ? pool.shift()?.id : id).filter(id=>id!=null);
  }
}

function availableStaff(game, role) {
  if (!game) return [];
  const staff = normalizeStaff(game);
  const used = new Set([...staff.physios, ...staff.scouts, ...staff.coaches, ...otherStaff(game)]);
  return COACHES.filter((c) => (!role || c.role === role) && !used.has(c.id));
}

function hireStaff(game, coachId) {
  const coach = staffById(coachId);
  if (!game || !coach) return { ok: false, reason: "Unknown staff member" };
  const staff = normalizeStaff(game);
  const key = STAFF_KEYS[coach.role];
  const used = new Set([...staff.physios, ...staff.scouts, ...staff.coaches, ...otherStaff(game)]);
  if (used.has(coach.id)) return { ok: false, reason: "Already on the staff" };
  if (staff[key].length >= STAFF_LIMITS[coach.role]) {
    return { ok: false, reason: `All ${coach.role} positions are filled` };
  }
  staff[key].push(coach.id);
  return { ok: true, coach };
}

function fireStaff(game, coachId) {
  const id = Number(coachId);
  if (!game) return { ok: false, reason: "No game" };
  const staff = normalizeStaff(game);
  for (const role of Object.keys(STAFF_KEYS)) {
    const key = STAFF_KEYS[role];
    const idx = staff[key].indexOf(id);
    if (idx >= 0) {
      staff[key].splice(idx, 1);
      delete game.staffTerms?.[id];
      delete game.scouting?.[id];
      for (const [pid,assigned] of Object.entries(game.coachAssignments || {}))
        if (assigned===id) delete game.coachAssignments[pid];
      return { ok: true, coach: staffById(id) };
    }
  }
  return { ok: false, reason: "Staff member not found" };
}

function staffPayroll(game,date) {
  let wages=0;
  for (const id of Object.values(game.staff).flat()) {
    const terms=game.staffTerms?.[id];
    const member=staffById(id);
    if (!member) continue;
    if (terms?.expires && terms.expires<=date) {
      fireStaff(game,id);
      game.news.unshift({date,headline:member.name+" leaves the club",body:"Staff contract expired."});
      continue;
    }
    wages+=terms?.wage ?? staffWage(member);
  }
  return wages;
}


export { separateStaff, defaultStaff, normalizeStaff, staffPayroll, staffById, getStaff,
  staffWage, availableStaff, hireStaff, fireStaff, STAFF_LIMITS };
