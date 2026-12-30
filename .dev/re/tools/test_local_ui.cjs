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
    const buttons = () => p.$$eval('.dos-start button', els=>els.map(e=>e.innerText.trim()));
    await click('#hubStart');
    await shot('menu');
    assert.deepEqual(await buttons(), ['Start New Game','Load Old Game']);
    await esc(); await shot('exit'); await action('closeModal');
    await action('continueSave'); await shot('load');
    assert.equal(await p.$eval('[data-action=confirmLoadGame]',e=>e.disabled),true);
    await action('closeModal');
    await click('[data-step=players]'); await shot('players');
    assert.deepEqual(await buttons(),['1','2','3','4','5','6','7','8','OK']);
    await click('[data-count="2"]'); await click('[data-step=manager]');
    for (const [name,id] of [['Taylor',1],['Morgan',2]]) {
      await p.type('#managerNameInput',name);
      await p.keyboard.press('Enter');
      if(id===2) assert(await p.$eval('[data-team="1"]',e=>e.disabled));
      await click('[data-team="'+id+'"]');
      await click('[data-step=cash]');
      await click('[data-amount="1000000"]');
    }
    await action('startGame');
    await p.waitForSelector('body[data-screen=ground]');
    await new Promise(resolve=>setTimeout(resolve,1200));
    const play=()=>click('[data-tool="21"]');
    await play();await shot('handoff');
    assert.match(await p.$eval('.career-panel',e=>e.innerText),/Morgan/i);
    await action('closeModal');
    await click('[data-tool="23"]');await action('doSave');
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    assert.equal(saved.teamId,2);
    assert.deepEqual(saved.local.ready,[1]);
    assert.equal(saved.local.clubs[1].managerName,'Taylor');
    await p.reload({timeout:45000});await click('#hubStartHD');await action('continueSave');
    await action('selectSave');await action('confirmLoadGame');
    await play();await shot('details');
    await action('matchDetailsOk');await action('preCancel');
    await play();await action('matchDetailsOk');await action('instantSim');
    await shot('result');
    assert.deepEqual(errors,[]);
    console.log("Local career passed");
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
