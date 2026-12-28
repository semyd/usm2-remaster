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
    const seed=await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(0);
      g.managerName='Manager';
      return E.serializeGame(g);
    });
    await p.evaluate(s=>localStorage.setItem('usm2-hd-save',s),seed);
    await p.reload({timeout:60000});
    await p.setViewport({width:1152,height:906});
    await click('#hubStartHD');
    await action('continueSave');await action('selectSave');await action('confirmLoadGame');
    await tool(21);await shot('details');await action('matchDetailsOk');
    await p.waitForSelector('.hd-field',{visible:true});
    assert.match(await p.$eval('.hd-fixture',el=>el.innerText),/1996/);
    await shot('pre');
    await action('preKickOff');
    await p.waitForSelector('.hd-radar',{visible:true});
    await p.waitForFunction(()=>!document.querySelector('#toast').classList.contains('visible'));
    await new Promise(resolve=>setTimeout(resolve,350));
    await shot('live');
    await action('toggleLivePause');
    const status=()=>p.evaluate(()=>[liveClock.dataset.minute,liveHomeScore.textContent,liveAwayScore.textContent]);
    const paused=await status();
    await click('[data-graphics=original]');
    await p.waitForSelector('.hd-field',{hidden:true});
    assert(!await p.$eval('.hd-radar',el=>el.offsetWidth));
    await shot('classic');
    await click('[data-graphics=hd]');
    await p.waitForSelector('.hd-field',{visible:true});
    assert.deepEqual(await status(),paused);
    await action('toggleNumbers');await shot('numbers');
    for (const weather of ['matchmud','matchwet','matchice','matchscr']){
      await p.evaluate(w=>{document.querySelector('#screenBg').src='assets/classic/'+w+'.png'},weather);
      await p.waitForSelector('.hd-field[data-weather='+weather+']');
      await shot(weather);
      assert.equal(await p.$$eval('.hd-field',els=>els.length),1);
    }
    await action('toggleLivePause');
    assert.deepEqual(errors,[]);
    console.log('HD match, pause, mode switching, numbers and weather passed');
  } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
