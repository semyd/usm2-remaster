import { teamById, DAY, TEAM_BY_ID } from "../database";
import { clamp } from "../../core/math";
import { managed } from "../career/local";
import { nextCup, cupScore } from "./cups";
import { divisionSchedule, divisionOf } from "./leagues";
import { recordTransaction } from "../finance/accounts";
import { ledgerTotals } from "../finance/bank";
import { groundCapacity, createGround } from "../ground/construction";
import { ensurePlayerState } from "../players/registry";

function nextMatchDay(game) {
  return game.friendlies?.find(f=>!f.score) || nextCup(game)?.next || game.fixtures[game.currentRound];
}

// Limit friendlies to the gap before the next competitive match.
function friendlyDate(game, opponentId) {
  if (!teamById(opponentId) || managed(game,opponentId)) return null;
  const official=nextCup(game)?.next || game.fixtures[game.currentRound];
  if (!official) return null;
  const queued=game.friendlies.filter(f=>!f.score);
  if (queued.some(f=>f.homeId===opponentId || f.awayId===opponentId)) return null;
  const previous=queued.at(-1)?.date || game.lastMatch?.date || game.fixtures[game.currentRound-1]?.date;
  const start=previous ? Date.parse(previous)+3*DAY : Date.parse(game.fixtures[0].date)-7*DAY;
  const end=Date.parse(official.date)-3*DAY;
  const league=divisionSchedule(game,divisionOf(game,opponentId));
  const busy=new Set();
  for (const fx of [...(league?.fixtures||[]), ...(game.cups||[]).flatMap(c=>[...c.rounds,c.next])]) {
    if (fx?.pairs.some(p=>p.home===opponentId || p.away===opponentId)) busy.add(fx.date);
  }
  for (let time=start;time<=end;time+=DAY) {
    const date=new Date(time).toISOString();
    if (!busy.has(date)) return date;
  }
  return null;
}

function arrangeFriendly(game, opponentId, venue) {
  if (!["H","A"].includes(venue) || !Number.isInteger(opponentId) || opponentId===game.teamId || !teamById(opponentId))
    return {error:"Select an opponent first"};
  if (game.friendlies.some(f=>!f.score && (f.homeId===opponentId || f.awayId===opponentId))) return {error:"Friendly already arranged"};
  const date=friendlyDate(game,opponentId);
  if (!date) return {error:"No free date for this opponent before your next competitive match"};
  const homeId=venue==="H"?game.teamId:opponentId;
  const awayId=venue==="H"?opponentId:game.teamId;
  const fixture={competition:"Friendly",round:game.friendlies.length+1,date,homeId,awayId,score:null};
  game.friendlies.push(fixture);
  return {fixture};
}

function applyFriendly(game,computed) {
  const f=nextMatchDay(game), m=computed.selectedMatch;
  if (f?.competition!=="Friendly" || f.date!==computed.fixture.date || f.homeId!==m.homeId || f.awayId!==m.awayId)
    throw new Error("Friendly is no longer pending");
  const isHome=f.homeId===game.teamId;
  const capacity=groundCapacity(isHome?game.ground:createGround(teamById(f.homeId)));
  const price=clamp(Number(game.finances.ticketPrice)||18,5,60);
  const attendance=Math.round(capacity*clamp(0.45+(game.confidence.fanMorale-75)/500-(price-18)*0.012,0.1,0.9));
  const gateReceipts=isHome?attendance*price:0;
  if (gateReceipts) {
    game.finances.balance+=gateReceipts;
    recordTransaction(game,"gateReceipts",gateReceipts);
    game.finances.seasonProfit=ledgerTotals(game.finances.ledger.season).profitLoss;
  }
  // Friendlies do not count towards appearances, bans or league goals.
  for (const row of m.ratings?.[isHome?"home":"away"]||[]) {
    const st=ensurePlayerState(game,row.id);
    if (Number.isFinite(row.condition)) st.condition=clamp(row.condition+5,10,100);
  }
  f.score={homeGoals:m.homeGoals,awayGoals:m.awayGoals};
  const {outcome,scoreline}=outcomeFor(m,game.teamId);
  const {date,round,competition}=f;
  game.lastMatch={...m,date,round,competition,isHome,attendance,gateReceipts,outcome,scoreline,livePlayed:!!m.live};
  game.news.unshift({date,headline:m.homeName+" "+cupScore(m)+" "+m.awayName,body:"Friendly at "+teamById(m.homeId).stadium+"."});
  game.news=game.news.slice(0,12);
  return {seasonOver:false,date,round,results:[m],selectedMatch:game.lastMatch};
}

function getFixturesForTeam(game, teamId, limit) {
  const out = [];
  const league=divisionSchedule(game,divisionOf(game,teamId))||game;
  for (let r = league.currentRound; r < league.fixtures.length; r++) {
    const fx = league.fixtures[r];
    if (!fx || !Array.isArray(fx.pairs)) continue;
    const pair = fx.pairs.find((p) => p.home === teamId || p.away === teamId);
    if (pair) {
      out.push({
        round: fx.round,
        date: fx.date,
        homeId: pair.home,
        awayId: pair.away,
        homeName: (TEAM_BY_ID.get(pair.home) || {}).name || "?",
        awayName: (TEAM_BY_ID.get(pair.away) || {}).name || "?",
        venue: (TEAM_BY_ID.get(pair.home) || {}).stadium || "",
        isHome: pair.home === teamId
      });
      if (limit && out.length >= limit) break;
    }
  }
  for(const cup of game.cups||[]) {
    const fx=cup.next;
    const pair=fx?.pairs.find(p=>p.home===teamId || p.away===teamId);
    if(pair) out.push({round:cup.slot+1,date:fx.date,competition:fx.competition,homeId:pair.home,awayId:pair.away,
      homeName:teamById(pair.home).name,awayName:teamById(pair.away).name,venue:teamById(pair.home).stadium,isHome:pair.home===teamId});
  }
  for (const f of game.friendlies||[]) {
    if (f.score || (teamId!==f.homeId && teamId!==f.awayId)) continue;
    out.push({...f,homeName:teamById(f.homeId).name,awayName:teamById(f.awayId).name,
      venue:teamById(f.homeId).stadium,isHome:f.homeId===teamId});
  }
  out.sort((a,b)=>a.date.localeCompare(b.date));
  return limit?out.slice(0,limit):out;
}

function getNextFixture(game, teamId) {
  return getFixturesForTeam(game, teamId, 1)[0] || null;
}

function outcomeFor(match, teamId) {
  if (!match) return null;
  const isHome = match.homeId === teamId;
  const gf = isHome ? match.homeGoals : match.awayGoals;
  const ga = isHome ? match.awayGoals : match.homeGoals;
  const outcome = gf > ga ? "W" : gf < ga ? "L" : "D";
  return { outcome, gf, ga, scoreline: `${gf}-${ga}` };
}

export { nextMatchDay, outcomeFor, applyFriendly, getNextFixture, friendlyDate,
  arrangeFriendly, getFixturesForTeam };
