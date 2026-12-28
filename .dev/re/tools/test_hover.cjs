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
    const click = s=>p.click(s);
    const action = a=>click('[data-action="'+a+'"]');
    const tool = i=>click('[data-tool="'+i+'"]');
    const saved = ()=>p.evaluate(()=>localStorage.getItem('usm2-hd-save'));
    const seed=await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(0);
      g.managerName='Manager';
      g.news=[{date:'17 August 1996',headline:'Opening day',body:'The new season begins.'}];
      return E.serializeGame(g);
    });
    await p.evaluate(s=>localStorage.setItem('usm2-hd-save',s),seed);
    await p.reload({timeout:60000});
    await p.setViewport({width:1024,height:810});
    await click('#hubStartHD');
    await p.waitForSelector('html.open-art');
    await action('continueSave');await action('selectSave');await action('confirmLoadGame');
    let count=0;
    for(const i of [2,13,10,19]) {
      await tool(i);
      for(const button of await p.$$('.office-spot')) {
        const name=await button.evaluate(el=>el.dataset.hover);
        await p.mouse.move(2,2);
        await button.hover();
        const active=await button.evaluate(el=>el.matches(':hover'));
        assert(active,'Blocked target '+name);
        assert(await p.evaluate(()=>document.querySelector('.hd-motion')?.getAnimations({subtree:true}).length>0),'Missing motion '+name);
        if(['drawer0','tacticsboard','fax','shirt','red','phone','banker'].includes(name)){
          await new Promise(resolve=>setTimeout(resolve,560));
          await p.screenshot({path:'/out/'+name+'.jpg',quality:90});
        }
        await p.mouse.move(2,2);
        await p.waitForSelector('.hd-motion',{hidden:true,timeout:1800});
        count++;
      }
      console.log('Room',i,'passed, total targets',count);
    }
    await tool(2);
    await p.hover('.ob-fax');
    await p.hover('.ob-phone');
    assert.equal(await p.$$eval('.hd-motion',els=>els.length),1);
    await p.hover('.ob-tv');
    await click('#btnHub');await click('#hubStart');
    await p.hover('.ob-tv');
    assert.equal(await p.$('.hd-motion'),null);
    await click('#btnHub');await click('#hubStartHD');
    await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    await p.hover('.ob-phone');
    assert.equal(await p.$('.hd-motion'),null);
    await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
    await tool(13);await p.hover('.ob-tacticsboard');await click('.ob-tacticsboard');
    assert.equal(await p.evaluate(()=>document.body.dataset.screen),'tactics');
    assert.equal(await saved(),seed);
    assert.deepEqual(errors,[]);
    assert.equal(count,32);
    console.log('HD hover, mode switch, reduced motion and tactics click passed');
  } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
