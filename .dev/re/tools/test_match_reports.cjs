const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");
const root = path.resolve(process.argv[2] || ".");
global.window = {};
for (const name of ["assets/data.js","assets/ground_data.js","engine.js"]) require(path.join(root,name));
const E=window.USM2Engine;
const js=fs.readFileSync(path.join(root,"app.js"),"utf8");
const view={Engine:E};
for (const [start,end] of [["const MATCH_PITCHES","function matchDetailsHtml"],["function liveStatsAt","function liveStatsHtml"]]) {
  vm.runInNewContext(js.slice(js.indexOf(start),js.indexOf(end)),view);
}
const g=E.createGame(0,2);
const states=new Set();
for (let round=1;round<=5;round++) {
  const pitch=view.matchPitch({homeId:0,awayId:2},{round});
  states.add(pitch.quality);
  assert.equal(pitch.image,({Wet:"matchwet",Muddy:"matchmud",Icy:"matchice",Firm:"matchscr",Good:"matchscr"})[pitch.quality]);
  assert(pitch.weather.toLowerCase().includes(pitch.quality.toLowerCase()));
}
assert.equal(states.size,5);
const capacity=view.matchCapacity(2,g);
g.ground.stands[0].cap+=500;
assert.equal(view.matchCapacity(2,g),capacity);
assert.equal(view.matchCapacity(0,g),E.groundCapacity(g.ground));
let games=0,penalties=0,saves=0;
for(let seed=1;seed<=64;seed++){
  const game=E.createGame(0,seed);
  if (seed % 2 === 0) game.tactics.penaltyTakerId=E.getLineup(game,0)[9].id;
  for(const m of E.computeRound(game).results){
    games++;
    for(const [side,opp] of [["home","away"],["away","home"]]){
      const events=m.events.filter(e=>e.teamId===m[side+"Id"]);
      const goals=events.filter(e=>e.type==="goal");
      const stopped=events.filter(e=>e.kind==="save");
      assert.equal(goals.length,m[side+"Goals"]);
      assert(goals.length+stopped.length<=m.stats[side].shotsOn);
      for(const e of stopped){
        assert(m.ratings[opp].some(r=>r.id===e.keeperId && r.role==="GK"));
        saves++;
      }
      for(const e of events.filter(e=>e.penalty)){
        assert(e.playerId!=null && e.assistId==null);
        assert(e.type==="goal" || e.kind==="save");
        if (e.teamId === game.teamId && game.tactics.penaltyTakerId != null) {
          assert.equal(e.playerId,game.tactics.penaltyTakerId);
        }
        penalties++;
      }
    }
  }
  const sim=E.createLiveMatch(0,2,E.createOriginalRng(seed),game);
  const mid=structuredClone(sim.advance(45).stats);
  const end=sim.advance(90);
  assert.deepEqual(JSON.parse(JSON.stringify(view.liveStatsAt(end,45))),mid);
  assert.equal(view.liveStatsAt(end,0).home.possession,50);
  const tie={mode:"second",pairs:[{home:0,away:2,carry:end.awayGoals-end.homeGoals}]};
  const cup=E.createLiveMatch(0,2,E.createOriginalRng(seed),game,null,tie);
  const ninety=structuredClone(cup.advance(90).stats);
  assert.deepEqual(JSON.parse(JSON.stringify(view.liveStatsAt(cup.advance(120),90))),ninety);
  for(const [side,opp] of [["home","away"],["away","home"]]){
    assert.equal(end.stats[side].saves,end.stats[opp].shotsOn-end[opp+"Goals"]);
  }
}
assert(saves && penalties);
console.log({games,penalties,saves,live:64,pitches:states.size});
