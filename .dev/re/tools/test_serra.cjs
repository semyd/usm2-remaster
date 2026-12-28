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
    await load();await tool(3);await shot('p300');
    const page=async n=>click('.serra-index [data-page="'+n+'"]');
    const number=()=>p.$eval('.serra',el=>Number(el.dataset.number));
    const links=()=>p.$$eval('.serra-index nav button',els=>els.map(e=>Number(e.dataset.page)));
    const main=await links();
    assert.deepEqual(main,[310,330,340,350,360,370,400]);
    const seen=new Set([300]);
    async function visit(path){
      await tool(3);
      for(const n of path)await page(n);
      const n=path.at(-1);seen.add(n);
      if([317,318,319,320,321,346].includes(n)){
        assert(await p.$('.cup-scores,.cup-group'),'cup '+n);await esc();return;
      }
      assert.equal(await number(),n);
      if([310,311,341,351,361,400,410,440].includes(n))await shot('p'+n);
      if(n===311){
        await click('.serra-page button:last-child');await action('tvFixture');assert(await p.$('.modal-backdrop'));await esc();
        await click('.serra-page button:first-child');
      }
      if(n===341||n===351){await action(n===341?'tvTableRow':'tvFormRow');assert(await p.$('.modal-backdrop'));await esc();}
      const sub=await links();
      for(const child of sub)await visit([...path,child]);
      if(!sub.length){await click('.serra footer [data-page="300"]');assert.equal(await number(),300);}
    }
    for(const n of main){await visit([n]);console.log('P'+n,seen.size);}
    await tool(3);await click('.serra header button:last-child');assert.equal(await number(),310);
    await click('.serra header button:first-child');assert.equal(await number(),300);
    for(let i=1;i<=4;i++){await tool(3);await click('.serra footer button:nth-child('+i+')');assert.equal(await number(),[310,330,340,350][i-1]);}
    assert.equal(seen.size,60);
    await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(0);g.managerName='Teletext';
      for(let i=0;i<5;i++)E.advanceRound(g);
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    await load();
    for(const [menu,n,key] of [[330,335,'tvResultRow'],[360,365,'tvPlayerDetail'],[370,375,'tvPlayerDetail'],[410,415,'tvManagerRow']]){
      await tool(3);if(menu===410)await page(400);
      await page(menu);await page(n);await shot('played'+n);await action(key);
      assert(await p.$('.modal-backdrop'));await esc();assert.equal(await number(),n);
    }
    await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(0);g.managerName='Free day';
      g.currentRound=g.fixtures.length;g.cups=[];
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    await load();await tool(2);await click('.ob-phone');await click('[data-target=bet]');
    assert.equal(await p.$eval('.dos-injuries',el=>el.textContent),'You have no game today');
    await esc();await checkScreen('manascr');
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
