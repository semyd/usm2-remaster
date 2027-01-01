import { teamById, TEAM_BY_ID, DATA } from "../database";
import { localView } from "../career/local";
import { ensureGame } from "../career/save";
import { nextMatchDay } from "../competitions/fixtures";
import { DEFAULT_FORMATION, formationDef, FORMATIONS, MENTALITIES, formationPositions,
  formationEffect } from "../match/formations";
import { roleRatingFor } from "../match/ratings";
import { playerById, getSquad, ensurePlayerState } from "./registry";
import { avgAttrs } from "../../models/player";

function getLineup(game, teamId) {
  teamId = Number(teamId);
  if (game?.local?.clubs[teamId] && teamId!==game.teamId) game=localView(game,teamId);
  if (game && teamId === game.teamId && game.tactics && Array.isArray(game.tactics.lineup)) {
    const players = game.tactics.lineup.map((id) => playerById(id, game)).filter((p) => {
      if (!p) return false;
      const st = game.playerState ? game.playerState[p.id] : null;
      return !(st && (Number(st.injuredWeeks) > 0 || Number(st.suspendedWeeks) > 0));
    });
    if (players.length === 11) return players;
  }
  const formation = game && teamId === game.teamId && game.tactics ? game.tactics.formation : DEFAULT_FORMATION;
  return naturalLineup(game, teamId, formation).map((entry) => entry.player);
}

function naturalLineup(game, teamId, formationLabel) {
  const f = formationDef(formationLabel);
  const allSquad = getSquad(teamId, 0, game);
  const fitSquad = allSquad.filter((p) => {
    const st = game && game.playerState ? game.playerState[p.id] : null;
    return !(st && (Number(st.injuredWeeks) > 0 || Number(st.suspendedWeeks) > 0));
  });
  const squad = fitSquad.length >= 11 ? fitSquad : allSquad;
  if (!squad.length) return [];
  const selected = [];
  const used = new Set();
  const scoreOf = (p, role) => roleRatingFor(p, role, game ? ensurePlayerState(game, p.id) : null);
  const byRole = (role, pool) => pool
    .map((p) => ({ player: p, score: scoreOf(p, role) }))
    .sort((a, b) => b.score - a.score ||
      avgAttrs(b.player.attrs) - avgAttrs(a.player.attrs) ||
      a.player.id - b.player.id);
  // Goalkeeper first: the highest GK-profile player in the squad.
  const gk = byRole("GK", squad)[0];
  if (gk) {
    selected.push({ player: gk.player, role: "GK" });
    used.add(gk.player.id);
  }
  // Classify each remaining player by natural role (highest role score),
  // then fill the formation's DEF/MID/FWD slots from those buckets.
  const buckets = { DEF: [], MID: [], FWD: [] };
  for (const p of squad) {
    if (used.has(p.id)) continue;
    let bestRole = "MID";
    let bestScore = -1;
    for (const role of ["DEF", "MID", "FWD"]) {
      const score = scoreOf(p, role);
      if (score > bestScore) { bestScore = score; bestRole = role; }
    }
    buckets[bestRole].push({ player: p, role: bestRole, score: bestScore });
  }
  for (const role of ["DEF", "MID", "FWD"]) {
    buckets[role].sort((a, b) => b.score - a.score ||
      avgAttrs(b.player.attrs) - avgAttrs(a.player.attrs) ||
      a.player.id - b.player.id);
  }
  const counts = { DEF: f.def, MID: f.mid, FWD: f.fwd };
  for (const role of ["DEF", "MID", "FWD"]) {
    for (const entry of buckets[role]) {
      if (counts[role] <= 0) break;
      if (used.has(entry.player.id)) continue;
      selected.push({ player: entry.player, role });
      used.add(entry.player.id);
      counts[role]--;
    }
  }
  // Fill any unfilled slots with the best remaining player for that role.
  for (const role of ["DEF", "MID", "FWD"]) {
    if (counts[role] <= 0) continue;
    const pool = squad.filter((p) => !used.has(p.id));
    for (const entry of byRole(role, pool)) {
      if (counts[role] <= 0) break;
      selected.push({ player: entry.player, role });
      used.add(entry.player.id);
      counts[role]--;
    }
  }
  return selected;
}

function setFormation(game, label) {
  ensureGame(game);
  if (!FORMATIONS.some((f) => f.label === label)) return false;
  game.tactics.formation = label;
  return true;
}

function setMentality(game, mentality) {
  ensureGame(game);
  if (!MENTALITIES.includes(mentality)) return false;
  game.tactics.mentality = mentality;
  return true;
}

