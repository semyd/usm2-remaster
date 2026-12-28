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
    const save=async()=>{
      await tool(23);await action('doSave');
      return p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    };
    await load();await tool(2);await click('.ob-fax');await click('[data-target=arrangeFriendlies]');
    await action('friendlyArrange');
    await action('friendlySelect');await action('friendlyArrange');await action('friendlyArrange');
    await shot('arranged');
    await click('[data-venue=A]');await click('.friendly-classic-club:nth-child(2)');await action('friendlyArrange');
    await click('.friendly-btn.exit');const g=await save();
    assert.equal(g.friendlies.length,2);
    assert.equal(g.friendlies[0].homeId,g.teamId);
    assert.equal(g.friendlies[1].awayId,g.teamId);
    await load();await tool(9);await shot('calendar');
    const first=()=>p.$eval('[data-action=fixtureRow]',e=>e.textContent);
    assert.match(await first(),/Friendly/);
    await action('fixtureRow');await shot('details');await esc();
    await tool(21);await shot('match');await action('matchDetailsCancel');
    await tool(21);await action('matchDetailsOk');await action('instantSim');await shot('score');await action('finalExit');
    await checkScreen('fixtures');await shot('played');assert.match(await first(),/\d+-\d+/);
    const after=await save();
    assert.equal(after.currentRound,0);assert.deepEqual(after.table,g.table);
    assert(after.friendlies[0].score);assert.equal(after.friendlies[1].score,null);
    assert(after.finances.balance>g.finances.balance);
    await load();await tool(21);await action('matchDetailsOk');await action('preKickOff');await shot('live');
    for(let i=0;i<3;i++)await action('speedUp');await p.waitForSelector('[data-action=finalExit]',{timeout:65000});await action('finalExit');await action('journalistChoice');await checkScreen('fixtures');
    const end=await save();
    assert(end.friendlies[1].score);assert.equal(end.currentRound,0);
    assert.equal(end.finances.balance,after.finances.balance);
    await load();await tool(21);await action('matchDetailsOk');await action('instantSim');await action('finalExit');
    assert.equal((await save()).currentRound,1);
    assert.deepEqual(errors,[]);
    console.log('Fax, home and away friendlies, cancellation, instant and live matches, saves and league checks passed.');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
