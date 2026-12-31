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
    const expected=await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(1);
      const ids=E.getLineup(g,1).map(p=>p.id);

      ids[0]=E.getSquad(1,0,g).find(r=>!ids.includes(r.id)).id;
      E.setLineup(g,ids);
      g.tactics.formation="4 1 5";
      localStorage.setItem("usm2-hd-save",E.serializeGame(g));
      return {ids,label:E.suggestFormation(g).label};
    });
    await p.reload({timeout:45000});await click(process.env.HD==='1'?'#hubStartHD':'#hubStart');
    await action('continueSave');await action('selectSave');await action('confirmLoadGame');
    await click('[data-tool="16"]');
    const ask=()=>action('assistantAdvice');
    await ask();await shot('assistant');
    assert.equal(await p.$$eval('.squad-assistant button',bs=>bs.length),4);
    await action('suggestTeam');await shot('change');
    assert.match(await p.$eval('.advice-message',e=>e.textContent),/ought to be/);
    await click('.advice-message');assert(await p.$('.team-lines'));
    await ask();await action('suggestFormation');await shot('formation');
    await click('.advice-formation [data-action=closeModal]');
    assert(await p.$('.team-lines'));
    await ask();await action('teamTrainingAssistant');await shot('training');await action('teamTrainingPromptNo');
    await ask();await action('teamTrainingAssistant');await action('teamTrainingPromptYes');
    await ask();await action('closeModal');await ask();await esc();
    const save=async()=>{await click('[data-tool="23"]');await action('doSave');return p.evaluate(()=>JSON.parse(localStorage.getItem("usm2-hd-save")));};
    const initial=await save();
    assert.equal(initial.tactics.formation,'4 1 5');assert.deepEqual(initial.tactics.lineup,expected.ids);
    assert(initial.teamTrainingPlan['0-0']);
    await click('[data-tool="16"]');await ask();await action('suggestFormation');await action('acceptFormation');
    const final=await save();
    assert.equal(final.tactics.formation,expected.label);
    assert.deepEqual(final.tactics.lineup,expected.ids);
    assert.deepEqual(errors,[]);console.log("Assistant menu, advice, training and formation passed");
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
