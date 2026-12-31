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
    const raw=await p.evaluate(()=>{
      const E=window.USM2Engine;
      let g=E.createGame(1);
      while(g.currentRound<g.fixtures.length) E.advanceRound(g);
      g=E.rolloverSeason(g);
      for(let i=0;i<4;i++) E.advanceRound(g);
      g.managerName="G";
      localStorage.setItem("usm2-hd-save",E.serializeGame(g));
      return {keeper:E.playerHistory(g,E.getSquad(1,0,g).find(r=>r.surname==="Seaman").id),wing:E.playerHistory(g,752)};
    });
    await p.reload({timeout:45000});await click(process.env.HD==='1'?'#hubStartHD':'#hubStart');await action('continueSave');await action('selectSave');await action('confirmLoadGame');
    await click('[data-tool="4"]');await action('cabSelectPlayer');
    const rows=()=>p.$$eval('.history-row',list=>list.map(r=>Array.from(r.children,c=>c.textContent)));
    await shot('history');
    const data=await rows();
    console.log(data);
    assert.deepEqual(data.map(r=>r[0]),["This Season","1996/97","Career"]);
    assert.equal(parseInt(data[2][1]),raw.keeper.career.apps);
    await action('cabBack');await esc();await click('[data-tool="8"]');
    const target='[data-action="transferSelect"][data-player="752"]';
    for(let i=0;i<80 && !await p.$(target);i++)
      await click('[data-action="transferScroll"][data-dir="1"]');
    await click(target);await action('transferView');
    await shot('external');
    const info=await rows();
    console.log(info);
    assert.equal(info.at(-1)[0],"Career");
    assert.equal(parseInt(info.at(-1)[1]),raw.wing.career.apps);
    assert.equal(parseInt(info.at(-1)[1]),parseInt(info[0][1])+parseInt(info[1][1]));
    assert(raw.wing.career.apps>0);
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
