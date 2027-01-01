import { DATA, PLAYER_BY_ID } from "../database";
import { localView } from "../career/local";
import { avgAttrs } from "../../models/player";

const SQUAD_CACHE = new Map();

// Dynamic per-player state carried through the season (condition, form,
// appearances, goals/assists/cards). Mirrors the dynamic fields the
// original keeps in its 144-byte player records inside the savegame.
function ensurePlayerState(game, playerId) {
  if (!game.playerState) game.playerState = {};
  let st = game.playerState[playerId];
  if (!st) {
    st = { condition: 100, form: 50, lastRating: 50, apps: 0, goals: 0, assists: 0, yellow: 0, red: 0, injuries: 0, suspendedWeeks: 0, yellowSeason: 0 };
    game.playerState[playerId] = st;
  }
  if (!Array.isArray(st.attrBoosts)) st.attrBoosts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  return st;
}

// Dynamic per-team fields used by the original match code: byte +0xcf is
// the 0..2 aggression/dirty-play value. The savegame populates it; the
// clone derives a stable seeded value when absent and persists it.
function ensureTeamState(game, teamId) {
  if (!game.teamState) game.teamState = {};
  let st = game.teamState[teamId];
  if (!st) {
    const seed = (game.seed == null ? 19960817 : Number(game.seed) >>> 0);
    const hash = (Math.imul(Number(teamId) + 1, 2654435761) ^ seed) >>> 0;
    st = { aggression: hash % 3 };
    game.teamState[teamId] = st;
  }
  return st;
}

function getSquad(teamId, limit, game) {
  teamId = Number(teamId);
  if (game?.local?.clubs[teamId] && teamId!==game.teamId) game=localView(game,teamId);
  if (SQUAD_CACHE.has(teamId)) {
    const cached = SQUAD_CACHE.get(teamId);
    const list = game ? cached.concat((game.newPlayers || []).filter(p => p.club === teamId),
      teamId === game.teamId ? (game.loans || []).map(l => playerById(l.id,game)) : [])
      .filter(p => p && !game.playerState?.[p.id]?.leftClub &&
        (teamId === game.teamId || !game.playerState?.[p.id]?.loan))
      .sort((a,b) => avgAttrs(b.attrs)-avgAttrs(a.attrs) || a.id-b.id) : cached;
    return limit ? list.slice(0, limit) : list.slice();
  }
  let arr = DATA.players.filter((p) => p.club === teamId);
  if (arr.length < 5) {
    const span = Math.max(1, DATA.players.length - 50);
    const start = 28 + ((Math.abs(teamId) * 37) % span);
    arr = DATA.players.slice(start, start + 24);
  }
  arr = arr.slice().sort((a, b) => avgAttrs(b.attrs) - avgAttrs(a.attrs) || a.id - b.id);
  SQUAD_CACHE.set(teamId, arr);
  if (game) return getSquad(teamId,limit,game);
  return limit ? arr.slice(0, limit) : arr.slice();
}

function playerById(id, game) {
  const numeric = Number(id);
  if (PLAYER_BY_ID.has(numeric)) {
    const p = PLAYER_BY_ID.get(numeric);
    return game?.playerState?.[numeric]?.loan ? {...p,club:game.playerState[numeric].loan.club ?? game.teamId} : p;
  }
  if (game && Array.isArray(game.newPlayers)) {
    const found = game.newPlayers.find((p) => Number(p.id) === numeric);
    if (found) return game.playerState?.[numeric]?.loan ? {...found,club:game.playerState[numeric].loan.club ?? game.teamId} : found;
  }
  return null;
}

export { ensurePlayerState, playerById, getSquad, ensureTeamState };
