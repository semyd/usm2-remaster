import type { Player, PlayerState, Role } from "../../models/player";
import type { Tactics } from "./board";
import type { shootout } from "./shootout";


// Shared identity used as the key for both passing and scoring decisions.
export interface MatchRow {
  id: number;
  role: Role;
}

export interface Team { id: number; name: string; ratingA: number; ratingB: number }
export interface Selection {
  player: Player & { first: string; surname: string };
  role: Role;
  state: PlayerState | null;
}
export interface Power {
  roles: Selection[];
  attack: number;
  defense: number;
  totals: { gk: number; def: number; mid: number; fwd: number; total: number };
}
export type Taker = "cornerTakerId" | "penaltyTakerId" | "fkTakerId";
export interface MatchGame {
  teamId: number;
  tactics: Tactics & Partial<Record<Taker,number>> & {
    tackling?: string;
    passing?: string;
    marks?: Record<number,number>;
    setPieces?: { throwIn?: string };
    offsideTrap?: boolean;
  };
  local?: { clubs: Record<number,{ tactics: Tactics }> };
}
export interface Context {
  teamPower(id: number, game: MatchGame): Power;
  TEAM_BY_ID: ReadonlyMap<number, Team>;
  ensureTeamState(game: MatchGame, id: number): { aggression: number };
  riggedSide(game: MatchGame, home: number, away: number): number | null;
}
export interface Random {
  (): number;
  int?(range: number): number;
  getState?(): number;
}
export interface Referee { name: string; rating: number }
export interface CupFixture {
  mode: string;
  pairs: { home: number; away: number; carry?: number }[];
}
export interface RatingRow extends MatchRow {
  name: string;
  rating: number;
  goals: number;
  assists: number;
  yellow: number;
  red: number;
  injured: number;
  condition: number;
}
export interface LiveRow extends RatingRow {
  minutes: number;
  drain: number;
  substitute?: boolean;
}
export interface MatchEvent {
  minute: number;
  type: "goal" | "red" | "yellow" | "injury" | "chance";
  text: string;
  teamId: number;
  playerId?: number | null;
  assistId?: number | null;
  keeperId?: number;
  penalty?: boolean;
  kind?: "throwIn" | "shotoff" | "save" | "corner" | "offside" | "penalty" | "foul";
  stat?: "throwIn" | "shotOff" | "shotOn" | "goal" | "corner" | "offside" | "penalty" | "freekick" | "red" | "yellow" | "injury";
  takerId?: number;
  foulWord?: string;
  offenderId?: number | null;
  offenderTeamId?: number;
  passerId?: number;
  passIndex?: number;
  receiverId?: number;
  long?: boolean;
  u?: number;
  v?: number;
  targetU?: number;
  targetV?: number;
}
export interface Pass {
  from: number;
  to: number;
  interceptor: number | null;
  out?: { u: number; v: number };
}

export interface TeamStats {
  shotsOn: number;
  shotsOff: number;
  freeKicks: number;
  corners: number;
  possession: number;
  fouls: number;
  yellow: number;
  red: number;
  injuries: number;
}
export interface LiveStats extends TeamStats {
  passes: number;
  completed: number;
  interceptions: number;
  passesOut: number;
  throwIns: number;
  saves: number;
}
export interface MatchResult {
  homeId: number;
  awayId: number;
  homeName: string;
  awayName: string;
  homeGoals: number;
  awayGoals: number;
  xgHome: number;
  xgAway: number;
  referee: Referee;
  events: MatchEvent[];
  stats: { home: TeamStats; away: TeamStats };
  ratings: { home: RatingRow[]; away: RatingRow[] };
}
export interface LiveResult extends MatchResult, ExtraTime {
  live: true;
  possessionFrames: number[];
  stats: { home: LiveStats; away: LiveStats };
  ratings: { home: Omit<LiveRow,"drain">[]; away: Omit<LiveRow,"drain">[] };
  passes: (Pass & {minute: number; home: boolean})[];
}
export interface ExtraTime {
  extraTime?: boolean;
  regulation?: [number,number];
  pens?: ReturnType<typeof shootout>;
}
