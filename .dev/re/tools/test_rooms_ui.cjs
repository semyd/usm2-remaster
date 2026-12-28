const puppeteer = require('puppeteer-core');
const assert = require('node:assert/strict');

(async () => {
  const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',
    args:[...(process.env.URL.startsWith('file:') ? ['--allow-file-access-from-files'] : []),'--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
  try {
    const p = await b.newPage();
    await require('/site/.dev/re/tools/trace_ui.cjs')(p);
    const errors = [];
    p.on('pageerror', e => { errors.push(String(e)); console.error(e); });
    p.setDefaultTimeout(5000);
    await p.setViewport({width:640,height:522});
    await p.goto(process.env.URL, {timeout:45000});
    const shot = async name => {
      await p.screenshot({path:'/out/'+name+'.png',clip:{x:0,y:42,width:640,height:480}});
      console.log(name, await p.evaluate(()=>document.body.dataset.screen));
    };
    const click = selector => p.click(selector);
    const action = key => click('[data-action="'+key+'"]');
    const esc = () => p.keyboard.press('Escape');
    const tool = i=>click('[data-tool="'+i+'"]');
    const load=async()=>{
      await p.reload({timeout:45000});await click('#hubStart');await action('continueSave');
      await action('selectSave');await action('confirmLoadGame');
    };
    await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(2);
      g.managerName='Office';
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    await load();
    await p.evaluate(()=>{
      const AudioClass=window.Audio;
      window.samples=[];
      window.Audio=class extends AudioClass {constructor(src){super(src);window.samples.push(src);}};
    });
    const quiet=async(selector)=>{
      await p.evaluate(()=>{window.samples.length=0;});
      await click(selector);
      assert.deepEqual(await p.evaluate(()=>window.samples.filter(x=>/TURN|TILL/i.test(x))),[]);
    };
    await tool(8);await quiet('[data-action=transferSelect]');
    await tool(5);await shot('fax');await action('closeModal');assert(await p.$('.office-menu'));await esc();
    await tool(9);await shot('fixtures');assert.equal(await p.$$eval('[data-action=fixtureRow]',els=>els.length),22);
    await tool(10);await click('.ob-shirt');await shot('shirt');await action('shirtNext');await shot('no-offer');await action('shirtNext');
    await tool(12);await shot('advert');await action('signSponsor');await shot('signed');
    await action('toggleAdvertAssistant');await click('.advert-exit-btn');
    await tool(14);await shot('tactics');
    await click('.field [data-slot="3"]');await p.mouse.click(180,240);await action('boardNames');await shot('moved');
    const beforeDrag=await p.$eval('.field [data-slot="3"]',el=>el.style.left);
    await p.hover('.field [data-slot="3"]');await p.mouse.down();await p.mouse.move(230,260,{steps:5});await p.mouse.up();
    assert.notEqual(await p.$eval('.field [data-slot="3"]',el=>el.style.left),beforeDrag);
    await action('boardUndo');assert.equal(await p.$eval('.field [data-slot="3"]',el=>el.style.left),beforeDrag);
    await tool(15);await quiet('[data-action=trainingSelect]');await action('teamTrainingAssistant');await shot('week');await action('teamTrainingPromptYes');await esc();
    await tool(16);await quiet('[data-action=teamSelSelect]');await action('teamSelSwap');await p.mouse.move(104,318);await shot('swap');
    assert(await p.$('#carry-name'));await click('.team-line:nth-child(14) button');assert(!await p.$('#carry-name'));
    await tool(1);await click('[data-facility=smallShops]');await p.mouse.move(490,475);await new Promise(r=>setTimeout(r,500));await shot('placing');
    await p.mouse.click(490,475);await p.mouse.click(490,475);await p.mouse.move(570,475);
    await new Promise(r=>setTimeout(r,500));await shot('placed');await esc();
    await action('groundClosePanel');
    await shot('site');
    await p.mouse.click(477,452);assert(!await p.$('.shop'));
    assert.match(await p.$eval('#toast',e=>e.textContent),/3 weeks remaining/);await shot('remaining');
    await tool(23);await action('doSave');
    assert.equal(await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.deserializeGame(localStorage.getItem('usm2-hd-save'));
      const weeks=g.ground.buildings[0].weeks;
      for(let i=0;i<weeks;i++)E.progressGround(g);
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
      return weeks;
    }),3);
    await load();await tool(0);
    await p.waitForSelector('#groundCanvas[data-ready="true"]');
    await p.mouse.click(477,452);await shot('shop');
    await click('.shop [data-action=shopPrice][data-dir="1"]');
    await action('shopScope');await action('shopAll');await action('shopScroll');await shot('outlets');await esc();
    await p.mouse.click(198,360);await shot('stand');
    assert(await p.$(".gi-grid"));await esc();
    await tool(23);await action('doSave');
    const g=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    assert.equal(Object.values(g.ground.prices)[0].Badges,105);
    assert.equal(g.boardWeeks[11],7);
    assert.equal(g.tactics.boards["4 4 2/Attack Posn/3/0"][3].x,41);
    assert.equal(g.ground.buildings.length,1);assert.deepEqual(g.sponsors,[11]);
    assert.equal(g.teamTrainingPlan['0-0'],'Corners');assert(g.tactics.boards);assert(g.advertAssistant);
    assert.equal(g.readFaxes.length,1);
    await load();await tool(5);assert(!await p.$('.fax-letter'));
    await click('.ob-fax');await click('[data-target=viewFaxes]');await shot('empty-fax');
    assert.match(await p.$eval('.dos-injuries',e=>e.textContent),/No Faxes Received/);
    await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(2);
      while(g.currentRound<6) E.advanceRound(g);
      g.staff.coaches=[];
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    await load();await tool(15);await action("teamTrainingAssistant");
    assert.match(await p.$eval(".dos-injuries",e=>e.textContent),/coach/);
    await esc();await tool(10);await click(".ob-shirt-small");await action("shirtNext");
    await shot("shirt-offer");await action("shirtAccept");await shot("shirt-deal");
    await action("shirtNext");await tool(23);await action("doSave");
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    assert(saved.shirtDeal?.weekly>0);assert(!saved.shirtOffer);
    assert.deepEqual(errors,[]);
    console.log("Construction, fax, silent player selection, swaps, training with and without a coach, tactics and sponsorship passed.");
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
