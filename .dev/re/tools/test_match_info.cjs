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
    const action = key=>p.click('[data-action="'+key+'"]');
    for (const [i,quality] of ["Good","Wet","Muddy","Icy","Firm"].entries()) {
      const expected=await p.evaluate(index=>{
        const E=window.USM2Engine,g=E.createGame(0,2);
        g.managerName="Match";
        g.ground.stands[0].cap+=500;
        const homeId=index===0?0:2,awayId=homeId===0?2:0;
        const round=(index+10-homeId*3)%5||5;
        g.friendlies=[{competition:"Friendly",round,date:g.fixtures[0].date,homeId,awayId,score:null}];
        localStorage.setItem("usm2-hd-save",E.serializeGame(g));
        return E.groundCapacity(homeId===0?g.ground:E.createGround(E.teamById(homeId))).toLocaleString('en-GB');
      },i);
      await p.reload({timeout:60000});
      await p.click(i%2?'#hubStartHD':'#hubStart');
      for(const key of ['continueSave','selectSave','confirmLoadGame']) await action(key);
      await p.click('[data-tool="21"]');
      const details=await p.$eval('.match-details-body',el=>el.textContent);
      assert(details.includes('Pitch Quality : '+quality),details);
      const file=["matchscr","matchwet","matchmud","matchice","matchscr"][i];
      assert((await p.$eval('#screenBg',el=>el.src)).endsWith('/'+file+'.png'));
      await action('matchDetailsOk');
      await action('preKickOff');
      await action('liveMore');
      await action('liveInfo');
      const info=await p.$$eval('.live-info-cell',els=>Object.fromEntries(els.map(el=>[el.firstElementChild.textContent,el.lastElementChild.textContent])));
      assert(info.Weather.toLowerCase().includes(quality.toLowerCase()));
      assert.equal(info.Capacity,expected);
      console.log(quality,file,info.Venue,info.Capacity);
    }
    assert.deepEqual(errors,[]);
  } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
