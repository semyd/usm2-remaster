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
      g.managerName='Transfer Manager';
      g.finances.transferBudget=200000000; g.finances.balance=200000000;
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    await load();
    await tool(8);
    await action('transferApproach');
    await click('[data-key=wages][data-delta="-100"]');
    await action('transferOfferOk');
    await shot('counter');
    await click('[data-action=meetTerms]:enabled');
    await action('transferOfferOk');
    assert(!await p.$('.offer-classic'));
    await tool(2);await click('.ob-fax');await click('[data-target=loanList]');
    await action('loanListApproach');
    await p.select('#loanRounds','8');
    await action('loanEnquiryViewPlayer');await esc();
    assert.equal(await p.$eval('#loanRounds',el=>el.value),'8');
    await shot('loan');
    await action('loanSign');
    assert(!await p.$('#loanRounds'));
    await esc();await tool(4);
    await click('.file-body button');await click('[data-do=contract]');await action('confirmCabPlayerAction');
    await click('[data-action=contractOfferYears][data-years="5"]');
    await action('contractOfferConfirm');
    await esc();await esc();await tool(23);await action('doSave');
    await load();
    const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    assert.equal(data.transferHistory.length,3);
    assert.equal(data.playerState[data.loans[0].id].loan.remaining,8);
    assert.equal(data.playerState[data.transferHistory[0].playerId].contractWeeks,260);
    assert.deepEqual(errors,[]);
    console.log("Tegenbod, aankoop, huur, verlenging en opnieuw laden in Chrome geslaagd.");
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
