import { clamp } from "../../core/math";
import { hashSeed, mulberry32 } from "../../core/random";

interface Offer { teamId: number; years: number; salary: number; renewal?: boolean }
interface Contract {
  joined: number;
  joinedDate: string;
  years: number;
  salary: number;
  history: {teamId: number; season: number; reason: string; next: number}[];
  status: "active" | "retired" | "resigned" | "dismissed";
}
interface Career {
  manager?: Contract;
  managerSalary?: number;
  teamId: number;
  seed: number;
  season: number;
  fixtures: {date: string}[];
  currentRound: number;
  divisions: number[][];
  leagueIds: number[];
  local?: {decisions?: Record<number, {teamId: number; offer?: Offer; reason: string}>};
  confidence: {
    chairmanOpinion: number;
    staffMorale: number;
    fanMorale: number;
    financialStability: number;
    jobSecurity: number;
  };
}
interface Clubs {
  teamById(id: number): {ratingA: number};
  managed(game: Career, id: number): boolean;
  getSquad(id: number, limit: number, game: Career): readonly {id: number}[];
}

export function createManagerReviews({teamById, managed, getSquad}: Clubs) {
  function managerTerms(teamId: number) {
    const rating = clamp(Number(teamById(teamId).ratingA) || 1, 1, 20);
    return {teamId, years: rating >= 18 ? 5 : rating >= 12 ? 4 : 3,
      salary: 5000 + rating * 3500};
  }

  function ensureManager(game: Career) {
    if (!game.manager) {
      const terms = managerTerms(game.teamId);
      // A legacy career past its displayed term gets one final season to review.
      game.manager = {joined: 1, joinedDate: "1996-08-03", years: Math.max(1, terms.years - game.season + 1),
        salary: game.managerSalary ?? terms.salary, history: [], status: "active"};
    }
    game.managerSalary = game.manager.salary;
    return game.manager;
  }

  function managerReview(game: Career) {
    const manager = ensureManager(game);
    const end = game.currentRound === game.fixtures.length;
    const reason = manager.status !== "active" ? manager.status :
      !end ? "active" : manager.years === 1 ? "expiry" : "approach";
    const offers: Offer[] = [];
    if (reason === "active" || reason === "retired") return {reason, offers};
    const c = game.confidence;
    const mean = Math.trunc((c.chairmanOpinion+c.staffMorale+c.fanMorale+c.financialStability)/4);
    const rating = teamById(game.teamId).ratingA || 1;
    // DOS 0x813b0 uses a club field and four manager bytes. Their browser
    // substitutes, the renewal cut-off and candidate weights are estimates.
    const score = Math.min(127, 70 + 3*rating) - 50 + mean;
    const rng = mulberry32(hashSeed(game.teamId, game.seed ^ 0x813b0 ^ game.currentRound));
    if (reason === "approach" && (score < 150 || Math.floor(rng()*50) < 20))
      return {reason, offers};
    if (reason === "expiry" && c.jobSecurity >= 40)
      offers.push({...managerTerms(game.teamId), renewal:true});
    const reputation = Math.floor((mean + c.jobSecurity)/2);
    if (reputation >= 35) {
      // Mid-season offers stay in the same division so no scheduled match is skipped.
      const reserved = new Set(Object.values(game.local?.decisions ?? {}).map(o => o?.teamId));
      const maxRating = rating + Math.floor((reputation-60)/8);
      const pool = (end ? game.divisions.flat() : game.leagueIds)
        .filter(id=>!managed(game,id) && !reserved.has(id) && teamById(id).ratingA <= maxRating
          && getSquad(id,0,game).length >= 16)
        .map(id=>({id,rank:rng()+teamById(id).ratingA/12}))
        .sort((a,b)=>b.rank-a.rank);
      for (const {id} of pool.slice(0,reason==="approach" ? 1 : 3))
        offers.push(managerTerms(id));
    }
    return {reason, offers};
  }

  return { ensureManager, managerReview };
}
