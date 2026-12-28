const assert=require('node:assert/strict');
const path=require('node:path');
global.window={};
for(const name of ['assets/data.js','assets/ground_data.js','engine.js'])
  require(path.resolve(process.argv[2]||'.',name));
const E=window.USM2Engine;
const reload=g=>E.deserializeGame(E.serializeGame(g));
const initial=E.createGame(0,2);
const players=E.getLineup(initial,0).map(p=>p.id);
const extra=E.getSquad(0,0,initial).find(p=>!players.includes(p.id)).id;
for(const id of [...players,extra])initial.playerState[id]={...initial.playerState[id],wage:1000};
const control=reload(initial);
E.advanceRound(control);
assert.equal(control.lastMatch.outcome,'W');
assert.equal(control.lastMatch.winBonusPaid,0);
for(const pct of [0,10,30,50]){
  const g=reload(initial);
  g.tactics.winBonus=pct;
  const round=E.computeRound(g);
  assert.equal(g.finances.ledger.season.playerBonusFines,0);
  round.selectedMatch.participants=[players[1],extra,extra];
  E.applyRound(g,round);
  const expected=12*10*pct;
  assert.equal(g.lastMatch.winBonusPaid,expected);
  assert.equal(g.finances.ledger.week.playerBonusFines,expected);
  assert.equal(g.finances.ledger.season.playerBonusFines,expected);
  assert.equal(control.finances.balance-g.finances.balance,expected);
  const saved=reload(g);
  assert.throws(()=>E.applyRound(saved,round),/pending/);
  assert.equal(saved.finances.balance,g.finances.balance);
}
for(const score of [0,1]){
 const g=reload(initial);g.tactics.winBonus=50;
 const round=E.computeRound(g);
 round.selectedMatch.homeGoals=0;round.selectedMatch.awayGoals=score;
 E.applyRound(g,round);
 assert.equal(g.lastMatch.winBonusPaid,0);
 assert.equal(g.finances.ledger.season.playerBonusFines,0);
}
const g=reload(initial);g.tactics.winBonus=30;
E.arrangeFriendly(g,1,'H');
const f=E.computeRound(g);f.selectedMatch.homeGoals=2;f.selectedMatch.awayGoals=0;
E.applyRound(g,f);
assert.equal(g.finances.ledger.season.playerBonusFines,0);
while(!E.nextCup(g)&&g.currentRound<g.fixtures.length)E.advanceRound(g);
const cup=E.computeRound(g), m=cup.selectedMatch;
const home=m.homeId===0;
m.homeGoals=home?2:0;m.awayGoals=home?0:2;
const before=reload(g);
E.applyRound(g,cup);
const paid=g.lastMatch.winBonusPaid;
assert(paid>0);
assert.equal(g.finances.balance-before.finances.balance,g.lastMatch.gateReceipts-paid);
assert.equal(g.finances.ledger.season.playerBonusFines-before.finances.ledger.season.playerBonusFines,paid);
assert.throws(()=>E.applyRound(g,cup),/pending/);
console.log('Geen premie, 10/30/50%, wissels, verlies, gelijkspel, oefenduel, beker en dubbele verwerking geslaagd.');
// Gebruik dezelfde bewegingsfunctie als de browser met een stilstaand testveld.
const js=require('node:fs').readFileSync(path.resolve(process.argv[2]||'.','app.js'),'utf8');
const sandbox={matchFieldToScreen:(x,y)=>({x,y}),matchFacingFrom:()=>0};
require('node:vm').runInNewContext(js.slice(js.indexOf('  function startBoardSequence('),js.indexOf('  function stopMatchAnim(')),sandbox);
for(const side of [0,1]) {
 const player={team:side,playerId:42,n:7,role:'MID',baseU:.5,baseV:.5,u:.5,v:.5};
 const holder={...player,playerId:25,n:9,u:.1,v:.2};
 const scene={players:[player,holder],ownSide:side,simTime:0,ball:{owner:holder,u:.1,v:.2},tactics:{individualInstructions:{42:'Up'}}};
 const move=(order,marks={})=>{
   sandbox.moveMatchPlayers(scene,{instructions:{42:order},marks},0,false);
   return [player.targetU,player.targetV];
 };
 const dir=side?-1:1;
 const normal=move('Normal');
 assert((move()[0]-normal[0])*dir>0);
 assert((move('Back')[0]-normal[0])*dir<0);
 assert((move('Left')[1]-normal[1])*dir<0);
 assert((move('Right')[1]-normal[1])*dir>0);
 holder.team=1-side;
 assert.deepEqual(move('Man 2 Man',{42:25}),[holder.u-dir*.035,holder.v]);
}
console.log('Looprichting, terugvallen, flankkeuze en mandekking thuis en uit geslaagd.');
