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
    await load();await tool(14);
    await click('[data-mode=Move]');
    await click('.field [data-slot="9"]');await click('[data-move=Pass]');
    await click('[data-action=boardStep][data-dir="1"]');
    await click('[data-move=Move]');
    const field=await p.$eval('.field',el=>el.getBoundingClientRect().toJSON());
    await p.mouse.click(field.left+field.width*.86,field.top+field.height*.41);
    await action('boardTrails');await shot('pattern');
    await tool(23);await action('doSave');
    const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    const key=data.tactics.formation+'/Move/3/';
    assert.equal(data.tactics.boards[key+'0'][9].move,'Pass');
    assert.equal(data.tactics.boards[key+'1'][9].move,'Move');
    assert.equal(data.tactics.boards[key+'1'][9].x,86);
    await load();await tool(21);await action('matchDetailsOk');await action('preKickOff');
    await new Promise(resolve=>setTimeout(resolve,2000));await shot('run');
    for(let i=0;i<3;i++)await action('speedUp');
    await p.waitForSelector('[data-action=finalExit]',{timeout:65000});
    await shot('final');await action('finalExit');await action('journalistChoice');
    await checkScreen('results');assert.deepEqual(errors,[]);
    console.log('Twee getekende stappen, herladen, live aftrap, eindstand en terugweg geslaagd.');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
