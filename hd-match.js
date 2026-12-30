// HD drawing only. The existing match scene owns every position and clock.
(() => {
  "use strict";
  const tau = Math.PI * 2;
  function line(c, color, width, ...points) {
    c.strokeStyle=color;
    c.lineWidth=width;
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    c.stroke();
  }
  function oval(c, color, x,y,w,h) {
    c.fillStyle=color;
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,tau);
    c.fill();
  }
  function gradient(c,x,y,u,v,...colors) {
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }

  // Cache one pitch across overlay refreshes. Use local, repeatable grain
  // so drawing the grass never consumes randomness from the simulation.
  let pitch;
  function createPitch(weather,project) {
    const field=document.createElement("canvas");
    field.width=1920;
    field.height=1080;
    field.className="hd-field";
    field.dataset.weather=weather;
    field.setAttribute("aria-hidden","true");
    const c=field.getContext("2d");
    let seed=381;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const colors={
      matchscr:["#215d33","#439040","#347e36"],
      matchwet:["#174937","#327857","#286449"],
      matchmud:["#504b25","#81733f","#536331"],
      matchice:["#699499","#a9c5be","#91b7ad"]
    };
    const [dark,mid,near]=colors[weather]||colors.matchscr;
    // Interpolate between the original perspective rows for smooth markings.
    function pt(u,v) {
      const row=Math.min(17,Math.floor(v*440/25));
      const a=row*25/440, b=Math.min(1,(row+1)*25/440);
      const first=project(0,a), last=project(0,b);
      const t=(v-a)/(b-a);
      const left=first.x+(last.x-first.x)*t;
      return [left+(1920-2*left)*u,first.y+(last.y-first.y)*t];
    }
    function polygon(color,...points) {
      c.fillStyle=color;
      c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.fill();
    }
    const grass=gradient(c,0,110,0,1080,dark,mid,near);
    c.fillStyle=grass;
    c.fillRect(0,108,1920,972);
    for(let i=-2;i<20;i+=2){
      const x=i/18;
      polygon("#e4ff9819",pt(x,-.06),pt(x+1/18,-.06),pt(x+1/18,1.05),pt(x,1.05));
    }
    const turf=c.getImageData(0,108,1920,972);
    for(let i=0;i<turf.data.length;i+=4){
      const grain=(random()+random()-1)*32;
      for(let j=0;j<3;j++)turf.data[i+j]+=grain;
    }
    c.putImageData(turf,0,108);
    for(let i=0;i<19000;i++){
      const x=random()*1920,y=110+random()*970;
      c.fillStyle=i%2?"#faffb71a":"#02191421";
      c.fillRect(x,y,1,1+y/550);
    }
    for (const side of [0,1]) {
      const [x,y]=pt(side,.5);
      for(let i=0;i<340;i++){
        const wear=weather==="matchmud"?2:1;
        oval(c,"#a2895121",x+(1-side*2)*random()*135*wear,y+(random()+random()-1)*98,random()*9,random()*5);
      }
    }
    const white=weather==="matchice"?"#913b25":"#f2ffe5ed";
    c.lineJoin="round";
    function mark(...points){line(c,white,5,...points.map(([u,v])=>pt(u,v)))}
    function arc(u,v,r,start=0,end=tau) {
      const points=[];
      for(let i=0;i<=96;i++){
        const angle=start+(end-start)*i/96;
        points.push([u+Math.cos(angle)*r/105,v+Math.sin(angle)*r/68]);
      }
      mark(...points);
    }
    mark([0,0],[1,0],[1,1],[0,1],[0,0]);
    mark([.5,0],[.5,1]);
    arc(.5,.5,9.15);
    oval(c,white,...pt(.5,.5),7,5);
    for(const side of [0,1]) {
      const dir=1-side*2;
      for(const [depth,half] of [[16.5,20.16],[5.5,9.16]]){
        const x=side+dir*depth/105,v=half/68;
        mark([side,.5-v],[x,.5-v],[x,.5+v],[side,.5+v]);
      }
      const spot=side+dir*11/105,angle=side*Math.PI;
      oval(c,white,...pt(spot,.5),6,4);
      arc(spot,.5,9.15,angle-.926,angle+.926);
      arc(side,0,1.4,side*Math.PI/2,(side+1)*Math.PI/2);
      arc(side,1,1.4,-(side+1)*Math.PI/2,-side*Math.PI/2);
      // A sloping net, posts and raised crossbar on each goal line.
      const [x,y]=pt(side,.446),[u,v]=pt(side,.554);
      const dx=-dir*43;
      polygon("#10282055",[x,y],[u,v],[u+dx+16,v+10],[x+dx+16,y+10]);
      polygon("#eaffff26",[x,y-38],[u,v-38],[u+dx,v],[x+dx,y]);
      for(let i=0;i<=12;i++){
        const px=x+(u-x)*i/12,py=y+(v-y)*i/12;
        line(c,"#ffffffaa",1.4,[px,py-38],[px+dx,py]);
      }
      for(let i=0;i<=6;i++){
        const offset=dx*i/6,h=38*(1-i/6);
        line(c,"#ffffffaa",1.4,[x+offset,y-h],[u+offset,v-h]);
      }
      line(c,"#15273077",9,[x,y],[x,y-38],[u,v-38],[u,v]);
      line(c,"#fff",5,[x,y],[x,y-38],[u,v-38],[u,v]);
    }
    // Tiered seating, concrete steps and the roof shadow.
    c.fillStyle="#132335";
    c.fillRect(0,0,1920,86);
    for(let row=0;row<8;row++){
      const y=row*11;
      for(let seat=0;seat<168;seat++){
        const x=seat*11.5+random()*3;
        const kit=["#1d3344","#273845","#acb6b0","#5a6162","#ad432e","#e8e1c4","#214573","#71283a"];
        oval(c,kit[Math.floor(random()*kit.length)],x,y+6,5.5,6);
        oval(c,random()<.58?"#c09876":"#725043",x,y,3.2,3.9);
        oval(c,"#272120",x,y-2,3.4,2);
      }
    }
    for(let i=0;i<8;i++){
      for(let j=0;j<12;j++){
        const x=i*256+60+(i-3.5)*j*1.1;
        c.fillStyle="#7e8382";
        c.fillRect(x,j*7,23,5);
      }
    }
    c.fillStyle=gradient(c,0,0,0,84,"#020e23a8","#04132b12");
    c.fillRect(0,0,1920,84);
    line(c,"#aab3af",3,[0,76],[1920,76]);
    for(let i=0;i<1920;i+=80) c.fillRect(i,76,4,8);
    polygon("#07232635",[0,108],[1920,108],[1920,157],[0,276]);
    c.fillStyle=gradient(c,0,108,0,168,"#0008","#0000");
    c.fillRect(0,108,1920,60);
    c.font="bold italic 21px Arial";
    c.textAlign="center";
    for(let i=0;i<8;i++){
      c.fillStyle=["#132d49","#881e35","#ede2bf","#173f57"][i%4];
      c.fillRect(i*240,84,240,34);
      c.fillStyle=i%4===2?"#172944":"#ffefc3";
      c.fillText(["USM 2","MATCH DAY","1996 / 97","FOOTBALL"][i%4],i*240+120,109);
    }
    return field;
  }

  function mount(canvas,src,project) {
    const weather=src.split("/").pop().split(".")[0];
    if(pitch?.dataset.weather!==weather) {
      pitch?.remove();
      pitch=createPitch(weather,project);
    }
    if(pitch.nextSibling!==canvas) canvas.before(pitch);
  }

  function ease(t) {
    t=Math.min(1,Math.max(0,t));
    return t*t*(3-2*t);
  }
  // Sample the scene clock, never wall time. A paused or replayed frame
  // therefore keeps its pose even when the graphics mode is changed.
  function motion(scene,project) {
    const current=scene.ball.flight;
    const f=current || scene.contact?.flight;
    if (!f) return null;
    const age=current ? f.t-f.dur : scene.simTime-scene.contact.time;
    const towards=f.team===0?1:-1;
    if (f.kind==="pass" && f.recorded && f.targetPlayer && f.targetPlayer.team!==f.team) {
      if (age>.23 || (!current && scene.ball.owner!==f.targetPlayer)) return null;
      const slide=age<0?ease(1+age/.20):1-ease(age/.23);
      const side=f.fromU<f.toU?-1:1;
      const at=project(f.targetPlayer.u,f.targetPlayer.v);
      const scale=2.15+f.targetPlayer.v*1.15;
      return {interceptor:f.targetPlayer,slide,side,
        ball:{x:at.x+side*16*scale,y:at.y-3*scale,blend:slide}};
    }
    if (f.kind!=="goal" && f.kind!=="save" && f.kind!=="wide") return null;
    const goal=f.kind==="goal";
    const saved=f.kind==="save";
    const celebrating=goal && scene.holdAction==="kickoff" && scene.holdTimer>0;
    if (!current && !celebrating && !(saved && age<.52)) return null;
    const progress=current?f.t/f.dur:1;
    const kick=current?1-ease(f.t/.29):0;
    const keeper=scene.players.find(p=>p.team!==f.team &&
      (f.keeperId!=null?p.playerId===f.keeperId:p.role==="GK"));
    const dive=keeper && (goal || saved) ? ease((progress-.32)/.68)*(1-ease((age-.06)/.43)):0;
    const side=f.toV<.5?-1:1;
    const pose={shooter:f.targetPlayer,kick,keeper,dive,side,towards,
      celebration:celebrating?1-scene.holdTimer/.95:0,team:f.team};
    if (current && !goal && !saved) return pose;
    // The scene's approximate target can lie outside the HD posts.
    // For a scored shot carry the drawn ball through the mouth of the net.
    if (goal) {
      const v=.5+side*Math.min(.044,Math.abs(f.toV-.5));
      const net=project(f.team===0?1:0,v);
      const blend=ease(progress);
      pose.ball={x:net.x+towards*19,y:net.y-12,blend};
    } else if (keeper && dive>0) {
      const at=project(keeper.u,keeper.v);
      const scale=2.15+keeper.v*1.15;
      const glove=divePoint(towards,side,dive);
      pose.ball={x:at.x+glove[0]*scale,y:at.y+glove[1]*scale,blend:ease((progress-.62)/.38)*dive};
    }
    return pose;
  }

  function divePoint(towards,side,dive) {
    return [towards*(side>0?21:15)*dive,-18+(side*11+1)*dive];
  }
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

  function player(c,p,x,y,scale,kit,pose) {
    const dive=pose?.keeper===p?pose.dive:0;
    const slide=pose?.interceptor===p?pose.slide:0;
    const kick=pose?.shooter===p?pose.kick:0;
    const scoring=pose?.team===p.team && p.role!=="GK" && pose.celebration>0;
    const scorer=scoring && pose.shooter===p;
    const time=scoring?pose.celebration:0;
    const cheer=scoring?ease(time/.23)*(1-ease((time-.7)/.3))*(scorer?1:.75):0;
    const jump=scorer?Math.max(0,1-((time-.4)/.31)**2)*8:0;
    const keeper=p.role==="GK";
    const shirt=keeper?(p.team?"#a655e2":"#29c8d8"):kit[0];
    const shorts=keeper||p.team?"#192333":"#faf7e9";
    const skin=["#ad643e","#f0b185","#864c33","#e2a076","#bf7750"][p.n%5];
    const angle=cheer?Math.PI:slide?pose.side*Math.PI/2:p.facing*Math.PI/4;
    const dx=Math.sin(angle),dy=-Math.cos(angle);
    const phase=p.animClock*tau/5;
    const stride=p.moving?Math.sin(phase):0;
    const bounce=p.moving?1.8*Math.abs(Math.cos(phase)):0;
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    c.lineCap="round";
    oval(c,"#06171045",4,0,10,2.1);
    oval(c,"#05170f36",9,2,12,1.7);
    c.translate(0,-jump);
    const tilt=dive?pose.towards*(1.15+.42*pose.side)*dive:0;
    const drop=dive?(9+pose.side*5)*dive:0;
    if (dive) {
      // Pivot at the hips and tuck the trailing leg as the keeper lands.
      c.translate(0,-16+drop);
      c.rotate(tilt);
      c.translate(0,16);
    }
    function point(side,lateral,height,along=0) {
      return [side*lateral*dy+dx*along, -height+(along*dy-side*lateral*dx)*.36];
    }
    function limb(color,w,...points) {
      line(c,"#17202b88",w+.8,...points);
      line(c,color,w,...points);
    }
    const front=dx>=0?-1:1;
    const hip=16+bounce-10*slide;
    for(const side of [-front,front]){
      const swing=(p.moving?stride:.29)*side;
      let foot=point(side,2.6,1+(p.moving?Math.max(0,-swing)*5:0),swing*8);
      let knee=point(side,2.2,hip*.53+Math.max(0,swing)*3,swing*4+1.6);
      if (slide) {
        const reach=side===front?16:6;
        foot=mix(foot,[pose.side*reach,-1],slide);
        knee=mix(knee,[pose.side*8,side===front?-4:-10],slide);
      }
      if (kick && side===front) {
        foot=mix(foot,[pose.towards*14,-10],kick);
        knee=mix(knee,[pose.towards*7,-12],kick);
      }
      if (dive && side!==front) foot=mix(foot,[-pose.towards*6,-4],dive);
      const thigh=point(side,2,hip);
      limb(skin,3.2,thigh,knee);
      limb(shirt,3,knee,foot);
      line(c,kit[1],1,knee,[knee[0],knee[1]+1]);
      limb("#161c25",2.3,foot,[foot[0]+dx*2.7,foot[1]+dy*1.1]);
      limb(shorts,4.6,thigh,mix(thigh,knee,.48));
    }
    const lean=p.moving?2.8:.6;
    function arm(side){
      const swing=-stride*side;
      let elbow=point(side,5.3,hip+4,lean+swing*5);
      let wrist=point(side,5.9,hip+(p.moving?3+swing*3:-.2),lean+swing*5+(p.moving?4:1));
      if (cheer) {
        elbow=mix(elbow,[side*7,-hip-12],cheer);
        wrist=mix(wrist,[side*10,-hip-18-Math.sin(time*tau*2+side)],cheer);
      }
      if (slide) wrist=mix(wrist,[-pose.side*8,side===front?-2:-10],slide);
      if (dive) {
        const [gx,gy]=divePoint(pose.towards,pose.side,dive);
        // Transform the catch point back into the rotated torso frame.
        const angle=-tilt;
        const h=gy+16-drop;
        const hand=[gx*Math.cos(angle)-h*Math.sin(angle)+side*2,
          gx*Math.sin(angle)+h*Math.cos(angle)-16];
        wrist=mix(wrist,hand,ease(dive*2));
        elbow=mix(elbow,mix([side*8,-23],hand,.5),dive);
      }
      limb(keeper?shirt:skin,2.4,elbow,wrist);
      limb(shirt,3.5,point(side,3.5,hip+9,lean),elbow);
      if(keeper) oval(c,"white",...wrist,1.7,1.6);
    }
    arm(-front);
    const width=3.1+1.1*Math.abs(dy);
    limb(shirt,width*2,[0,-hip-1],[dx*lean,-hip-8]);
    line(c,"#ffffff55",1.4,[dx*lean-width*.7,-hip-9],[dx*lean+width*.5,-hip-9]);
    line(c,"#09182848",1.6,[width*.7,-hip-1],[dx*lean+width*.7,-hip-7]);
    if(dy<-.3){
      c.font="bold 7px Arial";
      c.textAlign="center";
      c.fillStyle=kit[1];
      c.fillText(p.n,dx*lean,-hip-3);
    }
    arm(front);
    const hx=dx*(lean+1),hy=-hip-13.7;
    oval(c,"#231b17",hx,hy,3.35,3.85);
    oval(c,skin,hx+dx*.6,hy+.2,2.95,3.35);
    oval(c,p.n%4?"#39271e":"#926337",hx-dx*.45,hy-1.6,3.1,dy<0?3.5:2.1);
    c.restore();
  }

  function ball(c,x,y,groundY,pose) {
    if (pose?.ball) {
      const target=pose.ball;
      x+=(target.x-x)*target.blend;
      y+=(target.y-y)*target.blend;
      groundY+=(target.y+12-groundY)*target.blend;
    }
    c.save();
    oval(c,"#0a1e1566",x+5,groundY+5,13,5);
    c.translate(x,y);
    c.rotate(x/24);
    oval(c,gradient(c,-6,-9,6,10,"#fff","#fafafa","#95a4b3"),0,0,11,11);
    c.strokeStyle="#16222d";c.lineWidth=1.6;c.stroke();
    for(let i=0;i<5;i++){
      c.rotate(tau/5);
      line(c,"#45505b",1,[0,3],[0,8]);
      oval(c,"#132030",0,9,3,1.8);
    }
    oval(c,"#172236",0,0,3.7,3.7);
    c.restore();
  }
  function radar(map,scene,kits) {
    const c=map.getContext("2d");
    c.clearRect(0,0,440,260);
    c.strokeStyle="#95c3b9";
    c.lineWidth=2;
    c.strokeRect(10,10,420,240);
    c.strokeRect(10,60,62,140);
    c.strokeRect(368,60,62,140);
    c.beginPath();
    c.arc(220,130,38,0,tau);
    c.stroke();
    line(c,"#95c3b9",2,[220,10],[220,250]);
    for(const p of scene.players){
      oval(c,kits[p.team][0],10+420*p.u,10+240*p.v,7,7);
      c.strokeStyle=p.team?"#162336":"#fff";c.stroke();
    }
    oval(c,"#fff",10+420*scene.ball.u,10+240*scene.ball.v,6,6);
    c.strokeStyle="#111";c.stroke();
  }
  window.USM2HDMatch={mount,player,ball,radar,motion};
})();
