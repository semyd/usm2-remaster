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
    for(const [rounds,opinion,sid] of [[6,75,"D70"],[7,50,"D71"],[9,35,"D72"],[5,40,null]]) {
      await p.evaluate((rounds,opinion)=>{
        const E=window.USM2Engine,g=E.createGame(1);
        g.unsponsoredRounds=rounds;
        g.confidence.chairmanOpinion=opinion;
        g.shirtOffer={name:"Test",weekly:1200,weeks:26,valid:3};
        localStorage.setItem("usm2-hd-save",E.serializeGame(g));
      },rounds,opinion);
      await p.reload({timeout:45000});await click(process.env.HD==='1'?'#hubStartHD':'#hubStart');
      await action('continueSave');await action('selectSave');await action('confirmLoadGame');
      await p.evaluate(()=>{
        window.voices=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          if(this.src.includes('/speech/D/')) window.voices.push(this);
          return play.call(this);
        };
      });
      await click('[data-tool="10"]');
      if (sid==="D70") {
        const toggle=()=>p.evaluate(()=>{
          const control=document.createElement('button');
          control.dataset.action='toggleOption';control.dataset.key='speech';
          document.querySelector('#overlay').append(control);control.click();
        });
        await toggle();await click('.ob-shirt');
        assert(await p.$('.sponsor-warning'));
        assert.equal(await p.evaluate(()=>window.voices.length),1);
        await esc();await toggle();
      }
      await click('.ob-shirt');
      if(sid){
        await p.waitForFunction(()=>window.voices.at(-1)?.currentTime>0);
        const info=await p.evaluate(()=>{
          const label=document.querySelector('.chair-quote'),ok=document.querySelector('.shirt-response');
          return [window.voices.at(-1).src,Math.max(...Array.from(label.children,s=>s.getBoundingClientRect().bottom))<=ok.getBoundingClientRect().top];
        });
        assert(info[0].endsWith('/'+sid+'.mp3'));assert(info[1]);
        await shot(sid);
      }else assert(!await p.$('.sponsor-warning'));
      await action('shirtNext');assert(await p.evaluate(()=>window.voices.every(a=>a.paused)));
      await action('shirtAccept');assert(!await p.$('.sponsor-warning'));
      await action('shirtNext');await click('.ob-shirt-small');assert(!await p.$('.sponsor-warning'));
    }
    assert.deepEqual(errors,[]);
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
