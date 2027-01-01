import { TEAM_BY_ID, DATA, teamById } from "../database";
import { createOriginalRng, hashSeed, mulberry32 } from "../../core/random";
import { managed, peerLeague } from "../career/local";
import { seasonDate, buildFixtures } from "./calendar";
import { observePlayers } from "./cups";
import { applyResult, blankRow } from "./standings";
import { simulateMatch } from "../match/simulators";
import { recordMatch, applyPlayerResults } from "../players/results";

function buildLeagueIds(selectedId) {
  const selected = TEAM_BY_ID.get(selectedId) || DATA.teams[0];
  // English clubs (TEAMN ids 0..113) carry their division at offset 87:
  // 0 Premiership (20 clubs), 1-3 Football League (24 each), 4 Conference
  // (22). Use the complete real division so every selectable team plays in
  // its proper league.
  if (selected.id <= 113) {
    const div = Number(selected.division) || 0;
    const ids = DATA.teams
      .filter((t) => t.id <= 113 && (Number(t.division) || 0) === div)
      .map((t) => t.id);
    if (ids.length >= 2 && ids.length % 2 === 0) return ids;
  }
  const pool = selected.id <= 113
    ? DATA.teams.filter((t) => t.id <= 113)
    : DATA.teams.filter((t) => t.id >= 114);
  const others = pool
    .filter((t) => t.id !== selected.id)
    .slice()
    .sort((a, b) => (b.ratingA * 100 + b.ratingB) - (a.ratingA * 100 + a.ratingB) || a.id - b.id)
    .slice(0, Math.min(19, Math.max(0, pool.length - 1)));
  return [selected.id, ...others.map((t) => t.id)];
}

// Keep division changes in the career and preserve the source database.
function initialDivisions() {
  return [0,1,2,3,4].map(d=>DATA.teams.filter(t=>t.id<=113 && Number(t.division)===d).map(t=>t.id));
}

function divisionOf(game,id) {
  const d = game?.divisions?.findIndex(ids=>ids.includes(Number(id))) ?? -1;
  return d<0 ? teamById(id)?.division : d;
}

function divisionSchedule(game,div) {
  return game.otherLeagues?.[div] || (divisionOf(game,game.teamId)===div ? game : null);
}

function syncDivisions(game) {
  const date = game.fixtures[game.currentRound-1]?.date;
  if (!date) return;
  game.otherLeagues.forEach((league,division)=>{
    if (!league) return;
    while (league.fixtures[league.currentRound]?.date <= date) {
      const fixture = league.fixtures[league.currentRound++];
      const rng = createOriginalRng(hashSeed(division+200,game.seed ^ fixture.round));
      const full=[];
      fixture.results = fixture.pairs.map(({home,away})=>{
        const match=simulateMatch(home,away,rng,game);
        recordMatch(game,match);
        if(game.local) full.push(match);
        observePlayers(game,match,fixture);
        const {homeGoals,awayGoals}=match;
        applyResult(game.table,home,away,homeGoals,awayGoals);
        return {homeId:home,awayId:away,homeGoals,awayGoals};
      });
      if (game.local) {
        const played=full.filter(m=>managed(game,m.homeId)||managed(game,m.awayId));
        if (played.length) {
          applyPlayerResults(game,played,false,division);
          peerLeague(game,fixture,full);
        }
      }
    }
  });
}

function initDivisions(game) {
  // Older careers reused the starting year every season.
  if (!game.divisions && game.season>1 && game.fixtures[0]?.date?.startsWith("1996-")) {
    const dates = new Map();
    game.fixtures.forEach((f,i)=>{
      const date = seasonDate(game.season,i,game.fixtures.length);
      dates.set(f.date,date);
      f.date=date;
    });
    for (const item of [...game.history,...game.news,game.lastMatch]) {
      if (item && dates.has(item.date)) item.date=dates.get(item.date);
    }
  }
  game.divisions ||= initialDivisions();
  game.archive ||= [];
  game.sponsors ||= [];
  if (game.otherLeagues) return;
  const own = divisionOf(game,game.teamId);
  game.otherLeagues = game.divisions.map((ids,d)=>{
    if (d===own || own===255) return null;
    for (const id of ids) game.table[id] = blankRow();
    const fixtures = buildFixtures(ids,mulberry32(hashSeed(200+d,game.seed)),game.season);
    return {fixtures,currentRound:0};
  });
  syncDivisions(game);
}

