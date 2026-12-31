const assert=require("node:assert/strict");
const path=require("node:path");
global.window={};
for(const file of ["assets/data.js","assets/ground_data.js","engine.js"]) require(path.resolve(process.argv[2]||".",file));
const E=window.USM2Engine;
let g=E.createGame(1);
const next=()=>{const r=g.currentRound;do E.advanceRound(g);while(g.currentRound===r);};
for(let i=0;i<6;i++) {
  assert.equal(E.sponsorComment(g),null);
  next();
}
g=E.deserializeGame(E.serializeGame(g));
assert.equal(g.unsponsoredRounds,6);
for(const [score,sid] of [[65,"D70"],[64,"D71"],[45,"D71"],[44,"D72"]]){
  g.confidence.chairmanOpinion=score;
  assert.equal(E.sponsorComment(g),sid);
}
delete g.unsponsoredRounds;
assert.equal(E.sponsorComment(g),"D72");
g.shirtDeal={...g.shirtOffer,weeks:1};delete g.shirtOffer;
assert.equal(E.sponsorComment(g),null);
next();assert.equal(g.unsponsoredRounds,0);assert(!g.shirtDeal);
next();assert.equal(g.unsponsoredRounds,1);assert.equal(E.sponsorComment(g),null);
console.log("Sponsor warnings, older saves and expiry passed");
const squad=E.createGame(1);
const xi=E.getLineup(squad,1).map(p=>p.id);
const keeper=xi[0];
xi[0]=E.getSquad(1,0,squad).find(p=>!xi.includes(p.id)).id;
assert(E.setLineup(squad,xi));
assert.equal(E.suggestTeamChange(squad).id,keeper);
squad.playerState[keeper].injuredWeeks=2;
assert.notEqual(E.suggestTeamChange(squad)?.id,keeper);
assert.deepEqual(squad.tactics.lineup,xi);
assert(E.suggestFormation(squad).opponent);
squad.friendlies=[{homeId:0,awayId:1}];
assert.equal(E.suggestFormation(squad).opponent,E.teamById(0).name);
squad.friendlies=[];squad.fixtures=[];squad.cups=[];
assert.equal(E.suggestFormation(squad),null);
console.log("Assistant advice, unavailable players, friendlies and no fixture passed");
