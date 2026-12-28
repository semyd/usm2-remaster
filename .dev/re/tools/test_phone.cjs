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
    const start=async rigging=>{
      await p.reload({timeout:45000});await click('#hubStart');
      await click('[data-step=players]');await click('[data-step=manager]');
      await p.type('#managerNameInput','Match');await p.keyboard.press('Enter');
      await click('[data-team="0"]');await click('[data-step=cash]');
      await click('[data-amount="1000000"]');
      if(rigging)await click('[data-key=rigging]');
      await action('startGame');await p.waitForSelector('body[data-screen=ground]');
      await tool(2);
    };
    const save=async()=>{
      await tool(23);await action('doSave');
      return p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    };
    const phone=async k=>{await click('.ob-phone');await click('[data-target='+k+']')};
    const amount=async n=>{await p.type('.dos-bet input',String(n));await action('betPlace')};
    await start(false);await click('.ob-phone');
    assert.equal(await p.$$eval('[data-target=rig]:disabled,[data-target=bung]:disabled',els=>els.length),2);
    await start(true);await phone('bet');await shot('odds');
    await click('[data-action=betType][data-type="1"]');await action('betPlace');
    await click('[data-delta="10000"]');await action('betPlace');
    await phone('bet');await shot('duplicate');assert(await p.$('.dos-injuries'));await action('closeModal');
    await phone('bung');await shot('clubs');await action('cabGroup');
    await click('[data-action=cabChoose]');await shot('bung');await amount(10000);await shot('refusal');await action('closeModal');
    await phone('rig');await shot('rig');await amount(500000);await shot('accepted');await action('closeModal');
    const before=await save();assert(before.rigged);assert.equal(before.finances.balance,490000);assert.equal(before.bets[0].stake,10000);
    await load();await tool(21);await action('matchDetailsOk');await action('instantSim');await action('finalExit');
    const after=await save();assert(!after.rigged);assert.equal(after.bets[0].status,after.lastMatch.outcome==='D'?'won':'lost');
    assert.deepEqual(errors,[]);console.log('Phone and settlement passed');
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
