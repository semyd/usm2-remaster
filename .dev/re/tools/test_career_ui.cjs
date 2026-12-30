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
      const E=window.USM2Engine;
      // Use a controlled run of wins to test the promotion UI independently of match tuning.
      const g=E.createGame(0,6);
      g.managerName='Career Test';
      g.manager.years=1;
      while(g.currentRound<g.fixtures.length || E.nextCup(g)) {
        const round=E.computeRound(g);
        if (!round.cupKey) {
          const m=round.selectedMatch;
          m.homeGoals=Number(m.homeId===g.teamId);
          m.awayGoals=Number(m.awayId===g.teamId);
        }
        E.applyRound(g,round);
      }
      const move=g.seasonSummary.moves.find(m=>m.id===g.teamId);
      if(!move || move.to>=move.from) throw new Error("Expected promotion");
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
      return {year:g.season,div:move.to};
    });
    assert(meta);
    await load();await tool(3);
    const page = num=>click('[data-action=teletextPage][data-page="'+num+'"]');
    for (const [d,count] of [20,24,24,24,22].entries()) {
      await page(340);await page(341+d);
      assert.equal(await p.$$eval('[data-action=tvTableRow]',els=>els.length),count);
      if(!d) {
        const name = await p.$eval('[data-action=tvTableRow]',el=>window.USM2Engine.teamById(Number(el.dataset.team)).name);
        await action('tvTableRow');
        assert((await p.$eval('.modal-backdrop',el=>el.textContent)).includes(name));
        await esc();
      }
      await page(330);await page(331+d);
      assert.equal(await p.$$eval('[data-action=tvResultRow]',els=>els.length),count/2);
    }
    await tool(2);await tool(21);await shot('review');
    assert.match(await p.$eval('.season-status',el=>el.textContent),/Promoted/);
    await action('cupOpen');
    assert(await p.$('.cup-scores p.own'));
    await click('[data-action=cupMode][data-value=history]');
    assert.equal(await p.$$eval('.cup-scores.history .cup-tie',els=>els.length),meta.year);
    await esc();assert(await p.$('.season-review'));
    await esc();assert.equal(await p.$('.season-review'),null);
    await tool(21);await action('newSeason');
    await click('[data-action=managerAccept][data-job="0"]');
    assert.equal(await p.evaluate(()=>document.body.dataset.screen),'manascr');
    await tool(4);await click('.mfc-tab[data-modal=fileClub]');
    await shot('archive');
    assert.equal(await p.$$eval('.season-archive .cab-season',els=>els.length),meta.year);
    assert.match(await p.$eval('.cab-team',el=>el.textContent),new RegExp('Division '+meta.div));
    await esc();await tool(23);await action('doSave');
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    assert.equal(saved.season,meta.year+1);
    assert.equal(saved.currentRound,0);
    assert.equal(saved.archive.length,meta.year);
    assert.equal(saved.fixtures.length,46);
    await load();await tool(3);await page(310);await page(311);
    assert.equal(await p.$$eval('[data-action=tvFixture]',els=>els.length),10);
    await tool(9);await shot('next-season');
    await tool(21);assert.equal(await p.evaluate(()=>document.body.dataset.screen),'matchscr');
    assert.deepEqual(errors,[]);
    console.log('Promotion, season summary, archive, save, load and next match passed.',meta);
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
