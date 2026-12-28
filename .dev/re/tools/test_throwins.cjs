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
const totals={Short:0,Long:0,near:0,far:0};
for (const home of [true,false]) for (const style of ['Short','Long']) {
 const game=E.createGame(0,2);
 game.tactics.setPieces={throwIn:style};
 for(let seed=1;seed<=32;seed++){
  const m=E.simulateLiveMatch(home?0:2,home?2:0,E.createOriginalRng(seed*97319),game);
  const throws=m.events.filter(e=>e.kind==='throwIn');
  assert.equal(throws.length,m.passes.filter(p=>p.out).length);
  assert.equal(m.stats.home.passesOut,m.stats.away.throwIns);
  assert.equal(m.stats.away.passesOut,m.stats.home.throwIns);
  const players=['home','away'].flatMap((key,team)=>m.ratings[key].map((r,i)=>({n:i+1,role:r.role,playerId:r.id,team,u:.5,v:.5})));
  for (const e of throws){
   const pass=m.passes[e.passIndex];
   const side=pass.home?1:0;
   assert.equal(e.teamId,pass.home?m.awayId:m.homeId);
   assert.equal(e.minute,pass.minute);
   assert.equal(e.passerId,pass.from);
   assert.equal(pass.interceptor,null);
   assert.deepEqual(pass.out,{u:e.u,v:e.v});
   assert(e.v===0 || e.v===1);
   assert(e.targetU>0 && e.targetU<1 && e.targetV>0 && e.targetV<1);
   assert.equal(e.long,style==='Long' && e.teamId===0);
   assert.notEqual(e.playerId,e.receiverId);
   const length=Math.hypot(e.targetU-e.u,(e.targetV-e.v)*.66);
   assert(e.long?length>.14:length<=.106);
   totals[e.long?'Long':'Short']++;
   totals[e.v?'near':'far']++;
   const scene={players,match:m,ball:{u:.5,v:.5},passCursor:0};
   assert(view.startEventVisual(scene,e));
   assert.equal(scene.ball.flight.kind,'out');
   assert.equal(scene.ball.flight.toV,e.v);
   view.resolveMatchFlight(scene);
   assert.equal(scene.ball.flight.kind,'throwIn');
   assert.equal(scene.ball.flight.team,side);
   assert.equal(scene.ball.flight.fromV,e.v);
   view.resolveMatchFlight(scene);
   assert.equal(scene.ball.owner.playerId,e.receiverId);
   assert.equal(scene.possessionTeam,side);
  }
 }
}
assert(Object.values(totals).every(v=>v>0));
console.log('Ingooien over 128 wedstrijden',totals);
