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
    await load();await tool(13);
    await p.mouse.move(287,299);await shot('chair');
    assert.equal(await p.$eval('.bench-help',e=>e.textContent),'Scout');
    await p.mouse.click(287,299);await shot('scouts');await checkScreen('scouts');
    await action('scoutExit');await checkScreen('benchscr');
    await p.mouse.click(88,474);await checkScreen('staff');await click('.bench-staff .exit');await checkScreen('benchscr');
    await p.mouse.click(402,239);await shot('team');await click('.week-plan [data-action=benchscr]');await checkScreen('benchscr');
    await p.mouse.click(146,262);await checkScreen('training');await esc();await checkScreen('benchscr');
    await p.mouse.click(228,249);assert(await p.$('.ctt-footer-btn'));await esc();await checkScreen('benchscr');
    await tool(21);await shot('details');
    await action('matchDetailsCancel');assert.equal(await p.$('#matchAnim'),null);
    await tool(21);await action('matchDetailsOk');await action('preCancel');
    assert.equal(await p.$('#matchAnim'),null);await tool(21);
    await action('matchDetailsOk');await shot('pre');
    for(const [x,y,key] of [[433,397,'preSetup'],[567,397,'instantSim'],[433,420,'preKickOff'],[567,420,'preCancel'],[433,464,'preMode'],[567,464,'preMode']]){
      assert.equal(await p.evaluate((x,y)=>document.elementFromPoint(x,y+42).closest('[data-action]')?.dataset.action,x,y),key);
    }
    await p.mouse.click(433,506);assert(await p.$('.red[data-mode=none]'));
    await p.mouse.click(567,506);assert(await p.$('.red[data-mode=teamTalk]'));
    assert.equal(await p.$('.modal-backdrop'),null);
    await action('preSetup');await shot('setup');await action('cancelMatch');
    await tool(21);await action('matchDetailsOk');await action('preKickOff');await shot('live');
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
