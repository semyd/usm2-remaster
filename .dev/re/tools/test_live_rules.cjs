const assert=require('node:assert/strict');
const path=require('node:path');
global.window={};
for(const name of ['assets/data.js','assets/ground_data.js','engine.js'])
  require(path.resolve(process.argv[2]||'.',name));
const E=window.USM2Engine;
let changed=0,score=0,paired=0;
for(const ownHome of [true,false]){
 const g=E.createGame(0,2);
 const ids=E.getLineup(g,0).map(p=>p.id);
 const bench=E.getSquad(0,0,g).find(p=>!ids.includes(p.id)).id;
 const side=ownHome?'home':'away';
 const start=seed=>E.createLiveMatch(ownHome?0:2,ownHome?2:0,E.createOriginalRng(seed),g);
 for(let seed=1;seed<=64;seed++){
  E.setLineup(g,ids);E.setMentality(g,'balanced');
  const normal=start(seed).advance(90);
  const a=start(seed);
  assert.equal(a.advance(0).events.length,0);
  for(let minute=1;minute<90;minute+=7)a.advance(minute);
  const fullTime=a.advance(90);
  assert.deepEqual(fullTime,normal);
  assert.strictEqual(a.advance(90),fullTime);
  assert.ok(Array.isArray(fullTime.passes));
  assert.equal(Object.hasOwn(JSON.parse(JSON.stringify(fullTime)),"passes"),false);
  const b=start(seed);
  const first=structuredClone(b.advance(45));
  assert.equal(first.possessionFrames.length,45);
  assert.deepEqual(first.events,normal.events.filter(e=>e.minute<=45));
  assert.throws(()=>b.advance(44));
  assert.deepEqual(b.advance(45),first);
  E.setMentality(g,'attacking');
  const final=b.advance(90,g,'demand');
  assert.deepEqual(final.events.filter(e=>e.minute<=45),first.events);
  assert.deepEqual(final.possessionFrames.slice(0,45),first.possessionFrames);
  changed+=JSON.stringify(final.events)!==JSON.stringify(normal.events);
  score+=final.homeGoals!==normal.homeGoals || final.awayGoals!==normal.awayGoals;
  paired++;
  const sub=start(seed);
  const out=sub.advance(36).ratings[side].find(r=>r.role==='FWD' && !r.red);
  if(!out)continue;
  E.setLineup(g,ids.map(id=>id===out.id?bench:id));
  const result=sub.advance(90);
  assert.equal(result.ratings[side].length,12);
  assert(result.ratings[side].find(r=>r.id===out.id).minutes<=36);
  assert(result.ratings[side].find(r=>r.id===bench).minutes<=54);
  assert.equal(result.ratings[side].find(r=>r.id===out.id).goals,out.goals);
  for(const e of result.events){
   const actors=[e.playerId,e.assistId,e.offenderId];
   assert(!actors.includes(e.minute<=36?bench:out.id));
  }
  for(const key of ['home','away']){
   assert.equal(result[key+'Goals'],result.ratings[key].reduce((s,r)=>s+r.goals,0));
   assert.equal(result[key+'Goals'],result.events.filter(e=>e.type==='goal' && e.teamId===result[key+'Id']).length);
  }
 }
}
assert(score>0 && changed>=score);
console.log({paired,changed,score});
const g=E.createGame(0,2);
const players=E.getLineup(g,0).map(p=>p.id);
const reserves=E.getSquad(0,0,g).map(p=>p.id).filter(id=>!players.includes(id));
const m=E.createLiveMatch(0,2,E.createOriginalRng(42),g);
m.advance(10);
const original=players[1];
for(let slot=1;slot<=3;slot++) {
  players[slot]=reserves[slot-1];
  E.setLineup(g,players);
  m.advance(10*slot);
  if(slot===1){
    E.setLineup(g,players.map(id=>id===reserves[0]?original:id));
    assert.throws(()=>m.advance(10),/Invalid substitution/);
  }
}
E.setLineup(g,players.map(id=>id===players[4]?reserves[3]:id));
assert.throws(()=>m.advance(31),/Invalid substitution/);
E.setLineup(g,players);
assert.equal(m.advance(90).ratings.home.length,14);
