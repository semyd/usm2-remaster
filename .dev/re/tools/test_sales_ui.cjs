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
    const load=async()=>{
      await p.reload({timeout:45000});await click('#hubStart');await action('continueSave');
      await action('selectSave');await action('confirmLoadGame');
    };
    const initial=await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(2,1);
      g.managerName="Seller";
      for(const player of E.getSquad(g.teamId,0,g)) E.setTransferListed(g,player.id,true);
      for(let i=0;i<20;i++) {
        E.advanceRound(g);
        const bids=g.transferOffers;
        const one=bids.find(x=>bids.some(y=>x!==y && x.playerId===y.playerId));
        if(!one) continue;
        for(const x of [...bids]) if(x.playerId!==one.playerId) E.replyToOffer(g,x.id,"end");
        localStorage.setItem("usm2-hd-save",E.serializeGame(g));
        return {id:one.id,playerId:one.playerId,fee:one.fee,balance:g.finances.balance};
      }
    });
    assert(initial);
    const choose=name=>click('[data-choice="'+name+'"]');
    const save=async()=>{
      await esc();if(await p.$(".modal-backdrop")) await esc();
      await tool(23);await action('doSave');
      return p.evaluate(()=>JSON.parse(localStorage.getItem('usm2-hd-save')));
    };
    await load();await tool(8);await action('transferSell');
    await click('[data-action=transferSellRow][data-player="'+initial.playerId+'"]');
    await shot('sell');await action('viewSaleOffers');
    await choose('view');await esc();await esc();
    assert(await p.$('[data-action=viewSaleOffers]'));
    await action('saleUnlist');
    assert(!await p.$('[data-action=viewSaleOffers]'));
    await action('saleList');await action('saleSet');
    assert(await p.$('.transfer-sell-row.selected.listed'));
    await load();await tool(5);await shot('offers');
    await choose('view');await shot('player');await click('.dos-view [data-action=closeModal]');
    assert.equal(await p.$eval('[data-choice=view]',e=>e.dataset.bid),initial.id);
    await action('nextFax');await choose('end');await action('prevFax');
    assert.equal(await p.$eval('[data-choice=view]',e=>e.dataset.bid),initial.id);
    await choose('reject');await shot('revised');
    const pending=await save();
    assert.equal(pending.transferOffers.length,1);
    const bid=pending.transferOffers[0];
    assert(bid.attempts===1 && bid.fee>initial.fee);
    assert.equal(pending.finances.balance,initial.balance);
    await load();await tool(5);assert.match(await p.$eval(".sale-amount",e=>e.textContent),/Revised offer/);
    await choose('accept');await shot('sold');
    const sold=await save();
    assert.equal(sold.transferOffers.length,0);
    assert.equal(sold.transferHistory[0].fee,bid.fee);
    assert.equal(sold.finances.balance,initial.balance+bid.fee);
    assert(sold.playerState[bid.playerId].leftClub);
    assert.deepEqual(errors,[]);
    console.log("Competing bids, player details, ending talks, improved bid, reload and acceptance passed.");
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
