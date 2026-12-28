const assert=require('node:assert/strict');
const path=require('node:path');
global.window={};
for(const name of ['assets/data.js','assets/ground_data.js','engine.js'])
  require(path.resolve(process.argv[2]||'.',name));
const E=window.USM2Engine;
const reload=g=>E.deserializeGame(E.serializeGame(g));
function empty(){
  const g=E.createGame(2);
  g.ground.map.fill(E.GROUND_MAP_EMPTY);
  for(const f of E.GROUND_FACILITIES)g.ground.facilities[f.id]=0;
  return g;
}
const income=g=>E.groundMatchdayIncome(g.ground,5000).total;
for(const f of E.GROUND_FACILITIES){
  let g=empty();
  const cost=g.finances.balance-f.cost;
  const start=E.applyFacilityBuild(g,f.id,{row:96,col:10});
  assert(start.ok,f.name);
  const weeks=start.placement.weeks;
  assert.equal(weeks,f.id==="road"?0:Math.max(1,f.cells-1));
  for(let n=weeks;n>0;n--){
    g=reload(g);
    assert.equal(g.ground.buildings[0].weeks,n);
    assert.equal(income(g),0);
    assert.equal(E.outletList(g.ground).length,0);
    assert.deepEqual(E.progressGround(g),n===1?[f.name]:[]);
  }
  assert.deepEqual(E.progressGround(g),[]);
  assert.equal(g.finances.balance,cost);
  assert.equal(income(g)>0,f.id!=="road",f.id);
  delete g.ground.buildings[0].weeks;
  assert.equal(income(reload(g)),income(g));
}
let g=empty();
assert(E.applyFacilityBuild(g,'smallShops',{row:96,col:10}).ok);
assert(!E.applyFacilityBuild(g,'programmes',{row:96,col:11}).ok);
assert(E.applyFacilityBuild(g,'programmes',{row:96,col:17}).ok);
const r=g.currentRound;
do E.advanceRound(g);while(g.currentRound===r);
assert.equal(g.ground.buildings[0].weeks,2);
assert(g.news.some(m=>m.body?.includes('Work completed on Programmes')));
assert(E.demolishFacility(g,g.ground.buildings[0].id).ok);
g=reload(g);
assert.deepEqual(E.progressGround(g),[]);
assert.deepEqual(E.progressGround(g),[]);
assert.equal(E.outletList(g.ground).length,1);
assert(E.applyFacilityBuild(g,'programmes',{row:96,col:11}).ok);
console.log("Ten building types, revenue, costs, occupancy, saves, parallel construction, completion notice and demolition passed.");
