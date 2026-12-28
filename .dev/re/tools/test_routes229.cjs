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
    await load();await tool(0);await shot('ground');await p.mouse.click(320,282);await shot('pitch');await checkScreen('benchscr');
    await tool(13);await click('.ob-clipboard');await shot('staff');
    await click('.bench-staff section button');await action('staffTerms');await shot('wage');await action('staffAgree');await click('[data-field=contract]');await shot('contract');await action('staffAgree');
    await action('fireStaff');await action('cancelStaffAction');await click('.bench-staff article button');
    await action('hireStaff');await action('confirmStaffAction');assert.equal(await p.$$eval('.bench-staff section button',els=>els.length),7);await click('.bench-staff .exit');
    await checkScreen('benchscr');
    await click('.ob-kitbag');await action('scoutSelect');await action('scoutSelect');
    assert.equal(await p.$('.modal-backdrop'),null);await action('scoutSearch');await shot('search');await esc();await action('scoutExit');
    await tool(16);const ids=()=>p.$$eval('[data-action=teamSelSelect]',a=>a.map(e=>e.dataset.player));
    const a=await ids();const sel=i=>'[data-action=teamSelSelect][data-player="'+a[i]+'"]';
    await p.click(sel(2),{button:'right'});assert(await p.$('#carry-name'));await click(sel(4));
    assert.equal((await ids())[4],a[2]);await p.click(sel(4),{button:'right'});await esc();assert(!await p.$('#carry-name'));
    await tool(8);await action('transferSelect');await action('transferView');await shot('player');
    await click('.dos-view [data-action=transferApproach]');await shot('approach');await action('transferOfferView');await esc();assert(await p.$('.offer-classic'));
    await esc();assert(await p.$('.dos-view'));await esc();assert(await p.$('.transfer-classic'));
    await tool(2);await click('.ob-phone');await click('[data-target=bet]');await shot('bet');
    await click('[data-action=betType][data-type="1"]');await click('[data-delta="10000"]');await shot('stake');
    await action('betPlace');assert.equal(await p.$('.dos-bet'),null);
    await tool(23);await action('doSave');
    const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    assert.equal(data.bets.at(-1).stake,10000);assert.equal(data.bets.at(-1).type,'draw');
    assert(data.staffTerms[data.staff.physios[0]].until);
    await load();await tool(13);await click('.ob-clipboard');assert.equal(await p.$$eval('.bench-staff section button',els=>els.length),7);
    await click('.bench-staff section button');await action('fireStaff');await action('confirmStaffAction');
    assert.equal(await p.$$eval('.bench-staff section button',els=>els.length),6);
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
