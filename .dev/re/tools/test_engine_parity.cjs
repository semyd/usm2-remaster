// Fixed Build 261 snapshots with the English release assets. No asset data is stored.
const assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const path=require("node:path");
const root=path.resolve(process.argv[2]||".");
global.window={};
for(const name of ["assets/data.js","assets/commentary_data.js","assets/ground_data.js","engine.js","assets/formations_data.js"])
  require(path.join(root,name));
const E=window.USM2Engine;
const hashes={};
for(const key of ["api","instant","live","career"]) hashes[key]=createHash("sha256");
function record(key,value){hashes[key].update(JSON.stringify(value)+"\n");}
record("api",Object.keys(E).sort());
for(const f of E.FORMATIONS) record("api",E.formationPositions(f.label));
let count=0;
for(let seed=1;seed<=64;seed++){
  const g=E.createGame(seed%2,seed);
  const round=E.computeRound(g);
  count+=round.results.length;
  record("instant",round.results);
  const {homeId,awayId}=round.selectedMatch;
  const rng=E.createOriginalRng(seed);
  const match=E.createLiveMatch(homeId,awayId,rng,g);
  const half=match.advance(45);
  record("live",[half,half.passes,rng.getState()]);
  const full=match.advance(90);
  record("live",[full,full.passes,rng.getState()]);
}
let g=E.createGame(1,19960817);
for(let i=0;i<8;i++){
  E.advanceRound(g);
  const raw=E.serializeGame(g);
  record("career",raw);
  g=E.deserializeGame(raw);
}
const actual=Object.fromEntries(Object.entries(hashes).map(([k,v])=>[k,v.digest("hex")]));
console.log(count,"Instant fixtures, 64 Live fixtures and eight career steps");
assert.deepEqual(actual,
{
  api: '0edb5ef82c20f2de056e5e41fa9c4a638bf5df87da858fa0f41a1c23fc4c8a97',
  instant: 'e962cfb7cecdcea0e4ce909d25f57f58ab879095ed69cd9dece1e675d1835040',
  live: '1b1dc2dd2ad4c8650800f34c0e6f5330c121b707c5f54e399c18f9a7c6b64402',
  career: 'f2390edb48dcc5b3b3827f2e620b5e2a4a075fabbfc17269e5f309bf668db40a'
}
);
