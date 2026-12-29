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
    p.on('requestfailed',r=>{if(r.failure().errorText!=='net::ERR_ABORTED') errors.push(r.url().slice(0,120))});
    p.on('response', r=>{if(r.status()>=400&&!r.url().includes('favicon')) errors.push(r.url())});
    await p.setViewport({width:1280,height:800});
    await p.evaluateOnNewDocument(()=>{
      window.players=[];
      const AudioBase=window.Audio;
      window.Audio=class extends AudioBase {
        constructor(src) {
          super(src);
          if (/MUSIC|openusm/.test(src)) players.push(this);
        }
      };
    });
    await p.goto(process.env.URL,{timeout:60000});
    const click = s=>p.click(s);
    const check = async file=>{
      await p.waitForFunction(f=>players.some(a=>a.src.endsWith(f)&&a.currentTime>0&&!a.paused),{timeout:12000},file);
      const playing=await p.evaluate(()=>players.filter(a=>!a.paused).map(a=>[a.src.split('/').pop(),a.loop]));
      assert.deepEqual(playing,[[file,!file.startsWith('MUSIC')]]);
      console.log('Playing',file);
    };
    const silent=async()=>assert(await p.evaluate(()=>players.every(a=>a.paused)));
    await p.evaluate(()=>{
      const E=window.USM2Engine,g=E.createGame(0);
      g.managerName='Manager';
      localStorage.setItem('usm2-hd-save',E.serializeGame(g));
    });
    await p.reload({timeout:60000});
    await click('#hubStartHD');await check('main.wav');
    for(const a of ['continueSave','selectSave','confirmLoadGame'])await click('[data-action='+a+']');
    await click('[data-tool="2"]');await check('main.wav');
    await click('[data-tool="10"]');await check('chairman.mp3');
    await click('[data-graphics=original]');await check('MUSIC3.WAV');
    await click('#btnMusic');await silent();
    await click('[data-graphics=hd]');await silent();
    await click('#btnMusic');await check('chairman.mp3');
    await click('[data-tool="13"]');await check('main.wav');
    await click('#btnHub');await silent();
    await click('[data-library=music]');
    for (const [i,file] of [[7,'main.wav'],[8,'chairman.mp3']]){
      await click('#hubTracks button:nth-child('+i+')');
      await p.waitForFunction(f=>hubAudio.currentSrc.endsWith(f)&&hubAudio.currentTime>0,{timeout:12000},file);
      console.log('Preview',file,await p.evaluate(()=>hubAudio.duration));
    }
    await click('#hubBack');await click('#hubStart');await check('MUSIC4.WAV');
    assert.deepEqual(errors,[]);
  } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
