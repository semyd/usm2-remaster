import type { Finances } from "../finance/bank";
import type { Player } from "../../models/player";
import type { Team } from "../match/types";

export interface Footballer extends Player { club: number; first: string; surname: string }
export interface Bid {
  id: string;
  playerId: number;
  buyerId: number;
  date: string;
  expires: number;
  fee: number;
  rawFee?: number;
  value?: number;
  attempts?: number;
  randomState?: number;
  final?: boolean;
}
export interface Terms {
  contract: number;
  wages: number;
  signingFee: number;
  clubFee: number;
  games?: number;
  extra?: number;
}
export interface State {
  apps: number;
  form: number;
  attrBoosts: number[];
  leftClub?: boolean;
  insured?: boolean;
  movedSeason?: number;
  injuredWeeks?: number;
  suspendedWeeks?: number;
  wage?: number;
  contract?: string;
  contractWeeks?: number;
  contractRounds?: number;
  listingTicks?: number;
  listed?: boolean;
  listPrice?: number;
  loan?: {remaining: number; wage: number; club: number};
  appearanceFee?: {remaining: number; extra: number};
}
interface Observer {
  scouting?: Record<number, {playerId?: number; clubName?: string; division?: string}>;
}
export interface Game extends Observer {
  teamId: number;
  seed: number;
  season: number;
  currentRound: number;
  fixtures: {date: string}[];
  lastMatch?: {date: string};
  divisions: number[][];
  leagueIds: number[];
  playerState: Record<number, State>;
  newPlayers: Footballer[];
  clubRecords?: Record<number, {finances: {transferBudget: number}}>;
  local?: {clubs: Record<number, Observer>};
  marketBalances?: Record<number, number>;
  marketHistory?: {date: string; season: number; round: number; fromId: number; toId: number;
    playerId: number; previousId: number; fee: number}[];
  transferHistory: {date: string; season: number; round: number; playerId: number; text: string}[];
  transferOffers: Bid[];
  preference?: Record<number, boolean>;
  finances: Finances & { transferBudget: number; weeklyWages: number};
  tactics: {
    lineup?: number[] | null;
    winBonus?: number;
    captainId?: number;
    fkTakerId?: number;
    cornerTakerId?: number;
    penaltyTakerId?: number;
    individualInstructions?: Record<number, unknown>;
    marks?: Record<number, number>;
  };
  training: Record<number, unknown>;
  coachAssignments?: Record<number, number>;
  loans?: {id: number}[];
  news: {date: string; headline: string; body: string}[];
}
export interface Result {
  homeId: number;
  homeGoals: number;
  awayGoals: number;
  winner?: number;
  pens?: {home: number; away: number};
  ratings?: {home: {id: number}[]; away: {id: number}[]};
  participants?: number[];
}
export interface Context {
  managed(game: Game, id: number): boolean;
  divisionOf(game: Game, id: number): number;
  getSquad(id: number, limit: number, game: Game): Footballer[];
  evaluatePlayer(p: Footballer, game: Game): {
    rating: number; roleIndex: number; wageDemand: number; valuation: number; signingFee: number;
  };
  ensureGame(game: Game): void;
  ensurePlayerState(game: Game, id: number): State;
  teamById(id: number): Team;
  playerById(id: number, game: Game): Footballer | null;
  cashAvailable(game: Game): number;
  outcomeFor(match: Result, id: number): {outcome: string};
  recordTransaction(game: Game, key: "transferFees" | "playerBonusFines", amount: number): void;
}
