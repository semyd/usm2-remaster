import { teamById, DATA } from "../database";
import { createOriginalRng, hashSeed } from "../../core/random";
import { peerCup, earliestLeague, managed } from "../career/local";
import { updateBoardConfidence } from "../club/board";
import { settlePhone } from "../club/phone";
import { shuffleTeams, cupSeed, scheduleCup } from "./calendar";
import { outcomeFor } from "./fixtures";
import { tableRows } from "./leagues";
import { blankRow, applyResult } from "./standings";
import { recordTransaction } from "../finance/accounts";
import { ledgerTotals } from "../finance/bank";
import { homeGate } from "../finance/tickets";
import { shootout } from "../match/shootout";
import { simulateMatch } from "../match/simulators";
import { playerById } from "../players/registry";
import { recordMatch, applyPlayerResults } from "../players/results";
import { winPayment } from "../transfers/index";

function drawCup(game,cup,entrants) {
  const pool=shuffleTeams(entrants,createOriginalRng(cupSeed(game,cup)));
  // FA Cup 70 -> 40 -> 20, League Cup 72 -> 44. Higher divisions enter later.
  const byes = cup.slot===0 ? ({fa:10,lc:16}[cup.key]||0) : 0;
  cup.through=pool.splice(0,byes);
  const pairs=[];
  for(let i=0;i<pool.length;i+=2) pairs.push({home:pool[i],away:pool[i+1]});
  const fa=cup.key==="fa", lc=cup.key==="lc";
  const mode=fa && cup.slot<12 ? "replayable" :
    (lc ? [0,2,7].includes(cup.slot) : !fa && pool.length>2) ? "first" : "knockout";
  const round=pool.length===2?"Final":pool.length===4?"Semi-Final":pool.length===8?"Quarter-Final":
    fa?"Round "+(cup.slot/2+1):lc?"Round "+([0,2,4,5].indexOf(cup.slot)+1):"Last "+pool.length;
  scheduleCup(game,cup,pairs,mode,round);
}

function groupDraw(game,cup) {
  const pairs=[];
  for(const [group,ids] of cup.groups.entries()) {
    const order=[[0,1,2,3],[2,0,3,1],[0,3,1,2]][cup.slot%3];
    for(let i=0;i<4;i+=2) {
      const [a,b]=order.slice(i,i+2).map(j=>ids[j]);
      pairs.push({home:cup.slot<3?a:b,away:cup.slot<3?b:a,group});
    }
  }
  scheduleCup(game,cup,pairs,"group","Group "+(cup.slot+1));
}

function initCups(game,previous) {
  game.trophies ||= [];
  game.cups=[];
  if(game.teamId>113) return;
  const [prem,one,two,three,conference]=game.divisions;
  const ranked=previous?.standings[0].map(r=>r.id) ||
    prem.slice().sort((a,b)=>teamById(b).ratingA-teamById(a).ratingA || a-b);
  const champion=ranked[0];
  const fa=previous?.cups?.find(c=>c.key==="fa");
  const holder=[fa?.winner,fa?.runnerUp,...ranked].find(id=>id!=null && id!==champion);
  const leagueWinner=previous?.cups?.find(c=>c.key==="lc")?.winner;
  const qualifiers=[...new Set([leagueWinner,...ranked])].filter(id=>id!=null && id!==holder && id!==champion).slice(0,3);
  const foreign=shuffleTeams(DATA.teams.filter(t=>t.division===255).map(t=>t.id),createOriginalRng(hashSeed(517,game.seed)));
  /** @type {["fa" | "lc" | "ec" | "cw" | "ue", string, number[]][]} */
  const draws = [
    ["fa","FA Cup",[...two,...three,...conference]],
    ["lc","League Cup",[...one,...two,...three]],
    ["ec","Champions Cup",[champion,...foreign.splice(0,15)]],
    ["cw","Cup Winners Cup",[holder,...foreign.splice(0,31)]],
    ["ue","UEFA Cup",[...qualifiers,...foreign.splice(0,29)]]
  ];
  for(const [key,name,ids] of draws) {
    const cup={key,name,slot:0,rounds:[],through:[],winner:null};
    game.cups.push(cup);
    if(key==="ec") {
      const pool=shuffleTeams(ids,createOriginalRng(cupSeed(game,cup)));
      cup.groups=[0,4,8,12].map(i=>pool.slice(i,i+4));
      cup.table=Object.fromEntries(ids.map(id=>[id,blankRow()]));
      groupDraw(game,cup);
    } else drawCup(game,cup,ids);
  }
}

