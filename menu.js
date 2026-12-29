(() => {
  "use strict";
  const get = id => document.getElementById("hub" + id);
  const hub = get(""), group = get("Group"), tracks = get("Tracks");
  const home = get("Home"), detail = get("Detail"), start = get("Start");
  const audio = get("Audio"), video = get("Video"), back = get("Back");
  const labels = {video:"Videos", music:"Music", sound:"Sounds", changes:"Changelog"};
  const effects = {
    CHEER:"Cheering", INICHEER:"Kick-off", ROAR:"Goal", JEER:"Booing",
    BOOLIT:"Crowd whistles", BIGOOH:"Big chance", OOH:"Missed chance",
    HARDBALL:"Powerful shot", NORMBALL:"Ball contact", WHIS3:"Triple whistle",
    WHISHORT:"Short whistle", WHISLONG:"Long whistle", PHONE:"Telephone",
    FAX:"Fax", DOOROPEN:"Door opening", DOORCLSE:"Door closing", FILING:"Filing cabinet",
    FOLDER:"Folder", PAPER:"Paper", TURN:"Page turn", TV:"Television", TILL:"Cash register"
  };
  const hdTracks = window.USM2HDTracks = [
    ["HD Remaster · Main theme", "assets/audio/openusm/main.wav"],
    ["HD Remaster · Chairman’s office", "assets/audio/openusm/chairman.mp3"]
  ];
  const collections = {
    video: Object.entries({intro:"Introduction",trophy:"Trophy presentation",promotion:"Promotion",
      relegation:"Relegation",sacked:"Sacked"}).map(([id,name])=>[name,"assets/video/"+id+".mp4"]),
    music: ["Main screen","Manager’s office","Chairman’s office","Changing room","Bank","Match day"]
      .map((name,i)=>[name,"assets/audio/MUSIC"+(i+1)+".WAV"]).concat(hdTracks),
    sound: Object.entries(effects).map(([id,name])=>[name,"assets/audio/"+id+".WAV"])
  };
  group.add(new Option("Sound effects (22)","sound"));
  for (const [id,files] of Object.entries(window.USM2Speech.groups)) {
    const name = ({C:"Answerphone",D:"Chairman",E:"Assistant manager"})[id] || "Voices "+id;
    group.add(new Option(name+" ("+files.length+")",id));
    collections[id] = files.map((file,i)=>[name+" · "+(i+1),file]);
  }
  let opener = start;
  function reset(){
    for(const player of [audio,video]){
      player.pause();
      player.removeAttribute("src");
      player.load();
    }
    get("Error").textContent = "";
  }
  function showTracks(key){
    const movie = key === "video";
    const player = movie ? video : audio;
    const entries = collections[key];
    reset();
    audio.hidden = movie;
    video.hidden = !movie;
    get("Art").hidden = movie;
    function select(index, play){
      const [name,file] = entries[index];
      get("Now").textContent = name;
      get("Error").textContent = "";
      Array.from(tracks.children).forEach((el,i)=>el.setAttribute("aria-current",String(i===index)));
      player.src = file;
      if(play) player.play().catch(e=>{
        if(e.name !== "AbortError") get("Error").textContent = "Playback failed. Press Play again or try another browser.";
      });
    }
    tracks.replaceChildren(...entries.map(([name],i)=>{
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = ()=>select(i,true);
      return b;
    }));
    tracks.scrollTop = 0;
    select(0,false);
  }
  for(const player of [audio,video]) {
    player.onerror = ()=>{
      if(player.hasAttribute("src")) get("Error").textContent = "Could not load this file.";
    };
  }
  group.onchange = ()=>showTracks(group.value);
  for(const button of hub.querySelectorAll("[data-library]")) button.onclick = ()=>{
    const key = button.dataset.library;
    if(!home.hidden) opener = button;
    if(key === "changes") reset();
    home.hidden = true;
    detail.hidden = false;
    hub.classList.add("detail");
    get("Section").textContent = labels[key];
    get("Changes").hidden = key !== "changes";
    get("Media").hidden = key === "changes";
    group.hidden = key !== "sound";
    group.value = "sound";
    if(key !== "changes") showTracks(key);
    hub.scrollTop = 0;
    back.focus({preventScroll:true});
  };
  function goHome(){
    reset();
    home.hidden = false;
    detail.hidden = true;
    hub.classList.remove("detail");
    hub.scrollTop = 0;
    opener.focus({preventScroll:true});
  }
  back.onclick = goHome;
  hub.oncancel = e=>{e.preventDefault(); if(home.hidden) goHome();};
  hub.addEventListener("keydown",e=>{
    e.stopPropagation();
    if(e.key==="Escape" && !document.fullscreenElement){
      e.preventDefault();
      if(!home.hidden) return;
      goHome();
    }
  });
  document.getElementById("btnHub").onclick = ()=>{
    hub.showModal();
    hub.dispatchEvent(new Event("menuopen"));
    (document.documentElement.dataset.mode === "hd" ? get("StartHD") : start).focus({preventScroll:true});
  };
  const graphics = document.querySelectorAll("#graphics button");
  function setGraphics(mode) {
    for (const button of graphics) {
      button.setAttribute("aria-pressed", String(button.dataset.graphics === mode));
    }
    if (document.documentElement.dataset.mode === mode) return;
    document.documentElement.dataset.mode = mode;
    hub.dispatchEvent(new Event("graphicschange"));
    if (mode === "hd" && !get("Pack")) {
      const pack = document.createElement("link");
      pack.id = "hubPack";
      pack.rel = "stylesheet";
      pack.onload = () => document.documentElement.classList.add("open-art");
      pack.href = "assets/hd/openusm/pack.css?v=245";
      document.head.append(pack);
    }
  }
  for (const button of graphics) {
    button.onclick = () => setGraphics(button.dataset.graphics);
  }
  function launch(mode) {
    setGraphics(mode);
    reset();
    hub.close();
    for (const label of home.querySelectorAll(".launch span")) label.textContent = "Resume Game";
    hub.dispatchEvent(new Event("menustart"));
  }
  start.onclick = () => launch("original");
  get("StartHD").onclick = () => launch("hd");
  window.addEventListener("pagehide",()=>{audio.pause();video.pause();});
  hub.showModal();
  start.focus({preventScroll:true});
})();
