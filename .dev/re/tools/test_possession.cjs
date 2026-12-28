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
    await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(0,2);
      g.managerName='Match';
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    const checkScreen=async name=>assert.equal(await p.evaluate(()=>document.body.dataset.screen),name);
    const save=async()=>{
      await tool(23);await action('doSave');
      return p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    };
    await load();await tool(14);await click('[data-mode="Set Piece"]');await action('setPlay');
    await click('[data-action=setPieceSelect][data-index="6"]');
    await click('[data-routine=Long]');await shot('throw-in');assert(await p.$eval('.setpiece-list',el=>el.scrollHeight<=el.clientHeight+1));await action('setPieceSave');
    assert.equal((await save()).tactics.setPieces.throwIn,'Long');
    await load();await tool(21);await action('matchDetailsOk');await action('preKickOff');
    await new Promise(resolve=>setTimeout(resolve,2400));
    await p.waitForSelector('[data-action=liveMore]',{timeout:15000});await action('liveMore');await action('liveReports');await shot('report');assert(await p.$eval('.live-classic-body',el=>el.scrollHeight<=el.clientHeight+1));assert.match(await p.$eval('.live-reports-stats',el=>el.textContent),/Interceptions.*Throw-ins/);await action('closeModal');await action('liveMore');await action('openTeamTalkOverlay');await shot('tactics');
    await action('ttCycleStyle');await action('ttOpenFormation');await action('ttFormationRow');await action('ttFormationOk');await action('ttTogglePassing');await action('ttOpenTeamSel');
    const row=i=>click('[data-action=teamSelRow][data-row="'+i+'"]');
    await row(9);await action('teamSelSwap');await row(11);await shot('confirm');
    await action('teamSelConfirm');await shot('sub');await action('teamSelExit');await action('ttExit');
    for(let i=0;i<3;i++)await action('speedUp');
    await p.waitForSelector('[data-action=finalExit]',{timeout:100000});await shot('final');
    await action('finalExit');await action('journalistChoice');
    const g=await save(),m=g.lastMatch;
    assert(m.livePlayed);assert.equal(g.currentRound,1);
    assert.equal(m.stats.home.passes+m.stats.away.passes,360);
    assert.equal(m.stats.home.completed+m.stats.home.passesOut+m.stats.away.interceptions,m.stats.home.passes);
    const throws=m.events.filter(e=>e.kind==='throwIn' && e.teamId===g.teamId);
    assert(throws.length>0 && throws.every(e=>e.long));
    assert.equal(throws.length,m.stats.home.throwIns);
    assert.equal(throws.length,m.stats.away.passesOut);
    console.log('Long throws after reload',throws.length);
    const rows=m.ratings.home;
    assert.equal(new Set(rows.map(r=>r.id)).size,12);
    assert.equal(rows[9].id,g.tactics.lineup[9]);
    assert.equal(rows[9].minutes+rows[11].minutes,90);
    for(const r of rows)assert.equal(g.playerState[r.id].apps,1);
    assert.equal(m.homeGoals,rows.reduce((s,r)=>s+r.goals,0));
    assert.deepEqual(errors,[]);
    console.log('Live substitution, tactics and save passed',m.scoreline);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
