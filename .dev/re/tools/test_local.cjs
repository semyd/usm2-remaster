const assert = require("node:assert/strict");
const path = require("node:path");
global.window = {};
for (const file of ["assets/data.js","assets/ground_data.js","engine.js"])
  require(path.resolve(process.argv[2] || ".",file));
const E=window.USM2Engine;
const reload=g=>E.deserializeGame(E.serializeGame(g));
const setup=ids=>E.localCareer(ids.map(teamId=>({name:'Manager '+teamId,teamId,cash:1000000+teamId})));
assert.throws(()=>setup([0,0]));
assert.throws(()=>setup([0]));
assert.throws(()=>setup([0,1,2,3,4,5,6,7,8]));
const pair=E.createGame(0).fixtures[0].pairs.find(p=>p.home===0 || p.away===0);
const opponent=pair.home || pair.away;
let game=setup([0,opponent]);
const player=E.getSquad(opponent,0,game)[0];
assert.equal(E.signPlayer(game,player.id).ok,false);
assert.equal(E.borrowPlayer(game,player.id,4).ok,false);
const loan=E.getSquad(2,0,game)[0];
assert(E.borrowPlayer(game,loan.id,4).ok);
const first=E.getLineup(game,0)[0].id;
assert(E.localTurn(game));
game=reload(game);
assert.equal(game.teamId,opponent);
assert.equal(game.finances.balance,1000000+opponent);
assert(E.getSquad(0,0,game).some(p=>p.id===loan.id));
assert(!E.getSquad(opponent,0,game).some(p=>p.id===loan.id));
assert(!E.localTurn(game));
const result=E.advanceRound(game);
assert(result.selectedMatch);
const match=game.lastMatch;
assert.equal(game.playerState[first].apps,1);
assert.equal(game.history.length,1);
E.switchManager(game,0);
assert.deepEqual([game.lastMatch.homeGoals,game.lastMatch.awayGoals],[match.homeGoals,match.awayGoals]);
assert.notEqual(game.lastMatch.isHome,match.isHome);
assert.equal(game.history.length,1);
assert.equal(game.playerState[loan.id].loan.remaining,3);
console.log('PASS head-to-head, one result, loans, saved handoff and independent clubs');
game=setup([1,2,3]);
const review=E.resignManager(game);
assert(review.offers.length);
assert(review.offers.every(o=>!game.local.order.includes(o.teamId)));
const job=review.offers[0].teamId;
game=E.decideManager(game,job);
assert.deepEqual(game.local.order,[job,2,3]);
E.resignManager(game);
game=E.decideManager(game,'retire');
assert.deepEqual(game.local.order,[2,3]);
E.resignManager(game);
game=E.decideManager(game,'retire');
assert(!game.local);
assert.equal(game.teamId,3);
assert(E.advanceRound(game).selectedMatch);
console.log('PASS changing jobs, retirement and single-manager continuation');
const ids=[0,2,1,7,10,40,67,101];
game=setup(ids);
const staff=ids.flatMap(id=>Object.values(E.switchManager(game,id).staff).flat());
assert.equal(staff.length,48);
assert.equal(new Set(staff).size,staff.length);
game.saveName='Shared career';
let last='',cups=0;
for(let turn=0;turn<650;turn++){
  if(turn%23===0) game=reload(game);
  // Keep the same eight clubs throughout this calendar test.
  game.manager.status='active';
  const r=E.advanceRound(game);
  if(r.handoff)continue;
  if(r.seasonOver)break;
  assert(r.date>=last);
  last=r.date;
  if(game.lastMatch.cupKey)cups++;
}
assert(cups>0);
const balances={};
for(const id of ids){
  E.switchManager(game,id);
  assert.equal(game.history.length,game.fixtures.length);
  assert.equal(game.currentRound,game.fixtures.length);
  assert.equal(new Set(game.history.map(h=>h.date)).size,game.fixtures.length);
  assert.equal(game.managerName,'Manager '+id);
  balances[id]=game.finances.balance;
  game.manager.years=2;
}
for(let i=0;i<8;i++){
  game=reload(E.decideManager(game,'stay'));
  assert.equal(game.season,i<7 ? 1 : 2);
}
assert.equal(game.saveName,'Shared career');
assert.equal(game.archive.length,1);
for(const id of ids){
  E.switchManager(game,id);
  assert.equal(game.currentRound,0);
  assert.equal(game.manager.years,1);
  assert.equal(game.finances.balance,balances[id]);
}
console.log('PASS eight managers, separate payrolls, five divisions, cup dates and shared season rollover');
