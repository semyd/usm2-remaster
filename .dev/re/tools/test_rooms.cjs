const assert=require("node:assert/strict");
const path=require("node:path");
global.window={};
for(const file of ["assets/data.js","assets/ground_data.js","engine.js"]) require(path.resolve(process.argv[2]||".",file));
const E=window.USM2Engine;
let g=E.createGame(2);
const reload=()=>{g=E.deserializeGame(E.serializeGame(g));};
const next=()=>{const r=g.currentRound;do E.advanceRound(g);while(g.currentRound===r);};
for(const league of g.divisions.keys()){
  const sched=E.divisionSchedule(g,league);
  for(const id of g.divisions[league]){
    const venues=sched.fixtures.map(f=>f.pairs.some(p=>p.home===id)?"H":"A").join("");
    assert(!/HHHH|AAAA/.test(venues),venues);
  }
}
assert.deepEqual(E.pendingCupDates(g,2).map(f=>f.competition).sort(),["FA Cup","League Cup","League Cup 2nd Leg"]);
const balance=g.finances.balance;
assert(E.signBoards(g,11));assert(!E.signBoards(g,11));
assert.equal(g.finances.balance,balance);
assert.equal(E.boardDeals(g)[0].weekly,2250);
for(let week=1;week<=7;week++){
  next();reload();
  assert.equal(g.finances.ledger.season.advertising,week*2250);
  assert.equal(g.boardWeeks[11]||0,7-week);
}
assert(g.shirtOffer);
g.shirtDeal={...g.shirtOffer};delete g.shirtOffer;
next();assert.equal(g.finances.ledger.week.sponsorship,g.shirtDeal.weekly);
assert.equal(g.finances.ledger.week.advertising,0);
for(let id=0;id<60;id++) E.signBoards(g,id);
const used=E.boardDeals(g).reduce((n,d)=>n+d.count,0);
assert.equal(used,24);
assert(!E.signBoards(g,70));
for(const f of E.GROUND_FACILITIES){
  for(const row of [96,97]){
    g=E.createGame(2);
    g.ground.map.fill(E.GROUND_MAP_EMPTY);
    g.ground.facilities[f.id]=0;
    const at={row,col:10,rotation:0};
    const price=g.finances.balance;
    const res=E.applyFacilityBuild(g,f.id,at);
    assert(res.ok,f.name);assert.equal(res.placement.cells.length,f.cells);
    assert(!E.applyFacilityBuild(g,f.id,at).ok);
    reload();assert.equal(g.finances.balance,price-f.cost);
    for(const c of res.placement.cells)assert.equal(E.buildingAtCell(g,c.row,c.col).id,res.placement.id);
    assert(E.demolishFacility(g,res.placement.id).ok);
    assert(g.ground.map.every(v=>v===E.GROUND_MAP_EMPTY));
  }
}
console.log("Alle divisies, bekerdata, reclamecapaciteit, betalingen en tien bouwtypen op even en oneven rijen geslaagd.");

g=E.createGame(2);
const bar=E.outletList(g.ground).find(o=>o.id==="bars");
assert(bar);
g.ground.prices={[bar.key]:{Beer:210}};
reload();
while(!g.ground.sales?.length) next();
const day=g.ground.sales.at(-1);
assert.equal(day[bar.key].Beer[1],210);
assert(day[bar.key].Beer[0]>0);
assert.equal(g.finances.lastFacilityIncome,g.finances.ledger.week.merchandiseCatering);
assert.equal(g.finances.lastFacilityIncome,g.finances.lastFacilityLines.reduce((sum,r)=>sum+r.amount,0));
console.log("Opslag van prijzen en boeking van de thuisverkoop geslaagd.");
