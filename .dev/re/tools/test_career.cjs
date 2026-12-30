// Run from the project root using node .dev/re/tools/test_career.cjs [seasons] [club] [build-directory].
const assert = require('node:assert/strict');
const path = require('node:path');
global.window = {};
const n = Number(process.argv[2]||20), club = Number(process.argv[3]||0);
assert(Number.isInteger(n) && n>0);
const root = path.resolve(process.argv[4]||'.');
for (const file of ['assets/data.js','assets/ground_data.js','engine.js']) require(path.join(root,file));
const E=window.USM2Engine;
const reload=g=>E.deserializeGame(E.serializeGame(g));
// Legacy saves lacked parallel divisions and repeated 1996 every season.
const legacy=E.createGame(club);
delete legacy.cups;
for(let i=0;i<5;i++) E.advanceRound(legacy);
legacy.season=2;
delete legacy.divisions;
delete legacy.otherLeagues;
delete legacy.archive;
delete legacy.sponsors;
const migrated=reload(legacy);
assert.equal(migrated.currentRound,5);
assert.equal(migrated.archive.length,0);
assert.equal(migrated.lastMatch.date,migrated.fixtures[4].date);
assert(migrated.fixtures[0].date.startsWith("1997-"));
for(let d=0;d<5;d++) {
  const league=E.divisionSchedule(migrated,d);
  assert(league.currentRound>0);
  assert(E.tableRows(migrated,d).every(r=>r.p===league.currentRound));
}
let cupGames=0, replays=0, extraTime=0, penalties=0;
function checkCups(game){
  assert.equal(game.cups.length,5);
  const dates=new Set();
  for(const d of game.divisions.keys()) {
    for(const f of E.divisionSchedule(game,d).fixtures) for(const p of f.pairs)
      for(const id of [p.home,p.away]) dates.add(id+"@"+f.date);
  }
  for(const cup of game.cups){
    assert.equal(cup.next,null);
    assert(Number.isInteger(cup.winner));
    assert.notEqual(cup.winner,cup.runnerUp);
    assert.equal(cup.rounds.at(-1).scores[0].winner,cup.winner);
    assert.equal(cup.rounds.at(-1).pairs.length,1);
    const eliminated=new Set();
    if(cup.groups) assert(Object.values(cup.table).every(r=>r.p===6));
    let lastDate='';
    for(const round of cup.rounds){
      assert(round.date>lastDate);
      lastDate=round.date;
      for(const [i,pair] of round.pairs.entries()){
        const score=round.scores[i];
        cupGames++;
        for(const id of [pair.home,pair.away]){
          assert(Number.isInteger(id) && E.teamById(id));
          assert(!eliminated.has(id));
          const key=id+"@"+round.date;
          assert(!dates.has(key),cup.key+" duplicate fixture "+key);
          dates.add(key);
        }
        if(round.mode==="replay") replays++;
        if(score.extraTime) extraTime++;
        if(score.pens){
          penalties++;
          assert(score.extraTime && score.pens.home!==score.pens.away);
          assert.equal(score.winner,score.pens.home>score.pens.away?pair.home:pair.away);
        }
        if(score.winner!=null) eliminated.add(score.winner===pair.home?pair.away:pair.home);
        else assert(['first','group','replayable'].includes(round.mode));
      }
    }
    assert.equal(eliminated.size,{fa:113,lc:91,ue:31,cw:31,ec:7}[cup.key]);
  }
}
let successors=0;
let game=E.createGame(club), games=0, size=0, last='', changes=0, playoffs=0;
assert.throws(()=>E.rolloverSeason(game),/progress/);
game.scouting={[game.staff.scouts[0]]:{playerId:47,watch:'1-0'}};
game.sponsors=[2,6];
game.ticketPrices={terraces:{League:17}};
game.managerName='Test Manager';
game.finances.ticketPrice=17;
for(let season=1;season<=n;season++){
  assert.equal(game.season,season);
  assert.equal(game.archive.length,season-1);
  assert.equal(game.currentRound,0);
  assert.deepEqual(game.divisions.map(d=>d.length),[20,24,24,24,22]);
  assert.deepEqual(game.divisions.flat().sort((a,b)=>a-b),Array.from({length:114},(_,i)=>i));
  const own=E.divisionOf(game,club);
  assert.deepEqual(game.leagueIds,game.divisions[own]);
  assert.equal(new Date(game.fixtures[0].date).getUTCFullYear(),1995+season);
  assert.equal(new Date(game.fixtures[0].date).getUTCDay(),6);
  assert(game.fixtures[0].date>last);
  for(const d of game.divisions.keys()){
    const league=E.divisionSchedule(game,d),ids=game.divisions[d],seen=new Set();
    assert.equal(league.fixtures.length,2*(ids.length-1));
    for(const [i,fx] of league.fixtures.entries()){
      assert(!i || fx.date>league.fixtures[i-1].date);
      assert.deepEqual(new Set(fx.pairs.flatMap(p=>[p.home,p.away])),new Set(ids));
      for(const p of fx.pairs)seen.add(p.home+'-'+p.away);
    }
    assert.equal(seen.size,ids.length*(ids.length-1));
  }
  while(game.currentRound<game.fixtures.length){
    if(game.currentRound===8){
      const other=reload(game);
      E.advanceRound(other);E.advanceRound(game);
      assert.deepEqual(other.table,game.table);
      assert.deepEqual(other.finances,game.finances);
      game=other;
    }else E.advanceRound(game);
  }
  assert.equal(E.advanceRound(game).seasonOver,true);
  last=game.fixtures.at(-1).date;
  game=reload(game);
  checkCups(game);
  const sum=E.finishLeagues(game);
  assert.equal(sum.cups.length,5);
  assert.equal(sum.moves.length,22);
  assert.equal(new Set(sum.moves.map(m=>m.id)).size,22);
  assert.equal(sum.playoffs.length,3);
  for(const p of sum.playoffs){
    assert.equal(p.winner,p.ties[2].winner);
    assert.deepEqual(p.ties.map(t=>t.legs.length),[2,2,1]);
    assert(sum.next[p.division-1].includes(p.winner));
    playoffs+=5;
  }
  for(const d of game.divisions.keys()){
    const l=E.divisionSchedule(game,d),rows=E.tableRows(game,d);
    assert.equal(l.currentRound,l.fixtures.length);
    assert(rows.every(r=>r.p===l.fixtures.length && r.p===r.w+r.d+r.l && r.pts===r.w*3+r.d));
    assert.equal(rows.reduce((s,r)=>s+r.gf-r.ga,0),0);
    for(const f of l.fixtures){assert.equal(f.results.length,f.pairs.length);games+=f.results.length;}
    for(const id of game.divisions[d])assert(E.getSquad(id,0,game).length>=16,'Squad too small '+id);
  }
  size=Math.max(size,E.serializeGame(game).length);
  assert(size<5000000);
  if(season===1){game.finances.balance=0;game.finances.transferBudget=0;game.finances.loanMonths=0;}
  // This is a fixed-club endurance test. Check refusal before simulating a
  // successor in the test fixture only, keeping every club record intact.
  const review=E.managerReview(game);
  if(review.reason==="expiry" && !review.offers.some(o=>o.renewal)){
    assert.throws(()=>E.rolloverSeason(game),/Invalid job offer/);
    const retired=E.decideManager(reload(game),"retire");
    assert.equal(retired.manager.status,"retired");
    assert.throws(()=>E.advanceRound(retired),/decision/);
    const successor=E.createGame(club);
    game.manager={...successor.manager,joined:season+1,years:successor.manager.years+1};
    game.confidence=successor.confidence;
    game.managerName="Successor "+(++successors);
    console.log("Contract not renewed after season",season);
  }
  const next=reload(E.rolloverSeason(game));
  for(const m of sum.moves)assert.equal(E.divisionOf(next,m.id),m.to);
  for(const key of ['scouting','sponsors','ticketPrices','managerName','ground','staff','training','confidence','transferHistory'])assert.deepEqual(next[key],game[key],key);
  for(const key of ['balance','transferBudget','loan','loanMonths','deposit','ticketPrice'])assert.equal(next.finances[key],game.finances[key],key);
  assert.deepEqual(next.archive.at(-1),sum);
  assert.deepEqual(next.trophies,game.trophies);
  assert(next.cups.find(c=>c.key==="ec").groups.flat().includes(sum.standings[0][0].id));
  const to=E.divisionOf(next,club);
  if(to!==own)changes++;
  console.log('Season',season,game.fixtures[0].date.slice(0,10),'division',own,'position',sum.standings[own].find(r=>r.id===club).position,'next division',to);
  game=next;
}
console.log({club,seasons:n,successors,matches:games,playoffs,divisionChanges:changes,maxSaveSize:size,cupGames,replays,extraTime,penalties});
