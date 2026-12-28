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
const totals={goal:0,save:0,corner:0,foul:0,sub:0};
for(const side of [0,1]){
 const g=E.createGame(0,2);
 const ids=E.getLineup(g,0).map(p=>p.id);
 const reserve=E.getSquad(0,0,g).find(p=>!ids.includes(p.id)).id;
 const id=ids[2];
 Object.assign(g.tactics,{cornerTakerId:id,fkTakerId:id,penaltyTakerId:id});
 for(let seed=1;seed<=320;seed++){
  const sub=seed%4===0;
  E.setLineup(g,ids);
  const sim=E.createLiveMatch(side?2:0,side?0:2,E.createOriginalRng(seed),g);
  if(sub){
   sim.advance(0);
   E.setLineup(g,ids.map(n=>n===id?reserve:n));
  }
  const m=sim.advance(90);
  const rows=m.ratings[side?'away':'home'];
  const stats=m.stats[side?'away':'home'];
  const events=m.events.filter(e=>e.teamId===0);
  assert.equal(stats.shotsOn,events.filter(e=>e.stat==='goal'||e.stat==='shotOn').length);
  assert.equal(stats.shotsOff,events.filter(e=>e.stat==='shotOff').length);
  assert.equal(stats.corners,events.filter(e=>e.kind==='corner').length);
  assert.equal(stats.freeKicks,events.filter(e=>e.kind==='foul').length);
  assert.equal(m.stats.home.possession+m.stats.away.possession,100);
  assert(rows.every(r=>r.rating>=1&&r.rating<=99));
  const players=rows.slice(0,11).map((r,i)=>({team:side,n:i+1,role:r.role,playerId:r.id,u:.5,v:.5}));
  const scene={players,match:m,ownSide:side,ball:{},openPlay:[],restarts:[],simTime:0,eventQueue:[],events:[],eventCursor:0};
  let active=!sub;
  for(const [i,e] of events.entries()){
   if((e.type==='red'||e.type==='injury')&&e.playerId===id)active=false;
   if(!['penalty','corner','foul'].includes(e.kind))continue;
   const taker=e.kind==='foul'?e.takerId:e.playerId;
   assert(players.some(r=>r.playerId===taker));
   assert.equal(taker===id,active);
   if(sub)totals.sub++;
   assert(view.startEventVisual(scene,e));
   if(e.kind==='penalty'){
    const shot=events[i+1];
    assert.equal(scene.penaltyTaker.playerId,taker);
    assert(shot.penalty && shot.minute===e.minute && shot.playerId===taker);
    assert(view.startEventVisual(scene,shot));
    assert.equal(scene.ball.flight.targetPlayer.playerId,taker);
    assert.equal(scene.ball.flight.fromU,side?.14:.86);
    assert.equal(scene.ball.flight.fromV,.5);
    assert.equal(scene.ball.flight.kind,shot.type==='goal'?'goal':'save');
    totals[scene.ball.flight.kind]++;
   }else if(e.kind==='foul'){
    assert.equal(scene.ball.owner.playerId,taker);
    totals.foul++;
   }else{
    assert.equal(scene.ball.flight.kind,'cross');
    assert.equal(players.find(p=>p.playerId===taker).kickCool,.7);
    totals.corner++;
   }
  }
 }
}
console.log(totals);
assert(Object.values(totals).every(n=>n>0));
// Controleer de echte klokcode met een schot op de grens van beide helften.
for(const end of [45,90]){
 const m={events:[]};
 const live={phase:'live',minute:end-1,speed:8,computed:{selectedMatch:m}};
 const scene={match:m,events:m.events,eventCursor:0,eventQueue:[],ball:{}};
 let whistle=0,tick;
 const noop=()=>{};
 const clock={hub:null,document:{body:{dataset:{screen:'matchscr'}}},state:{liveMatch:live},
   matchScene:scene,stopLiveTimer:noop,setInterval:fn=>{tick=fn},advanceLive:(state,target)=>{
    if(target===end)m.events.push({minute:end,type:'goal'});
   },processLiveEvents:noop,pendingMatchVisual:view.pendingMatchVisual,playSfx:noop,
   showToast:noop,updateLiveDom:noop,resetMatchKickoff:()=>whistle++,finishLiveMatch:()=>whistle++};
 vm.runInNewContext(js.slice(js.indexOf('  function startLiveTimer('),js.indexOf('  function advanceLive(')),clock);
 clock.startLiveTimer();tick();assert.equal(live.minute,end);
 tick();assert.equal(whistle,0);
 scene.eventCursor++;scene.eventQueue.push(m.events[0]);
 tick();assert.equal(whistle,0);
 scene.eventQueue.pop();scene.ball.flight={kind:'goal'};
 tick();assert.equal(whistle,0);
 scene.ball.flight=null;tick();assert.equal(whistle,1);
}
console.log('Laatste aanval in beide helften gecontroleerd');
