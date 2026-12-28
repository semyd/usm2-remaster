const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const vm=require('node:vm');
const root=path.resolve(process.argv[2]||'.');
global.window={};
for(const name of ['assets/data.js','assets/ground_data.js','engine.js'])require(path.join(root,name));
const E=window.USM2Engine;
const js=fs.readFileSync(path.join(root,'app.js'),'utf8');
const view={matchFieldToScreen:(x,y)=>({x,y}),matchFacingFrom:()=>0};
vm.runInNewContext(js.slice(js.indexOf('  function startBoardSequence('),js.indexOf('  function stopMatchAnim(')),view);
const g=E.createGame(0,2);
const ids=E.getLineup(g,0).map(p=>p.id);
const reserve=E.getSquad(0,0,g).find(p=>!ids.includes(p.id)).id;
const results={short:0,long:0,passes:0,stolen:0,saves:0};
for (const home of [true,false]) for(let seed=1;seed<=64;seed++){
  const side=home?'home':'away';
  for(const style of ['short','long']){
    E.setLineup(g,ids);
    g.tactics.passing=style;
    const sim=E.createLiveMatch(home?0:2,home?2:0,E.createOriginalRng(seed),g);
    const first=sim.advance(40),prefix=structuredClone(first.passes);
    const out=first.ratings[side].find(r=>r.role==='MID'&&!r.red).id;
    E.setLineup(g,ids.map(id=>id===out?reserve:id));
    const m=sim.advance(90);
    assert.deepEqual(m.passes.slice(0,prefix.length),prefix);
    assert.equal(m.passes.length,360);
    assert(!Object.keys(m).includes("passes"));
    let homeFrames=0;
    for(const pass of m.passes){
      assert(![pass.from,pass.to,pass.interceptor].includes(pass.minute<=40?reserve:out));
      assert.notEqual(pass.from,pass.to);
      if (pass.home===(pass.interceptor==null && !pass.out))homeFrames++;
    }
    assert.equal(m.stats.home.possession,Math.round(100*homeFrames/360));
    for (const [a,b] of [['home','away'],['away','home']]){
      const t=m.stats[a],op=m.stats[b];
      assert.equal(t.completed+t.passesOut+op.interceptions,t.passes);
      assert(t.saves<=op.shotsOn-m[b+'Goals']);
      results.passes+=t.passes;results.stolen+=t.interceptions;results.saves+=t.saves;
    }
    results[style]+=m.stats[side].completed/m.stats[side].passes;
  }
}
assert(results.short>results.long);
for(const key of ['short','long'])results[key]=Math.round(results[key]*1000/128)/10;
const passer={playerId:1,team:0,u:.3,v:.5},mate={playerId:2,team:0,u:.6,v:.5},rival={playerId:3,team:1,u:.47,v:.5};
const scene={match:{passes:[{from:1,to:2,interceptor:3}]},players:[passer,mate,rival],ball:{owner:passer},passCursor:0};
assert(view.recordedPass(scene,passer));
assert.equal(scene.ball.flight.targetPlayer,rival);
view.resolveMatchFlight(scene);
assert.equal(scene.ball.owner,rival);
assert.equal(scene.possessionTeam,1);
console.log(results);
const club=E.createGame(0,2);
const keeper=E.getLineup(club,0)[0];
E.setLineup(club,E.getLineup(club,0).map(p=>p.id));
const value=keeper.attrs[0];
let weak=0,strong=0;
try {
  for(let seed=1;seed<=48;seed++){
    keeper.attrs[0]=10;
    weak+=E.simulateLiveMatch(0,2,E.createOriginalRng(seed*79871),club).awayGoals;
    keeper.attrs[0]=95;
    strong+=E.simulateLiveMatch(0,2,E.createOriginalRng(seed*79871),club).awayGoals;
  }
} finally {keeper.attrs[0]=value;}
assert(strong<weak);
console.log('Goals conceded with low and high goalkeeper ratings',weak,strong);
