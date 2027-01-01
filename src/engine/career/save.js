import { TEAM_BY_ID, DATA, VERSION } from "../database";
import { clamp } from "../../core/math";
import { mulberry32, hashSeed } from "../../core/random";
import { ensureManager } from "./season";
import { defaultStaff, normalizeStaff } from "../club/staff";
import { buildFixtures } from "../competitions/calendar";
import { initCups } from "../competitions/cups";
import { initialDivisions, buildLeagueIds, initDivisions } from "../competitions/leagues";
import { blankRow } from "../competitions/standings";
import { normalizeFinance } from "../finance/accounts";
import { emptyLedger } from "../finance/bank";
import { createGround, groundCapacity, ensureGround } from "../ground/construction";
import { DEFAULT_FORMATION, FORMATIONS, MENTALITIES } from "../match/formations";
import { getSquad, playerById } from "../players/registry";
import { evaluatePlayer } from "../players/valuation";

function createGame(teamId, seed, season=1, divisions=initialDivisions()) {
  const selected = TEAM_BY_ID.get(Number(teamId)) || DATA.teams[0];
  const seasonSeed = seed == null ? 19960817 : Number(seed) >>> 0;
  const rng = mulberry32(hashSeed(selected.id, seasonSeed));
  const leagueIds = (divisions.find(ids=>ids.includes(selected.id)) || buildLeagueIds(selected.id)).slice();
  const fixtures = buildFixtures(leagueIds, rng, season);
  const table = {};
  leagueIds.forEach((id) => { table[id] = blankRow(); });
  const ratingA = Number(selected.ratingA) || 10;
  const b244 = Number(selected.byte244) || 0;
  const ground = createGround(selected);
  const finance = {
    balance: Math.round(1_200_000 + ratingA * 110_000 + b244 * 1700),
    transferBudget: Math.round(350_000 + ratingA * 45_000),
    loan: Math.round(500_000 + (b244 % 9) * 25_000),
    deposit: Math.round(100_000 + (b244 % 7) * 15_000),
    overdraftLimit: 0,
    baseInterestRate: 9 + ((seasonSeed >>> 0) % 7),
    loanMonths: 48,
    weeklyWages: Math.round(180_000 + ratingA * 9_000 + (b244 % 20) * 500),
    ticketIncome: Math.round(420_000 + ratingA * 25_000),
    stadiumCapacity: groundCapacity(ground),
    ticketPrice: 18,
    maintenance: Math.round(45_000 + b244 * 400),
    weekProfit: 0,
    seasonProfit: 0,
    ledger: { week: emptyLedger(), pending: emptyLedger(), season: emptyLedger() }
  };
  let openingWageBill = 0;
  for (const p of getSquad(selected.id, 30)) {
    const ev = evaluatePlayer(p, null);
    if (ev) openingWageBill += ev.wageDemand;
  }
  finance.weeklyWages = Math.round(openingWageBill);
  const game = {
    version: VERSION,
    seed: seasonSeed,
    teamId: selected.id,
    leagueIds,
    fixtures,
    currentRound: 0,
    table,
    finances: finance,
    ground,
    friendlies: [],
    lastMatch: null,
    lastRoundResults: [],
    tactics: {
      formation: DEFAULT_FORMATION,
      mentality: "balanced",
      lineup: null
    },
    staff: defaultStaff(selected.id),
    training: {},
    transferHistory: [],
    transferOffers: [],
    newPlayers: [],
    confidence: {
      chairmanOpinion: 75,
      staffMorale: 75,
      financialStability: 100,
      fanMorale: 75,
      jobSecurity: 75
    },
    playerState: {},
    teamState: {},
    news: [],
    history: [],
    season, divisions
  };
  ensureManager(game);
  initDivisions(game);
  if(season===1) initCups(game);
  if (selected.id===1) game.ticketPrices={school:{League:1000}};
  return game;
}

function ensureGame(game) {
  if (!game || game.version !== VERSION) throw new Error("Unsupported or invalid game state");
  if (!Array.isArray(game.fixtures) || !Array.isArray(game.leagueIds) || !game.table) {
    throw new Error("Incomplete game state");
  }
  game.leagueIds.forEach((id) => { if (!game.table[id]) game.table[id] = blankRow(); });
  if (!game.finances) game.finances = createGame(game.teamId, game.seed).finances;
  ensureGround(game);
  normalizeFinance(game);
  if (!Array.isArray(game.friendlies)) game.friendlies = [];
  if (!Array.isArray(game.news)) game.news = [];
  if (!Array.isArray(game.history)) game.history = [];
  if (!game.playerState || typeof game.playerState !== "object") game.playerState = {};
  if (!game.teamState || typeof game.teamState !== "object") game.teamState = {};
  normalizeStaff(game);
  game.season ||= 1;
  ensureManager(game);
  initDivisions(game);
  if (!game.training || typeof game.training !== "object") game.training = {};
  if (!Array.isArray(game.transferOffers)) game.transferOffers = [];
  if (!Array.isArray(game.transferHistory)) game.transferHistory = [];
  if (!Array.isArray(game.newPlayers)) game.newPlayers = [];
  if (!game.confidence || typeof game.confidence !== "object") {
    game.confidence = { chairmanOpinion: 75, staffMorale: 75, financialStability: 100, fanMorale: 75, jobSecurity: 75 };
  }
  for (const [key, value] of Object.entries({ chairmanOpinion: 75, staffMorale: 75, financialStability: 100, fanMorale: 75, jobSecurity: 75 })) {
    if (!Number.isFinite(Number(game.confidence[key]))) game.confidence[key] = value;
    else game.confidence[key] = clamp(Number(game.confidence[key]), 0, 100);
  }
  if (!game.tactics) {
    game.tactics = { formation: DEFAULT_FORMATION, mentality: "balanced", lineup: null };
  }
  if (!FORMATIONS.some((f) => f.label === game.tactics.formation)) {
    game.tactics.formation = DEFAULT_FORMATION;
  }
  if (!MENTALITIES.includes(game.tactics.mentality)) {
    game.tactics.mentality = "balanced";
  }
  if (Array.isArray(game.tactics.lineup)) {
    const squadIds = new Set(getSquad(game.teamId, 0, game).map((p) => p.id));
    const ids = game.tactics.lineup.map(Number);
    if (ids.length !== 11 || new Set(ids).size !== 11 || ids.some((id) => !playerById(id, game) || !squadIds.has(id))) {
      game.tactics.lineup = null;
    } else {
      game.tactics.lineup = ids;
    }
  } else {
    game.tactics.lineup = null;
  }
  return game;
}

function serializeGame(game) {
  return JSON.stringify(game);
}

function deserializeGame(raw) {
  const game = typeof raw === "string" ? JSON.parse(raw) : raw;
  return ensureGame(game);
}

export { ensureGame, createGame, serializeGame, deserializeGame };
