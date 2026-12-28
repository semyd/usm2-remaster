// Dwing een gelijkspel af in de eerste bekerwedstrijd van een aparte testcarrière.
const assert=require("node:assert/strict");
const path=require("node:path");
global.window={};
const root=path.resolve(process.argv[2]||".");
for (const file of ["assets/data.js","assets/ground_data.js","engine.js"]) require(path.join(root,file));
const E=window.USM2Engine;
const g=E.createGame(0,2);
const turn=(mode,seed,carry=0)=>{
  const fixture={mode,pairs:[{home:0,away:2,carry}]};
  return E.createLiveMatch(0,2,E.createOriginalRng(seed),g,null,fixture);
};
for(const mode of ['group','first','replayable']){
 const sim=turn(mode,1);
 assert(!sim.advance(90).extraTime);
 assert.throws(()=>sim.advance(91),RangeError);
}
let decisions=0,penalties=0;
for(let seed=1;seed<=64;seed++){
 const reg=turn('group',seed).advance(90);
 const carry=reg.awayGoals-reg.homeGoals;
 const sim=turn('second',seed,carry);
 const result=sim.advance(90);
 assert(result.extraTime);
 assert.deepEqual(result.regulation,[reg.homeGoals,reg.awayGoals]);
 assert.deepEqual(result.events,reg.events);
 const half=structuredClone(sim.advance(105));
 sim.advance(120);
 assert.deepEqual(result.events.filter(e=>e.minute<=105),half.events);
 assert.equal(result.stats.home.passes+result.stats.away.passes,480);
 const copy=structuredClone(result);
 assert.deepEqual(sim.advance(120),copy);
 const fast=turn('second',seed,carry);
 fast.advance(90);
 assert.deepEqual(fast.advance(120),copy);
 const diff=result.homeGoals-result.awayGoals+carry;
 if(diff) {decisions++;assert(!result.pens)}
 else {
   penalties++;
   const p=result.pens;
   assert.notEqual(p.home,p.away);
   assert.equal(p.home,p.kicks.filter((v,i)=>v&&i%2===0).length);
   assert.equal(p.away,p.kicks.filter((v,i)=>v&&i%2===1).length);
 }
 const other=turn('second',seed,carry+1);
 assert(!other.advance(90).extraTime);
}
assert(decisions&&penalties);
console.log({decisions,penalties});
const game=E.createGame(0);
while(!E.nextCup(game))E.advanceRound(game);
const first=E.computeRound(game);
first.selectedMatch.homeGoals=first.selectedMatch.awayGoals=0;
E.applyRound(game,first);
while(!E.nextCup(game))E.advanceRound(game);
const c=E.computeRound(game);
assert.equal(c.fixture.mode,'replay');
const {homeId,awayId}=c.selectedMatch;
let verified=false;
for(let seed=1;seed<=256;seed++){
 const sim=E.createLiveMatch(homeId,awayId,E.createOriginalRng(seed),game,null,c.fixture);
 if(!sim.advance(90).extraTime)continue;
 const match=sim.advance(120);
 if(!match.pens)continue;
 c.results=[match];c.selectedMatch=match;
 const round=game.currentRound;
 const expected=structuredClone(match.pens);
 E.applyRound(game,c);
 const saved=E.deserializeGame(E.serializeGame(game));
 assert.equal(saved.currentRound,round);
 assert.deepEqual(saved.lastMatch.pens,expected);
 assert.equal(saved.lastMatch.winner,expected.home>expected.away?homeId:awayId);
 assert.equal(saved.lastMatch.possessionFrames.length,120);
 assert.throws(()=>E.applyRound(game,c),/pending/);
 verified=true;break;
}
assert(verified);
const js=require("node:fs").readFileSync(path.join(root,"app.js"),"utf8");
const vm=require("node:vm");
for (const from of [28,90,105,120]) {
 const m={extraTime:from>=90},calls=[];
 const scope={advanceLive:(live,end)=>{calls.push(end);m.extraTime=true;}};
 vm.runInNewContext(js.slice(js.indexOf('  function completeLiveMinutes('),js.indexOf('  function updateLiveCurrency(')),scope);
 const live={simulation:true,liveResult:m,minute:from};
 scope.completeLiveMinutes(live);
 assert.equal(live.minute,120);
 assert.deepEqual(calls,from<90?[90,120]:[120]);
}