function decideCupTie(pair,match,mode,rng) {
  const {home,away}=pair;
  const score={home,away,homeGoals:match.homeGoals,awayGoals:match.awayGoals};
  if(mode==="group" || mode==="first") return score;
  let diff=score.homeGoals-score.awayGoals+(pair.carry||0);
  if(!diff && mode==="replayable") return score;
  if (match.live && match.extraTime) {
    if (match.possessionFrames.length!==120) throw new Error("Extra time is still in progress");
    score.extraTime=true;
  } else if(!diff) {
    score.extraTime=true;
    for(let minute=91;minute<=120;minute++) {
      const roll=rng();
      if(roll>=0.028) continue;
      const isHome=roll<0.014;
      const key=isHome?"homeGoals":"awayGoals";
      score[key]++;
      diff+=isHome?1:-1;
      const side=isHome?"home":"away";
      const candidates=match.ratings?.[side]?.filter(r=>r.role!=="GK" && !r.red && !r.injured) || [];
      const scorer=candidates[Math.floor((roll%0.014)/0.014*candidates.length)];
      if(scorer) scorer.goals++;
      if(match.stats?.[side]) match.stats[side].shotsOn=(match.stats[side].shotsOn||0)+1;
      match.events?.push({type:"goal",minute,teamId:isHome?home:away,playerId:scorer?.id,text:"Extra time"});
    }
  }
  if(mode==="second") score.aggregate=[score.homeGoals+pair.previousAway,score.awayGoals+pair.previousHome];
  if(!diff) {
    score.pens=match.live && match.extraTime?match.pens:shootout(rng);
    diff=score.pens.home-score.pens.away;
  }
  score.winner=diff>0?home:away;
  return score;
}

// Observe completed matches only. Scouting consumes no random draws.
function observePlayers(game,match,fixture,score=match) {
  if (!game.scouting) return;
  for (const id of game.staff.scouts) {
    const job=game.scouting[id];
    if (!job?.watch) continue;
    const player=playerById(job.playerId,game);
    if (!player || game.playerState[player.id]?.leftClub) continue;
    const home=match.homeId===player.club;
    if (!home && match.awayId!==player.club) continue;
    const row=match.ratings?.[home?"home":"away"]?.find(r=>r.id===player.id);
    if (!row) continue;
    const opponent=home?match.awayId:match.homeId;
    const records=job.observations ||= [];
    if (records.some(r=>r.date===fixture.date && r.opponent===opponent)) continue;
    records.push({date:fixture.date,opponent,home,competition:fixture.competition||"League",
      score:home?score.homeGoals+"-"+score.awayGoals:score.awayGoals+"-"+score.homeGoals,
      rating:row.rating,goals:row.goals,assists:row.assists,yellow:row.yellow,red:row.red,injured:row.injured});
    records.sort((a,b)=>a.date.localeCompare(b.date));
    if (records.length>12) records.shift();
    const average=records.reduce((sum,r)=>sum+r.rating,0)/records.length;
    job.note="Average performance: "+average.toFixed(1)+" ("+records.length+" watched)";
  }
}

function playCupRound(game,cup,selected=null) {
  const fixture=cup.next, {pairs,mode,round}=fixture;
  const rng=createOriginalRng(cupSeed(game,cup)^0x172b);
  const returns=[];
  fixture.scores=pairs.map(pair=>{
    const {home,away}=pair;
    const own=selected && (home===game.teamId || away===game.teamId);
    const m=own?selected:simulateMatch(home,away,rng,game);
    const score=decideCupTie(pair,m,mode,rng);
    observePlayers(game,m,fixture,score);
    if(own || game.local) Object.assign(m,score);
    recordMatch(game,m);
    peerCup(game,m,cup,fixture,own);
    if(mode==="group") applyResult(cup.table,home,away,score.homeGoals,score.awayGoals);
    else if(score.winner!=null) cup.through.push(score.winner);
    else returns.push(mode==="first" ?
      {home:away,away:home,carry:score.awayGoals-score.homeGoals,previousHome:score.homeGoals,previousAway:score.awayGoals} :
      {home:away,away:home});
    return score;
  });
  cup.rounds.push(fixture);
  cup.next=null;
  cup.slot++;
  if(mode==="group") {
    if(cup.slot<6) return groupDraw(game,cup);
    cup.through=cup.groups.flatMap(leagueIds=>tableRows({leagueIds,table:cup.table}).slice(0,2).map(r=>r.team.id));
  }
  if(returns.length) return scheduleCup(game,cup,returns,mode==="first"?"second":"replay",round);
  if(mode==="replayable") cup.slot++;
  if(cup.through.length===1) {
    cup.winner=cup.through[0];
    cup.runnerUp=pairs[0].home===cup.winner?pairs[0].away:pairs[0].home;
    const other=game.local?.clubs[cup.winner];
    if(other) other.trophies.push({season:game.season,title:cup.name,key:cup.key});
    if(cup.winner===game.teamId) game.trophies.push({season:game.season,title:cup.name,key:cup.key});
    return;
  }
  if(cup.key==="fa" && cup.slot===4) cup.through.push(...game.divisions[0],...game.divisions[1]);
  if(cup.key==="lc" && cup.slot===2) cup.through.push(...game.divisions[0]);
  drawCup(game,cup,cup.through);
}

