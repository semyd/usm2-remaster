const assert=require('node:assert/strict');
const path=require('node:path');
global.window={};
for(const name of ['assets/data.js','assets/ground_data.js','engine.js'])
  require(path.resolve(process.argv[2]||'.',name));
const E=window.USM2Engine;
const reload=g=>E.deserializeGame(E.serializeGame(g));
const old=E.createGame(2);
delete old.friendlies;
const legacy=JSON.parse(JSON.stringify(old));
delete legacy.cups;
assert(E.arrangeFriendly(reload(legacy),0,"H").fixture);
let g=reload(old);
assert.deepEqual(g.friendlies,[]);
const initial=E.computeRound(g);
const opening=E.getNextFixture(g,2);
for(const id of [null,2,-1,999999]) assert(E.arrangeFriendly(g,id,'A').error);
assert(E.arrangeFriendly(g,0,'Z').error);
const home=E.arrangeFriendly(g,0,'H').fixture;
assert.equal(home.awayId,0);
assert(E.arrangeFriendly(g,0,'A').error);
const away=E.arrangeFriendly(g,1,'A').fixture;
assert(away.date>home.date && away.date<opening.date);
assert(E.arrangeFriendly(g,3,'A').error);
assert.equal(E.getNextFixture(g,0).date,home.date);
assert.deepEqual(E.getFixturesForTeam(g,2,3).map(f=>f.date),[home.date,away.date,opening.date]);
assert.throws(()=>E.applyRound(g,initial),/friendly/);
g=reload(g);
for (const fx of [home,away]) {
  const match=E.computeRound(g);
  assert(match.friendly);
  assert.equal(match.fixture.date,fx.date);
  assert.deepEqual(E.computeRound(g).selectedMatch,match.selectedMatch);
  const before=reload(g);
  E.applyRound(g,match);
  const last=g.lastMatch;
  assert.equal(last.competition,'Friendly');
  assert.equal(last.date,fx.date);
  assert.equal(last.gateReceipts>0,fx.homeId===g.teamId);
  assert.equal(g.finances.balance-before.finances.balance,last.gateReceipts);
  assert.equal(g.finances.ledger.season.gateReceipts-before.finances.ledger.season.gateReceipts,last.gateReceipts);
  for(const key of ['currentRound','fixtures','cups','table','history','otherLeagues'])
    assert.deepEqual(g[key],before[key],key);
  for(const [id,st] of Object.entries(g.playerState)) {
    assert.equal(st.apps||0,before.playerState[id]?.apps||0);
    assert.equal(st.goals||0,before.playerState[id]?.goals||0);
  }
  g=reload(g);
  assert.throws(()=>E.applyRound(g,match),/no longer pending/);
}
assert.deepEqual(E.getNextFixture(g,2),opening);
assert.equal(E.advanceRound(g).date,opening.date);
assert.equal(g.currentRound,1);
let count=0;
while(!E.computeRound(g).seasonOver){
  const next=E.nextMatchDay(g);
  const last=g.lastMatch.date;
  const f=E.arrangeFriendly(g,0,'A').fixture;
  if(f) {
    assert(f.date>last && f.date<next.date);
    E.advanceRound(g);
    assert.equal(E.nextMatchDay(g).date,next.date);
    count++;
  }
  assert.equal(E.advanceRound(g).date,next.date);
}
assert(count>0);
assert(E.arrangeFriendly(g,0,'H').error);
assert.deepEqual(E.rolloverSeason(g).friendlies,[]);
console.log('Friendlies, legacy saves, duplicate bookings, ledger, calendar and season rollover passed',count);
