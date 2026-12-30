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
    await p.goto(process.env.URL,{timeout:60000});
    const result=await p.evaluate(()=>{
      const hd=window.USM2HDMatch;
      const canvas=document.createElement('canvas');
      canvas.width=960;canvas.height=600;
      const c=canvas.getContext('2d');
      c.fillStyle='#387c3f';c.fillRect(0,0,960,600);
      const project=(u,v)=>({x:u*1920,y:v*1080});
      const player=(team,role)=>({team,role,n:7,playerId:team+1,animClock:0,facing:team?6:2,u:.7,v:.5});
      const striker=player(0,'FWD'),keeper=player(1,'GK'),defender=player(1,'DEF');
      const scene={players:[striker,keeper],simTime:5,ball:{}};
      const flight={kind:'save',team:0,t:1,dur:1,toV:.46,fromU:.8,toU:1,keeperId:2,targetPlayer:striker};
      const facts=[];
      for(let row=0;row<4;row++)for(let frame=0;frame<5;frame++){
        flight.kind=['save','save','pass','goal'][row];
        flight.toV=row===0?.46:.54;
        flight.t=[.32,.68,1,1,1][frame];
        flight.recorded=row===2;
        flight.targetPlayer=row===2?defender:striker;
        scene.ball.flight=frame<3 && row!==3 ? flight:null;
        scene.ball.owner=row===2?defender:keeper;
        scene.contact={flight,time:5};
        scene.simTime=5+(row===3?frame*.215:[0,0,0,.115,.55][frame]);
        scene.holdTimer=row===3?.95-frame*.215:0;
        scene.holdAction=row===3?'kickoff':null;
        const before=JSON.stringify(scene);
        const pose=hd.motion(scene,project);
        const p=[keeper,keeper,defender,striker][row];
        const x=95+192*frame,y=135+150*row;
        hd.player(c,p,x,y,3.3,['#bf283f','#fff'],pose);
        if(row<3 && frame===2){
          const at=project(p.u,p.v),scale=3.3/(2.15+p.v*1.15);
          const target={...pose.ball,x:x+(pose.ball.x-at.x)*scale,y:y+(pose.ball.y-at.y)*scale};
          hd.ball(c,x,y,y,{ball:target});
        }
        if(JSON.stringify(scene)!==before)throw Error('Renderer modified the scene');
        if(frame===2)facts.push([pose.dive,pose.slide,pose.celebration,pose.shooter===striker]);
      }
      // A routine pass must not trigger a slide. A wide shot gets a kick only.
      scene.ball.flight=flight;
      flight.kind="pass";flight.targetPlayer=striker;flight.recorded=true;
      if(hd.motion(scene,project)) throw Error("Unexpected tackle");
      flight.kind="wide";flight.t=.04;
      const shot=hd.motion(scene,project);
      if(!shot.kick || shot.dive || shot.celebration) throw Error("Unexpected shot pose");
      scene.ball.flight=null;scene.holdAction=null;scene.contact=null;
      if(hd.motion(scene,project)) throw Error("Pose survived restart");
      document.body.replaceChildren(canvas);
      return facts;
    });
    assert.equal(result[0][0],1);
    assert.equal(result[1][0],1);
    assert.equal(result[2][1],1);
    assert(result[3][2]>0 && result[3][3]);
    await p.screenshot({path:'/out/poses.png',clip:{x:0,y:0,width:960,height:600}});
    assert.deepEqual(errors,[]);
    console.log("Both dive directions, interception, goal celebration and scene immutability passed");
  } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
