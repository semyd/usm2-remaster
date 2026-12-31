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
    await click('[data-tool="1"]');await click('[data-facility=road]');
    await p.waitForSelector('#groundCanvas[data-ready=true]');
    const move=async(x,y)=>{await p.mouse.move(x,42+y);await new Promise(r=>setTimeout(r,300));};
    await move(525,400);await shot('grass');await move(320,270);await shot('blocked');
    await p.mouse.click(320,312);
    for (const [x,y] of [[525,400],[525,400],[533,404]]) {
      await move(x,y);await p.mouse.click(x,y+42);await p.waitForSelector("#groundCanvas[data-ready=true]");
    }
    await shot("extension");await p.mouse.click(533,446,{button:"right"});await action("groundClosePanel");
    await click('[data-tool="23"]');await action("doSave");
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("usm2-hd-save")));
    assert.deepEqual(saved.ground.buildings.map(b=>[b.row,b.col,b.cells.length]),[[87,33,4],[88,33,2]]);
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
