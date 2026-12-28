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
    const meta=await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(0);
      g.managerName='Cup Manager';
      while(!E.nextCup(g) && g.currentRound<g.fixtures.length) E.advanceRound(g);
      const cup=E.nextCup(g);
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
      return {round:g.currentRound,played:g.table[0].p,date:cup.next.date,competition:cup.next.competition};
    });
    await load();await tool(9);await shot('cup-fixtures');
    await action('cupOpen');await shot('cup-draw');
    assert(await p.$eval('.cup-scores .own',el=>{
      const row=el.getBoundingClientRect(),box=el.parentElement.getBoundingClientRect();
      return row.top>=box.top && row.bottom<=box.bottom;
    }));
    for(const key of ['lc','cw','ue','ec']) {
      await click('[data-action=cupPick][data-value='+key+']');
      assert(await p.$('.cup-tie'));
    }
    await click('[data-action=cupMode][data-value=groups]');await shot('cup-groups');
    assert.equal(await p.$$eval('.cup-group',els=>els.length),20);
    await esc();await tool(3);
    const page=num=>click('[data-action=teletextPage][data-page="'+num+'"]');
    await page(310);await page(317);assert(await p.$('.cup-scores .own'));await esc();
    await page(340);await page(346);assert(await p.$('.cup-group'));await esc();
    await tool(21);await shot('cup-match');
    await action('matchDetailsOk');await action('instantSim');await shot('cup-result');
    assert((await p.$eval('.cup-verdict',el=>el.textContent)).includes(meta.competition));
    await action('finalExit');assert(await p.$('.cup-board'));
    await shot('cup-scores');await click('.cup-board [data-action=closeModal]');
    await tool(23);await action('doSave');
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    assert.equal(saved.currentRound,meta.round);
    assert.equal(saved.table[0].p,meta.played);
    assert.equal(saved.lastMatch.date,meta.date);
    await load();await tool(21);assert(await p.$('[data-action=matchDetailsOk]'));
    assert.deepEqual(errors,[]);
    console.log('Bekerkalender, loting, groepsstanden, wedstrijd, terugroute en laden geslaagd.',meta);
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
