const puppeteer = require('puppeteer-core');
const assert = require('node:assert/strict');

(async () => {
  const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',
    args:[...(process.env.URL.startsWith('file:') ? ['--allow-file-access-from-files'] : []),'--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
  try {
    const p = await b.newPage();
    const errors = [];
    p.on('pageerror', e => { errors.push(String(e)); console.error(e); });
    p.setDefaultTimeout(5000);
    p.on('requestfailed',r=>{if(r.failure().errorText!=='net::ERR_ABORTED') errors.push(r.url().slice(0,120))});
    p.on('response', r=>{if(r.status()>=400&&!r.url().includes('favicon')) errors.push(r.url())});
    await p.setViewport({width:1280,height:800});
    await p.goto(process.env.URL,{timeout:60000});
    const shot = async name=>{
      await p.mouse.move(2,2);
      await p.evaluate(async()=>{
        const visible=[getComputedStyle(screenBg).content,...Array.from(document.querySelectorAll('[data-tool]'),el=>getComputedStyle(el,'::before').backgroundImage)];
        await Promise.all(visible.filter(s=>s.startsWith('url(')).map(s=>{const img=new Image();img.src=s.slice(5,-2);return img.decode()}));
      });
      await p.screenshot({path:'/out/'+name+'.jpg',quality:90});
      console.log(name,await p.evaluate(()=>document.body.dataset.screen));
    };
    const click = s=>p.click(s);
    const action = a=>click('[data-action="'+a+'"]');
    const tool = i=>click('[data-tool="'+i+'"]');
    const saved = ()=>p.evaluate(()=>localStorage.getItem('usm2-hd-save'));
    const seed=await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(0);
      g.managerName='Manager';
      return E.serializeGame(g);
    });
    await shot('main-menu');
    await p.setViewport({width:390,height:844});
    assert(await p.evaluate(()=>hub.scrollWidth<=hub.clientWidth));
    await shot('mobile');
    await p.setViewport({width:1024,height:810});
    const results=[];
    for(const mode of ['original','hd']) {
      const hd=mode==='hd';
      await p.evaluate(s=>localStorage.setItem('usm2-hd-save',s),seed);
      await p.reload({timeout:60000});
      await click(hd?'#hubStartHD':'#hubStart');
      if(hd) await p.waitForFunction(()=>getComputedStyle(screenBg).content.includes('main.webp'));
      await shot(mode+'-start');
      await action('continueSave');await action('selectSave');await action('confirmLoadGame');
      await tool(2);
      const screen=()=>p.evaluate(()=>getComputedStyle(screenBg).content);
      assert(hd?(await screen()).includes('manager.webp'):(await screen())==='normal');
      await p.mouse.move(2,2);
      if(hd) await p.waitForFunction(()=>getComputedStyle(document.getElementById('toast')).opacity==='0');
      await shot(mode+'-office');
      await tool(13);await shot(mode+'-bench');
      await click('.ob-teamsheet');await shot(mode+'-team');
      const snapshot=()=>p.evaluate(()=>[overlay.innerText,localStorage.getItem('usm2-hd-save')]);
      const before=await snapshot();
      for (const target of [hd?'original':'hd',mode]) {
        const selector='#graphics [data-graphics="'+target+'"]';
        if (!hd) await p.setViewport({width:390,height:844});
        await click(selector);
        assert.equal(await p.$eval('#graphics [aria-pressed=true]',el=>el.dataset.graphics),target);
        assert.equal(await p.evaluate(()=>document.documentElement.dataset.mode),target);
        assert.equal(await p.$eval('#hub',el=>el.open),false);
        assert.deepEqual(await snapshot(),before);
        assert(await p.$eval('#chrome',el=>el.scrollWidth<=el.clientWidth));
        if (!hd) await p.setViewport({width:1024,height:810});
      }
      await click('#btnHub');await click(hd?'#hubStart':'#hubStartHD');
      assert.deepEqual(await snapshot(),before);
      await click('#btnHub');await click(hd?'#hubStartHD':'#hubStart');
      assert.deepEqual(await snapshot(),before);
      for (const [i,name] of [[8,'transfers'],[10,'chair'],[19,'bank'],[0,'ground']]) {
        await tool(i);if(hd)await shot(name);
      }
      await tool(21);await action('matchDetailsOk');await shot(mode+'-prematch');
      await action('instantSim');await shot(mode+'-result');
      await action('finalExit');
      await tool(23);await action('doSave');
      results.push(await saved());
      assert.equal(JSON.parse(results.at(-1)).currentRound,1);
    }
    assert.notEqual(results[0],seed);
    assert.equal(results[0]===results[1],true,'Career data diverged after match');
    assert.deepEqual(errors,[]);
    console.log('Both graphics modes passed, identical save after match');
  } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
