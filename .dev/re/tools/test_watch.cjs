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
      const E=window.USM2Engine,g=E.createGame(0);
      g.managerName='Match';
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    const checkScreen=async name=>assert.equal(await p.evaluate(()=>document.body.dataset.screen),name);
    await load();await tool(0);await shot('ground');await p.mouse.click(320,317);await shot('pitch');await checkScreen('benchscr');
    await tool(16);await p.mouse.click(287,299);await shot('chart');assert(await p.$('.team-bar'));
    for(let i=0;i<11;i++){
      const button='[data-action=teamChart][data-index="'+i+'"]';
      if(!await p.$(button+'[aria-pressed=true]'))await click(button);
      assert(await p.$('.team-bar'));await click(button);assert(!await p.$('.team-bar'));
    }
    await click('.team-actions [data-action=benchscr]');await shot('bench');
    await p.mouse.click(287,299);await shot('scouts');await p.mouse.click(100,137);await shot('selected');
    await p.mouse.click(85,498);await shot('criteria');await action('scoutRun');await shot('search');
    await action('scoutWatch');await shot('watch');assert(await p.$('[data-action=scoutApproach]:disabled'));
    await tool(23);await action('doSave');
    const data=await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.deserializeGame(localStorage.getItem('usm2-hd-save'));
      const r=g.scouting[g.staff.scouts[0]];
      for(let i=0;i<8;i++)E.advanceRound(g);
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
      return r;
    });
    console.log(data.name,data.observations?.length);
    assert(data.observations?.length>0);
    await load();await tool(18);await action('scoutSelect');await shot('observed');
    assert.equal(await p.$$eval('.sc-matches button',els=>els.length),data.observations.length);
    await action('scoutApproach');assert(await p.$('.offer-classic'));await esc();
    await action('scoutCancel');assert.equal(await p.$('.sc-watch'),null);
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
