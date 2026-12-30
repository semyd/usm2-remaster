const assert = require("node:assert/strict");
const path = require("node:path");
global.window = {};
for (const f of ["assets/data.js","assets/ground_data.js","engine.js"])
  require(path.resolve(process.argv[2]||".",f));
const E=window.USM2Engine;
const reload=g=>E.deserializeGame(E.serializeGame(g));
const squad=(g,id=g.teamId)=>E.getSquad(id,0,g);
const advance=g=>{const r=g.currentRound;do E.advanceRound(g);while(g.currentRound===r);};
const draws=(...numbers)=>({int(n){
  const k=numbers.shift();
  assert(k>=0 && k<n,"Unexpected random draw for range "+n);
  return k;
}});
assert.equal(E.openingBid(1000000,0,draws(0,0)),900000);
assert.equal(E.openingBid(1000000,9,draws(7,2)),972000);
assert.equal(E.openingBid(1000000,10,draws(7,2)),962280);
assert.equal(E.openingBid(1000000,20,draws(7,2)),952560);
assert.equal(E.openingBid(1000000,210,draws(7,2)),777600);
assert.equal(E.roundSignificant(952560,3),952000);
for (const [attempts,threshold] of [90,70,50,20].entries()) {
  const bid={attempts,rawFee:952560,fee:952000};
  assert.equal(E.revisedBid(bid,2000000,1100000,draws(9,threshold)),1057275);
  assert.equal(E.revisedBid(bid,2000000,1100000,draws(9,threshold+1)),0);
  assert.equal(E.revisedBid(bid,2000000,1057274,draws(9,0)),0);
  assert.equal(E.revisedBid(bid,1000000,1100000,draws(9,1)),0);
  assert.equal(E.revisedBid(bid,1000000,1100000,draws(9,0,threshold)),1057275);
}
assert.equal(E.revisedBid({attempts:4},1000000,1100000,draws()),0);
let g=E.createGame(2,1);
delete g.transferOffers;
g=reload(g);
assert.deepEqual(g.transferOffers,[]);
const initial=squad(g);
for (const p of initial) assert(E.setTransferListed(g,p.id,true));
let offer;
for (let i=0;i<12 && !offer;i++) {
  advance(g);
  assert.equal(squad(g).length,initial.length);
  assert.equal(g.transferHistory.length,0);
  offer=g.transferOffers.find(o=>g.transferOffers.some(b=>b.playerId===o.playerId && b.id!==o.id));
}
assert(offer);
const {id,playerId,buyerId,fee,expires}=offer;
const rival=g.transferOffers.find(b=>b.playerId===playerId && b.id!==id);
assert.notEqual(rival.buyerId,buyerId);
const reply=(game,action,amount)=>E.replyToOffer(game,id,action,amount);
const balance=g.finances.balance;
const budget=g.finances.transferBudget;
const pending=g.finances.ledger.pending.transferFees;
const count=squad(g,buyerId).length;
const rejected=reload(g);
assert(reply(rejected,"end").ok);
assert(!reply(rejected,"accept").ok);
assert(rejected.transferOffers.some(o=>o.id===rival.id));
assert.equal(rejected.finances.balance,balance);
const withdrawn=reload(g);
assert(E.setTransferListed(withdrawn,playerId,false));
assert(!withdrawn.transferOffers.some(o=>o.playerId===playerId));
assert(!reply(withdrawn,"accept").ok);
const renewed=reload(g);
assert(E.renewContract(renewed,playerId,10000000,3).ok);
assert(!reply(renewed,"accept").ok);
const expired=reload(g);
while(expired.currentRound<expires) advance(expired);
assert(!expired.transferOffers.some(o=>o.id===id));
assert(!reply(expired,"accept").ok);
assert(squad(expired).some(p=>p.id===playerId));
const small=reload(g);
for(const p of squad(small)){
  if(squad(small).length<=16)break;
  if(p.id!==playerId)small.playerState[p.id].leftClub=true;
}
assert.match(reply(small,"accept").error,/16 permanent/);
const legacy=reload(g);
const saved=legacy.transferOffers.find(x=>x.id===id);
Object.assign(saved,{final:true,agreed:true,fee:1234567});
for (const k of ["attempts","rawFee","value","randomState"]) delete saved[k];
assert.equal(reply(reload(legacy),"accept").fee,1234567);
assert(reply(legacy,"reject").ok);
assert(!reply(legacy,"accept").ok);
assert(legacy.transferOffers.some(x=>x.id===rival.id));
const aged=reload(g);
aged.playerState[playerId].listingTicks=200;
advance(aged);
assert.equal(aged.playerState[playerId].listingTicks,200);
E.setTransferListed(aged,playerId,false);
assert.equal(aged.playerState[playerId].listingTicks,0);
const before=reload(g);
assert(reply(before,"reject").ok);
assert(reply(g,"reject").ok);
assert.deepEqual(before.transferOffers,g.transferOffers);
assert(offer.fee>fee && offer.attempts===1);
const agreed=offer.fee;
assert.equal(agreed,E.roundSignificant(offer.rawFee,3));
assert.equal(offer.expires,expires);
assert.equal(g.finances.balance,balance);
assert.equal(g.finances.transferBudget,budget);
g=reload(g);
const last=reload(g);
const lastBid=last.transferOffers.find(x=>x.id===id);
lastBid.attempts=3;
lastBid.value=1000000;
lastBid.rawFee=lastBid.fee=10000;
for(let seed=1;seed<1000;seed++){
  const random=E.createOriginalRng(seed);
  random.int(10);
  if(random.int(100)<=20){lastBid.randomState=seed;break;}
}
assert(reply(last,"reject").ok);
assert(lastBid.final && lastBid.attempts===4);
assert(reply(last,"reject").ok);
assert(!reply(last,"accept").ok);
assert(last.transferOffers.some(x=>x.id===rival.id));
const lineup=[playerId,...squad(g).filter(p=>p.id!==playerId).slice(0,10).map(p=>p.id)];
assert(E.setLineup(g,lineup));
g.tactics.captainId=playerId;
g.training[playerId]="Pace";
const terms=new Set();
for (let seed=1;seed<1000 && terms.size<3;seed++) {
  const years=1+E.createOriginalRng(seed).int(3);
  if (terms.has(years)) continue;
  const copy=reload(g);
  copy.transferOffers.find(o=>o.id===id).randomState=seed;
  const deal=reply(copy,"accept");
  assert.equal(copy.playerState[deal.player.id].contractWeeks,52*years);
  terms.add(years);
}
assert.equal(terms.size,3);
const signed=g.currentRound;
const sale=reply(g,"accept");
assert(sale.ok,sale.error);
assert([52,104,156].includes(g.playerState[sale.player.id].contractWeeks));
assert(!reply(g,"accept").ok);
assert(!E.replyToOffer(g,rival.id,"accept").ok);
g=reload(g);
assert(!reply(g,"accept").ok);
assert(!g.transferOffers.some(o=>o.playerId===playerId));
assert.equal(g.finances.balance,balance+agreed);
assert.equal(g.finances.transferBudget,budget+agreed);
assert.equal(g.finances.ledger.pending.transferFees,pending+agreed);
assert.equal(g.finances.weeklyWages,E.wageBillFor(g));
assert.equal(g.transferHistory.length,1);
assert.equal(g.transferHistory[0].toId,buyerId);
assert(!squad(g).some(p=>p.id===playerId));
assert.equal(squad(g,buyerId).length,count+1);
assert(squad(g,buyerId).some(p=>p.id===sale.player.id));
assert.deepEqual(g.tactics.lineup.slice(1),lineup.slice(1));
assert(!g.tactics.lineup.includes(playerId));
assert(!g.tactics.captainId && !g.training[playerId]);
advance(g);
assert.equal(g.finances.ledger.week.transferFees,pending+agreed);
while(g.currentRound<g.fixtures.length) advance(g);
assert.equal(g.transferOffers.length,0);
while(!E.advanceRound(g).seasonOver){}
// Exercise the existing four-week expiry boundary with the same completed season.
assert(signed<4 && squad(g,buyerId).length>16);
for (const weeks of [52,104,156]) {
  const season=reload(g);
  season.playerState[sale.player.id].contractWeeks=weeks;
  const next=reload(E.rolloverSeason(season));
  const retained=squad(next,buyerId).some(p=>p.id===sale.player.id);
  assert.equal(retained,weeks>52);
  if (retained) assert.equal(next.playerState[sale.player.id].contractWeeks,weeks-52+signed);
  assert(!squad(next).some(p=>p.id===playerId));
}
console.log("Incoming bids, DOS pricing, repeat bids, legacy offers, deadlines, board veto, one-time payment and next-season squads passed.");