// Two home-and-away semi-finals followed by a single final.
function promotionPlayoff(game,ids,division) {
  const rng = createOriginalRng(hashSeed(300+division,game.seed));
  const ties = [];
  function tie(a,b,final=false) {
    const legs = [];
    let margin = 0;
    for (const [home,away] of (final ? [[a,b]] : [[b,a],[a,b]])) {
      const match=simulateMatch(home,away,rng,game);
      recordMatch(game,match);
      const {homeGoals,awayGoals}=match;
      legs.push({home,away,homeGoals,awayGoals});
      margin += (home===a?1:-1)*(homeGoals-awayGoals);
    }
    const penalties = margin===0;
    const winner = penalties ? (rng()<0.5?a:b) : (margin>0?a:b);
    ties.push({legs,penalties,winner});
    return winner;
  }
  const winner = tie(tie(ids[0],ids[3]),tie(ids[1],ids[2]),true);
  return {division,winner,ties};
}

function cupRecord(cup,id) {
  if(!cup) return "";
  if(cup.winner===id) return "W";
  if(cup.runnerUp===id) return "RU";
  if(cup.records) return cup.records[id]||"";
  const round=[...(cup.rounds||[]),cup.next].reverse().find(r=>r?.pairs.some(p=>p.home===id||p.away===id))?.round;
  return round ? round.replace("Round ","R").replace("Quarter-Final","QF").replace("Semi-Final","SF").replace("Final","F") : "";
}

function finishLeagues(game) {
  if (game.seasonSummary) return game.seasonSummary;
  if (game.currentRound!==game.fixtures.length) throw new Error("The season is still in progress");
  const standings = game.divisions.map((_ids,d)=>tableRows(game,d).map(({team,...r},i)=>({id:team.id,position:i+1,...r})));
  const playoffs = [], next = game.divisions.map(ids=>ids.slice());
  const moves = [];
  if (game.teamId<=113) [3,3,4,1].forEach((count,d)=>{
    const lower = standings[d+1];
    const up = lower.slice(0,count===1?1:count-1).map(r=>r.id);
    if (count>1) {
      const playoff = promotionPlayoff(game,lower.slice(count-1,count+3).map(r=>r.id),d+1);
      playoffs.push(playoff);
      up.push(playoff.winner);
    }
    standings[d].slice(-count).forEach(({id},i)=>{
      const promoted = up[i];
      next[d][next[d].indexOf(id)] = promoted;
      next[d+1][next[d+1].indexOf(promoted)] = id;
      moves.push({id,from:d,to:d+1},{id:promoted,from:d+1,to:d});
    });
  });
  const cups=(game.cups||[]).map(c=>({
    key:c.key,name:c.name,winner:c.winner,runnerUp:c.runnerUp,
    records:["fa","lc"].includes(c.key)?Object.fromEntries(game.divisions.flat().map(id=>[id,cupRecord(c,id)])):null
  }));
  game.seasonSummary = {season:game.season,standings,playoffs,moves,next,cups};
  for (const rows of standings) {
    const id=rows[0].id;
    if (!managed(game,id)) continue;
    const winner=id===game.teamId ? game : game.local.clubs[id];
    winner.trophies ||= [];
    winner.trophies.push({season:game.season,title:"League Champions",key:"league"});
  }
  return game.seasonSummary;
}

function tableRows(game,division) {
  return (game.divisions?.[division] || game.leagueIds).map((id) => {
    const row = game.table[id] || blankRow();
    return {
      team: TEAM_BY_ID.get(id) || { id, name: `Club ${id}`, nickname: "", stadium: "" },
      p: row.p, w: row.w, d: row.d, l: row.l,
      gf: row.gf, ga: row.ga, gd: row.gf - row.ga, pts: row.pts
    };
  }).sort((a, b) =>
    b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.team.name.localeCompare(b.team.name)
  );
}

export { divisionOf, tableRows, divisionSchedule, finishLeagues, initialDivisions,
  buildLeagueIds, initDivisions, syncDivisions, cupRecord };
