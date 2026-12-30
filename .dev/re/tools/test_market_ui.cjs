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
    for(const mode of ["original","hd"]) {
      const expected=await p.evaluate(()=>{
        const E=window.USM2Engine,g=E.createGame(2);
        g.managerName="Market";
        while(!g.marketHistory?.length && g.currentRound<10) E.advanceRound(g);
        const tr=g.marketHistory[0];
        const player=E.getSquad(g.teamId,0,g)[0];
        E.setTransferListed(g,player.id,true);
        const st=g.playerState[player.id];
        st.contractWeeks=0;
        st.form=39;
        const buyerId=g.leagueIds.find(id=>id!==g.teamId);
        const bid={id:"test",date:g.lastMatch.date,playerId:player.id,buyerId,value:E.evaluatePlayer(player,g).valuation,fee:1800000,expires:g.currentRound+3};
        g.transferOffers=[bid];
        for(let i=1;i<100;i++){
          bid.randomState=13007*i;
          const result=E.replyToOffer(E.deserializeGame(E.serializeGame(g)),bid.id,"end");
          if(!result.tribunal) continue;
          localStorage.setItem("usm2-hd-save",E.serializeGame(g));
          return {player:tr.playerId,balance:g.finances.balance+result.fee};
        }
      });
      assert(expected);
      await p.reload({timeout:45000});
      await click(mode==="hd"?"#hubStartHD":"#hubStart");await action("continueSave");
      await action("selectSave");await action("confirmLoadGame");
      await tool(3);await click(".serra-index [data-page='400']");await click(".serra-index [data-page='440']");
      await shot("market-"+mode);
      await click('[data-action=tvTransferDetail][data-player="'+expected.player+'"]');
      assert(await p.$(".dos-view"));
      await esc();await tool(2);await tool(5);
      assert.match(await p.$eval(".sale-hint",e=>e.textContent),/tribunal/);
      await shot("tribunal-"+mode);
      await click("[data-choice=end]");
      await tool(23);await action("doSave");
      const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("usm2-hd-save")));
      assert.equal(saved.finances.balance,expected.balance);
      assert.equal(saved.transferHistory[0].tribunal,true);
      assert.equal(saved.transferOffers.length,0);
      console.log("PASS market and tribunal",mode);
    }
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
