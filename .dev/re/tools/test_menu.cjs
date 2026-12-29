const puppeteer=require("puppeteer-core"), assert=require("node:assert");
(async()=>{
 const b=await puppeteer.launch({executablePath:"/usr/bin/google-chrome",args:["--no-sandbox","--disable-dev-shm-usage","--mute-audio"]});
 try {
 const p=await b.newPage();
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('requestfailed',r=>{if(r.failure().errorText!=='net::ERR_ABORTED')errors.push(r.url()+r.failure().errorText)});
 p.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon')) errors.push(r.url()+r.status())});
 await p.setViewport({width:1280,height:800});
 await p.goto(process.env.URL,{waitUntil:"load",timeout:60000});
 const shot=async n=>p.screenshot({path:'/out/'+n+'.jpg',quality:82});
 assert.equal(await p.$eval('#hub',el=>el.lang),'en');
 assert.equal(await p.$eval('#hubStart span',el=>el.textContent),'Start Game');
 await shot('home');
 console.log('Home',await p.title(),errors.slice(0,3));
 await p.setViewport({width:390,height:844});await shot('mobile');
 assert(await p.evaluate(()=>hub.scrollWidth<=hub.clientWidth));
 await p.setViewport({width:1280,height:800});
 for(let key of ['video','music','sound','changes']){
   await p.click('[data-library='+key+']');
   assert.equal(await p.$eval('#hubSection',el=>el.textContent),
                {video:'Videos',music:'Music',sound:'Sounds',changes:'Changelog'}[key]);
   if(key!=='changes'){
    const player=key==='video'?'#hubVideo':'#hubAudio';
    const test=async()=>{
      await p.click('#hubTracks button:first-child');
      await p.waitForFunction(sel=>{const el=document.querySelector(sel);return el.currentTime>0||!!el.error},{timeout:10000},player);
      const state=await p.$eval(player,el=>[el.currentSrc,el.duration,el.error?.message]);
      console.log(key,await p.$$eval('#hubTracks button',a=>a.length),state);
      assert(!state[2]);
    };
    await test();await shot(key);
    if(key==='sound'){await p.select('#hubGroup','D');await test();}
   }else await shot(key);
   await p.keyboard.press('Escape');
   await p.waitForSelector('#hubStart',{visible:true,timeout:3000});
 }
 await p.click('#hubStart');
 await shot('game');
 console.log('Game',await p.evaluate(()=>[hub.open,document.body.dataset.screen,overlay.innerText.slice(0,100)]));
 assert(await p.evaluate(()=>!hub.open && overlay.children.length>0));
 await p.click('[data-step=players]');
 const step = await p.evaluate(()=>overlay.innerText);
 assert(step.includes('How many players?'));
 await p.click('#btnHub');
 assert.equal(await p.$eval('#hubStart span',el=>el.textContent),'Resume Game');
 await p.click('[data-library=changes]');
 await p.click('#hubBack');
 await p.click('#hubStart');
 assert.equal(await p.evaluate(()=>overlay.innerText),step);
 console.log('Resumed at player selection');
 assert(await p.evaluate(()=>!hub.open));
 if(process.env.URL.startsWith('http')){
   const result=await p.evaluate(async()=>{
     const paths = new Set();
     const gather=()=>{
       for (const btn of hubTracks.children){
         btn.click();
         const player = hubVideo.hidden ? hubAudio : hubVideo;
         paths.add(player.src);
         player.pause();
       }
     };
     btnHub.click();
     for(const key of ['video','music','sound']){
       document.querySelector('[data-library='+key+']').click();
       gather();
       if(key==='sound')for(const opt of Array.from(hubGroup.options).slice(1)){
         hubGroup.value=opt.value; hubGroup.dispatchEvent(new Event('change')); gather();
       }
       hubBack.click();
     }
     let queue = Array.from(paths), failed=[];
     await Promise.all(Array.from({length:6},async()=>{
       while(queue.length){
         const src=queue.pop();
         const res=await fetch(src,{method:'HEAD'});
         if(!res.ok || !Number(res.headers.get('content-length')) || !/^(audio|video)/.test(res.headers.get('content-type')))failed.push(src);
         const valid=await new Promise(resolve=>{
           const el=document.createElement(src.endsWith('.mp4')?'video':'audio');
           el.preload='metadata';
           el.onerror=()=>resolve(false);
           el.onloadedmetadata=()=>resolve(el.duration>0 && Number.isFinite(el.duration));
           el.src=src;
           setTimeout(()=>resolve(false),8000);
         });
         if(!valid) failed.push('Metadata: '+src);
       }
     }));
     return {count:paths.size,failed};
   });
   console.log('Media check',result);
   assert.equal(result.count,233); assert.equal(result.failed.length,0);
 }
 console.log('Errors',errors.slice(0,6));
 assert(!errors.length);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
