const assert=require("node:assert/strict");
const path=require("node:path");
global.window={};
for(const file of ["assets/data.js","assets/ground_data.js","engine.js"])
  require(path.resolve(process.argv[2]||".",file));
const E=window.USM2Engine;
const reload=g=>E.deserializeGame(E.serializeGame(g));
const draws=(...values)=>({int(n){
  const value=values.shift();
  assert(value>=0 && value<n);
  return value;
}});
const award=(form,...rolls)=>E.tribunalFee(123499,{contractWeeks:0,form},draws(...rolls));
assert.equal(E.tribunalFee(123499,{contractWeeks:1},draws()),0);
assert.equal(award(39,80),0);
assert.equal(award(39,79,19),97400);
assert.equal(award(40,50),0);
assert.equal(award(40,49,0),74000);
const g=E.createGame(2);
const squad=(g,id)=>E.getSquad(id,0,g);
const clubs=g.divisions.flat();
const sizes=new Map(clubs.map(id=>[id,squad(g,id).length]));
const original=reload(g);
for(let i=0;i<10;i++){
  E.advanceRound(g);
  E.advanceRound(original);
}
assert(g.marketHistory.length>0);
assert.deepEqual(g.marketHistory,original.marketHistory);
assert.deepEqual(g.marketBalances,original.marketBalances);
assert.equal(Object.values(g.marketBalances).reduce((a,b)=>a+b,0),0);
assert.equal(g.transferHistory.length,0);
const net={};
for(const tr of g.marketHistory.slice().reverse()){
  assert(tr.fee>0);
  assert(![tr.fromId,tr.toId].includes(g.teamId));
  assert.notEqual(tr.fromId,tr.toId);
  assert(g.playerState[tr.previousId].leftClub);
  assert(squad(g,tr.toId).some(p=>p.id===tr.playerId));
  assert(!squad(g,tr.fromId).some(p=>p.id===tr.previousId));
  assert([52,104,156].includes(g.playerState[tr.playerId].contractWeeks));
  sizes.set(tr.fromId,sizes.get(tr.fromId)-1);
  sizes.set(tr.toId,sizes.get(tr.toId)+1);
  assert(sizes.get(tr.fromId)>=16 && sizes.get(tr.toId)<=26);
  net[tr.fromId]=(net[tr.fromId]||0)+tr.fee;
  net[tr.toId]=(net[tr.toId]||0)-tr.fee;
}
assert.deepEqual(g.marketBalances,net);
for(const id of clubs) assert.equal(squad(g,id).length,sizes.get(id));
// A manager taking a job inherits the new employer's net transfer cash once.
const changing=reload(g);
const job=E.resignManager(changing).offers[0];
assert(job);
const adjustment=changing.marketBalances[job.teamId]=-15000;
const opening=E.createGame(job.teamId).finances;
const appointed=reload(E.decideManager(changing,job.teamId));
assert.equal(appointed.finances.balance,opening.balance+adjustment);
assert.equal(appointed.finances.transferBudget,opening.transferBudget+adjustment);
assert.equal(appointed.marketBalances[job.teamId],undefined);
const p=squad(g,g.teamId)[0];
g.playerState[p.id].contractWeeks=1;
delete g.playerState[p.id].contractRounds;
const round=g.currentRound;
while(g.currentRound===round) E.advanceRound(g);
assert.equal(g.playerState[p.id].contractWeeks,0);
assert(g.playerState[p.id].listed);
const buyerId=g.leagueIds.find(id=>id!==g.teamId && squad(g,id).length<26);
const bid={playerId:p.id,id:"expired",buyerId,fee:200000,value:123499,expires:g.currentRound+2};
g.transferOffers=[bid,{...bid,id:"rival"}];
const respond=(game,action="end")=>E.replyToOffer(game,bid.id,action);
const balance=g.finances.balance;
const pending=g.finances.ledger.pending.transferFees;
const budget=g.finances.transferBudget;
let forced=false,declined=false;
for(let seed=1;seed<100 && !(forced&&declined);seed++){
  bid.randomState=seed*13007;
  const copy=reload(g);
  const result=respond(copy);
  assert.deepEqual(result,respond(reload(g)));
  assert(result.ok);
  if(result.tribunal){
    forced=true;
    assert.equal(copy.finances.balance,balance+result.fee);
    assert.equal(copy.finances.transferBudget,budget+result.fee);
    assert.equal(copy.finances.ledger.pending.transferFees,pending+result.fee);
    assert.equal(copy.transferOffers.length,0);
    assert.equal(copy.transferHistory[0].tribunal,true);
    assert.equal(copy.marketBalances[buyerId],(g.marketBalances[buyerId]||0)-result.fee);
    assert(!respond(copy).ok);
    assert(squad(copy,buyerId).some(x=>x.id===result.player.id));
  } else {
    declined=true;
    assert.equal(copy.transferOffers.length,1);
    assert.equal(copy.finances.balance,balance);
  }
}
assert(forced && declined);
const accepted=respond(reload(g),"accept");
assert.equal(accepted.fee,bid.fee);
assert(!accepted.tribunal);
console.log("PASS CPU market, budget conservation, contract countdown and tribunal branches");
