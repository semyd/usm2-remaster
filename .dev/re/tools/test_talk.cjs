const puppeteer = require('puppeteer-core');
const assert = require('node:assert/strict');

(async () => {
  const b = await puppeteer.launch({timeout:90000,executablePath:'/usr/bin/google-chrome',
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
      const E=window.USM2Engine,g=E.createGame(0,2);
      g.managerName='Match';
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    const checkScreen=async name=>assert.equal(await p.evaluate(()=>document.body.dataset.screen),name);
    const save=async()=>{
      await tool(23);await action('doSave');
      return p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    };
    await load();await tool(16);await action('classicTeamTalk');
    await click('[data-action=ttBonus][data-value="30"]');await shot('bonus');
    assert(await p.$('.ttb-option.selected[data-value="30"]'));
    await action('ttBonusCancel');assert(!await p.$('.ctt-small-btn.selected'));
    await action('ttBonus');await click('[data-action=ttBonusPick][data-value="30"]');await action('ttBonusApply');
    assert(await p.$('.ctt-small-btn.selected[data-value="30"]'));
    await action('ttIndividualTactics');await click('[data-action=ttInstrPlayer][data-index="9"]');
    await click('[data-instruction=Up]');await shot('order');await action('ttInstrApply');
    await action('ttToggle');await click('[data-action=ttMatchInstrPassing][data-value=long]');
    await action('ttMatchInstrApply');await click('.ctt-footer-btn[data-action=closeModal]');
    const before=await save();
    assert.equal(before.tactics.winBonus,30);
    assert.deepEqual(Object.values(before.tactics.individualInstructions),['Up']);
    assert.equal(before.tactics.passing,'long');
    await load();await tool(21);await action('matchDetailsOk');await action('instantSim');await shot('result');await action('finalExit');
    const after=await save();
    assert.equal(after.lastMatch.outcome,'W');
    assert(after.lastMatch.winBonusPaid>0);
    assert.equal(after.finances.ledger.season.playerBonusFines,after.lastMatch.winBonusPaid);
    console.log('Winstpremie',after.lastMatch.winBonusPaid);
    await load();await tool(20);await shot('accounts');await tool(21);await action('matchDetailsOk');
    await action('preSetup');await click('[data-instr="2"]');await action('setupKickOff');
    await action('liveMore');await action('liveTeamTalk');await click('[data-choice=demand]');await action('liveTeamTalkSend');
    for(let i=0;i<3;i++)await action('speedUp');
    await p.waitForSelector('[data-action=finalExit]',{timeout:65000});await action('finalExit');await action('journalistChoice');
    const final=await save();
    assert.deepEqual(final.tactics.individualInstructions,before.tactics.individualInstructions);
    assert.deepEqual(errors,[]);
    console.log('Team Talk, premies, individuele instructies, livebericht en opslag geslaagd.');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