// Compare available reserves with the starters in their actual roles.
function suggestTeamChange(game) {
  const xi=getLineup(game,game.teamId);
  const roles=formationPositions(game.tactics.formation);
  const starters=new Set(xi.map(p=>p.id));
  const rate=(p,i)=>roleRatingFor(p,roles[i].role,game.playerState[p.id]);
  const scores=xi.map(rate);
  let best=null, gain=0;
  for (const p of getSquad(game.teamId,0,game)) {
    const st=game.playerState[p.id];
    if (starters.has(p.id) || st?.injuredWeeks || st?.suspendedWeeks) continue;
    for (let i=0;i<xi.length;i++) {
      const delta=rate(p,i)-scores[i];
      if (delta>gain) {gain=delta;best=p;}
    }
  }
  return best;
}

function suggestFormation(game) {
  const day=nextMatchDay(game),id=game.teamId;
  const pair=day?.pairs?.find(p=>p.home===id || p.away===id);
  const home=pair?.home ?? day?.homeId,away=pair?.away ?? day?.awayId;
  if (home==null || away==null || (home!==id && away!==id)) return null;
  const opponent=teamById(home===id?away:home);
  if (!opponent) return null;
  const strength=club=>getLineup(game,club).reduce((n,p)=>n+avgAttrs(p.attrs),0)/11;
  const gap=strength(id)-strength(opponent.id);
  const label=gap>4?"4 3 3":gap< -4?"5 3 2":"4 4 2";
  return {opponent:opponent.name,label};
}

function autoLineup(game) {
  ensureGame(game);
  game.tactics.lineup = naturalLineup(game, game.teamId, game.tactics.formation).map((entry) => entry.player.id);
  return game.tactics.lineup.slice();
}

function setLineup(game, playerIds) {
  ensureGame(game);
  if (!Array.isArray(playerIds) || playerIds.length !== 11) return false;
  const ids = playerIds.map(Number);
  if (new Set(ids).size !== 11) return false;
  const squadIds = new Set(getSquad(game.teamId, 0, game).map((p) => p.id));
  if (ids.some((id) => !playerById(id, game) || !squadIds.has(id))) return false;
  game.tactics.lineup = ids;
  return true;
}

function teamPower(teamId, game) {
  if (game?.local?.clubs[teamId] && teamId!==game.teamId) game=localView(game,teamId);
  const t = TEAM_BY_ID.get(teamId) || DATA.teams[0];
  const squad = getLineup(game, teamId);
  const formation = game && Number(teamId) === game.teamId && game.tactics
    ? formationDef(game.tactics.formation)
    : formationDef(DEFAULT_FORMATION);
  const roles = squad.map((p, index) => {
    /** @type {import("../../models/player").Role} */
    let role = "FWD";
    if (index === 0) role = "GK";
    else if (index <= formation.def) role = "DEF";
    else if (index <= formation.def + formation.mid) role = "MID";
    const state = game ? ensurePlayerState(game, p.id) : null;
    return { player: p, role, state, rating: roleRatingFor(p, role, state) };
  });
  const totals = { gk: 0, def: 0, mid: 0, fwd: 0, total: 0 };
  for (const r of roles) {
    if (r.role === "GK") totals.gk += r.rating;
    else if (r.role === "DEF") totals.def += r.rating;
    else if (r.role === "MID") totals.mid += r.rating;
    else totals.fwd += r.rating;
    totals.total += r.rating;
  }
  const av = roles.length ? totals.total / roles.length : 30;
  const ratingA = Number(t.ratingA) || 10;
  const ratingB = Number(t.ratingB) || 10;
  let attack = ratingA * 1.05 + (totals.fwd * 0.55 + totals.mid * 0.20) / 11 + 0.5;
  let defense = ratingB * 1.00 + (totals.def * 0.55 + totals.gk * 1.25 + totals.mid * 0.15) / 11 + 0.3;
  if (game && Number(teamId) === game.teamId && game.tactics) {
    const effect = formationEffect(game.tactics.formation, game.tactics.mentality);
    attack *= effect.attack;
    defense *= effect.defense;
  } else {
    const base = formationEffect(DEFAULT_FORMATION, "balanced");
    attack *= base.attack;
    defense *= base.defense;
  }
  return {
    attack,
    defense,
    rating: ratingA + ratingB,
    avg: av,
    totals,
    roles
  };
}

export { teamPower, getLineup, setFormation, setMentality, autoLineup, suggestTeamChange,
  suggestFormation, setLineup };
