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
      const E=window.USM2Engine,g=E.createGame(0);
      g.managerName='Match';
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    const checkScreen=async name=>assert.equal(await p.evaluate(()=>document.body.dataset.screen),name);
    await load();
    const result=await p.evaluate(()=>{
      const E=window.USM2Engine, original=E.evaluatePlayer;
      let calls=0;
      E.evaluatePlayer=(...args)=>{calls++;return original(...args)};
      const sample=[];
      document.querySelector('[data-tool="8"]').click();
      const names=()=>[...document.querySelectorAll('.transfer-classic-row[data-player]')].map(e=>e.dataset.player);
      const first=names();
      for(let i=0;i<11;i++){
        calls=0;
        const start=performance.now();
        document.querySelector('[data-action=transferScroll][data-dir="1"]').click();
        sample.push({ms:performance.now()-start,calls});
      }
      return {first,last:names(),calls:sample[5].calls,median:sample.map(s=>s.ms).sort((a,b)=>a-b)[5]};
    });
    require('node:fs').writeFileSync('/out/speed.json',JSON.stringify(result));
    console.log(result.calls,result.median);
    assert(result.calls > 0 && result.calls <= 3000, "Controleer herhaalde waardeberekeningen bij scrollen");
    assert.equal(result.first.length,23);assert.notDeepEqual(result.first,result.last);assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
