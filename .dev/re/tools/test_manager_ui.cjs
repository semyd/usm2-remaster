const puppeteer = require("puppeteer-core");
const assert = require("node:assert/strict");

(async()=>{
  const browser = await puppeteer.launch({executablePath:"/usr/bin/google-chrome",
    args:["--allow-file-access-from-files","--no-sandbox","--disable-dev-shm-usage","--mute-audio"]});
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on("pageerror", e=>{errors.push(String(e));console.error(e);});
    await p.setViewport({width:640,height:522});
    await p.goto(process.env.URL,{timeout:45000});
    const click = selector=>p.click(selector);
    const action = key=>click('[data-action="'+key+'"]');
    const tool = id=>click('[data-tool="'+id+'"]');
    const shot = name=>p.screenshot({path:"/out/"+name+".png"});
    const load = async mode=>{
      await p.reload({timeout:45000});
      await click(mode==="hd"?"#hubStartHD":"#hubStart");
      await action("continueSave"); await action("selectSave"); await action("confirmLoadGame");
      assert.equal(await p.evaluate(()=>document.documentElement.dataset.mode),mode);
    };
    const prepare = async status=>p.evaluate(status=>{
      const E=window.USM2Engine,g=E.createGame(1);
      g.managerName="Morgan";
      if(status==="expiry"){
        while(g.currentRound<g.fixtures.length || E.nextCup(g)) E.advanceRound(g);
        g.manager.years=1;
        for(const k of Object.keys(g.confidence)) g.confidence[k]=85;
      } else if(status==="dismissed") {
        g.manager.status=status;
        for(const k of Object.keys(g.confidence)) g.confidence[k]=5;
      }
      localStorage.setItem("usm2-hd-save",E.serializeGame(g));
    },status);
    for(const mode of ["original","hd"]) {
      await prepare("active"); await load(mode);
      await tool(4); await click(".mfc-tab[data-modal=fileManager]");
      await shot("manager-"+mode);
      await action("managerAskResign"); await action("managerCancel");
      await action("managerAskResign"); await action("managerResign");
      await action("managerDecline"); await action("managerCancel");
      await action("managerAccept");
      await tool(23); await action("doSave");
      const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("usm2-hd-save")));
      assert.notEqual(saved.teamId,1);
      assert.equal(saved.manager.history[0].reason,"resigned");
      await load(mode);
      await prepare("expiry"); await load(mode);
      await tool(21); await action("newSeason");
      await shot("offers-"+mode);
      await action("managerBack"); await action("newSeason");
      await click('[data-action=managerAccept][data-job="1"]');
      await tool(23); await action("doSave");
      const next=await p.evaluate(()=>JSON.parse(localStorage.getItem("usm2-hd-save")));
      assert.equal(next.manager.years,5);
      assert.equal(next.season,2);
      await prepare("dismissed"); await load(mode);
      await p.keyboard.press("Escape"); await tool(21);
      await action("managerRetire"); await action("managerEnd");
      assert.equal(await p.evaluate(()=>document.body.dataset.screen),"start");
      console.log("PASS",mode);
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
