const assert=require("node:assert/strict");
const path=require("node:path");
const root=path.resolve(process.argv[2]||".");
global.window={};
for(const f of ["assets/data.js","assets/ground_data.js","assets/commentary_data.js","engine.js"]) require(path.join(root,f));
const E=window.USM2Engine;
const pool=window.USM2_COMMENTARY_PLAIN;
assert(pool.length>0);
function run(lines) {
  window.USM2_COMMENTARY_PLAIN=lines;
  const game=E.createGame(1,19960817);
  const instant=E.computeRound(game).results;
  const live=Array.from({length:64},(_,i)=>{
    const rng=E.createOriginalRng(i+1);
    const m=E.createLiveMatch(1,55,rng,game).advance(90);
    return [m,rng.getState()];
  });
  return JSON.stringify([instant,live],(key,v)=>key==="text"?undefined:v);
}
const expected=run(pool);
for (const lines of [undefined,[],["Short test"],pool.slice(0,256)]) {
  assert(run(lines)===expected,"Commentary changed simulation at length "+lines?.length);
}
console.log("Commentary independence passed for 10 Instant and 64 Live matches");
