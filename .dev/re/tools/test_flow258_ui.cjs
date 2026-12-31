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
    await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(1);
      g.managerName="G";
      g.news=[];
      g.readFaxes=[g.fixtures[0].date+"|Business Rates|"];
      localStorage.setItem("usm2-hd-save",E.serializeGame(g));
    });
    await p.reload({timeout:45000});await click(process.env.HD==='1'?'#hubStartHD':'#hubStart');await action('continueSave');await action('selectSave');await action('confirmLoadGame');
    const tool=n=>click('[data-tool="'+n+'"]');
    for (const i of [5,6,7]) {
      assert.equal(await p.$eval('[data-tool="'+i+'"]',b=>b.getAttribute("aria-disabled")),"true","empty tool "+i);
      await tool(i);
      assert.equal(await p.evaluate(()=>document.body.dataset.screen),"manascr");
      assert(!await p.$(".modal-backdrop"));
    }
    await tool(4);await action('cabSelectPlayer');await shot('cab');await action('cabBack');
    await esc();await tool(9);await action('fixtureRow');await shot('fixture');await action('fixtureDetailClose');
    await tool(10);await p.hover('.ob-tickets');await new Promise(r=>setTimeout(r,400));await shot('chair');
    await click('.ob-contracts');await shot('folder');assert.equal(await p.evaluate(()=>document.body.dataset.screen),'advertising');
    await tool(8);
    await p.evaluate(()=>{window.turns=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.turns.push(this.src);return play.call(this)}});
    await action('transferSelect');await action('transferApproach');await shot('offer');await action('transferOfferStep');
    await action('transferOfferView');await esc();await action('transferOfferCancel');
    await action('transferSell');await shot('sell');await action('transferSellRow');await action('saleView');await shot('saleView');await esc();
    await action('saleList');await shot('price');await action('saleSet');await action('saleUnlist');
    assert.deepEqual(await p.evaluate(()=>window.turns.filter(s=>/TURN|TILL/i.test(s))),[]);
    const count=()=>p.$$eval('.transfer-sell-row',rows=>rows.length);const beforeSale=await count();
    await action('saleList');await action('fastSell');await shot('sold');
    assert.equal(await count(),beforeSale-1);
    for (const i of [6,7]) assert.equal(await p.$eval('[data-tool="'+i+'"]',b=>b.getAttribute("aria-disabled")),"false");
    assert.deepEqual(errors,[]);
    console.log("Office and transfer checks passed");
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
