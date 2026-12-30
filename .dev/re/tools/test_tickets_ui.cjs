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
      localStorage.setItem("usm2-hd-save",E.serializeGame(g));
    });
    await p.reload({timeout:45000});await click('#hubStart');await action('continueSave');await action('selectSave');await action('confirmLoadGame');
    await click('[data-tool="11"]');await shot('start');
    const change=(area,comp,dir=1)=>click('[data-action=ticketAdjust][data-area="'+area+'"][data-comp="'+comp+'"][data-dir="'+dir+'"]');
    await change('coveredSeating','League');
    await change('coveredSeating','Cup');
    await change('coveredSeating','Season');
    await change('boxes','League');
    await change('boxes','Cup',-1);
    await change('boxes','Season');
    await change('school','League');
    await shot('adjusted');
    const values=()=>p.$$eval('.gate-row output',els=>els.map(e=>Number(e.textContent)));
    assert.deepEqual(await values(),[12,16,180,14,18,210,16,21,240,19,25,280,60,56,850,1100]);
    assert.equal(await p.$$eval('.gate-row button:disabled',e=>e.length),18);
    const prices=await values();
    for(const [label,cap] of [['Covered Seating','37,000'],['Boxes','700'],['All Areas','37,700']]){
      await click('[aria-label="Next area"]');
      assert((await p.$eval('.gate-all',e=>e.textContent)).includes(label));
      assert((await p.$eval('.gate-chart',e=>e.textContent)).includes(cap));
      assert.deepEqual(await values(),prices);
    }
    await action('ticketSummary');await shot('summary');await action('ticketSummaryClose');
    await click('.ticket-exit');await click('[data-tool="23"]');await action('doSave');
    await p.reload({timeout:45000});await click('#hubStartHD');await action('continueSave');await action('selectSave');await action('confirmLoadGame');
    await click('[data-tool="11"]');await shot('hd');
    assert.deepEqual((await values()).slice(-7),[19,25,280,60,56,850,1100]);
    const fs=require('node:fs');
    const template=Buffer.alloc(1347636);
    template.write('en',11);
    template.writeUInt32LE(1,648048);
    template.writeUInt32LE(0x12345678,1347632);
    fs.writeFileSync('/out/club.SVE',template);
    const choose=async(key,path)=>{
      const [chooser]=await Promise.all([p.waitForFileChooser(),action(key)]);
      await chooser.accept([path]);
    };
    await action('ticketSummary');
    const client=await p.createCDPSession();
    await client.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:'/out'});
    await choose('writeTicketFile','/out/club.SVE');
    for(let i=0;i<50 && !fs.existsSync('/out/club-tickets.SVE');i++)
      await new Promise(resolve=>setTimeout(resolve,100));
    const exported=fs.readFileSync('/out/club-tickets.SVE');
    assert.equal(exported.readUInt32LE(648056+2355),1100);
    assert.deepEqual(fs.readFileSync('/out/club.SVE'),template);
    await choose('readTicketFile','/out/club.SVE');
    await p.waitForSelector('.gate-row');
    assert((await values()).every(value=>value===0));
    await action('ticketSummary');
    await choose('readTicketFile','/out/club-tickets.SVE');
    await p.waitForSelector('.gate-row');
    assert.deepEqual((await values()).slice(-7),[19,25,280,60,56,850,1100]);
    assert.deepEqual(errors,[]);
    console.log("PASS DOS ticket clicks, summary, save and HD reload");
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
