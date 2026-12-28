const puppeteer = require('puppeteer-core');
const assert = require('node:assert/strict');

(async () => {
  const b = await puppeteer.launch({timeout:90000,executablePath:'/usr/bin/google-chrome',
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
    const meta=await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(0);
      g.managerName='Cup Manager';
      while(!E.nextCup(g) && g.currentRound<g.fixtures.length) E.advanceRound(g);
      const cup=E.nextCup(g);
      const first=E.computeRound(g);
      first.selectedMatch.homeGoals=first.selectedMatch.awayGoals=0;
      E.applyRound(g,first);
      while(!E.nextCup(g) && g.currentRound<g.fixtures.length) E.advanceRound(g);
      const c=E.computeRound(g),m=c.selectedMatch;
      if(c.fixture.mode!=="replay")throw Error("Geen replay");
      E.setLineup(g,E.getLineup(g,g.teamId).map(p=>p.id));
      for(let seed=1;seed<500;seed++){
        g.seed=seed;
        const seedBase=(seed ^ Math.imul(g.teamId+1,2654435761) ^ Math.imul(g.currentRound+1,7919) ^ 0x5bd1e995)>>>0;
        const sim=E.createLiveMatch(m.homeId,m.awayId,E.createOriginalRng(seedBase),g,E.computeRound(g).selectedMatch.referee,c.fixture);
        if(!sim.advance(90).extraTime)continue;
        const match=sim.advance(120);
        if(!match.pens)continue;
        localStorage.setItem('usm2-hd-save',E.serializeGame(g));
        return {round:g.currentRound,seed,pens:match.pens};
      }
      throw Error("Geen strafschoppen");
    });
    console.log(meta);
    await load();await tool(21);await action('matchDetailsOk');await action('preKickOff');
    for(let i=0;i<3;i++)await action('speedUp');
    await p.waitForFunction(()=>Number(document.querySelector('#liveClock')?.dataset.minute)>90,{timeout:130000});
    await shot('extra-time');
    await p.evaluate(()=>{
      window.shown=[];
      new MutationObserver(()=>{
        const status=document.querySelector('#cupShootout [aria-live]')?.textContent;
        const n=Number(status?.match(/^Kick (\d+)/)?.[1]);
        if(n)window.shown[n-1]=status.endsWith(' score');
      }).observe(document.body,{childList:true,subtree:true});
    });
    await p.waitForSelector('#cupShootout i.scored',{timeout:55000});await shot('penalties');
    await p.waitForSelector('[data-action=finalExit]',{timeout:30000});await shot('result');
    await action('finalExit');await action('journalistChoice');await tool(23);await action('doSave');
    const g=await p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    assert.equal(g.currentRound,meta.round);
    const shown=await p.evaluate(()=>window.shown);
    console.log('Getoond',shown,'opgeslagen',g.lastMatch.pens);
    assert.deepEqual(g.lastMatch.pens.kicks,shown);
    assert.deepEqual(g.lastMatch.pens,meta.pens);
    assert.equal(g.lastMatch.stats.home.passes+g.lastMatch.stats.away.passes,480);
    assert.deepEqual(errors,[]);
    console.log('Verlenging en strafschoppen verwerkt',g.lastMatch.winner);
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
