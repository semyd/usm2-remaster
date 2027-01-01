import { hashSeed } from "../../core/random";
import type { Random } from "../match/types";

const DAY = 86400000;
type Mode = "group" | "first" | "second" | "replay" | "replayable" | "knockout";
interface Pair { home: number; away: number }
interface CupSlot { key: keyof typeof CUP_SLOTS; slot: number }
interface Cup extends CupSlot {
  name: string;
  next?: {date: string; mode: Mode; round: string; competition: string; pairs: Pair[]} | null;
}
interface Calendar {
  fixtures: {date: string}[];
  divisions: number[][];
  cups?: Cup[];
}
interface PendingDate {
  pending: true;
  date: string;
  competition: string;
  opposition: string;
  score: string;
  round: string;
}

const LEAGUE_MIDWEEKS = [3,11,19,27,35];
function leagueDays(count: number) {
  const weeks = count===46 ? LEAGUE_MIDWEEKS : count===42 ? [19] : [];
  const days=[];
  for(let i=0;i<41;i++) {
    if(count!==38 || ![10,20,30].includes(i)) days.push(i*7);
    if(weeks.includes(i)) days.push(i*7+4);
  }
  return days;
}

// All divisions reuse the same offsets, even after promotion and relegation.
const DAYS_BY_ROUNDS = new Map([38,42,46].map(count => [count, leagueDays(count)]));
const SATURDAYS = leagueDays(0);

export function seasonDate(season: number, index: number, count: number) {
  const first = new Date(Date.UTC(1995+season,7,15));
  const saturday = first.getTime() + (6-first.getUTCDay())*DAY;
  const days = DAYS_BY_ROUNDS.get(count) ?? SATURDAYS;
  return new Date(saturday + days[index]*DAY).toISOString();
}

// Each cup calendar index refers to a free Wednesday.
const CUP_WEEKS = Array.from({length:40},(_,i)=>i).filter(i=>!LEAGUE_MIDWEEKS.includes(i));
const CUP_SLOTS = {
  fa:[8,9,12,13,16,17,19,20,23,24,27,28,31,34],
  lc:[0,1,3,4,7,10,14,18,21,25],
  ec:[2,5,6,11,15,22,26,29,30,32,33],
  cw:[2,5,6,11,15,22,26,29,32],
  ue:[2,5,6,11,15,22,26,29,33]
};
const SUFFIX: Partial<Record<Mode,string>> = {first:" 1st Leg",second:" 2nd Leg",replay:" Replay"};

export function shuffleTeams(ids: number[], rng: Random) {
  const pool=ids.slice();
  for(let i=pool.length-1;i>0;i--) {
    const j=Math.floor(rng()*(i+1));
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  return pool;
}

export function cupSeed(game: {seed: number}, cup: CupSlot) {
  return hashSeed(cup.key.charCodeAt(0)*256+cup.key.charCodeAt(1),game.seed ^ Math.imul(cup.slot+1,7919));
}

export function pendingCupDates(game: Calendar, id: number) {
  const rows: PendingDate[]=[];
  for (const cup of game.cups||[]) {
    if (!cup.next) continue;
    const add=(slot: number, label: string)=>{
      const week=CUP_WEEKS[CUP_SLOTS[cup.key][slot]];
      if (week==null) return;
      const date=new Date(Date.parse(game.fixtures[0].date)+(week*7+4)*DAY).toISOString();
      rows.push({pending:true,date,competition:cup.name+label,opposition:"",score:"",round:""});
    };
    const premier=game.divisions[0].includes(id);
    if (cup.key==="fa" && cup.slot<4 && (premier || game.divisions[1].includes(id))) add(4,"");
    if (cup.key==="lc" && cup.slot<2 && premier) {add(2,"");add(3," 2nd Leg");}
    if (cup.next.mode==="first" && cup.next.pairs.some(p=>p.home===id||p.away===id)) add(cup.slot+1," 2nd Leg");
  }
  return rows;
}

export function scheduleCup(game: Calendar, cup: Cup, pairs: Pair[], mode: Mode, round: string) {
  const week=CUP_WEEKS[CUP_SLOTS[cup.key][cup.slot]];
  const date=new Date(Date.parse(game.fixtures[0].date)+(week*7+4)*DAY).toISOString();
  const suffix=SUFFIX[mode]||"";
  cup.next={date,mode,round,competition:cup.name+" "+round+suffix,pairs};
}

export function buildFixtures(leagueIds: number[], rng: Random, season: number) {
  const list = shuffleTeams(leagueIds, rng);
  const n = list.length;
  const firstHalf: Pair[][] = [];
  let rotate = list;
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const a = rotate[i];
      const b = rotate[n - 1 - i];
      pairs.push((i===0 ? r : i) % 2 === 0 ? { home: a, away: b } : { home: b, away: a });
    }
    firstHalf.push(pairs);
    rotate = [rotate[0], rotate[n - 1], ...rotate.slice(1, n - 1)];
  }
  const rounds = firstHalf.map((pairs, i) => ({ round: i + 1, pairs }));
  firstHalf.forEach((pairs, i) => {
    rounds.push({
      round: firstHalf.length + i + 1,
      pairs: pairs.map((p) => ({ home: p.away, away: p.home }))
    });
  });
  return rounds.map((rd, idx) => ({
    round: rd.round,
    date: seasonDate(season,idx,rounds.length),
    pairs: rd.pairs,
    results: null
  }));
}