function nextCup(game) {
  const deadline=earliestLeague(game);
  return (game.cups||[]).filter(c=>c.next && (!deadline || c.next.date<deadline))
    .sort((a,b)=>a.next.date.localeCompare(b.next.date))[0];
}

function progressCups(game) {
  for(let cup=nextCup(game);cup;cup=nextCup(game)) {
    if(cup.next.pairs.some(p=>managed(game,p.home) || managed(game,p.away))) break;
    playCupRound(game,cup);
  }
}

function cupScore(score) {
  if(!score) return "";
  let text=score.homeGoals+"-"+score.awayGoals;
  if(score.extraTime) text+=" AET";
  if(score.aggregate) text+=" Agg "+score.aggregate.join("-");
  if(score.pens) text+=" Pens "+score.pens.home+"-"+score.pens.away;
  return text;
}

function cupMatchDay(game,cup) {
  const f=cup.next;
  const pair=f.pairs.find(p=>p.home===game.teamId || p.away===game.teamId);
  const m=simulateMatch(pair.home,pair.away,createOriginalRng(cupSeed(game,cup)^0x7d26),game);
  return {seasonOver:false,cupKey:cup.key,fixture:{...f,round:cup.slot+1},selectedMatch:m,results:[m]};
}

function applyCupMatch(game,computed) {
  const cup=nextCup(game),m=computed.selectedMatch;
  if(!cup || cup.key!==computed.cupKey || cup.next.date!==computed.fixture.date)
    throw new Error("Cup fixture is no longer pending");
  const {date,round}=cup.next;
  playCupRound(game,cup,m);
  postCup(game,m,cup,computed.fixture,false);
  if (game.local) game.local.ready=[];
  progressCups(game);
  return {seasonOver:false,date,round,results:[m],selectedMatch:game.lastMatch};
}

function postCup(game,m,cup,{date,competition,round},counted) {
  const bet=settlePhone(game,m,date);
  const isHome=m.homeId===game.teamId, fin=game.finances;
  const {attendance,receipts:gateReceipts}=isHome ? homeGate(game,"Cup") : {attendance:0,receipts:0};
  if(gateReceipts) {
    fin.balance+=gateReceipts;
    recordTransaction(game,"gateReceipts",gateReceipts);
    fin.seasonProfit=ledgerTotals(fin.ledger.season).profitLoss;
  }
  const winBonusPaid=winPayment(game,m);
  if (winBonusPaid) {
    fin.balance-=winBonusPaid;
    recordTransaction(game,"playerBonusFines",winBonusPaid);
    fin.seasonProfit=ledgerTotals(fin.ledger.season).profitLoss;
  }
  const result=outcomeFor(m,game.teamId);
  if(m.winner!=null) result.outcome=m.winner===game.teamId?"W":"L";
  updateBoardConfidence(game,result);
  if (!counted) applyPlayerResults(game,[m],cup.key);
  game.lastMatch={...m,bet,date,competition,round,isHome,winBonusPaid,gateReceipts,attendance,outcome:result.outcome,
    scoreline:result.scoreline,livePlayed:!!m.live,cupKey:cup.key};
  const verdict=m.winner!=null ? teamById(m.winner).name+(cup.winner!=null?" win the "+cup.name+".":" advance.") :
    (m.homeGoals===m.awayGoals && cup.next?.mode==="replay"?"A replay is required.":"");
  game.news.unshift({date,headline:m.homeName+" "+cupScore(m)+" "+m.awayName,
    body:competition+". "+verdict,cupResult:{homeId:m.homeId,awayId:m.awayId,homeGoals:m.homeGoals,awayGoals:m.awayGoals}});
  game.news=game.news.slice(0,12);
}

export { observePlayers, nextCup, cupScore, progressCups, postCup, initCups, cupMatchDay,
  applyCupMatch };
