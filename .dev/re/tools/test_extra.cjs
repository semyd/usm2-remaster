// Bedien de echte webinterface in een tijdelijk Chrome-profiel.
const puppeteer = require('puppeteer-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const expected = require('/site/.dev/re/tools/routes232.json');
const cases = {
  office:'2 tv',
  bank:'19 bankSummary',
  discuss:'19 bankDiscuss',
  transfer:'19 [data-book=blue] [data-delta="10000"] [data-dir=toDeposit] 23 doSave',
  adverts:'12 advertScroll',
  tickets:'11 ticketSelectArea ticketAdjust ticketAllAdjust ticketSummary ticketSummaryClose',
  shirt:'10 .ob-shirt-small shirtNext shirtDecline',
  fixtures:'9 fixtureScroll fixtureRow',
  club:'9 openFixtureClub',
  print:'9 printFixtures',
  cups:'9 cupOpen [data-value=ec] cupStep',
  friendly:'2 .ob-fax [data-target=arrangeFriendlies] friendlyScroll friendlySelect [data-venue=A] friendlyStadium friendlyStadiumClose friendlyArrange',
  loan:'2 .ob-fax [data-target=loanList] loanListScroll loanListSelect loanListApproach loanDuration loanEnquiryViewPlayer playerDetailManager',
  player:'4 .file-body/button playersFileProfile',
  stadium:'4 .file-body/button playersFileStadium',
  cancel:'4 .file-body/button [data-do=list] cancelCabPlayerAction',
  contract:'4 .file-body/button [data-do=contract] confirmCabPlayerAction contractOfferWage contractOfferCancel',
  filter:'8 openTransferFilter transferFilterLocation transferFilterSort transferFilterStep transferFilterReset transferFilterOk',
  transferPrint:'8 transferPrint transferPrintConfirm',
  sell:'8 transferSell',
  selection:'13 squad teamSelSort teamSortCancel teamSelPrint',
  assistant:'16 assistantAdvice',
  start:'16 ttStartMatch',
  detail:'16 teamSelSelect teamSelView playerDetailAction',
  board:'13 tactics [data-mode=Move] [data-action=boardStep][data-dir="1"] boardCopy boardPaste boardTrails boardZone boardClear boardReset boardSave',
  setup:'14 openTacticsSetup',
  tactics:'14 [data-mode=Move] boardMove [data-mode="Set/Piece"] setPlay',
  save:'14 .strategy/[data-modal=saveTactics] saveTacticNamed',
  lineup:'14 autoLineup',
  training:'15 cycleTraining trainingFocusCancel trainingPlayerDetail',
  coach:'15 staffProfile',
  staff:'13 .ob-clipboard .bench-staff/section/button staffTerms staffAdjust',
  week:'15 teamTrainingAssistant teamTrainingPromptNo',
  drill:'15 openTeamTraining teamTrainingSelectDrill scheduleDrill teamTrainingCamp',
  individuals:'15 openTeamTraining teamTrainingIndividuals',
  scout:'18 scoutSelect scoutSearch scoutRun scoutWatch .sc-name[data-index="1"] scoutSearch [data-key=position] scoutRun :is(section):not(.dim)/[data-action=scoutReportDetail] scoutReportNext scoutReportView',
  talk:'16 classicTeamTalk ttCycleFormation',
  style:'16 classicTeamTalk ttCycleStyle',
  tackle:'16 classicTeamTalk ttCycleTackling',
  role:'16 classicTeamTalk ttCycleRole',
  bonus:'16 classicTeamTalk ttToggle',
  money:'16 classicTeamTalk ttBonus',
  individual:'16 classicTeamTalk ttIndividualTactics',
  moves:'16 classicTeamTalk ttSelectMove ttPickRow ttPickConfirm ttSelectSetPiece ttPickCancel ttSelectTeam',
  tvFixture:'3 p310 p311 .serra-page/button:last-child tvFixture tvFixtureClose',
  tvTeam:'3 p310 p311 .serra-page/button:last-child tvFixture tvFixtureTeamProfile',
  tvClub:'3 p340 p341 tvTableRow tvClubClose',
  tvManager:'3 p340 p341 tvTableRow tvClubManager',
  tvStadium:'3 p340 p341 tvTableRow tvClubStadium',
  result:'3 p330 p335 tvResultRow resultDetailClose',
  resultClub:'3 p330 p335 tvResultRow resultDetailTeamProfile',
  resultStadium:'3 p330 p335 tvResultRow resultDetailStadium',
  profile:'3 p400 p410 p415 tvManagerRow managerProfileClubFile',
  record:'3 p400 p410 p415 tvManagerRow managerProfileLeagueRecord',
  ownFile:'1 [data-facility=smallShops] place esc groundRemove officeManagerProfile managerProfileManagerFile',
  misc:'1 [data-facility=smallShops] place esc groundRemove officeManagerProfile managerProfileMiscFile',
  ground:'1 [data-facility=smallShops] place esc groundRemove groundPanel',
  manager:'1 [data-facility=smallShops] place esc groundRemove officeManagerProfile managerProfileStadium',
  shop:'1 [data-facility=smallShops] place esc groundClosePanel 477,452 shopFocus shopCycle',
  match:'21 matchDetailsTeamProfile',
  live:'21 matchDetailsOk preSetup [data-instr="1"] setupKickOff toggleLivePause toggleNumbers speedUp speedDown matchPitchClick',
  replay:'21 matchDetailsOk preKickOff openReplay',
  subs:'21 matchDetailsOk preKickOff requestSub',
  score:'21 matchDetailsOk liveScoreTeamProfile',
  more:'21 matchDetailsOk instantSim liveMore',
  final:'21 matchDetailsOk instantSim finalResultPlayer',
  finalClub:'21 matchDetailsOk instantSim finalTeamProfile',
  away:'21 matchDetailsOk instantSim .u-fr-team.right',
  stats:'21 matchDetailsOk instantSim finalViewStats',
  exit:'0 esc confirmExit',
  leave:'esc exitSetup',
  delete:'continueSave selectSave deleteSavePrompt deleteSaveConfirm'
};
const wait = ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio','--allow-file-access-from-files']});
 const p=await b.newPage();
 await require('/site/.dev/re/tools/trace_ui.cjs')(p);
 const errors=[],failed=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('dialog',d=>d.dismiss());
 await p.setViewport({width:640,height:522});
 p.setDefaultTimeout(45000);
 async function step(key){
   if(key==='esc')return p.keyboard.press('Escape');
   if(key==='place'){
     await p.mouse.move(490,475);await wait(500);
     await p.mouse.click(490,475);await p.mouse.click(490,475);return p.mouse.move(570,475);
   }
   if(/^[0-9]+,/.test(key))return p.mouse.click(...key.split(',').map(Number));
   const selector=/^\d+$/.test(key)?'[data-tool="'+key+'"]':/^p\d+$/.test(key)?'.serra-index [data-page="'+key.slice(1)+'"]':/^[a-z]/.test(key)?'[data-action="'+key+'"]':key.replaceAll('/',' ');
   const hit=await p.evaluate(sel=>{
     for(const el of document.querySelectorAll(sel)){
       if(el.disabled||el.closest('[inert]')||!el.getClientRects().length)continue;
       const r=el.getBoundingClientRect();
       for(const dx of [.5,.2,.8,.05,.95])for(const dy of [.5,.2,.8]){
         const x=Math.floor(r.left+r.width*dx),y=Math.floor(r.top+r.height*dy);
         const target=document.elementFromPoint(x,y);
         if(target && el.contains(target) && (!el.dataset.action || target.closest('[data-action]')===el))return {x,y};
       }
     }
   },selector);
   if(!hit)console.log(await p.evaluate(sel=>Array.from(document.querySelectorAll(sel),el=>{
     const r=el.getBoundingClientRect();
     return [el.className,r.x,r.y,r.width,r.height,getComputedStyle(el).pointerEvents,document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2).slice(0,5).map(e=>e.className)];
   }),selector));
   assert(hit,'Niet aanklikbaar '+key);
   await p.mouse.click(hit.x,hit.y);
 }
 try{
   await p.goto(process.env.URL);
   const only=process.env.ONLY?.split(',').filter(Boolean);
   for(const [name,path] of Object.entries(cases)){
     if(only?.length&&!only.includes(name))continue;
     let key;
     try{
       const initial=await p.evaluate(name=>{
         localStorage.clear();
         const E=window.USM2Engine,g=E.createGame(['shop','shirt','ground','manager','ownFile','misc'].includes(name)?2:0);
         g.managerName='Audit';
         if(name==='cups')while(!E.nextCup(g)&&g.currentRound<g.fixtures.length)E.advanceRound(g);
         if(/^(shirt|result|profile|record)/.test(name))while(g.currentRound<6)E.advanceRound(g);
         localStorage.setItem('usm2-hd-save',E.serializeGame(g));
         return {balance:g.finances.balance,deposit:g.finances.deposit};
       },name);
       await p.reload();
       await p.click('#hubStart');
       const prefix=['leave','delete'].includes(name)?'':'continueSave selectSave confirmLoadGame ';
       for(key of (prefix+path).split(' '))await step(key);
       await wait(60);
       if(['finalClub','away'].includes(name))assert(await p.$('.manager-profile-classic'));
       if(name==='save')assert(await p.$('[data-action=loadTacticNamed]'));
       if(name==='transfer'){
         const saved=await p.evaluate(()=>window.USM2Engine.deserializeGame(localStorage.getItem('usm2-hd-save')).finances);
         assert.equal(saved.balance,initial.balance-10000);
         assert.equal(saved.deposit,initial.deposit+10000);
       }
       if(name==='delete')assert.equal(await p.evaluate(()=>localStorage.getItem('usm2-hd-save')),null);
       assert.deepEqual(errors.splice(0),[]);
       console.log('OK',name);
     }catch(e){
       failed.push(name);
       console.log('FOUT',name,key,e.message.slice(0,120),await p.evaluate(()=>[document.body.dataset.screen,document.querySelector('.modal-backdrop > *')?.className]));
     }
     await p.screenshot({path:'/out/'+name+'.png'});
   }
   assert(!failed.length,failed.join(','));
   if(!only?.length){
     const rows=fs.readFileSync('/out/routes.jsonl','utf8').trim().split('\n').map(line=>JSON.parse(line));
     const missing=Object.entries(expected).filter(([action,to])=>!rows.some(r=>r.event==='click'&&r.action===action&&r.to===to));
     assert.deepEqual(missing,[]);
     console.log(Object.keys(expected).length,'acties met verwacht doelscherm bevestigd');
   }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
