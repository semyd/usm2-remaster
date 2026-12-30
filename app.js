(() => {
  "use strict";

  const DATA = window.USM2_DATA;
  const Engine = window.USM2Engine;
  if (!DATA || !Engine) {
    document.body.innerHTML =
      "<p style='padding:24px'>Missing data.js or engine.js. Run <code>python3 usm2-clone/tools/build_data_js.py</code> and reload.</p>";
    return;
  }

  const SCREENS = {
    title: { src: "assets/classic/title.png", name: "Title" },
    start: { src: "assets/classic/start.png", name: "Welcome" },
    overview: { src: "assets/classic/manascr.png", name: "Club overview" },
    tables: { src: "assets/classic/mainscr.png", name: "Tables & form" },
    ground: { src: "assets/classic/mainscr.png", name: "Ground improvements" },
    advertising: { src: "assets/classic/chairscr.png", name: "Advertising" },
    training: { src: "assets/classic/benchscr.png", name: "Individual training" },
    scouts: { src: "assets/classic/benchscr.png", name: "Scouts & reports" },
    manascr: { src: "assets/classic/manascr.png", name: "Manager's office" },
    bankscr: { src: "assets/classic/bankscr.png", name: "Bank" },
    accounts: { src: "assets/classic/bankscr.png", name: "Accounts" },
    benchscr: { src: "assets/classic/benchscr.png", name: "The bench" },
    chairscr: { src: "assets/classic/chairscr.png", name: "Chairman's office" },
    staff: { src: "assets/classic/manascr.png", name: "Club staff" },
    players: { src: "assets/classic/manascr.png", name: "Player details" },
    transfers: { src: "assets/classic/manascr.png", name: "Transfers" },
    fixtures: { src: "assets/classic/manascr.png", name: "Fixtures" },
    physio: { src: "assets/classic/benchscr.png", name: "Physio & injuries" },
    news: { src: "assets/classic/news.png", name: "Sports page" },
    tv: { src: "assets/classic/tv.png", name: "Television" },
    matchscr: { src: "assets/classic/matchscr.png", name: "Match day" },
    tactics: { src: "assets/classic/benchscr.png", name: "Tactics board" },
    results: { src: "assets/classic/mainscr.png", name: "Results" },
    matchstats: { src: "assets/classic/matchscr.png", name: "Match statistics" },
    squad: { src: "assets/classic/benchscr.png", name: "Team selection" }
  };
  const ROOM_SCREEN_SET = new Set(["manascr", "bankscr", "benchscr", "chairscr"]);

  // 24 original toolbar cells: x = 8 + i*26, y = 17, w = 26, h = 26 (in 640x480 space)
  // (measured from the ELF toolbar hotspot table at VA 0xeda98; y2 = 0x2a = 42)
  const TOOLS = [
    { label: "Main Screen", screen: "ground" },
    { label: "Ground Improvements", screen: "ground", groundPanel: "build" },
    { label: "The Manager's Office", screen: "manascr" },
    { label: "Teletext", screen: "tv" },
    { label: "Player File", screen: "manascr", modal: "filePlayer" },
    { label: "Fax Machine", screen: "manascr", modal: "faxViewer" },
    { label: "Notice Board", screen: "manascr", modal: "noticeBoard" },
    { label: "Newspaper", screen: "news" },
    { label: "Transfer List", screen: "transfers" },
    { label: "Fixture List", screen: "fixtures" },
    { label: "The Chairman's Office", screen: "chairscr" },
    { label: "Ticket Prices", screen: "chairscr", modal: "tickets" },
    { label: "Advertising", screen: "advertising" },
    { label: "Changing Room", screen: "benchscr" },
    { label: "Tactics", screen: "tactics" },
    { label: "Individual Training", screen: "training" },
    { label: "Team Selection", screen: "squad" },
    { label: "Injuries", screen: "physio" },
    { label: "Scouts", screen: "scouts" },
    { label: "The Bank", screen: "bankscr" },
    { label: "Look at Accounts", screen: "accounts" },
    { label: "Play Match", action: "playMatch" },
    { label: "Exit Current Screen", action: "exitScreen" },
    { label: "Save And Quit Game", action: "save" }
  ];

  // TEAMN.DAT offset 87 is the division code: 0 Premiership, 1-3 Football
  // League divisions, 4 Conference. English clubs are ids 0..113.
  const DIVISION_LABELS = { 0: "Prem", 1: "Div1", 2: "Div2", 3: "Div3", 4: "Conf" };
  const DIVISION_NAMES = { 0: "Premiership", 1: "Division 1", 2: "Division 2", 3: "Division 3", 4: "Conference" };
  const DIVISION_CODES = { 0: "341", 1: "342", 2: "343", 3: "344", 4: "345" };
  const englishTeams = () => DATA.teams.filter((t) => t.id <= 113).slice().sort((a, b) => a.name.localeCompare(b.name));

  // Credits text taken from the original USM2E string block at 0xd5bf4..0xd5e94.
  const DISCLAIMER =
    "This is a fantasy game. The use of real names for players, managers and clubs " +
    "does not imply and should not be taken to imply either that any players, managers " +
    "or clubs referred to have endorsed this product or that any of them have engaged " +
    "or are liable to engage in any corrupt practice. The acceptance by a particular " +
    "club of a bribe offered by you is entirely random.";
  const CREDITS_PAGES = [
    { title: "Ultimate Soccer Manager 2", groups: [
      { role: "Executive Producer", names: ["Mark Howman"] },
      { role: "Producers", names: ["Glenn Oliver"] }
    ] },
    { title: "", groups: [
      { role: "Programming", names: ["Andrew Prime"] },
      { role: "Art Direction", names: ["Darrin Horbal"] }
    ] },
    { title: "", groups: [
      { role: "Graphics & Animations", names: ["Bob Curtis", "Andrea Muzeroll", "Peter Crafts"] },
      { role: "Audio/Visual", names: ["Steve Serafino"] }
    ] },
    { title: "", groups: [
      { role: "European Co-ordination", names: ["Frederic Tibout", "Frank Matze", "Laurent Jorda"] },
      { role: "Music & Sound Effects", names: ["Richard Parrett", "AVP Television"] }
    ] },
    { title: "", groups: [
      { role: "Beta Testing", names: ["Julian Bryant", "Gary Hanafin", "Danny Pampel", "Jon Rosenblatt", "Rajiv Awasti", "Paul Wilson", "Mark Randall", "Kate Blakey", "Julio Merciles"] }
    ] },
    { title: "", groups: [
      { role: "Chairman Played By", names: ["Dennis Povey"] },
      { role: "Bank Manager Played By", names: ["Richard Charge"] },
      { role: "Documentation / Research", names: ["Sierra On-Line"] },
      { role: "(C) 1996 Sierra On-Line", names: [] }
    ] }
  ];

  const SAVE_KEY = "usm2-hd-save";

  // Preserve the original storage key for slot one. Larger careers use
  // IndexedDB to avoid sharing the small localStorage quota.
  const slotNumbers = Array.from({length:8},(_,i)=>i+1);
  const slotCache = new Map();
  let slotsReady=false, slotError=false, slotBusy=false;
  function accessSlots(write,operation) {
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open("usm2-careers",1);
      open.onupgradeneeded=()=>open.result.createObjectStore("careers");
      open.onerror=()=>reject(open.error);
      open.onblocked=()=>reject(new Error("Database blocked"));
      open.onsuccess=()=>{
        const db=open.result;
        try {
          const tx=db.transaction("careers",write?"readwrite":"readonly");
          const request=operation(tx.objectStore("careers"));
          tx.oncomplete=()=>resolve(request.result);
          tx.onabort=()=>reject(tx.error);
        } catch(error) {reject(error);}
        finally {db.close();}
      };
    });
  }

  function cacheSave(slot,raw) {
    if (!raw) {slotCache.delete(slot);return;}
    const g=JSON.parse(raw);
    const date=(g.lastMatch||g.fixtures?.[0])?.date;
    const name=g.saveName||g.managerName||"Manager";
    const team=g.customData?.teams?.[g.teamId]?.name || Engine.teamById(g.teamId)?.name || "";
    slotCache.set(slot,{raw,name,cells:[slot+". "+name,team,date?Engine.formatDate(date):""]});
  }

  function loadSlots() {
    try {cacheSave(1,localStorage.getItem(SAVE_KEY));} catch {slotCache.delete(1);}
    return accessSlots(false,store=>store.getAll()).then(records=>{
      for(const row of records) {
        try {cacheSave(row.slot,row.raw);} catch {console.warn("Unreadable career slot",row.slot);}
      }
    }).catch(()=>{slotError=true;}).finally(()=>{
      slotsReady=true;
      if (state.modal==="loadGameClassic" || state.modal==="save") renderOverlay();
    });
  }

  async function writeSlot(slot,raw) {
    if (slot===1) {
      if (raw) localStorage.setItem(SAVE_KEY,raw);
      else localStorage.removeItem(SAVE_KEY);
    } else await accessSlots(true,store=>raw?store.put({slot,raw},slot):store.delete(slot));
    cacheSave(slot,raw);
  }

  function readSavedGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return Engine.deserializeGame(raw);
    } catch (_) {
      return null;
    }
  }

  const savedGame = readSavedGame();
  const MANAGER_DEFAULT = "Southmoor";
  const initialTeamId = savedGame ? savedGame.teamId : DATA.defaultTeam;
  const initialTeam = DATA.teams.find((t) => t.id === initialTeamId) || DATA.teams[0];
  const state = {
    screen: "start",
    teamId: initialTeamId,
    tool: "",
    game: savedGame ? savedGame : Engine.createGame(DATA.defaultTeam),
    savedGame, saveSlot:1, selectedSlot:1,
    tacticSlot: 0,
    startStep: "menu",
    playerCount: 1,
    startCash: 500000,
    creditsPage: 0,
    managerName: MANAGER_DEFAULT,
    options: { commercial: true, speech: true, rigging: false, music: true, sound: true },
    division: DIVISION_CODES[Number(initialTeam.division) || 0] || "341",
    resultsComp: DIVISION_CODES[Number(initialTeam.division) || 0] || "341",
    tvPage: null,
    advertScroll: 11,
    advertAssistant: false,
    fixtureScroll: 0,
    fixtureClubId: null,
    fixtureClubDiv: 0,
    bankStatus: "",
    bankPrompt: null,
    bankTransferAmount: 0,
    training: {},
    trainingSelected: null,
    teamTrainingPlan: null,
    teamTrainingSelectedDrill: "Fitness/Physical",
    teamTrainingPrompt: false,
    teamTrainingBackup: null,
    ttRoles: { captain: 0, freekick: 0, corner: 0, penalty: 0 },
    ttBonusDraft: 0,

    ttTackling: "Soft",
    ttStyle: "Defensive",
    teamSortMode: "number",
    teamSelSelected: null,
    transferScroll: 0,
    transferStats: false,
    transferSelected: null,
    transferSort: "value",
    transferFilter: null,
    transferOffer: null,
    scoutReports: null,
    scoutSelected: -1,
    scoutDraft: null,
    newsIndex: 0,
    modal: null,
    liveMatch: null,
    officeHover: null,
    noticeIndex: 0,
    faxIndex: 0,
    speechIndex: 0,
    billIndex: 0,
    bankIndex: 0,
    movieKey: null,
    cabinetPlayerId: null,
    cabinetTeamId: null,
    cabinetView: null,
    groundPanel: null,
    groundSelectedStand: null,
    groundSelectedBuilding: null,
    groundTemplateInfo: null,
    groundBuildId: null,
    groundRotation: 0,
    groundPlot: null
  };

  const GROUND_DATA = window.USM2_GROUND || null;
  const SPEECH_DATA = window.USM2Speech || { chairman: [], bill: [], groups: {} };
  const ORIGINAL_MOVIES = [
    { key: "intro", title: "USM2 Intro (Sierra)", file: "assets/video/intro.mp4", note: "Original 320×240 Smacker intro — 38 s" },
    { key: "trophy", title: "Trophy Presentation", file: "assets/video/trophy.mp4", note: "Cup/league trophy celebration — 9 s" },
    { key: "promotion", title: "Promotion", file: "assets/video/promotion.mp4", note: "End-of-season promotion movie — 10 s" },
    { key: "relegation", title: "Relegation", file: "assets/video/relegation.mp4", note: "End-of-season relegation movie — 15 s" },
    { key: "sacked", title: "Sacked", file: "assets/video/sacked.mp4", note: "Manager dismissed from the office — 6 s" }
  ];
  const GROUND_TILE_TABLE = GROUND_DATA && Array.isArray(GROUND_DATA.tileTable) ? GROUND_DATA.tileTable : [];
  const GROUND_FACILITY_CODE_MAP = (() => {
    const map = {};
    if (!Engine || !Engine.GROUND_FACILITIES || !Engine.GROUND_FACILITY_SHAPES) return map;
    Engine.GROUND_FACILITIES.forEach((fac) => {
      const shape = Engine.GROUND_FACILITY_SHAPES[fac.typeId];
      if (!shape) return;
      shape.grid.forEach((code) => {
        if (code !== 255 && map[code] === undefined) map[code] = fac;
      });
    });
    return map;
  })();

  const viewport = document.getElementById("viewport");
  const stage = document.getElementById("stage");
  const bg = document.getElementById("screenBg");
  const overlay = document.getElementById("overlay");
  const toolbar = document.getElementById("toolbar");
  const toastEl = document.getElementById("toast");
  const chromeTitle = document.getElementById("chromeTitle");
  let toastTimer = null;
  let creditsTimer = null;
  const hub = document.getElementById("hub");
  const activeEffects = new Set();
  let music = null;
  let musicArmed = false;
  let musicIndex = 0;
  const MUSIC_TRACKS = [1, 2, 3, 4, 5, 6].map((n) => `assets/audio/MUSIC${n}.WAV`);
  // Full English USM2E.EXE music table at 0xf415c: one original track per room.
  const MUSIC_TRACK_LABELS = [
    "MUSIC1.WAV — Main screen",
    "MUSIC2.WAV — Manager's office",
    "MUSIC3.WAV — Chairman's office",
    "MUSIC4.WAV — Changing room",
    "MUSIC5.WAV — The Bank",
    "MUSIC6.WAV — Match day"
  ];
  const HD_TRACKS = window.USM2HDTracks || [];
  const SCREEN_MUSIC_TRACK = {
    title: 0, start: 0, ground: 0,
    manascr: 1,
    chairscr: 2,
    benchscr: 3,
    bankscr: 4, accounts: 4,
    matchscr: 5
  };
  const ROOM_ANIM_KEYS = { manascr: "office", bankscr: "bank", benchscr: "bench", chairscr: "chair" };
  const ROOM_HOVER_SOUNDS = {
    phone: "PHONE.WAV",
    red: "PAPER.WAV", green: "PAPER.WAV", brown: "PAPER.WAV", blue: "PAPER.WAV",
    cabinet: "BIGOOH.WAV", tickets: "TURN.WAV", paper: "FOLDER.WAV",
    sheet1: "PAPER.WAV", sheet2: "PAPER.WAV", sheet3: "PAPER.WAV",
    benchTv: "BOOLIT.WAV", door: "BIGOOH.WAV", kitbag: "FOLDER.WAV", clipboard: "FOLDER.WAV"
  };
  let roomAnimTimer = null;
  let roomAnimCurrent = null;

  function stopCreditsTimer() {
    if (creditsTimer) {
      clearTimeout(creditsTimer);
      creditsTimer = null;
    }
  }

  function startCreditsTimer() {
    stopCreditsTimer();
    if (typeof setTimeout !== "function") return;
    creditsTimer = setTimeout(() => {
      creditsTimer = null;
      if (state.screen !== "start" || state.startStep !== "credits") return;
      state.creditsPage = (state.creditsPage + 1) % CREDITS_PAGES.length;
      renderOverlay();
    }, 3500);
  }

  function initAudio() {
    if (typeof Audio !== "function") return;
    try {
      loadMusicTrack();
      musicArmed = true;
    } catch (_) {
      music = null;
      musicArmed = false;
    }
    updateMusicButton();
  }

  let hdMusicUnavailable = false;
  function hdMusicEnabled() {
    return document.documentElement.dataset.mode === "hd" && HD_TRACKS.length && !hdMusicUnavailable;
  }

  function loadMusicTrack(hd = false) {
    if (music) {
      music.onended = music.onerror = null;
      music.pause();
    }
    const track = music = new Audio(hd ? HD_TRACKS[musicIndex][1] : MUSIC_TRACKS[musicIndex]);
    track.loop = hd;
    if (hd) track.onerror = () => {
      if (music !== track) return;
      hdMusicUnavailable = true;
      syncMusicForScreen(state.screen, true);
    };
    music.volume = 0.45;
    music.preload = "auto";
    if (hd) return;
    music.onended = () => {
      if (!musicArmed || !state.options.music) return;
      musicIndex = (musicIndex + 1) % MUSIC_TRACKS.length;
      try {
        loadMusicTrack();
        startMusic();
      } catch (_) { /* ignore */ }
    };
  }

  function startMusic() {
    if (hub?.open || state.modal === "video") return;
    if (!musicArmed || !music || !state.options.music) return;
    if (!music.paused) return;
    try {
      const result = music.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch (_) { /* autoplay may be blocked until a later gesture */ }
  }

  function stopMusic() {
    if (!music) return;
    try { music.pause(); } catch (_) { /* ignore */ }
  }

  function syncMusicForScreen(name, switching = false) {
    if (!musicArmed) return;
    const hd = !!hdMusicEnabled();
    if (!hd && !switching && SCREEN_MUSIC_TRACK[name] == null) return;
    const desired = hd ? (name === "chairscr" ? 1 : 0) : (SCREEN_MUSIC_TRACK[name] ?? 0);
    if (desired === musicIndex && music && music.loop === hd) {
      if (state.options.music) startMusic();
      return;
    }
    stopMusic();
    musicIndex = desired;
    try { loadMusicTrack(hd); } catch (_) { /* ignore */ }
    if (state.options.music) startMusic();
  }

  function updateMusicButton() {
    const btn = document.getElementById("btnMusic");
    if (btn) btn.textContent = "Music: " + (state.options.music ? "On" : "Off");
  }

  function playSfx(name) {
    if (hub?.open) return;
    if (!state.options.sound || typeof Audio !== "function") return;
    try {
      const sound = new Audio("assets/audio/" + name);
      activeEffects.add(sound);
      sound.onended = sound.onerror = () => activeEffects.delete(sound);
      sound.volume = 0.55;
      const result = sound.play();
      if (result && typeof result.catch === "function") result.catch(() => activeEffects.delete(sound));
    } catch (_) { /* ignore */ }
  }

  let speechAudio = null;
  const speechSamplePos = {};

  function fillSpeechText(text) {
    const moneyText = money(Math.max(1000, Math.round((state.game.finances && state.game.finances.balance || 50000) * 0.02 / 500) * 500));
    return String(text || "")
      .replace(/\^z/g, state.managerName)
      .replace(/\^s/g, state.managerName)
      .replace(/\^y/g, "Mr " + state.managerName)
      .replace(/\^t/g, currentTeam().name)
      .replace(/\^\$/g, moneyText)
      .replace(/\^f/g, "72")
      .replace(/\^n/g, "2");
  }

  function speechFileFor(group, index) {
    const arr = SPEECH_DATA.groups && SPEECH_DATA.groups[group];
    if (!Array.isArray(arr) || !arr.length) return null;
    return arr[((Number(index) || 0) % arr.length + arr.length) % arr.length];
  }

  function playSpeechFile(file) {
    if (hub?.open) return;
    if (!file || !state.options.speech || typeof Audio !== "function") return;
    try {
      if (!speechAudio) {
        speechAudio = new Audio();
        speechAudio.preload = "auto";
        speechAudio.volume = 0.9;
      }
      try { speechAudio.pause(); } catch (_) { /* ignore */ }
      speechAudio.src = file;
      try { speechAudio.currentTime = 0; } catch (_) { /* ignore */ }
      const result = speechAudio.play();
      if (result && typeof result.catch === "function") {
        result.catch((err) => {
          // Some browsers reject autoplay until the first explicit gesture.
          // Keep the error visible in the console; the next click retries.
          if (typeof console !== "undefined" && console.warn) console.warn("USM2 speech playback blocked/failed:", file, err);
        });
      }
    } catch (_) { /* ignore */ }
  }

  function stopSpeech() {
    if (!speechAudio) return;
    try { speechAudio.pause(); } catch (_) { /* ignore */ }
    speechAudio = null;
  }

  function playChairmanSpeech() {
    const lines = SPEECH_DATA.chairman || [];
    if (!lines.length) return;
    const idx = ((Number(state.speechIndex) || 0) % lines.length + lines.length) % lines.length;
    const line = lines[idx];
    if (line) playSpeechFile(line.file);
  }

  function playBillSpeech() {
    const lines = SPEECH_DATA.bill || [];
    if (!lines.length) return;
    const idx = ((Number(state.billIndex) || 0) % lines.length + lines.length) % lines.length;
    const line = lines[idx];
    if (line) playSpeechFile(line.file);
  }

  const BANK_LINES = [
    { sid: "B1", text: "Good morning, Mr ^z. How can I help you with the club's accounts today?" },
    { sid: "B2", text: "May I bring our high interest Deposit Account to your attention? I think you will find it gives a healthy return on your spare cash." },
    { sid: "B3", text: "I would like to draw your attention to the option of earning a better return on your spare cash — your high interest Deposit Account is available for immediate use." },
    { sid: "B4", text: "Mr ^s, I wonder if you would be kind enough to make an appointment to visit me. I would like to discuss the club's financial position." },
    { sid: "B5", text: "Mr ^s, I must ask that you contact me as soon as possible. We need to discuss the club's financial position." },
    { sid: "B6", text: "Mr ^s, I must insist that you visit me to discuss the club's worsening debts." },
    { sid: "B7", text: "It is with regret that I must advise you the Bank cannot allow your debts to increase any further." }
  ];
  if (!SPEECH_DATA.bank) {
    const bFiles = (SPEECH_DATA.groups && SPEECH_DATA.groups.B) || [];
    SPEECH_DATA.bank = BANK_LINES.map((line, i) => ({ file: bFiles[i] || bFiles[0] || null, sid: line.sid, text: line.text }));
  }

  function playBankSpeech() {
    const lines = SPEECH_DATA.bank || [];
    if (!lines.length) return;
    const idx = ((Number(state.bankIndex) || 0) % lines.length + lines.length) % lines.length;
    const line = lines[idx];
    if (line) playSpeechFile(line.file);
  }

  function roomAnimCfg(room, key) {
    const rooms = window.USM2Anm && window.USM2Anm.rooms;
    return rooms && rooms[room] && rooms[room].anims ? rooms[room].anims[key] || null : null;
  }

  function roomAnimsMarkup(room) {
    const rooms = window.USM2Anm && window.USM2Anm.rooms;
    const anims = rooms && rooms[room] ? rooms[room].anims : null;
    if (!anims) return "";
    return Object.keys(anims).map((key) => {
      const a = anims[key];
      return `<div class="anm-sprite" data-anim="${room}:${key}" style="left:${a.x * 3}px;top:${a.y * 3}px;width:${a.fw * 3}px;height:${a.fh * 3}px;background-image:url('${a.src}');background-size:${a.fw * a.frames * 3}px ${a.fh * 3}px;background-position:0 0"></div>`;
    }).join("");
  }

  function setRoomSpriteFrame(st, frame) {
    st.frame = Math.max(0, Math.min(st.cfg.frames - 1, frame));
    if (st.sprite && st.sprite.style) {
      st.sprite.style.backgroundPosition = `-${st.frame * st.cfg.fw * 3}px 0`;
    }
  }

  function hideRoomAnims() {
    if (roomAnimTimer) { clearTimeout(roomAnimTimer); roomAnimTimer = null; }
    if (roomAnimCurrent) {
      const s = roomAnimCurrent.sprite;
      if (s) {
        if (s.classList) s.classList.remove("is-on");
        if (s.style) s.style.backgroundPosition = "0 0";
      }
      roomAnimCurrent = null;
    }
  }

  function startRoomAnim(room, key) {
    hideRoomAnims();
    const cfg = roomAnimCfg(room, key);
    if (!cfg || typeof overlay.querySelector !== "function") return;
    let sprite = null;
    try { sprite = overlay.querySelector(`.anm-sprite[data-anim="${room}:${key}"]`); } catch (_) { sprite = null; }
    if (!sprite) return;
    const st = { room, key, cfg, sprite, frame: 0 };
    roomAnimCurrent = st;
    if (sprite.classList) sprite.classList.add("is-on");
    setRoomSpriteFrame(st, 0);
    const tick = () => {
      if (roomAnimCurrent !== st) return;
      if (st.frame < st.cfg.frames - 1) {
        setRoomSpriteFrame(st, st.frame + 1);
        roomAnimTimer = setTimeout(tick, st.cfg.delay || 70);
      } else {
        roomAnimTimer = null;
      }
    };
    roomAnimTimer = setTimeout(tick, st.cfg.delay || 70);
  }

  function reverseRoomAnim() {
    const st = roomAnimCurrent;
    if (!st) return;
    if (roomAnimTimer) { clearTimeout(roomAnimTimer); roomAnimTimer = null; }
    if (st.cfg.reverse === false || st.frame === 0) {
      if (st.sprite) {
        if (st.sprite.classList) st.sprite.classList.remove("is-on");
        if (st.sprite.style) st.sprite.style.backgroundPosition = "0 0";
      }
      roomAnimCurrent = null;
      return;
    }
    const step = () => {
      if (roomAnimCurrent !== st) return;
      if (st.frame > 0) {
        setRoomSpriteFrame(st, st.frame - 1);
        if (st.frame === 0) {
          if (st.sprite.classList) st.sprite.classList.remove("is-on");
          roomAnimCurrent = null;
          roomAnimTimer = null;
          return;
        }
        roomAnimTimer = setTimeout(step, st.cfg.delay || 70);
      } else {
        if (st.sprite.classList) st.sprite.classList.remove("is-on");
        roomAnimCurrent = null;
        roomAnimTimer = null;
      }
    };
    roomAnimTimer = setTimeout(step, st.cfg.delay || 70);
  }

  function setOfficeHover(name) {
    if (state.officeHover === name) return;
    state.officeHover = name || null;
    const room = overlay.querySelector ? overlay.querySelector(".office-room") : null;
    if (room) {
      room.dataset.hover = state.officeHover || "";
      if (room.querySelectorAll) {
        room.querySelectorAll(".office-spot").forEach((el) => {
          el.classList.toggle("active", el.dataset.hover === state.officeHover);
        });
      }
    }
    const help = room?.querySelector(".bench-help") || toolbar.querySelector(".office-help");
    if (help) {
      help.textContent = room?.querySelector(".office-spot.active .office-label")?.textContent || "";
      window.USM2Fonts?.classicLabels(help, "newfont8", 1);
    }
    if (!state.officeHover) {
      reverseRoomAnim();
      return;
    }
    hideRoomAnims();
    const roomKey = ROOM_ANIM_KEYS[state.screen];
    const cfg = roomKey ? roomAnimCfg(roomKey, state.officeHover) : null;
    if (cfg) startRoomAnim(roomKey, state.officeHover);
    const sound = cfg ? cfg.sound : ROOM_HOVER_SOUNDS[state.officeHover];
    if (sound) playSfx(sound);
  }

  function stopOfficeEffects() {
    if (state.officeHover) setOfficeHover(null);
    hideRoomAnims();
  }

  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (ch) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  const pix = (text, font, opts) =>
    (window.USM2Fonts ? window.USM2Fonts.svg(text, font, opts) : esc(text));
  const avg = (attrs) =>
    attrs && attrs.length ? Math.round(attrs.reduce((a, b) => a + b, 0) / attrs.length) : 0;
  const money = (amount) => Engine.formatMoney(amount);
  const careerDivision = id=>Engine.divisionOf(state.game,id);
  const careerTeam = id=>{
    const t = Engine.teamById(id);
    return t && {...t,division:careerDivision(id)};
  };
  const currentTeam = () => careerTeam(state.game.teamId) || Engine.teamById(state.teamId) || DATA.teams[0];

  function teamOptions() {
    return englishTeams()
      .map((t) => `<option value="${t.id}" ${t.id === state.teamId ? "selected" : ""}>${esc(t.name)} (${esc(DIVISION_LABELS[t.division] || "?")})</option>`)
      .join("");
  }

  function boardConfidence() {
    try {
      if (state && state.game && Engine.getBoardConfidence) return Engine.getBoardConfidence(state.game);
    } catch (err) { /* fall through to legacy display value */ }
    const t = currentTeam();
    const rows = Engine.tableRows(state.game);
    const pos = rows.findIndex((r) => r.team.id === t.id) + 1;
    let conf = 48 + (Number(t.ratingA) || 10) * 2;
    if (pos && pos <= 6) conf += 8;
    else if (pos > 12) conf -= 8;
    return Math.max(25, Math.min(96, conf));
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 1900);
  }

  function titleOverlay() {
    const saved = state.savedGame;
    const savedTeam = saved ? Engine.teamById(saved.teamId) : null;
    return `
      <div class="title-overlay">
        <div class="title-card">
          <div class="eyebrow gold">HD remaster prototype · playable engine core</div>
          <h1>Ultimate Soccer Manager 2</h1>
          <p>Original 640×480 screens remastered to 1920×1440, with crisp high-resolution interface layers and an independent league engine.</p>
          <div class="menu-buttons">
            <button class="btn primary" data-action="enter">New career</button>
            ${savedTeam ? `<button class="btn" data-action="continueSave">Continue ${esc(savedTeam.name)}</button>` : ""}
            <button class="btn" data-action="main">Continue demo club</button>
            <button class="btn" data-action="playVideo" data-movie="intro">Watch intro movie</button>
            <button class="btn" data-action="openModal" data-modal="videoMenu">Original movies</button>
            <button class="btn" data-action="openModal" data-modal="audioPlayer">Original audio</button>
            <button class="btn" data-action="showCredits">Credits &amp; disclaimer</button>
          </div>
          <div class="tiny-note">Local analysis prototype · artwork from your own UltSocM2 copy</div>
        </div>
      </div>`;
  }

  // Positions follow the 640 × 480 DOSBox reference. The stage scales them 3×.
  const NAME_HISTORY = "usm2-manager-names";
  function managerNames() {
    try {
      const names = JSON.parse(localStorage.getItem(NAME_HISTORY) || "[]");
      return names.filter(n => typeof n === "string" && n.trim()).slice(0, 10);
    } catch { return []; }
  }

  // Custom data is stored separately from the career. Preserve the engine's
  // existing team and player object references when changing data sets.
  const CUSTOM_KEY = "usm2-custom-data-v1";
  const originalTeams = DATA.teams.map(t => ({name:t.name, manager:t.manager, stadium:t.stadium}));
  const originalPlayers = DATA.players.map(p => ({first:p.first, surname:p.surname, age:p.age, nationality:p.nationality||p.nat||"", character:p.character||"", attrs:p.attrs.slice()}));
  let custom = {teams:{},players:{}};
  let editDraft = null;
  let editingPlayer = null;
  function customFiles() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
      return Array.isArray(parsed) ? parsed.filter(f => typeof f?.name === "string" && f.data) : [];
    } catch { return []; }
  }
  function cleanLabel(value, fallback, size=20) {
    return typeof value === "string" && value.trim() ? value.trim().replace(/[<>"&]/g,"").slice(0,size) || fallback : fallback;
  }
  function applyCustomData(data) {
    custom = {teams:{},players:{}};
    for (const [i,t] of DATA.teams.entries()) {
      const original = originalTeams[i];
      Object.assign(t,original);
      const change = data?.teams?.[t.id];
      if (!change) continue;
      const fields = {};
      for (const k of ["name","stadium","manager"]) fields[k] = cleanLabel(change[k],original[k]);
      custom.teams[t.id] = fields;
      Object.assign(t,fields);
    }
    for (const [i,p] of DATA.players.entries()) {
      const original = originalPlayers[i];
      Object.assign(p,original,{attrs:original.attrs.slice()});
      const change = data?.players?.[p.id];
      if (!change) continue;
      const fields = {
        first:cleanLabel(change.first,original.first,13),
        surname:cleanLabel(change.surname,original.surname,13),
        nationality:cleanLabel(change.nationality,original.nationality,13),
        character:cleanLabel(change.character,original.character,13),
        age:Number.isInteger(change.age) && change.age>=15 && change.age<=50 ? change.age : original.age,
        attrs:original.attrs.map((v,j) => {
          const value = change.attrs?.[j];
          return j!==5 && j<10 && Number.isInteger(value) && value>=0 && value<=99 ? value : v;
        })
      };
      custom.players[p.id] = fields;
      Object.assign(p,fields,{attrs:fields.attrs.slice()});
    }
  }

  function customDialog() {
    const files = ["Default", ...customFiles().map(f=>f.name)];
    return `<div class="dos-start"><div class="dos-panel dos-load dos-files">
      <div class="dos-heading">Player And Team Custom Data Files</div>
      <label for="customDataName">Name</label>
      <input id="customDataName" maxlength="24" autocomplete="off">
      <div class="dos-saves">${files.map(name=>`<button data-action="chooseFile">${esc(name)}</button>`).join("")}</div>
      <div class="dos-load-buttons">
        ${["Load","Delete","Save"].map(op=>`<button class="dos-blue" data-action="customFileAction" data-op="${op.toLowerCase()}">${op}</button>`).join("")}
        <button class="dos-blue" data-action="closeModal">Cancel</button>
      </div>
    </div></div>`;
  }

  function playerDialog(p) {
    const fields = [["Age","age"],["Pace",4],["Keeping",0],["Throwing",6],["Tackling",1],
                    ["Stamina",7],["Passing",2],["Inspiration",8],["Shooting",3],["Ball Control",9]];
    const input = k => `<input maxlength="13" data-name="${k}" value="${esc(p[k])}">`;
    return `<div class="dos-panel dos-player">
      <div>${esc(editDraft.name)}</div>
      <div class="dos-edit-grid">
        <label>First Name ${input("first")}</label><label>Surname ${input("surname")}</label>
        ${fields.map(([name,key])=>`<div>${name}<span class="dos-adjust">
          <button class="dos-arrow" data-action="adjustPlayer" data-delta="-1" aria-label="Decrease ${name}">◀</button>
          <input type="number" aria-label="${name}" data-stat="${key}" min="${key==="age"?15:0}" max="${key==="age"?50:99}" value="${key==="age"?p.age:p.attrs[key]}">
          <button class="dos-arrow" data-action="adjustPlayer" data-delta="1" aria-label="Increase ${name}">▶</button>
        </span></div>`).join("")}
      </div>
      <div class="dos-edit-grid player-bio"><label>Character ${input("character")}</label><label>Nationality ${input("nationality")}</label></div>
      <button class="dos-blue" data-action="acceptPlayer">OK</button>
    </div>`;
  }

  function teamEditor() {
    const club = currentTeam();
    const roster = DATA.players.filter(p=>p.club===club.id);
    const input = key=>`<input data-club-field="${key}" value="${esc(editDraft[key])}" maxlength="20">`;
    const cells = values=>values.map(v=>`<span>${esc(v)}</span>`).join("");
    return `<div class="dos-start"><div class="dos-panel dos-editor">
      <div ${editingPlayer ? "inert" : ""}>
        <div class="dos-roster-head">
          <label>Team Name ${input("name")}</label>
          <div class="dos-statline">${cells(["Player","KP","TA","PS","SH","PC","TH","ST","IN","BC","FT","Age","NAT"])}</div>
        </div>
        <div class="dos-roster">${roster.map(p=>{
          const row = editDraft.players[p.id] || p;
          return `<button class="dos-statline" data-action="editPlayer" data-id="${p.id}">${cells([
            row.surname+", "+row.first, ...[0,1,2,3,4,6,7,8,9,5].map(i=>row.attrs[i]), row.age,"—"
          ])}</button>`;
        }).join("")}</div>
        <div class="dos-editor-footer">
          <label>Manager's Name ${input("manager")}</label>
          <label>Ground Name ${input("stadium")}</label>
          <button class="dos-blue" data-action="saveTeamEdit">Exit</button>
        </div>
      </div>
      ${editingPlayer ? playerDialog(editingPlayer) : ""}
    </div></div>`;
  }

  function careerList() {
    const saved=slotCache.get(state.selectedSlot);
    const cells=saved?.cells || [];
    const columns = items => items.map(text => '<span>' + esc(text) + '</span>').join("");
    const disabled = saved && state.saveSelected ? "" : "disabled";
    return `<div class="dos-start"><div class="dos-panel dos-load">
      <div class="dos-heading">Load Game</div>
      <div class="dos-columns">${columns(["Game Name", "Team", "Date"])}</div>
      <div class="dos-columns dos-fields">${columns(state.saveSelected && saved ? cells : ["","",""])}</div>
      <div class="dos-saves">${slotNumbers.filter(n=>slotCache.has(n)).map(n=>
        `<button class="dos-columns" data-action="selectSave" data-slot="${n}" aria-pressed="${!!state.saveSelected && n===state.selectedSlot}">${columns(slotCache.get(n).cells)}</button>`).join("")}
        ${slotError?"Additional slots unavailable":""}</div>
      <div class="dos-load-buttons">
        <button class="dos-blue" data-action="confirmLoadGame" ${disabled}>Load</button>
        <button class="dos-blue" data-action="deleteSavePrompt" ${disabled}>Delete</button>
        <button class="dos-blue" data-action="startStep" data-step="players">New Game</button>
        <button class="dos-blue" data-action="closeModal">Cancel</button>
      </div>
    </div></div>`;
  }

  function startOverlay() {
    const step = state.startStep;
    const panel = (key, body) => `<div class="dos-start"><div class="dos-panel dos-${key}">${body}</div></div>`;
    if (state.modal === "loadGameClassic" || state.modal === "teamEdit") return "";
    if (state.modal === "customFiles") return panel("files-header", `<div class="dos-heading">${esc(state.managerName)}</div>`);
    if (step === "menu") return panel("menu", `
      <button data-action="startStep" data-step="players">Start New Game</button>
      <button data-action="continueSave">Load Old Game</button>`);
    if (step === "players") return panel("players", `
      How many players?
      <div class="dos-count">${[1,2,3,4,5,6,7,8].map(n =>
        `<button data-action="pickPlayerCount" data-count="${n}" aria-pressed="${state.playerCount === n}">${n}</button>`
      ).join("")}</div>
      <button data-action="startStep" data-step="manager">OK</button>`);
    if (step === "manager") return panel("manager", `
      Manager ${(state.localEntries?.length || 0)+1} of ${state.playerCount}
      <label for="managerNameInput">Your Name (Firstname Surname)</label>
      <input id="managerNameInput" data-role="managerName" maxlength="20" value="${esc(state.nameDraft || "")}" autocomplete="off">
      <button class="dos-arrow" data-action="names" aria-label="Previous managers" aria-expanded="false">▼</button>
      <div class="dos-names" hidden>${managerNames().map(name =>
        `<button data-action="useName">${esc(name)}</button>`).join("")}</div>
      <button class="dos-blue" data-action="startStep" data-step="team">OK</button>`);
    if (step === "team") return panel("team", `
      <div class="dos-heading"><div>${esc(state.managerName)}</div>Select Your Team</div>
      <div class="dos-teams">${englishTeams().map(club =>
        `<button data-action="chooseTeam" ${state.localEntries?.some(e=>e.teamId===club.id)?"disabled":""} data-team="${club.id}" aria-pressed="${club.id === state.teamId}"><span>${esc(club.name)}</span><span>${DIVISION_LABELS[club.division] || "?"}</span></button>`
      ).join("")}</div>
      <div class="dos-team-buttons">
        <button class="dos-blue" data-action="teamEdit">Edit</button>
        <button class="dos-blue" data-action="teamFree">Files</button>
        <button class="dos-blue" data-action="startStep" data-step="cash">Select</button>
        <button class="dos-arrow" data-action="scrollTeam" data-dir="-1" aria-label="Scroll up">▲</button>
        <button class="dos-arrow" data-action="scrollTeam" data-dir="1" aria-label="Scroll down">▼</button>
      </div>`);
    if (step === "cash") return panel("cash", `
      <div class="dos-heading">Starting Cash</div>
      ${[50000,250000,500000,1000000,5000000,10000000].map(amount =>
        `<button data-action="pickStartCash" data-amount="${amount}">£${amount.toLocaleString("en-GB")}</button>`
      ).join("")}`);
    if (state.startStep === "credits") {
      const len = CREDITS_PAGES.length;
      const idx = ((state.creditsPage % len) + len) % len;
      const page = CREDITS_PAGES[idx];
      return `
        <div class="start-overlay center-overlay credits-overlay">
          <div class="classic-window credits-window">
            ${page.title ? `<div class="red-titlebar">${pix(page.title, "titlefnt", { scale: 2, color: "#ffd76a", highlight: "#fff7e4", shadow: "#4a1200" })}</div>` : ""}
            <div class="credits-body">
              <div class="credit-groups">
                ${page.groups.map((g) => `
                  <div class="credit-group">
                    <div class="credit-role">${pix(g.role, "newfont8", { scale: 2, color: "#ffe9a8" })}</div>
                    <div class="credit-names">
                      ${g.names.map((n) => pix(n, "titlefnt", { scale: 2, color: "#ffd76a", highlight: "#fff7e4", shadow: "#4a1200" })).join("")}
                    </div>
                  </div>`).join("")}
              </div>
              <p class="credit-disclaimer">${esc(DISCLAIMER)}</p>
              <div class="credits-footer">
                <span class="credits-progress">${pix((idx + 1) + " / " + len, "newfont8", { scale: 2, color: "#e8eef5" })}</span>
                <div class="credits-actions">
                  <button class="small-blue-btn" data-action="creditsPrev">${pix("Prev", "newfont8", { scale: 2, color: "#fff7e4" })}</button>
                  <button class="small-blue-btn" data-action="creditsNext">${pix("Next", "newfont8", { scale: 2, color: "#fff7e4" })}</button>
                  <button class="small-blue-btn ghost" data-action="creditsSkip">${pix("Skip to Menu", "newfont8", { scale: 2, color: "#fff7e4" })}</button>
                </div>
              </div>
            </div>
          </div>
        </div>`;
    }
    const options = state.options;
    const mode = options.music ? (options.sound ? "Music & Sound Effects" : "Music Only")
      : (options.sound ? "Sound Only" : "No Sound");
    const toggle = (key, text) => `<button data-action="toggleOption" data-key="${key}">${text}</button>`;
    return panel("options", `
      <div class="dos-heading">Game Options</div>
      ${toggle("commercial", "Commercial Game Is " + (options.commercial ? "On" : "Off"))}
      ${toggle("musicSound", mode)}
      ${toggle("speech", "Speech Is " + (options.speech ? "On" : "Off"))}
      ${toggle("rigging", "Rigging Is " + (options.rigging ? "On" : "Off"))}
      <div class="dos-start-bar"><button class="dos-blue" data-action="startGame">Start Game</button></div>`);
  }

  function mainOverlay() {
    const game = state.game;
    const t = currentTeam();
    const seasonOver = game.currentRound >= game.fixtures.length;
    const fixtures = Engine.getFixturesForTeam(game, t.id, 5);
    const table = Engine.tableRows(game);
    const position = table.findIndex((r) => r.team.id === t.id) + 1;
    const next = Engine.getNextFixture(game, t.id);
    const squad = Engine.getSquad(t.id, 7, state.game);
    const fin = game.finances;
    const confidence = boardConfidence();
    const focus = state.tool ? ` · ${esc(state.tool)}` : "";
    let shownTable = table.slice(0, 10);
    if (!shownTable.some((r) => r.team.id === t.id)) {
      const own = table.find((r) => r.team.id === t.id);
      if (own) shownTable = shownTable.slice(0, 9).concat([own]);
    }
    return `
      <div class="main-classic">
        <div class="main-classic-head">
          <div class="main-classic-title">${mfont(`Club Overview — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.5, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
          <div class="main-classic-sub">${mfont(`Club overview${focus} · season ${game.season || 1} · round ${Math.min(game.currentRound + 1, game.fixtures.length)}/${game.fixtures.length} · ${t.nickname} · Manager: ${state.managerName} · ${t.stadium} · ${game.tactics.formation} ${game.tactics.mentality}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.18 })}</div>
        </div>
        <div class="main-classic-body">
          <div class="main-classic-grid">
            <div class="main-classic-panel main-fixtures">
              <div class="main-classic-panel-head">${mfont("Next Fixtures", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
              <div class="main-classic-panel-body">
                ${fixtures.length ? fixtures.map((f) => `
                  <div class="fixture-row" data-action="overviewFixture" data-home="${f.homeId}" data-away="${f.awayId}" data-round="${f.round}" data-date="${esc(f.date || "")}" title="Open fixture detail">
                    <span class="fx-date">R${f.round} · ${esc(Engine.formatDate(f.date))}</span>
                    <span class="fx-teams">${esc(f.homeName)} <em>v</em> ${esc(f.awayName)}</span>
                    <span class="fx-venue">${f.isHome ? "Home" : "Away"}</span>
                  </div>`).join("") : `<p class="panel-note">${mfont("Season complete — start a new season to play on.", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.16 })}</p>`}
              </div>
            </div>
            <div class="main-classic-panel main-table">
              <div class="main-classic-panel-head">${mfont(`League Table — ${DIVISION_NAMES[t.division] || "League"} · ${t.name}`, "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.25 })}</div>
              <div class="main-classic-panel-body">
                <div class="league-row league-head"><span>#</span><span>Club</span><span>P</span><span>W</span><span>D</span><span>L</span><span>GD</span><span>Pts</span></div>
                ${shownTable.map((r, i) => `
                  <div class="league-row ${r.team.id === t.id ? "highlight" : ""}" data-action="overviewClubRecord" data-team="${r.team.id}" title="Open club league record">
                    <span>${table.indexOf(r) + 1}</span><span>${esc(r.team.name)}</span><span>${r.p}</span><span>${r.w}</span><span>${r.d}</span><span>${r.l}</span>
                    <span>${r.gd > 0 ? "+" : ""}${r.gd}</span><span class="pts">${r.pts}</span>
                  </div>`).join("")}
              </div>
            </div>
            <div class="main-classic-panel main-squad">
              <div class="main-classic-panel-head">${mfont("Squad Snapshot — Top Rated Players", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.25 })}</div>
              <div class="main-classic-panel-body">
                <div class="squad-row squad-head"><span>Player</span><span>Age</span><span>Avr</span></div>
                ${squad.map((p) => `
                  <div class="squad-row" data-action="overviewPlayer" data-player="${p.id}" title="Open player detail">
                    <span>${esc(p.first)} ${esc(p.surname)}</span><span>${ageOf(p)}</span><span class="ovr">${avg(p.attrs)}</span>
                  </div>`).join("")}
                ${squad.length === 0 ? `<p class="panel-note">${mfont("No squad records found.", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.16 })}</p>` : ""}
              </div>
            </div>
            <div class="main-classic-panel main-finance" data-action="bankSummary" title="Open bank account summary">
              <div class="main-classic-panel-head">${mfont("Club & Finances — Engine Values", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.25 })}</div>
              <div class="main-classic-panel-body">
                <div class="stat-grid">
                  <div class="stat-link" data-action="overviewStadium" title="Open club grounds &amp; stadium"><span class="label">Stadium</span><strong>${esc(t.stadium)}</strong></div>
                  <div class="stat-link" data-action="overviewStadium" title="Open club grounds &amp; stadium"><span class="label">Capacity</span><strong>${fin.stadiumCapacity.toLocaleString("en-GB")}</strong></div>
                  <div class="stat-link" data-action="bankSummary" title="Open bank account summary"><span class="label">Balance</span><strong>${money(fin.balance)}</strong></div>
                  <div class="stat-link" data-action="transfers" data-mode="approach" title="Open transfers"><span class="label">Transfer budget</span><strong>${money(fin.transferBudget)}</strong></div>
                  <div class="stat-link" data-action="openModal" data-modal="chairman" title="Open Chairman's Office"><span class="label">Board confidence</span><strong>${confidence}%</strong></div>
                  <div class="stat-link" data-action="overviewClubRecord" data-team="${t.id}" title="Open club league record"><span class="label">League position</span><strong>${position || "—"}</strong></div>
                </div>
                <p class="panel-note readable-note">Fixtures, results, table and finances are generated by our own engine (engine.js). Club and player names come from the local TEAMN/PLAYERN files.</p>
              </div>
            </div>
          </div>
        </div>
        <div class="main-classic-footer">
          <label class="club-select">${mfont("Club", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })} <select data-role="team">${teamOptions()}</select></label>
          <div class="date-chip"${next ? ` data-action="overviewFixture" data-home="${next.homeId}" data-away="${next.awayId}" data-round="${next.round}" data-date="${esc(next.date || "")}" title="Open next fixture detail"` : ""}>${mfont(next ? Engine.formatDate(next.date) : "Season complete", "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.2 })}</div>
          <button type="button" class="main-classic-btn primary" data-action="${seasonOver ? "newSeason" : "advance"}">${mfont(seasonOver ? "New season" : "Play next round", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
          <button type="button" class="main-classic-btn" data-action="overviewManagerProfile">${mfont("Manager Profile", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
          <button type="button" class="main-classic-btn" data-action="overviewManagerFile">${mfont("Manager File", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
          <button type="button" class="main-classic-btn" data-action="manascr">${mfont("Office room", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
          <button type="button" class="main-classic-btn exit" data-action="results">${mfont("Results", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
        </div>
      </div>`;
  }

  function longEnglishDate(iso) {
    if (!iso) return "Saturday 3rd August 1996";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const day = d.getUTCDate();
    const suffix = (day % 10 === 1 && day !== 11) ? "st" : (day % 10 === 2 && day !== 12) ? "nd" : (day % 10 === 3 && day !== 13) ? "rd" : "th";
    return `${days[d.getUTCDay()]} ${day}${suffix} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }

  function resultRowsForDivision(compIdx, t) {
    const league=Engine.divisionSchedule(state.game,compIdx);
    if (!league) return [];
    const lastResults = league.fixtures[league.currentRound-1]?.results || [];
    if (lastResults.length) {
      return lastResults.map((r) => ({
        home: r.homeName || (Engine.teamById(r.homeId) || {}).name || "",
        away: r.awayName || (Engine.teamById(r.awayId) || {}).name || "",
        homeId: r.homeId,
        awayId: r.awayId,
        score: `${r.homeGoals}-${r.awayGoals}`,
        own: r.homeId === t.id || r.awayId === t.id
      }));
    }
    if (league.fixtures[league.currentRound]) {
      return (league.fixtures[league.currentRound].pairs || []).map((p) => ({
        home: (Engine.teamById(p.home) || {}).name || "",
        away: (Engine.teamById(p.away) || {}).name || "",
        homeId: p.home,
        awayId: p.away,
        score: "V",
        own: p.home === t.id || p.away === t.id
      }));
    }
    return [];
  }

  function resultsOverlay() {
    const t = currentTeam();
    const teamComp = DIVISION_CODES[Number(t.division) || 0] || "341";
    const activePage = state.resultsPage || null;
    const resultLeague = Engine.divisionSchedule(state.game,Number(activePage)-331) || state.game;
    const lastFixture = resultLeague.fixtures[Math.max(0,resultLeague.currentRound-1)];
    const dateIso = lastFixture ? lastFixture.date : null;
    const dateLong = longEnglishDate(dateIso);
    const shortDate = dateIso ? Engine.formatDate(dateIso) : "Sat 3rd Aug 1996";
    const managerInitial = ((state.managerName || "G").trim().charAt(0) || "G").toUpperCase();
    const pageLabel = activePage || "330";
    const footerKeys = [
      { label: "Fixtures", action: "openTvPage", page: "310" },
      { label: activePage ? "Menu" : "Menu", action: activePage ? "resultsMenu" : "openTvPage", page: "300" },
      { label: "Tables", action: "openTvPage", page: "340" },
      { label: "Form", action: "openTvPage", page: "350" },
      { label: "Stats", action: "resultsMatchStats" },
      { label: "Profile", action: "officeManagerProfile" },
      { label: "Print", action: "resultsPrint" }
    ];
    const footer = `<div class="results-classic-footer">
        ${footerKeys.map((k, i) => `<button type="button" class="results-foot-key${(k.label === "Menu" && activePage) || i === 0 ? " active" : ""}" data-action="${k.action}"${k.page ? ` data-page="${k.page}"` : ""}>${mfont(k.label, "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.3 })}</button>`).join("")}
      </div>`;
    let body = "";
    if (!activePage) {
      const comps = [
        { id: "331", label: "PREMIERSHIP" },
        { id: "332", label: "DIVISION 1" },
        { id: "333", label: "DIVISION 2" },
        { id: "334", label: "DIVISION 3" },
        { id: "335", label: "CONFERENCE" }
      ];
      const items = comps.map((c) => `<button type="button" class="results-menu-btn" data-action="resultsPick" data-comp="${c.id}">
          <span class="num">${mfont(c.id, "#ffd76a", "newfont8", { scale: 1.5, tracking: 0.5 })}</span>
          <span class="lab">${mfont(c.label, "#fff7e4", "newfont8", { scale: 1.45, tracking: 0.45 })}</span>
        </button>`).join("");
      body = `<div class="results-big-title">${mfont("RESULTS", "#ffd76a", "bigfont", { scale: 3.4, tracking: 3 })}</div>
        <div class="results-menu-sub">${mfont(`${managerInitial} - ${t.name} · ${dateLong}`, "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.22 })}</div>
        <div class="results-menu-grid">${items}</div>`;
    } else {
      const compIdx = Math.max(0, Number(activePage) - 331);
      const divNames = ["Premiership", "Division 1", "Division 2", "Division 3", "Conference"];
      const divName = divNames[compIdx] || "Premiership";
      const rows = resultRowsForDivision(compIdx, t);
      const list = rows.length
        ? rows.map((r, i) => {
            return `<div class="results-page-row${r.own ? " own" : ""}" data-action="resultRow" data-index="${i}" title="Open result detail">
              <span class="home">${mfont(r.home, r.own ? "#ffd76a" : "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</span>
              <span class="score">${mfont(r.score, r.own ? "#ffd76a" : "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</span>
              <span class="away">${mfont(r.away, r.own ? "#ffd76a" : "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</span>
            </div>`;
          }).join("")
        : `<div class="results-empty">${mfont("Results will appear here", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</div>`;
      body = `<div class="results-page-title">${mfont(divName + " Results", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.4, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
        <div class="results-page-sub">${mfont(dateLong, "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.22 })}</div>
        <div class="results-page-table">${list}</div>`;
    }
    return `<div class="results-classic">
      <div class="results-classic-head">
        <span>${mfont(`Results — SERRATEXT P${pageLabel}`, "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
        <span class="results-head-meta">${mfont(`${managerInitial} - ${t.name} · ${shortDate}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
      </div>
      <div class="results-classic-body">${body}</div>
      ${footer}
    </div>`;
  }

  function matchStatsOverlay() {
    const lm = state.game.lastMatch;
    if (!lm || !lm.stats || !lm.ratings) {
      return `
        <div class="matchstats-classic empty-matchstats-classic">
          <div class="matchstats-classic-head">${mfont("Match Statistics", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
          <div class="matchstats-classic-body">
            <div class="matchstats-classic-empty">${mfont("No match statistics yet. Play a match round to see the player ratings and team stats.", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.2 })}</div>
          </div>
          <div class="matchstats-classic-footer">
            <button type="button" class="matchstats-classic-btn" data-action="main">${mfont("Back to office", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.28 })}</button>
          </div>
        </div>`;
    }
    const hs = lm.stats.home;
    const as = lm.stats.away;
    const ratingClass = (r) => r >= 70 ? "good" : r >= 50 ? "avg" : "poor";
    const ratingRow = (r) => {
      const marks = [
        r.goals ? `${r.goals}G` : "",
        r.assists ? `${r.assists}A` : "",
        r.yellow ? "Y" : "",
        r.red ? "R" : "",
        r.injured ? "INJ" : ""
      ].filter(Boolean).join(" ");
      return `<div class="ms-player"${r.id != null ? ` data-action="matchStatsPlayer" data-player="${r.id}" title="Open player detail"` : ""}>
        <span class="ms-pname">${esc(r.name)}</span>
        <span class="ms-marks">${esc(marks)}</span>
        <span class="ms-rate ${ratingClass(r.rating)}">${r.rating}</span>
      </div>`;
    };
    const statRow = (label, hv, av) => `
      <div class="ms-stat-row">
        <span class="ms-stat-val">${hv}</span>
        <span class="ms-stat-lab">${esc(label)}</span>
        <span class="ms-stat-val">${av}</span>
      </div>`;
    return `
      <div class="matchstats-classic">
        <div class="matchstats-classic-head">${mfont(`Match Statistics — ${lm.homeName} ${lm.homeGoals} - ${lm.awayGoals} ${lm.awayName}`, "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.05, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
        <div class="matchstats-classic-body">
          <div class="ms-title">${mfont("MATCH STATISTICS", "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.4 })}</div>
          <div class="ms-score">${mfont(`${lm.homeName}  ${lm.homeGoals} - ${lm.awayGoals}  ${lm.awayName}`, "#fff7e4", "newfont8", { scale: 1.5, tracking: 0.25 })}</div>
          ${lm.referee ? `<div class="ms-referee">${mfont(`Referee: ${lm.referee.name}${lm.attendance ? ` · Attendance: ${Number(lm.attendance).toLocaleString("en-GB")}` : ""}`, "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.16 })}</div>` : ""}
          <div class="ms-grid">
            <div class="ms-side">
              ${lm.homeId != null
                ? `<button type="button" class="ms-side-head ms-team-link" data-action="matchStatsTeamProfile" data-team="${lm.homeId}" title="Open manager profile">${mfont(lm.homeName, "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.22 })}</button>`
                : `<div class="ms-side-head">${mfont(lm.homeName, "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.22 })}</div>`}
              <div class="ms-players">${lm.ratings.home.map(ratingRow).join("")}</div>
            </div>
            <div class="ms-middle">
              <div class="ms-col-heads">
                <span>${mfont("HOME", "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.22 })}</span>
                <span></span>
                <span>${mfont("AWAY", "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.22 })}</span>
              </div>
              ${statRow("Shots", hs.shotsOn + hs.shotsOff, as.shotsOn + as.shotsOff)}
              ${statRow("Shots On Target", hs.shotsOn, as.shotsOn)}
              ${statRow("Free Kicks", hs.freeKicks, as.freeKicks)}
              ${statRow("Corners", hs.corners, as.corners)}
              ${statRow("Possession %", hs.possession, as.possession)}
              ${statRow("Fouls", hs.fouls, as.fouls)}
              ${statRow("Yellow Cards", hs.yellow, as.yellow)}
              ${statRow("Red Cards", hs.red, as.red)}
              ${statRow("Injuries", hs.injuries || 0, as.injuries || 0)}
            </div>
            <div class="ms-side">
              ${lm.awayId != null
                ? `<button type="button" class="ms-side-head ms-team-link" data-action="matchStatsTeamProfile" data-team="${lm.awayId}" title="Open manager profile">${mfont(lm.awayName, "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.22 })}</button>`
                : `<div class="ms-side-head">${mfont(lm.awayName, "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.22 })}</div>`}
              <div class="ms-players">${lm.ratings.away.map(ratingRow).join("")}</div>
            </div>
          </div>
        </div>
        <div class="matchstats-classic-footer">
          <button type="button" class="matchstats-classic-btn" data-action="matchscr">${mfont("Back to match", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.28 })}</button>
          <button type="button" class="matchstats-classic-btn" data-action="results">${mfont("Results", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.28 })}</button>
          <button type="button" class="matchstats-classic-btn exit" data-action="main">${mfont("Back to office", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.28 })}</button>
        </div>
      </div>`;
  }

  function tablesOverlay() {
    const DIVISIONS = [
      { id: "341", name: "PREMIERSHIP" },
      { id: "342", name: "DIVISION 1" },
      { id: "343", name: "DIVISION 2" },
      { id: "344", name: "DIVISION 3" },
      { id: "345", name: "CONFERENCE" },
      { id: "346", name: "EUROPEAN CUP" }
    ];
    const t = currentTeam();
    const table = state.division==="346" ? [] : Engine.tableRows(state.game,Number(state.division)-341);
    const selectedDiv = DIVISIONS.find((d) => d.id === state.division) || DIVISIONS[0];
    return `
      <div class="tables-screen">
        <div class="tables-header">${pix("TABLES", "bigfont", { scale: 4, color: "#2d6db5" })}</div>
        <div class="tables-layout">
          <div class="division-menu">
            ${DIVISIONS.map((d) => `
              <button type="button" class="division-item ${d.id === state.division ? "active" : ""}" data-action="division" data-div="${d.id}">
                <span class="div-num">${pix(d.id, "newfont8", { scale: 2, color: "#e75a50" })}</span><span class="div-name">${pix(d.name, "newfont8", { scale: 2, color: "#f7f0dc" })}</span>
              </button>`).join("")}
            <p class="division-note">${table.length?"Standings for the current season.":"Choose a competition."}</p>
            <button class="btn small" data-action="main">Back to office</button>
          </div>
          <div class="tables-panel">
            <div class="tables-panel-head">
              <span>${selectedDiv.id} · ${selectedDiv.name}</span>
              <span class="tables-sub">Season ${state.game.season}</span>
            </div>
            <div class="league-row league-head"><span>#</span><span>Club</span><span>P</span><span>W</span><span>D</span><span>L</span><span>GD</span><span>Pts</span></div>
            ${table.map((r, i) => `
              <div class="league-row ${r.team.id === t.id ? "highlight" : ""}">
                <span>${i + 1}</span><span>${esc(r.team.name)}</span><span>${r.p}</span><span>${r.w}</span><span>${r.d}</span><span>${r.l}</span>
                <span>${r.gd > 0 ? "+" : ""}${r.gd}</span><span class="pts">${r.pts}</span>
              </div>`).join("")}
          </div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------------
  // Ground view (original STADIUMS.MAP / GROUND.BIT / STADIUM.BIT scene)
  // ---------------------------------------------------------------------
  let groundAnimFrame = null;
  let groundView = null;
  const groundAtlas = { img: null, ready: false, loading: false, callbacks: [] };
  const ROAD_TILE_TABLE = [141, 151, 154, 150, 153, 141, 147, 143, 152, 149, 142, 146, 148, 145, 144, 155];
  const GROUND_PERSON_BASE = 165;

  function stopGroundAnim() {
    if (groundAnimFrame && typeof cancelAnimationFrame === "function") cancelAnimationFrame(groundAnimFrame);
    groundAnimFrame = null;
    if (groundView) groundView.stopped = true;
    groundView = null;
  }

  function groundMapAt(map, r, c) {
    return r >= 0 && r < Engine.GROUND_MAP_ROWS && c >= 0 && c < Engine.GROUND_MAP_COLS &&
      map[r * Engine.GROUND_MAP_COLS + c] === 0x4f;
  }

  function groundRoadCode(map, row, col) {
    const at = (r, c) => groundMapAt(map, r, c);
    const u = row & 1;
    const c1 = Math.floor((u + 1) / 2) + col;
    const c2 = Math.trunc((u - 2) / 2) + col;
    let bits = 0;
    let r = row + 1;
    if (at(r, c1) && c1 < Engine.GROUND_MAP_COLS) bits |= 2;
    if (at(r, c2) && c2 >= 0) bits |= 4;
    r = row - 1;
    if (at(r, c1) && c1 < Engine.GROUND_MAP_COLS) bits |= 1;
    if (at(r, c2) && c2 >= 0) bits |= 8;
    const code = ROAD_TILE_TABLE[bits];
    const v = (code + 0x71) & 0xff;
    if (v < 13) {
      const cr = row + 2;
      const cm = row - 2;
      if (v === 0 && at(cr, col)) return 0x9c;
      if (v === 1 && at(cr, col)) return 0x9d;
      if (v === 2 && at(cm, col)) return 0x9e;
      if (v === 3 && at(cm, col)) return 0x9f;
      if (v === 4 && at(cr, col)) return 0xa0;
      if (v === 6 && at(cm, col)) return 0xa1;
      if (v === 12) {
        if (at(cr, col)) {
          if (at(cm, col)) return 0xa2;
          return 0xa4;
        }
        if (at(cm, col)) return 0xa3;
      }
    }
    return code;
  }

  function groundStandTableIndex(game, index) {
    const ground = Engine.ensureGround(game);
    const st = ground.stands[index];
    const flags = st ? (Number(st.flags) || 0) : 0;
    const cap = st ? (Number(st.cap) || 0) : 0;
    const SF = Engine.STAND_FLAG;
    if (index < 4) {
      let type;
      if (flags & SF.BUILDING) type = 0;
      else if (flags === 1) type = 4;
      else if (flags === 2) type = 5;
      else if (flags === 5) type = 2;
      else if (flags === 6) type = 3;
      else if (flags === 0x15) type = 14;
      else if (flags === 0x16) type = 15;
      else type = 1;
      if (type > 1) {
        if (cap === 4000) type += 4;
        else if (cap === 10000) type += 8;
      }
      return 26 * index + type;
    }
    let type;
    if (cap !== 3000) type = 0;
    else if (flags & SF.BUILDING) type = 1;
    else type = 2 + ((flags & SF.BOXES) ? 1 : 0);
    return 4 * index + 0x58 + type;
  }

  function groundSpriteForCell(game, spriteIdx) {
    if (!GROUND_DATA) return null;
    const ds = GROUND_DATA.descStand && GROUND_DATA.descStand[String(spriteIdx)];
    if (ds) {
      const ti = groundStandTableIndex(game, ds[0]);
      const sk = `s${ds[0]}_${ti}_${ds[1]}`;
      const rect = GROUND_DATA.sprites[sk] || GROUND_DATA.sprites[`b${spriteIdx}`];
      if (rect) return rect;
    }
    return GROUND_DATA.sprites[`b${spriteIdx}`] || null;
  }

  function siteLabel(b) {
    const def = Engine.GROUND_FACILITIES.find(f => f.id === b.facilityId);
    return `${def.name} — ${b.weeks} week${b.weeks === 1 ? "" : "s"} remaining`;
  }

  function groundClassifyCell(cell) {
    if (cell.site) return {kind:"construction", site:cell.site};
    if (!GROUND_DATA) return { kind: "other" };
    const ds = GROUND_DATA.descStand && GROUND_DATA.descStand[String(cell.spriteIdx)];
    if (ds) return { kind: "stand", standIndex: ds[0] };
    const code = cell.mapCode;
    if (code === 0x4f) return { kind: "road" };
    const fac = GROUND_FACILITY_CODE_MAP[code];
    if (fac) return { kind: "facility", facilityId: fac.id, name: fac.name };
    if (code >= 0x27 && code <= 0x3c) return { kind: "pitch" };
    if (code >= 0x1a && code <= 0x26) return { kind: "town" };
    return { kind: "other" };
  }

  function groundPlacementInfo(facilityId, row, col, rotation) {
    const def = (Engine.GROUND_FACILITIES || []).find((f) => f.id === facilityId);
    if (!def) return { ok: false, error: "Unknown facility" };
    const shape = Engine.facilityShape(def.typeId, rotation,row);
    if (!shape) return { ok: false, error: "This facility cannot be placed" };
    const r = Math.floor(Number(row));
    const c = Math.floor(Number(col));
    if (!Number.isFinite(r) || !Number.isFinite(c) ||
        r < 0 || c < 0 || r + shape.h > Engine.GROUND_MAP_ROWS || c + shape.w > Engine.GROUND_MAP_COLS) {
      return { ok: false, error: "You cannot build that close to the edge of the ground", shape };
    }
    const cells = [];
    for (let y = 0; y < shape.h; y++) {
      for (let x = 0; x < shape.w; x++) {
        const code = shape.grid[y * shape.w + x];
        if (code === 255) continue;
        const rr = r + y;
        const cc = c + x;
        cells.push({ row: rr, col: cc, code });
      }
    }
    if (!Engine.facilitySpaceFree(state.game.ground,def,r,c,cells))
      return {ok:false,error:"That space is already occupied",shape};
    return { ok: true, def, shape, cells };
  }

  function groundPointFromEvent(canvas, event) {
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: 1920, height: 1440 };
    const scaleX = rect.width ? 1920 / rect.width : 1;
    const scaleY = rect.height ? 1440 / rect.height : 1;
    return {
      x: Math.max(0, Math.min(1920, (event.clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(1440, (event.clientY - rect.top) * scaleY))
    };
  }

  // A stand can overlap the pitch. Hit-test only visible pixels.
  const groundMasks=new WeakMap();
  function groundPixel(cell,px,py) {
    const rect=cell.rect;
    let mask=groundMasks.get(rect);
    if (!mask) {
      const canvas=document.createElement("canvas");
      const [x,y,w,h]=rect;
      canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext("2d");
      ctx.drawImage(groundAtlas.img,x,y,w,h,0,0,w,h);
      try {
        const rgba=ctx.getImageData(0,0,w,h).data;
        mask=Uint8Array.from({length:w*h},(_,i)=>rgba[i*4+3]);
      } catch (error) {
        if (error.name!=="SecurityError") throw error;
        mask=new Uint8Array(w*h).fill(255);
      }
      groundMasks.set(rect,mask);
    }
    return mask[Math.floor((py-cell.y)/3)*rect[2]+Math.floor((px-cell.x)/3)]>0;
  }

  function groundCellFromPoint(px, py) {
    if (!groundView) return null;
    const cells = state.groundBuildId ? [] : groundView.cells || [];
    for (let i = cells.length - 1; i >= 0; i--) {
      const c = cells[i];
      if (px < c.x || px >= c.x + c.w || py < c.y || py >= c.y + c.h) continue;
      const cls = groundClassifyCell(c);
      if (cls.kind === "other" || ((cls.kind==="stand" || cls.kind==="construction") && !groundPixel(c,px,py))) continue;
      return Object.assign({ cell: c, empty: false }, cls);
    }
    const ox = px / 3;
    const oy = py / 3;
    let row = Math.floor((oy - 46) / 4);
    row = Math.max(0, Math.min(Engine.GROUND_MAP_ROWS - 1, row));
    let col = Math.floor((ox + 16 - (row & 1) * 8) / 16);
    col = Math.max(0, Math.min(Engine.GROUND_MAP_COLS - 1, col));
    if (state.groundBuildId) {
      const def=Engine.GROUND_FACILITIES.find(f=>f.id===state.groundBuildId);
      const shape=Engine.facilityShape(def.typeId,0,row);
      row-=shape.h-1;
      col-=Math.floor(shape.w/2);
    }
    return { row, col, empty: true, kind: "ground" };
  }

  function groundEmptyMapCell(row, col) {
    if (!Number.isFinite(row) || !Number.isFinite(col)) return null;
    if (row < 0 || row >= Engine.GROUND_MAP_ROWS || col < 0 || col >= Engine.GROUND_MAP_COLS) return null;
    const map = state.game.ground.map;
    const code = map[row * Engine.GROUND_MAP_COLS + col];
    if (code === Engine.GROUND_MAP_EMPTY || code === 0xff) return { row, col };
    return null;
  }

  function buildGroundWalkers(map) {
    if (!groundView) return;
    const roads = [];
    for (let r = 0; r < Engine.GROUND_MAP_ROWS; r++) {
      for (let c = 0; c < Engine.GROUND_MAP_COLS; c++) {
        if (map[r * Engine.GROUND_MAP_COLS + c] !== 0x4f) continue;
        roads.push({
          r, c,
          x: -16 + (r & 1) * 8 + c * 16 + 8,
          y: 46 + r * 4
        });
      }
    }
    if (!roads.length) { groundView.walkers = []; return; }
    const byKey = new Map();
    roads.forEach((cell, i) => byKey.set(cell.r * Engine.GROUND_MAP_COLS + cell.c, i));
    const adj = roads.map((cell) => {
      const u = cell.r & 1;
      const c1 = Math.floor((u + 1) / 2) + cell.c;
      const c2 = Math.trunc((u - 2) / 2) + cell.c;
      const candidates = [
        [cell.r + 1, c1], [cell.r + 1, c2],
        [cell.r - 1, c1], [cell.r - 1, c2],
        [cell.r + 2, cell.c], [cell.r - 2, cell.c]
      ];
      const list = [];
      candidates.forEach(([rr, cc]) => {
        const idx = byKey.get(rr * Engine.GROUND_MAP_COLS + cc);
        if (idx !== undefined && idx !== roads.indexOf(cell) && !list.includes(idx)) list.push(idx);
      });
      return list;
    });
    const walkers = [];
    const count = Math.min(8, roads.length);
    for (let i = 0; i < count; i++) {
      const start = Math.floor((i + 0.5) * roads.length / count) % roads.length;
      const opts = adj[start];
      if (!opts || !opts.length) continue;
      const next = opts[(i * 3) % opts.length];
      walkers.push({
        cur: start,
        next,
        t: (i * 0.13) % 1,
        duration: 0.55 + (i % 3) * 0.16,
        dir: (i + 1) % 4,
        variant: i % 2,
        frame: 0
      });
    }
    groundView.roads = roads;
    groundView.roadAdj = adj;
    groundView.walkers = walkers;
  }

  function updateGroundWalkers(dt) {
    if (!groundView || !groundView.walkers) return;
    for (const w of groundView.walkers) {
      w.t += dt / w.duration;
      w.frame = Math.floor(w.t * 8) % 4;
      if (w.t >= 1) {
        w.t -= 1;
        w.cur = w.next;
        const opts = (groundView.roadAdj && groundView.roadAdj[w.cur]) || [];
        if (opts.length) {
          let next = opts[Math.floor(Math.random() * opts.length)];
          if (opts.length > 1 && next === w.prev) next = opts[(opts.indexOf(next) + 1) % opts.length];
          w.prev = w.cur;
          w.next = next;
        } else {
          w.next = w.cur;
        }
        w.duration = 0.5 + Math.random() * 0.45;
        const a = groundView.roads[w.cur];
        const b = groundView.roads[w.next];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) >= Math.abs(dy)) w.dir = dx >= 0 ? 1 : 3;
        else w.dir = dy >= 0 ? 2 : 0;
      }
    }
  }

  function drawGroundWalkers(ctx) {
    if (!groundView || !GROUND_DATA || !groundAtlas.ready) return;
    const walkers = groundView.walkers || [];
    const roads = groundView.roads || [];
    for (const w of walkers) {
      const a = roads[w.cur];
      const b = roads[w.next] || a;
      if (!a) continue;
      const x = a.x + (b.x - a.x) * w.t;
      const y = a.y + (b.y - a.y) * w.t;
      const frame = w.frame === 3 ? 1 : w.frame;
      const idx = GROUND_PERSON_BASE + (w.variant % 2) * 16 + (w.dir % 4) * 4 + frame;
      const rect = GROUND_DATA.sprites[`b${idx}`];
      if (!rect) continue;
      ctx.drawImage(groundAtlas.img, rect[0], rect[1], rect[2], rect[3],
        (x - 1.5) * 3, (y - 9) * 3, rect[2] * 3, rect[3] * 3);
    }
  }

  function drawGroundHighlights(ctx, now) {
    if (!groundView) return;
    const pulse = 0.55 + 0.25 * Math.sin((now || 0) / 240);
    // Selected stand / placed building outlines
    let selectedCells = [];
    if (state.groundSelectedStand != null && GROUND_DATA) {
      selectedCells = (groundView.cells || []).filter((cell) => {
        const ds = GROUND_DATA.descStand && GROUND_DATA.descStand[String(cell.spriteIdx)];
        return ds && ds[0] === state.groundSelectedStand;
      });
    } else if (state.groundSelectedBuilding) {
      const b = (Engine.ensureGround(state.game).buildings || []).find((x) => x.id === state.groundSelectedBuilding);
      if (b) {
        const keys = new Set((b.cells || []).map((c) => c.row * Engine.GROUND_MAP_COLS + c.col));
        selectedCells = (groundView.cells || []).filter((cell) => keys.has(cell.row * Engine.GROUND_MAP_COLS + cell.col));
      }
    } else if (state.groundTemplateInfo && state.groundTemplateInfo.row != null) {
      const t = state.groundTemplateInfo;
      selectedCells = (groundView.cells || []).filter((cell) => cell.row === t.row && cell.col === t.col);
    }
    if (selectedCells.length) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 221, 114, ${pulse})`;
      ctx.lineWidth = 4;
      ctx.fillStyle = "rgba(255, 215, 106, .12)";
      selectedCells.forEach((c) => {
        ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.strokeRect(c.x + 2, c.y + 2, c.w - 4, c.h - 4);
      });
      ctx.restore();
    }
    // Build placement ghost
    const facId = state.groundBuildId;
    const hover = groundView.hoverCell;
    if (facId && hover && hover.row != null) {
      const info = groundPlacementInfo(facId, hover.row, hover.col, state.groundRotation);
      const shape = info.shape || (Engine.facilityShape((Engine.GROUND_FACILITIES.find((f) => f.id === facId) || {}).typeId, state.groundRotation));
      if (shape) {
        ctx.save();
        ctx.globalAlpha = info.ok ? 1 : 0.5;
        for (let y = 0; y < shape.h; y++) {
          for (let x = 0; x < shape.w; x++) {
            const code = shape.grid[y * shape.w + x];
            if (code === 255) continue;
            const rr = hover.row + y;
            const cc = hover.col + x;
            if (rr < 0 || rr >= Engine.GROUND_MAP_ROWS || cc < 0 || cc >= Engine.GROUND_MAP_COLS) continue;
            const entry = GROUND_TILE_TABLE[code];
            if (!entry || !entry[1]) continue;
            const rect = GROUND_DATA && GROUND_DATA.sprites[`b${entry[2]}`];
            if (!rectUses(rect)) continue;
            const gx = (-16 + (rr & 1) * 8 + cc * 16) * 3;
            const gy = (46 + rr * 4 - rect[3] + entry[0]) * 3;
            ctx.drawImage(groundAtlas.img, rect[0], rect[1], rect[2], rect[3], gx, gy, rect[2] * 3, rect[3] * 3);
          }
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = info.ok ? "rgba(90, 230, 130, .20)" : "rgba(255, 90, 80, .22)";
        ctx.strokeStyle = info.ok ? "rgba(120, 255, 160, .95)" : "rgba(255, 110, 100, .95)";
        ctx.lineWidth = 4;
        const baseX = (-16 + (hover.row & 1) * 8 + hover.col * 16) * 3;
        const baseY = (46 + hover.row * 4) * 3;
        const width = shape.w * 48;
        const height = shape.h * 12 + 24;
        if (!info.ok) ctx.fillRect(baseX, baseY - 18, width, height);
        if (!info.ok) ctx.strokeRect(baseX, baseY - 18, width, height);
        ctx.restore();
      }
    }
  }

  function rectUses(rect) {
    return Array.isArray(rect) && rect.length >= 4;
  }

  function renderGroundMapCanvas(theGame, withPeople) {
    if (!GROUND_DATA || !groundAtlas.ready) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1920;
    canvas.height = 1440;
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return null;
    if ("imageSmoothingEnabled" in ctx) ctx.imageSmoothingEnabled = false;
    const ground = Engine.ensureGround(theGame);
    const map = ground.map;
    const sites = new Set();
    for (const b of ground.buildings) if (b.weeks>0)
      for (const c of b.cells) sites.add(c.row*Engine.GROUND_MAP_COLS+c.col);
    const cells = [];
    for (let row = 0; row < Engine.GROUND_MAP_ROWS; row++) {
      const yBase = 46 + row * 4;
      const xStart = -16 + (row & 1) * 8;
      for (let col = 0; col < Engine.GROUND_MAP_COLS; col++) {
        const mapCode = map[row * Engine.GROUND_MAP_COLS + col];
        if (mapCode === 0x7a || mapCode === 0xff || (mapCode===133 && sites.has(row*Engine.GROUND_MAP_COLS+col))) continue;
        let code = mapCode;
        if (code === 0x4f) code = groundRoadCode(map, row, col);
        const entry = GROUND_TILE_TABLE[code];
        if (!entry || !entry[1]) continue;
        const spriteIdx = entry[2];
        const rect = groundSpriteForCell(theGame, spriteIdx);
        if (!rect) continue;
        const x = (xStart + col * 16) * 3;
        const y = (yBase - rect[3] + entry[0]) * 3;
        ctx.drawImage(groundAtlas.img, rect[0], rect[1], rect[2], rect[3], x, y, rect[2] * 3, rect[3] * 3);
        cells.push({
          row, col, mapCode, spriteIdx, rect,
          x, y, w: rect[2] * 3, h: rect[3] * 3
        });
      }
    }
    // Construction sites use edges, corners and dirt from the ground atlas.
    for (const site of ground.buildings) {
      if (!(site.weeks > 0)) continue;
      const {row,col}=site, def=Engine.GROUND_FACILITIES.find(f=>f.id===site.facilityId);
      const size=def.cells,last=size-1;
      for (const tile of Engine.facilityFootprint(def,row,col)) {
        const {left,right}=tile;
        const spriteIdx=size===1 ? 138 : !left ? (!right ? 131 : right===last ? 137 : 134)
          : !right ? (left===last ? 129 : 130) : left===last ? (right===last ? 135 : 132)
          : right===last ? 136 : 133;
        const rect=groundSpriteForCell(theGame,spriteIdx);
        if (!rect) continue;
        const x=(-16+(tile.row&1)*8+tile.col*16)*3;
        const y=(46+tile.row*4-rect[3])*3;
        const w=rect[2]*3,h=rect[3]*3;
        ctx.drawImage(groundAtlas.img,...rect,x,y,w,h);
        cells.push({row,col,site,spriteIdx,rect,x,y,w,h});
      }
    }
    if (withPeople) {
      const roads = [];
      for (let r = 0; r < Engine.GROUND_MAP_ROWS; r++) {
        for (let c = 0; c < Engine.GROUND_MAP_COLS; c++) {
          if (map[r * Engine.GROUND_MAP_COLS + c] === 0x4f) roads.push({ r, c });
        }
      }
      const count = Math.min(10, roads.length);
      for (let i = 0; i < count; i++) {
        const cell = roads[(i * 37 + 11) % roads.length];
        const idx = GROUND_PERSON_BASE + (i % 2) * 16 + (i % 4) * 4 + (i % 4);
        const rect = GROUND_DATA.sprites[`b${idx}`];
        if (!rect) continue;
        const x = -16 + (cell.r & 1) * 8 + cell.c * 16 + 8;
        const y = 46 + cell.r * 4;
        ctx.drawImage(groundAtlas.img, rect[0], rect[1], rect[2], rect[3],
          (x - 1.5) * 3, (y - 9) * 3, rect[2] * 3, rect[3] * 3);
      }
    }
    return { canvas, cells, map };
  }

  function buildGroundScene() {
    if (!groundView || !GROUND_DATA || !groundAtlas.ready) return;
    const scene = renderGroundMapCanvas(state.game, false);
    if (!scene) return;
    groundView.scene = scene.canvas;
    groundView.cells = scene.cells;
    groundView.ctx.canvas.dataset.ready="true";
    buildGroundWalkers(scene.map);
  }

  function startGroundAnim() {
    if (!groundView || groundAnimFrame || typeof requestAnimationFrame !== "function") return;
    const view = groundView;
    view.stopped = false;
    let last = typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
    const draw = (now) => {
      if (view.stopped || groundView !== view || state.screen !== "ground") {
        if (groundAnimFrame === view.animFrame) groundAnimFrame = null;
        return;
      }
      const time = typeof now === "number" ? now : Date.now();
      const dt = Math.min(0.1, Math.max(0, (time - last) / 1000));
      last = time;
      updateGroundWalkers(dt);
      const ctx = groundView.ctx;
      if (ctx) {
        ctx.clearRect(0, 0, 1920, 1440);
        if (groundView.scene) ctx.drawImage(groundView.scene, 0, 0);
        drawGroundWalkers(ctx);
        drawGroundHighlights(ctx, time);
      }
      view.animFrame = requestAnimationFrame(draw);
      groundAnimFrame = view.animFrame;
    };
    view.animFrame = requestAnimationFrame(draw);
    groundAnimFrame = view.animFrame;
  }

  function loadGroundAtlas() {
    if (!GROUND_DATA || groundAtlas.ready) return;
    if (groundAtlas.loading) return;
    if (typeof Image !== "function") return;
    groundAtlas.loading = true;
    groundAtlas.img = new Image();
    groundAtlas.img.onload = () => {
      groundAtlas.ready = true;
      if (groundView) buildGroundScene();
    };
    groundAtlas.img.onerror = () => { groundAtlas.loading = false; };
    groundAtlas.img.src = GROUND_DATA.atlas;
  }

  function mountGroundView() {
    if (state.screen !== "ground" || !GROUND_DATA) return;
    const canvas = overlay.querySelector("#groundCanvas");
    if (!canvas || typeof canvas.getContext !== "function") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    groundView = { canvas, ctx, cells: [], scene: null, walkers: [], hoverCell: null };
    loadGroundAtlas();
    if (groundAtlas.ready) buildGroundScene();
    const updateTip = (event) => {
      const tip = overlay.querySelector("#groundTip");
      if (!tip) return;
      if (!groundView) return;
      const pt = groundPointFromEvent(canvas, event);
      let text = "";
      let wrong = false;
      if (state.groundBuildId) {
        const cell = groundCellFromPoint(pt.x, pt.y);
        let row, col;
        if (cell && cell.empty) { row = cell.row; col = cell.col; }
        else if (cell && cell.cell) { row = cell.cell.row; col = cell.cell.col; }
        else { row = null; col = null; }
        groundView.hoverCell = (row != null) ? { row, col } : null;
        if (row != null) {
          const info = groundPlacementInfo(state.groundBuildId, row, col, state.groundRotation);
          const def = (Engine.GROUND_FACILITIES || []).find((f) => f.id === state.groundBuildId);
          if (info.ok) text = `${def ? def.name : "Build"} — click to place here (${Math.round((state.groundRotation % 4) * 90)}°)`;
          else { text = info.error || "Cannot build here"; wrong = true; }
        }
      } else {
        groundView.hoverCell = null;
        const cell = groundCellFromPoint(pt.x, pt.y);
        if (cell && !cell.empty) {
          if (cell.kind === "construction") text=siteLabel(cell.site);
          else if (cell.kind === "pitch") text="Changing Room";
          else if (cell.kind === "stand") {
            const st = Engine.standOptions(state.game, cell.standIndex);
            text = st ? st.def.name : "Stand";
          } else if (cell.kind === "facility") {
            const b = Engine.buildingAtCell(state.game, cell.cell.row, cell.cell.col);
            const def = (Engine.GROUND_FACILITIES || []).find((f) => f.id === (b ? b.facilityId : cell.facilityId));
            text = def ? def.name : "Building";
          } else if (cell.kind === "town") {
            text = "Town building";
          } else if (cell.kind === "road") {
            text = "Ground";
          }
        } else if (cell && cell.empty) {
          text = "Free grass — click to build here";
        }
      }
      tip.textContent = text;
      tip.style.display = text ? "block" : "none";
      const hostRect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      if (hostRect) {
        tip.style.left = Math.max(8, Math.min(1740, pt.x - 40)) + "px";
        tip.style.top = Math.max(150, Math.min(1360, pt.y + 28)) + "px";
      }
      tip.classList.toggle("is-wrong", wrong);
      canvas.style.cursor = state.groundBuildId ? "crosshair" : (text && !text.includes("Free grass") ? "pointer" : "crosshair");
    };
    canvas.addEventListener("mousemove", updateTip);
    canvas.addEventListener("mouseleave", () => {
      if (groundView) groundView.hoverCell = null;
      const tip = overlay.querySelector("#groundTip");
      if (tip) tip.style.display = "none";
    });
    canvas.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      if (state.modal) return;
      if (state.groundPanel === "remove" || state.groundPanel === "plot") {
        overlay.querySelector('[data-action="groundCancelBuild"],[data-action="groundClosePanel"]')?.click();
        return;
      }
      if (state.groundBuildId || state.groundPlot) {
        state.groundBuildId = null;
        state.groundPlot = null;
        renderOverlay();
        showToast("Building placement cancelled");
      }
    });
    canvas.addEventListener("click", (event) => {
      if (state.modal) return;
      const pt = groundPointFromEvent(canvas, event);
      const hit = groundCellFromPoint(pt.x, pt.y);
      if (state.groundPanel === "remove") {
        const b = hit?.cell && Engine.buildingAtCell(state.game,hit.cell.row,hit.cell.col);
        if (b) askGroundDemolition(b.id);
        else showToast("Select a building you placed");
        return;
      }
      if (state.groundBuildId) {
        if (!hit) return;
        let row, col;
        if (hit.empty) { row = hit.row; col = hit.col; }
        else if (hit.cell) { row = hit.cell.row; col = hit.cell.col; }
        else return;
        const info = groundPlacementInfo(state.groundBuildId, row, col, state.groundRotation);
        if (!info.ok) {
          showToast(info.error || "You cannot build there");
          return;
        }
        const result = Engine.applyFacilityBuild(state.game,info.def.id,{row,col,rotation:state.groundRotation});
        if (!result.ok) { showToast(result.error); return; }
        renderOverlay();
        if (result.placement.weeks) showToast(siteLabel(result.placement));
        if (groundView) groundView.hoverCell={row,col};
        return;
      }
      if (hit && !hit.empty) {
        if (hit.kind === "construction") { showToast(siteLabel(hit.site)); return; }
        if (hit.kind === "pitch") { setScreen("benchscr"); return; }
        if (hit.kind === "stand") {
          state.groundSelectedStand = hit.standIndex;
          state.groundSelectedBuilding = null;
          state.groundTemplateInfo = null;
          state.groundPlot = null;
          state.groundPanel = "build";
          state.groundChange=null;
          killGroundEffects();
          renderOverlay();
          return;
        }
        if (hit.kind==="facility" && Engine.OUTLETS[hit.facilityId]) {
          const index=hit.cell.row*Engine.GROUND_MAP_COLS+hit.cell.col;
          const outlet=Engine.outletList(state.game.ground).find(o=>o.id===hit.facilityId && o.cells.includes(index));
          if (!outlet) return;
          state.shop={key:outlet.key,scope:"one",offset:0};
          state.modal="shop";
          renderOverlay();
        }
      }
    });
    startGroundAnim();
  }

  function killGroundEffects() {
    // stop any stale ground listeners/timers before a full re-render
    stopGroundAnim();
  }

  function groundHudHtml(t, fin, ground, capacity, projectCapacity) {
    return `
      <div class="ground-hud">
        <div class="gh-title">
          <strong>${esc(t.stadium)}</strong>
          <span>Capacity ${capacity.toLocaleString("en-GB")}${projectCapacity ? ` · +${projectCapacity.toLocaleString("en-GB")} building` : ""} · Cash ${money(fin.balance)}</span>
        </div>
        <div class="gh-actions">
          <button type="button" class="btn small" data-action="groundPanel" data-panel="build">Build</button>
          <button type="button" class="btn small" data-action="groundPanel" data-panel="stands">Stands</button>
          <button type="button" class="btn small" data-action="officeManagerProfile">Manager Profile</button>
          <button type="button" class="btn small" data-action="main">Back to office</button>
        </div>
      </div>`;
  }

  function groundFacilityListHtml(ground, forPlot) {
    return (Engine.GROUND_FACILITIES || []).map((fac) => {
      const count = Number(ground.facilities[fac.id]) || 0;
      const limit = Number.isFinite(fac.limit) ? fac.limit : Infinity;
      const full = count >= limit;
      const selected = state.groundBuildId === fac.id;
      const label = full ? "Limit reached" : (forPlot ? `Build here · ${money(fac.cost)}` : (selected ? "Selected" : `Select · ${money(fac.cost)}`));
      return `
        <div class="gp-facility-row ${selected ? "is-selected" : ""}">
          <div>
            <strong>${esc(fac.name)}</strong>
            <span>Built ${count}${Number.isFinite(limit) ? ` / ${limit}` : ""} · ${money(fac.cost)} <small>(${fac.cells} tile${fac.cells === 1 ? "" : "s"})</small></span>
          </div>
          <button type="button" class="btn small" data-action="groundFacility" data-facility="${fac.id}" ${full ? "disabled" : ""}>${label}</button>
        </div>`;
    }).join("");
  }

  function groundPanelHtml(ground, fin, capacity, projectCapacity) {
    if (!state.groundPanel) return "";
    if (state.groundPanel === "remove") return `<div class="gp-head"><strong>Demolish Building</strong>
      <button data-action="groundCancelBuild" class="btn small">Cancel</button></div>
      <p class="gp-lead">Choose a building on the map or from the list.</p>
      ${state.game.ground.buildings.map(b=>`<button class="btn small" data-action="groundDemolishBuilding" data-building="${esc(b.id)}">${esc(Engine.GROUND_FACILITIES.find(f=>f.id===b.facilityId)?.name)} (${b.row}, ${b.col})</button>`).join("")}`;
    if (state.groundPanel === "build" || state.groundPanel === "plot") {
      const isPlot = state.groundPanel === "plot" && state.groundPlot;
      const buildFac = state.groundBuildId ? (Engine.GROUND_FACILITIES || []).find((f) => f.id === state.groundBuildId) : null;
      return `
        <div class="gp-head">
          <strong>${isPlot ? `Build at plot (${state.groundPlot.row}, ${state.groundPlot.col})` : "Build Facilities"}</strong>
          <button type="button" class="gp-close" data-action="groundClosePanel" aria-label="Close">×</button>
        </div>
        ${buildFac ? `
          <div class="gp-build-mode">
            <strong>${esc(buildFac.name)} selected</strong>
            <p>Click a free patch of grass on the stadium view to place it. Cost ${money(buildFac.cost)} · orientation ${Math.round((state.groundRotation % 4) * 90)}°.</p>
            <div class="gp-mode-actions">
              <button type="button" class="btn small" data-action="groundRotate">Rotate 90°</button>
              <button type="button" class="btn small" data-action="groundCancelBuild">Cancel placement</button>
            </div>
          </div>` : (isPlot ? `<p class="gp-lead">Choose a facility to place on this free patch of grass.</p>` : `<p class="gp-lead">Choose a facility, then click a free patch of grass on the stadium view.</p>`)}
        <div class="ground-facility-list">
          ${groundFacilityListHtml(ground, isPlot)}
        </div>
        <p class="small-note">Original Ground Improvements: 8 stand sections (4 stands + 4 corners) and 10 facility types; limits 8 (car parks 10). Click any stand or building on the map for details.</p>`;
    }
    if (state.groundPanel === "stand" || state.groundPanel === "stands") {
      const selectedIdx = Number.isInteger(state.groundSelectedStand) ? state.groundSelectedStand : null;
      const selected = selectedIdx != null ? Engine.standOptions(state.game, selectedIdx) : null;
      const modeText = (o) => {
        if (!o || !o.cap) return "No stand";
        const kind = o.mode === "terrace" ? "Terraces" : (o.covered ? "Covered seating" : "Seating");
        return `${kind} · ${o.cap.toLocaleString("en-GB")}`;
      };
      return `
        <div class="gp-head">
          <strong>${selected ? esc(selected.def.name) : "Stands &amp; Corners"}</strong>
          <button type="button" class="gp-close" data-action="groundClosePanel" aria-label="Close">×</button>
        </div>
        ${selected ? `
          <div class="gp-stand-detail">
            <div class="gp-stand-status">
              <strong>${esc(modeText(selected))}</strong>
              ${selected.building ? `<span>Under construction · ${selected.weeks} week${selected.weeks === 1 ? "" : "s"} left</span>` : ""}
              ${selected.def.corner && !selected.unlocked ? `<small>Requires ${esc(selected.def.requires.map((k) => Engine.GROUND_STANDS[k].name).join(" + "))} covered 10,000 all-seaters</small>` : ""}
            </div>
            <div class="gp-stand-actions">
              ${selected.upgrade ? `<button type="button" class="btn small" data-action="groundStand" data-stand="${selected.index}" data-kind="upgrade">${esc(selected.upgrade.label)} · ${money(selected.upgrade.cost)} · ${selected.upgrade.weeks} wk</button>` : ""}
              ${selected.cover ? `<button type="button" class="btn small" data-action="groundStand" data-stand="${selected.index}" data-kind="cover">${esc(selected.cover.label)}${selected.cover.cost ? ` · ${money(selected.cover.cost)} · ${selected.cover.weeks} wk` : ""}</button>` : ""}
              ${selected.demolish ? `<button type="button" class="btn small danger" data-action="groundStand" data-stand="${selected.index}" data-kind="demolish">${esc(selected.demolish.label)}</button>` : ""}
            </div>
          </div>` : ""}
        <div class="gp-stand-list">
          ${Engine.GROUND_STANDS.map((def, i) => {
            const o = Engine.standOptions(state.game, i);
            if (!o) return "";
            const active = i === selectedIdx;
            return `
              <button type="button" class="gp-stand-row ${active ? "is-active" : ""}" data-action="groundSelectStand" data-stand="${i}">
                <strong>${esc(def.name)}</strong>
                <span>${o.building ? `Building · ${o.weeks} wk` : modeText(o)}</span>
              </button>`;
          }).join("")}
        </div>
        <p class="small-note">Click a stand directly on the stadium view or pick a section above.</p>`;
    }
    if (state.groundPanel === "building") {
      if (state.groundSelectedBuilding) {
        const b = (ground.buildings || []).find((x) => x.id === state.groundSelectedBuilding);
        const def = b && (Engine.GROUND_FACILITIES || []).find((f) => f.id === b.facilityId);
        return `
          <div class="gp-head">
            <strong>${esc(def ? def.name : "Building")}</strong>
            <button type="button" class="gp-close" data-action="groundClosePanel" aria-label="Close">×</button>
          </div>
          <div class="gp-building-detail">
            <p>Club facility built on the ground at (${b ? b.row : "?"}, ${b ? b.col : "?"}).</p>
            <div class="gp-mode-actions">
              <button type="button" class="btn small" data-action="groundPanel" data-panel="build">Build another</button>
              <button type="button" class="btn small danger" data-action="groundDemolishBuilding" data-building="${esc(state.groundSelectedBuilding || "")}">Demolish building</button>
            </div>
          </div>
          <p class="small-note">Demolishing clears the plot on the ground map; no refund is paid.</p>`;
      }
      const info = state.groundTemplateInfo || { name: "Existing building" };
      return `
        <div class="gp-head">
          <strong>${esc(info.name || "Existing building")}</strong>
          <button type="button" class="gp-close" data-action="groundClosePanel" aria-label="Close">×</button>
        </div>
        <div class="gp-building-detail">
          <p>${info.kind === "facility"
            ? "This is an existing club facility from the original stadium layout."
            : "This building is part of the original stadium surroundings."} Use <strong>Build</strong> to add another facility on free grass, or click a stand to improve it.</p>
          <div class="gp-mode-actions">
            <button type="button" class="btn small" data-action="groundPanel" data-panel="build">Build facilities</button>
          </div>
        </div>
        <p class="small-note">Ground improvements: click buildings or stands on the isometric ground view.</p>`;
    }
    return "";
  }

  // Build thumbnails from the same strips as the isometric map.
  function groundMiniature(ground, index, facility) {
    if (!GROUND_DATA) return "";
    const pieces = [];
    function add(code, x, y) {
      const entry = GROUND_TILE_TABLE[code];
      if (!entry || !entry[1]) return;
      const rect = groundSpriteForCell(state.game, entry[2]);
      if (rect) pieces.push({x,y:y+entry[0]-rect[3],rect});
    }
    if (facility) {
      const shape = Engine.facilityShape(facility.typeId,0);
      // Placement order differs from draw order. Derive the baselines
      // from the strip positions on the original stadium maps.
      const offsets = [[0],[0,4],[0,8,8,0],null,[0,8,12,8,0],[0,4],[0,8,8],
        [0,8,12,8],[0,8,12,8,0],null,[0,4,0]];
      if (facility.id === "road") {
        for (let i=-3;i<=3;i++) {
          add(143,i*8,Math.abs(i)*4);
          if (i) add(144,i*8,-Math.abs(i)*4);
        }
      } else {
        const tiles = shape.grid.filter(c=>c!==255).sort((a,b)=>a-b);
        tiles.forEach((code,i) => add(code,i*(tiles.length===2?8:16),
          offsets[facility.typeId][i]-GROUND_TILE_TABLE[code][0]));
      }
    } else {
      ground.map.forEach((code,i) => {
        const sprite = GROUND_TILE_TABLE[code]?.[2];
        if (GROUND_DATA.descStand[sprite]?.[0] !== index) return;
        const row = Math.floor(i/Engine.GROUND_MAP_COLS);
        add(code,(i%Engine.GROUND_MAP_COLS)*16+(row%2)*8,row*4);
      });
    }
    if (!pieces.length) return "";
    const left = Math.min(...pieces.map(p=>p.x)), top = Math.min(...pieces.map(p=>p.y));
    const w = Math.max(...pieces.map(p=>p.x+p.rect[2]))-left;
    const h = Math.max(...pieces.map(p=>p.y+p.rect[3]))-top;
    const scale = facility ? Math.min(1,90/w,78/h) : Math.min(134/w,103/h);
    return `<span class="gi-picture" style="width:${w}px;height:${h}px;transform:scale(${scale})">${pieces.map(({x,y,rect:r})=>
      `<i style="left:${x-left}px;top:${y-top}px;width:${r[2]}px;height:${r[3]}px;background:url(${GROUND_DATA.atlas}) -${r[0]}px -${r[1]}px"></i>`).join("")}</span>`;
  }

  function askGroundDemolition(id) {
    const building = state.game.ground.buildings.find(b=>b.id===id);
    if (!building) return;
    const def = Engine.GROUND_FACILITIES.find(f=>f.id===building.facilityId);
    state.groundConfirm = {kind:"remove", id, label:"Demolish "+def.name, warning:"No refund will be paid."};
    state.modal = "groundConfirm";
    renderOverlay();
  }

  function groundImprovements(ground,fin,capacity) {
    const index = state.groundSelectedStand ?? 0;
    const info = Engine.standOptions(state.game,index);
    const plan = info[state.groundChange] || null;
    const flag = Engine.STAND_FLAG;
    const cap = plan?.cap ?? info.cap, flags = plan?.flags ?? info.flags;
    const arrow = (key,dir,enabled=true) => `<button class="dos-arrow" data-action="groundChoice" data-key="${key}" data-dir="${dir}" aria-label="${dir<0?"Previous":"Next"} ${key}" ${enabled?"":"disabled"}>${dir<0?"◀":"▶"}</button>`;
    const choice = (key,label,back,next) => `<div>${arrow(key,-1,back)}<span>${label}</span>${arrow(key,1,next)}</div>`;
    const line = (k,v) => `<div><span>${k}</span><span>${v}</span></div>`;
    return `<div class="gi-layer"><div class="dos-works">
      <header class="gp-head dos-heading">Ground Improvements</header>
      <div class="gi-info">
        ${line("Stadium Capacity",capacity.toLocaleString("en-GB"))}
        ${choice("capacity",(flags & flag.TERRACE?"Terrace":"Seating")+" Capacity "+cap.toLocaleString("en-GB"),!!plan||!!info.demolish,!!plan||!!info.upgrade)}
        ${choice("cover",flags & flag.COVERED?"Covers":"No Covers",!!info.cover,!!info.cover)}
        ${choice("boxes",flags & flag.BOXES?"Standard boxes":"No boxes",false,false)}
        ${line("Improvement Cost",money(plan?.cost||0))}
        ${line("Cash Available",money(fin.balance))}
        ${line("Construction Time",(plan?.weeks??info.weeks??0)+" weeks")}
      </div>
      <div class="gi-stand">${choice("stand",info.def.name,true,true)}
        <div class="gi-preview">${groundMiniature(ground,index)}</div>
        <button data-action="groundStand" data-stand="${index}" data-kind="${state.groundChange}" ${plan?"":"disabled"}>${state.groundChange==="demolish"?"Demolish":"Improve"}</button>
      </div>
      <div class="gi-grid">${Engine.GROUND_FACILITIES.map(f=>`<div>
        <div>${groundMiniature(ground,index,f)}</div><span>${money(f.perTile)}</span>
        <button data-action="groundFacility" data-facility="${f.id}" title="${money(f.cost)} total · ${Engine.facilityWeeks(f)} week(s)" ${ground.facilities[f.id]>=f.limit?"disabled":""}>${f.name}</button></div>`).join("")}</div>
      <footer><button data-action="groundRemove">Demolish Building</button><button data-action="groundStats">Stats</button><button data-action="groundClosePanel">Exit</button></footer>
    </div></div>`;
  }

  function buildingStats() {
    const counts = state.game.ground.facilities;
    const list = Engine.GROUND_FACILITIES.filter(f=>f.id!=="road").sort((a,b)=>a.typeId-b.typeId);
    return `<div class="modal-backdrop gi-backdrop"><div class="dos-works gi-stats">
      <header class="dos-heading">Building Stats</header>
      <div class="gi-counts"><div></div><div>Number</div><div>Cost</div>
        ${list.map(f=>`<div>${f.name}</div><div>${counts[f.id]||0}</div><div>${money(f.perTile)}</div>`).join("")}</div>
      <footer><button data-action="closeGroundStats">Exit</button></footer>
    </div></div>`;
  }


  function groundOverlay() {
    const t = currentTeam();
    Engine.ensureGround(state.game);
    const fin = Engine.normalizeFinance(state.game);
    const ground = Engine.ensureGround(state.game);
    const capacity = Engine.groundCapacity(ground);
    const projectCapacity = ground.stands.reduce((sum, st) => sum + ((st.flags & Engine.STAND_FLAG.BUILDING) ? (Number(st.cap) || 0) : 0), 0);
    if (state.groundSelectedStand != null && !Engine.GROUND_STANDS[state.groundSelectedStand]) state.groundSelectedStand = null;
    if (state.groundSelectedBuilding && !(ground.buildings || []).some((b) => b.id === state.groundSelectedBuilding)) {
      state.groundSelectedBuilding = null;
    }
    const improvements = state.groundPanel === "build" && !state.groundBuildId;
    if (state.groundBuildId) return `<div class="ground-screen placing">
      <canvas id="groundCanvas" class="ground-canvas" width="1920" height="1440" aria-label="Place building"></canvas>
      <div id="groundTip" class="ground-tip" hidden></div>
      <button class="place-cancel" data-action="groundCancelBuild">Cancel</button>
      </div>`;
    const panel = improvements ? groundImprovements(ground,fin,capacity) : state.groundPanel ? `
      <div class="ground-side is-open">
        ${groundPanelHtml(ground, fin, capacity, projectCapacity)}
      </div>` : "";
    return `
      <div class="ground-screen">
        <canvas id="groundCanvas" class="ground-canvas" width="1920" height="1440" aria-label="Isometric stadium ground view"></canvas>
        ${panel && !improvements ? groundHudHtml(t, fin, ground, capacity, projectCapacity) : ""}
        <div id="groundTip" class="ground-tip" style="display:none"></div>
        ${panel}
      </div>`;
  }

  function advertisingOverlay() {
    const g=state.game, current=Engine.boardDeals(g);
    const offers=DATA.adverts.filter(a=>!g.sponsors.includes(a.id)).map(a=>({
      id:a.id,name:a.name,count:a.groupB[0],amount:a.values[0],weeks:a.groupA[0],weekly:a.groupB[0]*a.values[0]}));
    const occupied=current.reduce((n,a)=>n+a.count,0);
    const income=current.reduce((n,a)=>n+a.weekly,0);
    const table=(list,key,title,active)=>{
      const start=state[key]=Math.min(state[key]||0,Math.max(0,list.length-10));
      return `<section><header class="dos-heading">${title}</header>
        <div class="board-row"><span>Name</span><span>Number</span><span>Amount</span><span>Period</span><span>Per Week</span></div>
        ${list.slice(start,start+10).map(d=>`<button class="board-row" ${active?"disabled":'data-action="signSponsor"'} data-id="${d.id}">
          <span>${esc(d.name)}</span><span>${d.count}</span><span>${d.amount}</span><span>${d.weeks}</span><span>${d.weekly.toLocaleString("en-GB")}</span></button>`).join("")}</section>`;
    };
    const arrows=key=>`<div>${[-1,1].map(n=>`<button data-action="advertScroll" data-list="${key}" data-dir="${n}">${n<0?"▲":"▼"}</button>`).join("")}</div>`;
    return `<div class="board-room">
      <header class="dos-heading">Advertising</header>
      <aside>24 Spaces<br>${occupied} Occupied<br>${24-occupied} Empty<br>${money(income)} Income</aside>
      <div class="board-pitch"><i></i><i></i><i></i>
      ${Array.from({length:Math.min(24,occupied)},(_,i)=>`<b style="left:${i%8*12.5}%;top:${i<8?-11:126}px;${i>=16?"transform:rotate(90deg);left:"+(i<20?-26:247)+"px;top:"+((i%4)*30+12)+"px":""}"></b>`).join("")}</div>
      <main>${table(current,"currentBoardScroll","Current Advertisers",true)}${table(offers,"advertScroll","Offers From...",false)}</main>
      <footer>${arrows("current")}<button data-action="toggleAdvertAssistant">Assistant Is ${g.advertAssistant?"On":"Off"}</button>${arrows("offers")}
      <button class="advert-exit-btn" data-action="chairscr">Exit</button></footer></div>`;
  }

  function reserves(game,ranks) {
    const order=new Map((game.reserveOrder||[]).map((id,i)=>[id,i]));
    return Engine.getSquad(game.teamId,30,game).filter(p=>!ranks.has(p.id))
      .sort((a,b)=>(order.get(a.id)??100)-(order.get(b.id)??100));
  }

  const trainingDrills=["Corners","Free Kicks","5-A-Side","Fitness/Physical","Penalties","Ball Skills","Offside","Solo Runs","Passing","Long Ball","Defending","Attacking","Moves","Set Pieces","Free Time","Individual"];
  function defaultWeek(assistant=false) {
    const plan={}, mornings=[[0,8,15],[0,9,15],[0,4,15],[6,9,15],[8,9,15],[2,11,15],[14,14,14]];
    mornings.forEach((row,d)=>{
      for(let j=0;j<(d===6?3:6);j++)
        plan[d+"-"+j]=trainingDrills[j>=3 || d===6 ? 14 : assistant ? row[j] : (d+j)%12];
    });
    return plan;
  }

  function teamTable(training) {
    const game = state.game, team = currentTeam();
    const lineup = Engine.getLineup(game,team.id);
    const ranks = new Map(lineup.map((p,i)=>[p.id,i]));
    const squad = [...lineup,...reserves(game,ranks)];
    const numbers = new Map(squad.map((p,i)=>[p.id,i < 14 ? i+1 : "R"]));
    const slots = Engine.formationPositions(game.tactics.formation);
    const role = p => slots[ranks.get(p.id)]?.role || "SUB";
    if (!training) {
      switch (state.teamSortMode) {
        case "name": squad.sort((a,b)=>a.surname.localeCompare(b.surname) || a.first.localeCompare(b.first));break;
        case "rating": squad.sort((a,b)=>avg(b.attrs)-avg(a.attrs));break;
        case "position": squad.sort((a,b)=>role(a).localeCompare(role(b)) || avg(b.attrs)-avg(a.attrs));break;
      }
    }
    const selected = squad.find(p=>p.id === (training ? state.trainingSelected : state.teamSelSelected)) || squad[0];
    if (!training && selected) state.teamSelSelected = selected.id;
    const coach = selected && Engine.trainingCoach(game,selected);
    const cols = ["KP","TA","PS","SH","PC","TH","ST","IN","BC","FT","PP"];
    const cells = values => values.map(v=>`<span>${esc(String(v))}</span>`).join("");
    const chart = training ? null : state.teamChart;
    const controls = training ? [["openTeamTraining","Team"],["teamTrainingAssistant","Asst"],["benchscr","Exit"]] :
      [["teamSelSwap","Swap Position"],["teamSelView","View"],["assistantAdvice","Asst Manager"],
       ["physio","Injuries"],["classicTeamTalk","Team Talk"],["ttStartMatch","Start Match"],["benchscr","Exit"]];
    return `<div class="dos-team-table ${training ? "individual" : "selection"}">
      <div class="table-title dos-heading">${training ? "Individual Training" : "Team Selection"}</div>
      <div class="table-labels">
        ${training ? cells(["Player",...cols.slice(0,7),"BC","FT","Focus","Current Staff"]) :
          cells(["No.","Player"])+cols.map((name,i)=>`<button data-action="teamChart" data-index="${i}" aria-pressed="${chart===i}">${name}</button>`).join("")+cells(["AGE"])}
      </div>
      <div class="team-lines">
        ${squad.map(p=>{
          const st = game.playerState?.[p.id] || {};
          const name = p.surname+", "+(training ? p.first?.[0] || "" : p.first);
          const attrs = cols.map((_,i)=>i===5 ? st.condition??100 : (p.attrs[i]||0)+(st.attrBoosts?.[i]||0));
          const focus = game.training?.[p.id] || "General";
          const values = training ? [name,...attrs.slice(0,7),attrs[8],attrs[9]] : [numbers.get(p.id),name,...attrs,ageOf(p)];
          const status = st.injuries || st.injuredWeeks ? "Injured" : st.suspendedWeeks ? "Suspended" : role(p);
          return `<div class="team-line" data-role="${role(p)}" aria-selected="${p===selected}">
            <button data-action="${training?"trainingSelect":"teamSelSelect"}" data-player="${p.id}" aria-label="${esc(name+" "+status)}">${chart==null?cells(values):cells(values.slice(0,2))+`<span class="team-bar"><i style="width:${Math.min(100,Math.max(0,attrs[chart]))}%"></i></span>`}</button>
            ${training ? `<button data-action="cycleTraining" data-player="${p.id}">${esc(focus)}</button>` : ""}
          </div>`;
        }).join("")}
      </div>
      ${training ? `<div class="team-notes">
        ${coach ? `<button data-action="staffProfile" data-id="${coach.id}">${esc(coach.name)}</button>` : ""}
        ${coach && game.staff.coaches.length>1 ? '<button data-action="nextCoach">Next Coach</button>' : ""}
        <div>${selected && game.lastTraining?.gains?.some(g=>g.id===selected.id) ? "Improved +1" : "Notes"}</div>
        ${selected ? `<button data-action="trainingPlayerDetail" data-player="${selected.id}">${esc(selected.first+" "+selected.surname)}</button>` : ""}
      </div>` : `<button class="team-print" data-action="teamSelPrint">Print</button><button class="team-sort" data-action="teamSelSort">Sort</button>`}
      <div class="team-actions">${controls.map(([action,label])=>`<button data-action="${action}">${label}</button>`).join("")}</div>
    </div>`;
  }

  const scoutPositions = ["Goalkeeper","Defender","Midfielder","Forward"];
  const scoutSkills = ["KP","TA","PS","SH","PC","TH","ST","IN","BC","FT"];
  const scoutDivisions = ["Prem","Div1","Div2","Div3","Conf"];
  const scoutValues = [0,50000,100000,250000,500000,1000000,2000000,5000000,10000000,null];
  function clubScouts() {
    return Engine.getStaff(state.game).scouts.map(Engine.staffById).filter(Boolean);
  }
  function scoutRound() {
    return [state.game.season,state.game.currentRound].join("-");
  }
  function findScoutReport(scout, d) {
    const team = currentTeam();
    const pos = ["GK","DF","MF","AT"][d.position];
    const pool = DATA.players.concat(state.game.newPlayers||[]).filter(p => {
      const st=state.game.playerState[p.id];
      if (p.club === team.id || p.club < 0 || p.club > 113 || st?.leftClub || st?.loan || playerFilterPos(p) !== pos) return false;
      if (!d.divisions[careerDivision(p.club)]) return false;
      const age = ageOf(p), value = playerValue(p);
      const weeks = state.game.playerState?.[p.id]?.contractWeeks;
      return age >= d.min && age <= d.max && value >= scoutValues[d.low] &&
        value <= (scoutValues[d.high] ?? Infinity) && (!d.contract || weeks <= d.contract * 52);
    });
    // Less experienced scouts estimate priorities less accurately.
    // A fixed error per player keeps repeat clicks consistent.
    const score = p => d.skills.reduce((sum,k,i) => sum + (3-i)*((p.attrs[k]||0)+(state.game.playerState[p.id]?.attrBoosts?.[k]||0)),0)
      + ((Math.imul(p.id+1,7919)+scout.id*37)%101-50)*(100-scout.ability)/100;
    pool.sort((a,b) => score(b)-score(a) || avg(b.attrs)-avg(a.attrs) || a.id-b.id);
    const p = pool[0];
    if (!p) return null;
    const club = Engine.teamById(p.club);
    return {playerId:p.id, name:p.first+" "+p.surname, listing:p.surname+", "+p.first, clubName:club.name,
      division:scoutDivisions[careerDivision(club.id)], age:ageOf(p), pos, rating:avg(p.attrs), scout:"Scout "+scout.name,
      criteria:d, note:"Priority skills: "+d.skills.map(k=>scoutSkills[k]).join(", ")};
  }

  function scoutCriteria(d) {
    const field = (key,label) => `<button data-action="scoutField" data-key="${key}">${label}</button>`;
    return `<div class="sc-fields">
      <div>Position ${field("position",scoutPositions[d.position])}<i></i> Skills
        ${d.skills.map((k,i)=>["1st","2nd","3rd"][i]+field("skill"+i,scoutSkills[k])).join("")}</div>
      <div>Age ${field("min",d.min)} - ${field("max",d.max)}<i></i> Value
        ${field("low",money(scoutValues[d.low]))} - ${field("high",scoutValues[d.high]===null?"Unlimited":money(scoutValues[d.high]))}</div>
      <div>Division ${scoutDivisions.map((div,i)=>`<button class="division ${d.divisions[i]?"on":""}" data-action="scoutField" data-key="div${i}">${div}</button>`).join("")}
        <button class="division" disabled>Fgn</button><i></i><button data-action="scoutRun">Search</button></div>
      <div>Contract ${field("contract",["Any","Up to 1 year","Up to 2 years","Up to 3 years"][d.contract])}
        <i></i><button data-action="scoutCancel">Cancel</button></div></div>`;
  }

  function scoutsOverlay() {
    const staff = clubScouts(), idx = state.scoutSelected, draft = state.scoutDraft;
    const reports = state.scoutReports = staff.map(s => state.game.scouting?.[s.id] || null);
    const selected = reports[idx];
    const rows = [0,1,2].map(i => {
      const scout = staff[i], rep = reports[i], editing = draft && i === idx;
      const active = idx === i;
      const ability = scout && (scout.ability>=80?"Excellent":scout.ability>=60?"Good":scout.ability>=40?"Average":"Poor");
      const label = !scout ? "No Scout" : `Scout ${esc(scout.name)}<br>(Age ${scout.age}, ${ability})<br><br>
        ${editing?"Search Criteria":!rep?"Idle":rep.watch?"Watching<br>"+esc(rep.name)+"<br>of "+esc(rep.clubName):"Recommends The Following"}`;
      let body = "";
      if (editing) body = scoutCriteria(draft);
      else if (rep?.watch) body = `<div class="sc-watch"><span>Opposition</span><span>Score</span><span>Perf</span><span>Goals</span><span>Assists</span><span>Cards</span><span>Injured</span></div>
        <div class="sc-matches">${(rep.observations||[]).slice().reverse().map(r=>`<button class="sc-watch" data-action="scoutReportDetail" data-index="${i}" title="${esc(r.date+" "+r.competition)}">
          ${[Engine.teamById(r.opponent)?.name,r.score,r.rating,r.goals,r.assists,r.red?"Red":r.yellow?"Yellow":"-",r.injured?"Yes":"No"].map(v=>`<span>${esc(v)}</span>`).join("")}</button>`).join("")}</div>
        <button class="sc-comment" data-action="scoutReportDetail" data-index="${i}">Comment: ${!rep.observations?.length?"Haven't seen him play yet.":esc(rep.note)}</button>
        ${rep.watch!==scoutRound()||rep.observations?.length?`<button class="sc-stop" data-action="scoutCancel">Cancel</button>`:""}`;
      else if (rep) body = `<div class="sc-list">Player <span>Club</span><span>Division</span></div>
        <button class="sc-list" data-action="scoutReportDetail" data-index="${i}"><span>${esc(rep.listing)}</span><span>${esc(rep.clubName)}</span><span>${rep.division}</span></button>
        <button class="sc-start" data-action="scoutWatch">Watch</button><button class="sc-stop" data-action="scoutCancel">Cancel</button>`;
      return `<section class="${idx>=0&&!active?"dim":""}">
        <button class="sc-name" data-index="${i}" data-action="scoutSelect" ${!scout||draft?"disabled":""}><span>${label}</span></button>
        <div class="sc-body" ${active?"":"inert"}>${body}</div></section>`;
    }).join("");
    return `<div class="dos-scouts"><header><span class="dos-heading">Scouts</span><span class="dos-heading">Reports</span></header>
      ${rows}<footer>
      <button data-action="scoutSearch" ${staff[idx]&&!draft&&(!selected||selected.observations?.length)?"":"disabled"}>New Search</button>
      <button data-action="scoutView" ${selected&&!draft&&(!selected.watch||selected.observations?.length)?"":"disabled"}>View Player</button>
      <button data-action="scoutApproach" ${selected?.observations?.length?"":"disabled"}>Approach Player</button>
      <button data-action="scoutExit">Exit</button></footer></div>`;
  }


  function retroWindow(title, body, footer, cls) {
    return `
      <div class="modal-backdrop retro-backdrop">
        <div class="retro-window ${cls || ""}">
          <div class="retro-titlebar"><span>${esc(title)}</span></div>
          <div class="retro-body">${body}</div>
          <div class="retro-footer">${footer || `<button class="retro-btn" data-action="closeModal">Exit</button>`}</div>
        </div>
      </div>`;
  }

  function officeNotices() {
    const notices = [];
    const t = currentTeam();
    const states = state.game.playerState || {};
    for (const n of (state.game.news || []).slice(0, 8)) {
      notices.push({ title: n.headline || "Club Notice", text: n.body || "" });
    }
    const squad = Engine.getSquad(t.id, 30, state.game);
    for (const p of squad) {
      const st = states[p.id] || {};
      const pname = `${p.first || ""} ${p.surname || ""}`.trim();
      if (Number(st.injuries) > 0 || Number(st.injuredWeeks) > 0) {
        notices.push({ title: "Injury Notice", text: `${pname} is receiving treatment in the physio room.` });
      }
      if (st.listed) {
        notices.push({ title: "Transfer List", text: `${pname} has been placed on the transfer list.` });
      }
    }
    return notices;
  }

  function transferFax(bid) {
    const game=state.game;
    const player=Engine.getSquad(game.teamId,0,game).find(p=>p.id===bid.playerId);
    if (!player) return "";
    const others=game.transferOffers.filter(o=>o.playerId===bid.playerId && o.id!==bid.id);
    const rounds=bid.expires-game.currentRound;
    const status=bid.final ? "Final offer" : bid.attempts ? "Revised offer" : "Transfer offer";
    const button=(label,choice)=>`<button data-action="saleReply" data-bid="${bid.id}" data-choice="${choice}">${label}</button>`;
    return `<div class="sale-fax">
      <div class="sale-player">${esc(player.first)} ${esc(player.surname)}</div>
      <div>Valuation ${money(playerValue(player))} · Wages ${money(playerWage(player))}/wk</div>
      <div class="sale-amount">${status} · ${money(bid.fee)}</div>
      <div>Expires in ${rounds} league round${rounds===1?"":"s"}</div>
      <div class="sale-rival">${others.map(o=>`Also bidding: ${esc(Engine.teamById(o.buyerId).name)} · ${money(o.fee)}`).join("")}</div>
      <div class="sale-actions">
        ${button("View Player","view")}${button("Accept Offer","accept")}
        ${button("Reject Offer","reject")}${button("Reject Transfer","end")}
      </div>
      <div class="sale-hint">${bid.final ? "Final bid. Rejection ends negotiations." :
        "Reject Offer may bring a higher bid."}<br>${game.playerState[player.id]?.contractWeeks===0 ?
          "Out of contract. Reject Transfer may force a tribunal sale." : "Reject Transfer ends talks with this club."}</div>
    </div>`;
  }

  function officeFaxes() {
    const baseDate = (state.game.fixtures && state.game.fixtures[0] && state.game.fixtures[0].date) || state.game.date || "";
    const faxes = [{
      from: "The Local Council",
      date: baseDate,
      headline: "Business Rates",
      body: "Your Business Rates for the year have been set at £1,708,200. Payments of £32,850 per week will be debited from your bank account.",
      player: null
    }];
    const news = (state.game.news || []).filter(n=>n.faxPlayer || n.fax).slice(0, 7);
    const messages=faxes.concat(news.map((n, i) => ({
      from: i === 0 ? "The Board / Club Secretary" : "League Office",
      date: n.date,
      headline: n.headline,
      body: n.body,
      player: n.faxPlayer || null
    })));
    const bids=(state.game.transferOffers || []).map(bid=>({
      bid,from:Engine.teamById(bid.buyerId).name,date:bid.date,key:bid.id
    }));
    return bids.concat(messages.map(f=>({...f,key:[f.date,f.headline,f.player].join("|")}))
      .filter(f=>!state.game.readFaxes?.includes(f.key)));
  }

  function officeStaticMarkup() {
    const staticData = window.USM2Anm && window.USM2Anm.officeStatic;
    if (!staticData) return "";
    const draws = [];
    const add = (key) => {
      const s = staticData[key];
      if (!s) return;
      draws.push(`<img class="office-static-img" src="${esc(s.src)}" alt="" draggable="false"
        style="left:${s.x * 3}px;top:${s.y * 3}px;width:${s.w * 3}px;height:${s.h * 3}px">`);
    };
    if ((state.game.news || []).length > 0) add("newspaper");
    if (officeFaxes().length > 0) add("faxPaper");
    const count = Math.min(9, officeNotices().length);
    for (let i = 1; i <= count; i++) add("note" + i);
    return `<div class="office-static" aria-hidden="true">${draws.join("")}</div>`;
  }

  function playerEvaluation(p) {
    try {
      return Engine.evaluatePlayer(p, state && state.game ? state.game : null);
    } catch (err) {
      return null;
    }
  }

  function ageOf(p) {
    try {
      return p && Engine.playerAge ? Engine.playerAge(p, state && state.game ? state.game : null) : (p ? p.age : 0);
    } catch (err) {
      return p ? p.age : 0;
    }
  }

  // Original full-release FUN_0002d400 (older FUN_0002cbe4) evaluation.
  function weeklyWageBill(team) {
    if (team.id===state.game.teamId) return Engine.wageBillFor(state.game);
    const squad = Engine.getSquad(team.id, 30, state.game);
    return squad.reduce((sum, p) => {
      const ev = playerEvaluation(p);
      return sum + Math.round(ev ? ev.wageDemand : (700 + avg(p.attrs) * 190));
    }, 0);
  }

  function playerValue(p) {
    const ev = playerEvaluation(p);
    return ev ? ev.valuation : Math.round(35_000 + avg(p.attrs) * 4_500 + p.age * 1_200);
  }

  function playerWage(p) {
    const st = state.game?.playerState?.[p.id];
    return st?.loan?.wage ?? st?.wage ?? wageDemand(p);
  }

  function wageDemand(p) {
    const ev = playerEvaluation(p);
    return ev ? ev.wageDemand : Math.round((700 + avg(p.attrs) * 190) / 10) * 10;
  }

  function cabinetPlayerData() {
    const t = currentTeam();
    const squad = Engine.getSquad(t.id, 30, state.game);
    const states = state.game.playerState || {};
    const selected = squad.find((p) => p.id === Number(state.cabinetPlayerId)) || squad[0];
    return { t, squad, states, selected };
  }

  function cabinetTabs(active) {
    const tabs = [["Players","filePlayer"],["Club","fileClub"],["Manager","fileManager"],["Misc","fileMisc"]];
    return `<div class="mfc-tabs">${tabs.map(([label,modal]) =>
      `<button class="mfc-tab ${modal === active ? "active" : ""}" data-action="openModal" data-modal="${modal}" aria-pressed="${modal === active}">${label}</button>`
    ).join("")}</div>`;
  }

  function cabinetPlayersView() {
    const { t, squad, states, selected } = cabinetPlayerData();
    const st = selected ? (states[selected.id] || {}) : {};
    const views = {
      Wages: ["Valuation","Wages","Contract","Status"],
      Stats: ["Age","Ability","Fitness","Form"],
      Apprs: ["Apps","Subs","Goals","Assists"],
      Morale: ["Morale","Form","Fitness","Status"]
    };
    const view = state.cabView || "Wages";
    const cells = values => values.map(v=>`<span>${esc(String(v))}</span>`).join("");
    const number = n => Math.round(n).toLocaleString("en-GB");
    let valuation = 0, wages = 0;
    const rows = squad.map(p => {
      const ps = states[p.id] || {};
      const status = ps.loan ? "Loan "+ps.loan.remaining : ps.injuries > 0 ? "Injured" : ps.listed ? "Listed" : "";
      const value = playerValue(p), wage = ps.loan?.wage ?? ps.wage ?? playerWage(p);
      valuation += value;
      wages += wage;
      const fitness = Math.round(ps.condition ?? 100), form = Math.round(ps.form ?? 50);
      const data = {
        Wages: [number(value),number(wage),ps.contractWeeks ?? "—",status],
        Stats: [ageOf(p),avg(p.attrs),fitness,form],
        Apprs: [ps.apps || 0,ps.subs || 0,ps.goals || 0,ps.assists || 0],
        Morale: [Math.round(ps.morale ?? 70),form,fitness,status]
      };
      return `<button class="file-line" data-action="cabSelectPlayer" data-player="${p.id}">${cells([p.surname+", "+p.first,...data[view]])}</button>`;
    }).join("");
    const details = state.modal === "cabDetails" && selected ? `
      <div class="cab-detail-grid">
        <div><span>Name</span><strong>${esc(selected.first)} ${esc(selected.surname)}</strong></div>
        <div><span>Age</span><strong>${ageOf(selected)}</strong></div>
        <div><span>Club</span><strong>${esc(t.name)}</strong></div>
        <div><span>Position</span><strong>${playerPositionLabel(selected)}</strong></div>
        <div><span>Nationality</span><strong>${esc(selected.nat || "—")}</strong></div>
        <div><span>Ability</span><strong>${avg(selected.attrs)}</strong></div>
        <div><span>Wages</span><strong>${money(st.wage ?? playerWage(selected))}/wk</strong></div>
        <div><span>Valuation</span><strong>${money(playerValue(selected))}</strong></div>
        <div><span>Apps (Subs)</span><strong>${st.apps || 0} (${st.subs || 0})</strong></div>
        <div><span>Gls / Assts</span><strong>${st.goals || 0} / ${st.assists || 0}</strong></div>
        <div><span>Yellow / Red</span><strong>${st.yellow || 0} / ${st.red || 0}</strong></div>
        <div><span>Morale</span><strong>${st.morale != null ? st.morale : 70}</strong></div>
        <div class="wide"><span>Status</span><strong>${st.injuries > 0 ? `Carrying injury for ${st.injuries} week(s)` : st.listed ? "On the transfer list." : "Available for selection."}</strong></div>
        <div class="wide"><span>Contract Info</span><strong>${esc(st.contract || selected.contract || `£${(st.wage ?? playerWage(selected)).toLocaleString("en-GB")} per week`)}${st.insured ? " · Insured" : ""}</strong></div>
      </div>` : `<p class="retro-empty">No players in the squad.</p>`;
    if (state.modal === "cabDetails") {
      return `<div class="modal-backdrop"><div class="players-file-classic">
        ${cabinetTabs("filePlayer")}
        <div class="mfc-head">${esc(t.name)}</div>
        <div class="pfc-side">${details}
          <div class="pfc-actions">
            ${[["contract","New Contract"],["list",st.listed ? "Unlist" : "List"],["insurance",st.insured ? "Uninsure" : "Insurance"],["approach","Approach Player"]].map(([key,label]) =>
              `<button class="pfc-action-btn" data-action="cabPlayerAction" data-do="${key}">${label}</button>`).join("")}
          </div>
        </div>
        <div class="mfc-footer">
          <button class="mfc-btn" data-action="playersFileStadium">Stadium</button>
          <button class="mfc-btn" data-action="playersFileProfile">Manager Profile</button>
          <button class="mfc-btn" data-action="staff">Club Staff</button>
          <button class="mfc-btn exit" data-action="openModal" data-modal="filePlayer">Exit</button>
        </div>
      </div></div>`;
    }
    return `<div class="modal-backdrop office-popup">
      <div class="dos-roster">
        ${cabinetTabs("filePlayer")}
        <div class="file-title">Player Information</div>
        <div class="file-line file-heading">${cells(["Player",...views[view]])}</div>
        <div class="file-body">${rows}</div>
        <div class="file-line file-total">${view === "Wages" ? cells(["Total",number(valuation),number(wages),"",""]) : ""}</div>
        <div class="file-options">
          ${Object.keys(views).map(key => `<button data-action="cabView" data-view="${key}" aria-pressed="${key === view}">${key}</button>`).join("")}
          <div><button data-action="closeModal">Exit</button></div>
        </div>
      </div>
    </div>`;
  }

  function cabinetSheet(tab,title,body,footer="",page="") {
    return `<div class="modal-backdrop office-popup">
      <div class="dos-roster cab-sheet ${tab}">
        ${cabinetTabs(tab)}
        <div class="file-title">${title}${page}</div>
        <div class="cab-content" ${tab==="fileMisc"?'data-action="closeModal"':""}>${body}</div>
        ${tab==="fileMisc" ? "" : `<footer>${footer}<button data-action="closeModal">Exit</button></footer>`}
      </div>
    </div>`;
  }

  function cabinetLine(label,value="") {
    return `<div class="cab-line"><span>${esc(label)}</span><span>${esc(String(value))}</span></div>`;
  }

  function cabinetSeasons(team) {
    const row = state.game.table[team.id];
    const game = state.game, d = careerDivision(team.id);
    const pos = Engine.tableRows(game,d).findIndex(r=>r.team.id===team.id)+1;
    const line = cells => `<div class="cab-season">${cells.map(v=>`<span>${esc(String(v))}</span>`).join("")}</div>`;
    const record = (year,division,r,cups)=>line([year,["Prem","Div1","Div2","Div3","Conf"][division]||"",r.position,r.w,r.d,r.l,r.gf,r.ga,r.pts,...["fa","lc"].map(key=>Engine.cupRecord(cups?.find(c=>c.key===key),team.id))]);
    const past = game.archive.slice().reverse().map(a=>{
      const div=a.standings.findIndex(rows=>rows.some(r=>r.id===team.id));
      return div<0?"":record(1995+a.season,div,a.standings[div].find(r=>r.id===team.id),a.cups);
    }).join("");
    return line(["Year","Lge","Pos","W","D","L","F","A","Pts","FAC","LGC"]) +
      '<div class="season-archive">'+(row?.p?record(1995+game.season,d,{...row,position:pos},game.cups):"")+past+'</div>';
  }

  function cabinetManagerView() {
    return cabinetSheet("fileManager","Manager Records",`
      <div class="cab-manager">${cabinetLine("Name",state.managerName)}
        ${cabinetLine("Club Name",currentTeam().name)}
        ${cabinetLine("Joined Club",Engine.formatDate(state.game.manager.joinedDate))}
        ${cabinetLine("Contract",state.game.manager.years+" yr · "+money(state.game.manager.salary)+" / yr")}</div>
      ${cabinetSeasons(currentTeam())}`, '<button data-action="managerAskResign">Resign</button>');
  }

  function cabinetMiscView() {
    const game = state.game, fin = Engine.normalizeFinance(game), staff = Engine.getStaff(game);
    const group = (title,ids) => `<div class="cab-role">${title}</div>` +
      ids.map(Engine.staffById).filter(Boolean).map(c=>cabinetLine(c.name,money(staffPay(c)))).join("");
    const confidence = Engine.boardConfidenceMetrics(game);
    const ratings = [["Chairman's Opinion",confidence.chairmanOpinion],["Player/Staff Morale",confidence.staffMorale],
      ["Financial Stability",confidence.financialStability],["Fan Morale",confidence.fanMorale],
      ["Job Security",confidence.jobSecurity]].map(([label,value])=>[label,Math.round(value)]);
    const tickets = ["Terrace","Covered Terrace","Seating","Covered seating","Boxes"].map((label,i)=>{
      const count = fin.seasonTickets?.[TICKET_AREAS[i].key];
      return cabinetLine(label,count==null?"-":count.toLocaleString("en-GB"));
    }).join("");
    return cabinetSheet("fileMisc","Miscellaneous Information",`
      <div class="cab-staff">
        ${cabinetLine("Manager","Yearly Wage")}${cabinetLine(state.managerName,game.managerSalary==null?"-":money(game.managerSalary))}
        ${cabinetLine("Staff","Wages")}
        <div class="cab-employees">${group("Physio",staff.physios)}${group("Scouts",staff.scouts)}
          ${group("Coaches",staff.coaches)}${cabinetLine("Shop Staff",fin.shopStaffWages==null?"-":money(fin.shopStaffWages))}</div>
        <div class="cab-sales">Season Ticket Sales</div>${tickets}
      </div>
      <div class="cab-ratings"><div class="dos-heading">Performance Ratings</div>
        ${ratings.map(([name,value])=>`<div>${name}<div class="cab-meter" style="--score:${value}%">${value}%</div></div>`).join("")}
      </div>`);
  }

  function cabinetClubView() {
    const game = state.game, team = careerTeam(state.cabinetTeamId ?? game.teamId) || currentTeam();
    const own = team.id === game.teamId;
    const division = DIVISION_NAMES[team.division] || "Europe";
    const picking=state.modal==="bungClub";
    const view = picking?"teams":state.cabinetView;
    const exit = picking?'<button data-action="closeModal">Exit</button>': '<button data-action="cabinetView" data-view="records">Exit</button>';
    const popup = (cls,title,body,buttons=exit) => `<div class="modal-backdrop office-popup">
      <div class="dos-roster cab-sheet cab-dialog ${cls}"><header class="dos-heading">${title}</header>
      ${body}<footer>${buttons}</footer></div></div>`;
    if (view === "teams") {
      const groups = Object.keys(DIVISION_NAMES).map(key=>({name:DIVISION_NAMES[key],clubs:DATA.teams.filter(t=>careerDivision(t.id)===Number(key))}));
      const others = DATA.teams.filter(t=>!DIVISION_NAMES[t.division]);
      for (let i=0;i<others.length;i+=24) groups.push({name:"Europe "+(1+i/24),clubs:others.slice(i,i+24)});
      const group = groups[(state.cabGroup%groups.length+groups.length)%groups.length];
      return popup("cab-picker","Select Club",`<div class="cab-division">${group.name}</div>
        ${group.clubs.map(t=>`<button data-action="cabChoose" data-team="${t.id}">${esc(t.name)}</button>`).join("")}`,
        `<button class="dos-arrow" data-action="cabGroup" data-dir="-1" aria-label="Previous division">◀</button>
        <button class="dos-arrow" data-action="cabGroup" data-dir="1" aria-label="Next division">▶</button>${exit}`);
    }
    const transfers = own ? (game.transferHistory||[]) :
      (game.marketHistory||[]).concat(game.transferHistory||[]).filter(tr=>tr.fromId===team.id || tr.toId===team.id);
    if (view === "history") {
      const rows = transfers.map(tr=>{
        const player = findPlayerAny(tr.playerId);
        const description = String(tr.text || tr.description || "");
        const sold = tr.fromId!=null ? tr.fromId===team.id : description.includes("sold to");
        const label = player ? player.surname+", "+player.first : description;
        const detail = tr.fromId!=null ? (Engine.teamById(sold?tr.toId:tr.fromId)?.name||"Free")+" "+money(tr.fee) :
          description.replace(/^.*?(sold to|signed from) /,"");
        return `<div><span>${esc(label)}</span><span>${player?ageOf(player):""}</span><span>${sold?"":esc(detail)}</span><span>${sold?esc(detail):""}</span></div>`;
      }).join("");
      return popup("cab-transfers","Transfer History",`<div class="cab-tr-list"><div><span>Player</span><span>Age</span><span>Bought</span><span>Sold</span></div>${rows}</div>`);
    }
    const table = Engine.tableRows(game,team.division), pos = table.findIndex(r=>r.team.id===team.id)+1;
    const row = table[pos-1] || {};
    const league = DATA.teams.filter(t=>careerDivision(t.id)===team.division);
    const matches = [];
    const ranks = [];
    if (pos) {
      const snapshot = {leagueIds:game.divisions[team.division] || game.leagueIds,table:{}};
      const schedule = Engine.divisionSchedule(game,team.division) || game;
      for (const week of schedule.fixtures.slice(0,schedule.currentRound)) {
        for (const r of week.results||[]) {
          for (const home of [true,false]) {
            const id = home?r.homeId:r.awayId, gf = home?r.homeGoals:r.awayGoals, ga = home?r.awayGoals:r.homeGoals;
            const rec = snapshot.table[id] ||= {gf:0,ga:0,pts:0};
            rec.gf+=gf; rec.ga+=ga; rec.pts+=gf>ga?3:gf===ga?1:0;
            if (id===team.id) matches.push({diff:gf-ga,text:gf+"-"+ga+" v "+(Engine.teamById(home?r.awayId:r.homeId)?.name||"")});
          }
        }
        ranks.push(Engine.tableRows(snapshot).findIndex(r=>r.team.id===team.id)+1);
      }
    }
    const clubButtons = `<button data-action="cabinetView" data-view="graph">Graph</button>
       <button data-action="cabinetView" data-view="history">Transfer History</button>
       <button data-action="cabinetSelectTeam">Select Team</button>`;
    if (view==="graph") {
      const n = Math.max(2,league.length), rounds = 2*(n-1);
      return popup("cab-progress","The Progress of "+esc(team.name)+" in the League",
        `<button data-action="cabinetView" data-view="records" aria-label="Back to Club Records">
        <svg width="540" height="320" viewBox="0 0 540 320">
        ${Array.from({length:rounds},(_,i)=>`<path d="M${54+i*444/(rounds-1)} 36v266"/>${i===0||(i+1)%5===0?`<text x="${54+i*444/(rounds-1)}" y="316">${i+1}</text>`:""}`).join("")}
        ${Array.from({length:n},(_,i)=>`<path d="M54 ${36+i*266/(n-1)}h444"/>${i===0||(i+1)%5===0?`<text x="40" y="${40+i*266/(n-1)}">${i+1}</text>`:""}`).join("")}
        <polyline stroke="gold" fill="none" points="${ranks.map((v,i)=>[54+i*444/(rounds-1),36+(v-1)*266/(n-1)].join(",")).join(" ")}"/>
        </svg></button>`,clubButtons+exit);
    }
    const page2 = view==="more";
    const cap = Engine.groundCapacity(own?Engine.ensureGround(game):Engine.createGround(team));
    const details = `<div class="cab-team"><div>${cabinetLine("Club Name",team.name)}${cabinetLine("Ground Name",team.stadium)}${cabinetLine("Nickname",team.nickname||"")}</div>
      <div>${cabinetLine("Capacity",cap.toLocaleString("en-GB"))}${cabinetLine("League",division)}${cabinetLine("Position",pos||"")}</div></div>`;
    const best = ranks.length ? Math.min(...ranks) : "----";
    const highest = [...game.archive.map(a=>[a.season,a.standings]),[game.season,game.divisions.map((_,d)=>d===team.division && ranks.length?[{id:team.id,position:best}]:[])]]
      .flatMap(([season,standings])=>standings.map((rows,d)=>({season,d,pos:rows.find(r=>r.id===team.id)?.position})))
      .filter(r=>r.pos).sort((a,b)=>a.d-b.d||a.pos-b.pos)[0];
    const scorers = own ? Engine.getSquad(team.id,30,game).map(p=>({name:p.surname,goals:game.playerState?.[p.id]?.goals||0})).filter(p=>p.goals).sort((a,b)=>b.goals-a.goals) : [];
    const scorer = scorers[0];
    const records = `<div class="cab-results">${["Played","Won","Drawn","Lost"].map((k,i)=>cabinetLine(k,row[["p","w","d","l"][i]]??0)).join("")}</div>
      <div class="cab-leaders">${cabinetLine("Top Scorer",scorer?.name||"")}${cabinetLine("Goals",scorer?.goals||"")}
        ${cabinetLine("Top Player")}${cabinetLine("Record In")}${cabinetLine("Record Out")}</div>
      <div class="cab-high">Highest League Position
        <div>${cabinetLine("This Season",best)}${cabinetLine("Ever",highest ? DIVISION_NAMES[highest.d]+"  "+highest.pos+"  "+(1995+highest.season) : division+"  ----")}</div>
        ${cabinetLine("F.A. Cup",Engine.cupRecord(game.cups?.[0],team.id))}${cabinetLine("League Cup",Engine.cupRecord(game.cups?.[1],team.id))}</div>${cabinetSeasons(team)}`;
    matches.sort((a,b)=>b.diff-a.diff);
    const more = ["This Season","Ever"].map(title=>`<div class="cab-more">${title}
      ${cabinetLine("Highest Attendance")}${cabinetLine("Lowest Attendance")}
      ${cabinetLine("Biggest Win",matches[0]?.diff>0?matches[0].text:"")}
      ${cabinetLine("Biggest Defeat",matches.at(-1)?.diff<0?matches.at(-1).text:"")}</div>`).join("")+'<div class="cab-europe">European History</div>';
    return cabinetSheet("fileClub","Club Records",details+(page2?more:records),
      clubButtons,
      `<button data-action="cabinetView" data-view="${page2?"records":"more"}">${page2?2:1}/2</button>`);
  }


  function drawOfficePhoto() {
    const photo = overlay.querySelector(".office-photo");
    if (!photo || !bg.complete || !bg.naturalWidth) return;
    const ctx = photo.getContext("2d");
    ctx.drawImage(bg,465,72,90,76,0,0,90,76);
    const kit = matchHexToRgb(matchBarKit(currentTeam().id)[0]);
    const tinted = recolorMatchSheet(photo, [{fromRgb:[[252,0,252]],toRgb:kit}]);
    ctx.drawImage(tinted,0,0);
  }
  bg.addEventListener("load", drawOfficePhoto);

  function officeOverlay() {
    return `
      <div class="office-room manager-office">
        <canvas class="office-photo" width="90" height="76" aria-hidden="true"></canvas>
        ${roomAnimsMarkup("office")}
        ${officeStaticMarkup()}

        <button type="button" class="office-spot ob-notice" data-hover="notice" data-action="openModal" data-modal="noticeBoard"
          style="left:36px;top:159px;width:480px;height:348px" aria-label="Notice board">
          <span class="office-label">Notice Board</span>
        </button>

        <button type="button" class="office-spot ob-fax" data-hover="fax" data-action="openModal" data-modal="fax"
          style="left:0px;top:843px;width:471px;height:225px" aria-label="Fax machine">
          <span class="office-label">Fax Machine</span>
        </button>

        <button type="button" class="office-spot ob-drawer" data-hover="drawer0" data-action="openModal" data-modal="filePlayer"
          style="left:1227px;top:462px;width:126px;height:108px" aria-label="Player file drawer">
          <span class="office-label">Player File</span>
        </button>
        <button type="button" class="office-spot ob-drawer" data-hover="drawer1" data-action="openModal" data-modal="fileClub"
          style="left:1227px;top:573px;width:126px;height:105px" aria-label="Club file drawer">
          <span class="office-label">Club File</span>
        </button>
        <button type="button" class="office-spot ob-drawer" data-hover="drawer2" data-action="openModal" data-modal="fileManager"
          style="left:1227px;top:681px;width:126px;height:102px" aria-label="Manager file drawer">
          <span class="office-label">Manager File</span>
        </button>
        <button type="button" class="office-spot ob-drawer" data-hover="drawer3" data-action="openModal" data-modal="fileMisc"
          style="left:1227px;top:786px;width:126px;height:96px" aria-label="Misc file drawer">
          <span class="office-label">Misc File</span>
        </button>

        <button type="button" class="office-spot ob-tv" data-hover="tv" data-action="tv"
          style="left:1506px;top:504px;width:345px;height:219px" aria-label="Television and teletext">
          <span class="office-label">Teletext</span>
        </button>

        <button type="button" class="office-spot ob-phone" data-hover="phone" data-action="openModal" data-modal="phoneMenu"
          style="left:273px;top:1044px;width:321px;height:102px" aria-label="Telephone">
          <span class="office-label">Telephone</span>
        </button>

        ${state.game.news?.length ? `<button type="button" class="office-spot ob-desk" data-hover="desk" data-action="news"
          style="left:138px;top:1158px;width:756px;height:276px" aria-label="Newspaper">
          <span class="office-label">Newspaper</span>
        </button>` : ""}
        <button type="button" class="office-spot ob-plant" data-hover="plant"
          style="left:1200px;top:357px;width:90px;height:90px" aria-label="Office plant">
          <span class="office-label">Office Plant</span>
        </button>
      </div>`;
  }

  function bankOverlay() {
    const fin = Engine.normalizeFinance(state.game);
    const t = currentTeam();
    const rates = Engine.interestRates(state.game);
    const weekLedger = Engine.getAccountsLedger(state.game, "week");
    const seasonLedger = Engine.getAccountsLedger(state.game, "season");
    const num = (n) => Math.round(Number(n) || 0).toLocaleString("en-GB");
    const signClass = (n) => (Number(n) < 0 ? "is-neg" : "is-pos");
    const status = state.bankStatus || `Good morning, Mr. ${state.managerName || "G"}, what can I do for you?`;
    const transferAmount = Math.max(0, Math.round(Number(state.bankTransferAmount) || 0));
    return `
      <div class="office-room room-bank ${state.officeHover ? "is-active" : ""}" data-hover="${esc(state.officeHover || "")}">
        ${roomAnimsMarkup("bank")}
        <button type="button" class="bank-desk" data-action="bankDiscuss" aria-label="Bank desk"></button>

        <div class="bank-status-line">${esc(status)}</div>
        <div class="bank-finance-board" data-action="bankSummary" title="Open account summary" aria-label="Original bank finance summary">
          <div class="bf-head bf-account-head">ACCOUNT BALANCES</div>
          <div class="bf-head bf-interest-head">INTEREST RATES</div>
          <div class="bf-head bf-profit-head">PROFIT/LOSS</div>

          <div class="bf-label bf-left bf-row-current">Current</div>
          <div class="bf-value bf-row-current bf-current-val ${signClass(fin.balance)}">${num(fin.balance)}</div>
          <div class="bf-label bf-left bf-row-deposit">Deposit</div>
          <div class="bf-value bf-row-deposit bf-deposit-val ${signClass(fin.deposit)}">${num(fin.deposit)}</div>
          <div class="bf-label bf-left bf-row-loan">Loan</div>
          <div class="bf-value bf-row-loan bf-loan-val is-neg">${num(fin.loan)}</div>
          <div class="bf-label bf-left bf-row-od">OD Limit</div>
          <div class="bf-value bf-row-od bf-od-val">${num(fin.overdraftLimit)}</div>

          <div class="bf-rate-head bf-rate-od">OD</div>
          <div class="bf-rate-head bf-rate-loan">Loan</div>
          <div class="bf-rate-head bf-rate-deposit">Deposit</div>
          <div class="bf-rate bf-rate-od">${rates.overdraft}%</div>
          <div class="bf-rate bf-rate-loan">${rates.loan}%</div>
          <div class="bf-rate bf-rate-deposit">${rates.deposit}%</div>

          <div class="bf-label bf-profit-label bf-row-current">This Week</div>
          <div class="bf-value bf-row-current bf-profit-val bf-profit-week ${signClass(weekLedger.profitLoss)}">${num(weekLedger.profitLoss)}</div>
          <div class="bf-label bf-profit-label bf-row-deposit">This Season</div>
          <div class="bf-value bf-row-deposit bf-profit-val bf-profit-season ${signClass(seasonLedger.profitLoss)}">${num(seasonLedger.profitLoss)}</div>
          <div class="bf-label bf-profit-label bf-row-od">Cash Available</div>
          <div class="bf-value bf-row-od bf-profit-val bf-cash-avail ${signClass(Engine.cashAvailable(state.game))}">${num(Engine.cashAvailable(state.game))}</div>
        </div>

        ${state.bankPrompt === "transfer" ? `
          <div class="bank-transfer-panel">
            <div class="bank-transfer-input">
              <button type="button" class="bank-transfer-arrow" data-action="bankTransferAmount" data-delta="-10000" aria-label="Decrease transfer">◀</button>
              <span class="bank-transfer-value">${mfont(money(transferAmount), "#fff7e4", "newfont8", { scale: 1.55, tracking: 0.55 })}</span>
              <button type="button" class="bank-transfer-arrow" data-action="bankTransferAmount" data-delta="10000" aria-label="Increase transfer">▶</button>
            </div>
            <button type="button" class="bank-transfer-action" data-action="bankDoTransfer" data-dir="toCurrent">${mfont("Transfer To Current", "#fff7e4", "newfont8", { scale: 1.45, tracking: 0.55 })}</button>
            <button type="button" class="bank-transfer-action" data-action="bankDoTransfer" data-dir="toDeposit">${mfont("Transfer To Deposit", "#fff7e4", "newfont8", { scale: 1.45, tracking: 0.55 })}</button>
          </div>` : ""}

        <button type="button" class="office-spot ob-banker" data-hover="banker" data-action="openModal" data-modal="bankManager"
          style="left:556px;top:148px;width:560px;height:720px" aria-label="Bank manager">
          <span class="fx-speech">Good morning, ${esc(state.managerName)}. How can I help?</span>
          <span class="office-label">Bank Manager — ${esc(t.name)}</span>
        </button>

        <button type="button" class="office-spot ob-bank-accounts" data-hover="red" data-action="bankBook" data-book="red"
          style="left:171px;top:792px;width:480px;height:78px" aria-label="Overdraft Details">
          <span class="office-label">Overdraft Details — Red Book</span>
        </button>

        <button type="button" class="office-spot ob-bank-deposit" data-hover="green" data-action="bankBook" data-book="green"
          style="left:480px;top:840px;width:327px;height:75px" aria-label="Loan Account">
          <span class="office-label">Loan Account — Green Book</span>
        </button>

        <button type="button" class="office-spot ob-bank-transfer" data-hover="brown" data-action="bankBook" data-book="brown"
          style="left:873px;top:840px;width:336px;height:75px" aria-label="Weekly Accounts">
          <span class="office-label">Accounts — Brown Book</span>
        </button>

        <button type="button" class="office-spot ob-bank-loan" data-hover="blue" data-action="bankBook" data-book="blue"
          style="left:1044px;top:792px;width:483px;height:84px" aria-label="Deposit Account">
          <span class="office-label">Deposit Account — Blue Book</span>
        </button>
      </div>`;
  }

  function accountsOverlay() {
    const game = state.game;
    const yearly = state.accountsPeriod === "season";
    const ledger = Engine.getAccountsLedger(game, yearly ? "season" : "week");
    const format = n => Math.round(n).toLocaleString("en-GB");
    const monday = new Date(game.lastMatch?.date || game.fixtures[game.currentRound-1]?.date || "1996-07-29");
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay()+6)%7);
    const year = 1995 + (Number(game.season) || 1);
    const title = currentTeam().name + " Accounts" + (yearly ? ` ${year}/${year+1}` : "");
    const row = (label,expense,income) =>
      `<span>${esc(label)}</span><span>${expense}</span><span>${income}</span>`;
    return `<div inert>${bankOverlay()}</div>
      <div class="accounts-classic">
        <section class="account-book dos-panel">
          <div class="book-title">
            <div class="dos-heading">${esc(title)}</div>
            ${yearly ? "" : `<div class="dos-heading">Week From ${longEnglishDate(monday)}</div>`}
          </div>
          <div class="book-line book-heading">${row("","Expenditure","Income")}</div>
          ${ledger.rows.map((r,i) => `<button class="book-line" data-action="accountRow" data-index="${i}">${row(r.label,
            r.expenditure || Engine.LEDGER_ROWS[i].expenditure ? format(r.expenditure) : "",
            r.income || Engine.LEDGER_ROWS[i].income ? format(r.income) : "")}</button>`).join("")}
          <div class="book-line book-total">${row("Total",format(ledger.totalExpenditure),format(ledger.totalIncome))}</div>
          <div class="book-line book-profit">${row("Profit/Loss",format(ledger.profitLoss),"")}</div>
          <div class="book-footer">
            <button data-action="openAccounts" data-period="${yearly?"week":"season"}">View ${yearly?"Weekly":"Yearly"}</button>
            <button data-action="bankscr">OK</button>
          </div>
        </section>
      </div>`;
  }


  function benchOverlay() {
    return `
      <div class="office-room room-bench">
        ${roomAnimsMarkup("bench")}<div class="bench-help"></div>

        <button type="button" class="office-spot ob-firstaid" data-hover="aid" data-action="physio"
          style="left:0px;top:522px;width:330px;height:309px" aria-label="Injuries">
          <span class="office-label">Injuries</span>
        </button>

        <button type="button" class="office-spot ob-locker" data-hover="locker" data-action="training"
          style="left:345px;top:534px;width:198px;height:285px" aria-label="Individual Training">
          <span class="office-label">Individual Training</span>
        </button>

        <button type="button" class="office-spot ob-teamsheet" data-hover="sheet1" data-action="squad"
          style="left:630px;top:318px;width:126px;height:189px" aria-label="Team Selection">
          <span class="office-label">Team Selection</span>
        </button>

        <button type="button" class="office-spot ob-trainingsheet" data-hover="sheet2" data-action="classicTeamTalk"
          style="left:630px;top:543px;width:126px;height:177px" aria-label="Team Talk">
          <span class="office-label">Team Talk</span>
        </button>

        <button type="button" class="office-spot ob-tacticsboard" data-hover="tacticsboard" data-action="tactics"
          style="left:795px;top:369px;width:333px;height:291px" aria-label="Tactics">
          <span class="office-label">Tactics</span>
        </button>

        <button type="button" class="office-spot ob-bench-tv" data-hover="benchTv" data-action="tv"
          style="left:1158px;top:243px;width:216px;height:192px" aria-label="Changing room TV">
          <span class="office-label">TV Match Feed — click to open SERRATEXT</span>
        </button>

        <button type="button" class="office-spot ob-teamlist" data-hover="sheet3" data-action="openTeamTraining"
          style="left:1158px;top:513px;width:96px;height:156px" aria-label="Team Training">
          <span class="office-label">Team Training</span>
        </button>

        <button type="button" class="office-spot ob-kitbag" data-hover="kitbag" data-action="scouts"
          style="left:795px;top:726px;width:138px;height:111px" aria-label="Scout">
          <span class="office-label">Scout</span>
        </button>

        <button type="button" class="office-spot ob-clipboard" data-hover="clipboard" data-action="staff"
          style="left:0px;top:1203px;width:465px;height:234px" aria-label="Training Staff">
          <span class="office-label">Training Staff</span>
        </button>

        <button type="button" class="office-spot ob-door" data-hover="door" data-action="manascr"
          style="left:1605px;top:369px;width:312px;height:567px" aria-label="Exit to office">
          <span class="office-label">Exit to Office</span>
        </button>
      </div>`;
  }

  function boardKey() {
    return [state.game.tactics.formation,state.boardMode||"Attack Posn",state.boardZone??3,state.boardStep||0].join("/");
  }
  function boardPositions() {
    const key=boardKey(), boards=state.game.tactics.boards;
    for (let step=state.boardStep||0;step>=0;step--) {
      const previous=boards?.[key.slice(0,key.lastIndexOf("/")+1)+step];
      if (previous) return previous;
    }
    return Engine.formationPositions(state.game.tactics.formation);
  }
  function editBoard(positions) {
    const boards=state.game.tactics.boards ||= {};
    (state.boardHistory ||= []).push([boardKey(),boards[boardKey()]]);
    if (positions) boards[boardKey()]=positions;
    else delete boards[boardKey()];
    renderOverlay();
  }
  function tacticsOverlay() {
    const g=state.game, team=Engine.getLineup(g,g.teamId), positions=boardPositions();
    const slot=state.tacticSlot||0, zone=state.boardZone??3, mode=state.boardMode||"Attack Posn";
    const step=state.boardStep||0, move=mode==="Move" || mode==="Set Piece";
    const player=team[slot];
    const zones=["Left Corner","Right Corner","Goal Kick","Kick Off","Penalty"];
    const token=(p,i,onPitch)=>`<button class="tactic-token ${p.role} ${i===slot?"selected":""}" data-action="slot" data-slot="${i}" style="${onPitch?`left:${p.x}%;top:${p.y}%`:""}">${i+1}${onPitch && state.boardNames?`<small>${esc(team[i]?.surname||"")}</small>`:""}</button>`;
    const commands=[["boardNames","Names"],["boardTrails","Trails"],["boardCopy","Copy"],["boardReset","New"],["boardPaste","Paste"],["openModal","Load"],["boardUndo","Undo"],["boardSave","Save"],["boardClear","Undo All"],["openModal","Save As"]];
    return `<div class="strategy">
      <nav>${["Attack Posn","Defend Posn","Move","Set Piece"].map(m=>`<button data-mode="${m}" data-action="tacticsMode" aria-pressed="${mode===m}">${m}</button>`).join("")}</nav>
      <header class="dos-heading">Tactics Editor</header>
      <div class="field" data-action="boardPlace"><i></i><i></i><i></i>
        ${state.boardTrails?positions.map((p,i)=>{const a=Engine.formationPositions(g.tactics.formation)[i];return `<svg viewBox="0 0 400 240"><line x1="${a.x*4}" y1="${a.y*2.4}" x2="${p.x*4}" y2="${p.y*2.4}" stroke="white" stroke-dasharray="3 3"/></svg>`;}).join(""):""}
        ${positions.map((p,i)=>token(p,i,true)).join("")}</div>
      <section>${positions.map((p,i)=>token(p,i,false)).join("")}</section>
      <aside><div>${["Dribble","Move","Pass","Wait","Shoot"].map(m=>`<button data-action="boardMove" data-move="${m}" aria-pressed="${positions[slot]?.move===m}" ${move?"":"disabled"}>${m}</button>`).join("")}</div>
        <button data-action="openTacticsSetup">Formation Name<br>${esc(g.tactics.formation)}<br><br>${zones[zone%5]}</button>
        <article>Current Step<br><button data-action="boardStep" data-dir="-1">◀</button> ${step || "Setup"} <button data-action="boardStep" data-dir="1" ${move?"":"disabled"}>▶</button>
        <br><button data-action="${mode==="Set Piece"?"setPlay":"boardReset"}">${mode==="Set Piece"?"Set Pieces":"Delete"}</button></article>
        <output>${esc(player?player.first+" "+player.surname:"")}</output></aside>
      <div class="zones">${["Attack","Defend"].map((label,j)=>`<div><span>${label}</span>${zones.map((z,i)=>`<button aria-label="${label} ${z}" aria-pressed="${zone===i+j*5}" data-action="boardZone" data-zone="${i+j*5}" style="background-position:-${[41,114,187,260,333][i]}px -${340+j*74}px"></button>`).join("")}</div>`).join("")}
        <output>Positions When ${zone%5===3?"Kicking Off":zones[zone%5]}</output></div>
      <div class="board-tools">${commands.map(([a,label])=>`<button data-action="${a}" ${a==="openModal"?'data-modal="saveTactics"':""} ${a==="boardPaste"&&!state.boardCopy?"disabled":""}>${label}</button>`).join("")}
        <button data-action="autoLineup">Auto Pick</button><button data-action="benchscr">Exit</button></div></div>`;
  }

  function chairOverlay() {
    const lines = SPEECH_DATA.chairman || [];
    const g=state.game, offer=g.shirtOffer, deal=g.shirtDeal;
    const message=state.shirtStep==="current" ? (deal ? "Our shirt sponsor is "+deal.name+". "+money(deal.weekly)+" per week for "+deal.weeks+" weeks." : "We haven't got a Club Sponsor") :
      state.shirtStep==="offers" ? (offer ? offer.name+" offers "+money(offer.weekly)+" per week for "+offer.weeks+" weeks." : "We haven't had any offers for sponsorship recently") :
      lines.length ? fillSpeechText(lines[(state.speechIndex || 0)%lines.length].text) : "";
    return `<div class="office-room room-chair">
        <div class="chair-quote dos-panel">${message.split(/\s+/).map(w=>`<span>${esc(w)}</span>`).join(" ")}</div>
        ${state.shirtStep ? `<div class="shirt-response dos-start">
          ${state.shirtStep==="offers" && offer ? '<button data-action="shirtAccept">Accept</button><button data-action="shirtDecline">Decline</button>' : '<button data-action="shirtNext">OK</button>'}
        </div>` : ""}
        ${roomAnimsMarkup("chair")}

        <button type="button" class="office-spot ob-chairman" data-hover="chairman" data-action="openModal" data-modal="chairman"
          style="left:796px;top:470px;width:520px;height:552px" aria-label="Club chairman">
          <span class="fx-speech">The board is watching, ${esc(state.managerName)}.</span>
          <span class="office-label">Chairman</span>
        </button>

        <button type="button" class="office-spot ob-trophies" data-hover="cabinet" data-action="openModal" data-modal="trophies"
          style="left:1257px;top:273px;width:537px;height:477px" aria-label="Trophy cabinet">
          <span class="office-label">Trophy Cabinet</span>
        </button>

        <button type="button" class="office-spot ob-shirt" data-hover="shirt" data-action="shirtSponsor"
          style="left:42px;top:258px;width:213px;height:267px" aria-label="Club sponsor shirt">
          <span class="office-label">Sponsors</span>
        </button>
        <button type="button" class="office-spot ob-shirt-small" data-hover="shirt" data-action="shirtSponsor"
          style="left:267px;top:372px;width:234px;height:45px" aria-label="Club sponsor shirt caption">
          <span class="office-label">Sponsors</span>
        </button>

        <button type="button" class="office-spot ob-tickets" data-hover="tickets" data-action="openModal" data-modal="tickets"
          style="left:492px;top:1041px;width:258px;height:144px" aria-label="Tickets">
          <span class="office-label">Tickets</span>
        </button>

        <button type="button" class="office-spot ob-contracts" data-hover="paper" data-action="openModal" data-modal="fileManager"
          style="left:243px;top:993px;width:267px;height:96px" aria-label="Contract paper">
          <span class="office-label">Contract Paper — Manager File</span>
        </button>

        <button type="button" class="office-spot ob-desk-glass" data-hover="glass" data-action="openModal" data-modal="managerProfile"
          style="left:1713px;top:780px;width:84px;height:183px" aria-label="Desk card holder">
          <span class="office-label">Desk Card Holder</span>
        </button>
      </div>`;
  }

  // NEWS.PIC supplies the office, masthead, lower columns and photograph.
  // Leave them exposed and typeset only the blank areas of the paper.
  function newspaperStories() {
    const { news, lastMatch } = state.game;
    const stories = (news || []).slice();
    if (lastMatch) {
      // Weekly updates can precede the result in the general news feed.
      const index = stories.findIndex(item => item.date === lastMatch.date &&
        item.headline?.includes(lastMatch.homeName) && item.headline.includes(lastMatch.awayName));
      if (index > 0) stories.unshift(...stories.splice(index,1));
    }
    return stories;
  }

  function newsOverlay() {
    const stories = newspaperStories();
    const item = stories[state.newsIndex] || stories[0];
    if (!item) return officeMessage("No Newspaper Today");
    const game = state.game;
    const fixture = game.history?.find(h=>h.date === item.date);
    const result = item.cupResult || fixture?.results?.find(r=>r.homeId === game.teamId || r.awayId === game.teamId);
    const home = result && Engine.teamById(result.homeId)?.name;
    const away = result && Engine.teamById(result.awayId)?.name;
    const match = home && away && item.headline?.includes(home) && item.headline.includes(away);
    const published = item.date && new Date(item.date);
    // Date the match report for the following morning.
    if (match && published) published.setUTCDate(published.getUTCDate()+1);
    const date = published && Number.isFinite(published.getTime()) ? longEnglishDate(published) : "";
    const words = text => String(text || "").split(/\s+/).map(w=>`<span>${esc(w)}</span>`).join(" ");
    return `
      <article class="sports-page" aria-label="Sports Page">
        <time>${esc(date)}</time>
        <div class="paper-copy">
          ${match ? `<div class="paper-score"><span>${esc(home)} ${result.homeGoals}</span><span>${esc(away)} ${result.awayGoals}</span></div>` : ""}
          <p>${words(item.headline)}</p>
          <p>${words(item.body)}</p>
        </div>
        <button type="button" data-action="manascr">Exit</button>
      </article>`;
  }


  function staffPay(c) {
    return state.game.staffTerms?.[c.id]?.wage ?? Engine.staffWage(c);
  }

  function staffExpiry() {
    const game=state.game;
    const date=new Date((Engine.nextMatchDay(game) || game.fixtures.at(-1)).date);
    date.setUTCFullYear(date.getUTCFullYear()+3);
    return {expires:date.toISOString().slice(0,10),until:Engine.formatDate(date.toISOString())};
  }

  function trainingStaffHtml() {
    const staff=Engine.getStaff(state.game);
    const groups=[["Club Physio",staff.physios],["Talent Scouts",staff.scouts],["Training Coaches",staff.coaches]];
    const employed=groups.flatMap(([,ids])=>ids);
    const chosen=state.staffChoice;
    const current=employed.includes(chosen);
    const candidate=chosen!=null && !current && Engine.staffById(chosen);
    const canHire=candidate && employed.filter(id=>Engine.staffById(id)?.role===candidate.role).length<Engine.STAFF_LIMITS[candidate.role];
    const fields=(items)=>items.map(v=>`<span>${esc(v)}</span>`).join("");
    const row=(c,owned)=>{
      const skill=c.speciality || ({scout:"Scout",physio:"Physio",coach:"Training"})[c.role];
      const rating=c.ability>=80?"Superb":c.ability>=60?"Good":c.ability>=40?"Average":"Poor";
      const terms=state.game.staffTerms?.[c.id];
      return `<button data-action="staffChoose" data-id="${c.id}" class="staff-line ${c.role}" aria-pressed="${chosen===c.id}">
        ${fields([c.name,c.age,skill,rating,money(staffPay(c)),owned?(terms?.until||"----"):"3 Years",owned?(c.morale||"----"):""])}</button>`;
    };
    const headings=available=>`<div class="staff-line">${fields(["Name","Age","Speciality","Rating","Wages",available?"Contract":"Contract Expires",available?"":"Morale"])}</div>`;
    return `<div class="bench-staff">
      <header class="dos-heading">Existing Staff</header>
      <section>${headings(false)}${groups.map(([label,ids])=>`<div class="staff-group">${label}</div>${ids.map(id=>row(Engine.staffById(id),true)).join("")}`).join("")}</section>
      <header class="dos-heading">Available Staff</header>
      <article>${headings(true)}${Engine.availableStaff(state.game).map(c=>row(c,false)).join("")}</article>
      <footer>
        <button data-action="hireStaff" data-id="${chosen}" ${canHire?"":"disabled"}>Hire</button>
        <button data-action="staffTerms" data-field="wage" ${current?"":"disabled"}>Wages</button>
        <button data-action="fireStaff" data-id="${chosen}" ${current?"":"disabled"}>Fire</button>
        <button data-action="staffTerms" data-field="contract" ${current?"":"disabled"}>Contract</button>
        <button class="exit" data-action="benchscr">Exit</button>
      </footer></div>`;
  }

  function staffOverlay() {
    const t = currentTeam();
    const staff = Engine.getStaff(state.game);
    const roles = [
      { key: "physio", listKey: "physios", label: "Physio", limit: Engine.STAFF_LIMITS.physio },
      { key: "scout", listKey: "scouts", label: "Scout", limit: Engine.STAFF_LIMITS.scout },
      { key: "coach", listKey: "coaches", label: "Training Coach", limit: Engine.STAFF_LIMITS.coach }
    ];
    const row = (c, action, r) => `
      <div class="staff-classic-row" data-action="staffProfile" data-id="${c.id}">
        <span class="sc-name">${mfont(String(c.name || "").slice(0, 12), "#fff7e4", "newfont8", { scale: 1.12, tracking: 0.2 })}</span>
        <span>${mfont(String(c.age || ""), "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.15 })}</span>
        <span>${mfont(String(c.ability || ""), "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.15 })}</span>
        <span>${mfont("G" + String(c.grade || ""), "#d7c99b", "newfont8", { scale: 1.1, tracking: 0.15 })}</span>
        <span>${mfont(money(staffPay(c)), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.15 })}</span>
        <button type="button" class="staff-classic-btn ${action}" data-action="${action === "fire" ? "fireStaff" : "hireStaff"}" data-id="${c.id}">${mfont(action === "fire" ? "Fire" : "Hire", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.25 })}</button>
      </div>`;
    return `
      <div class="staff-classic">
        <div class="staff-classic-head">${mfont(`Club Staff — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.8, tracking: 1.5, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
        <div class="staff-classic-summary">
          ${roles.map((r) => `<span class="staff-classic-chip">${mfont(`${r.label}s ${(staff[r.listKey] || []).length}/${r.limit}`, "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.25 })}</span>`).join("")}
          <span class="staff-classic-chip">${mfont("COACH.DAT · 195 records", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</span>
        </div>
        <div class="staff-classic-grid">
          ${roles.map((r) => {
            const current = (staff[r.listKey] || []).map((id) => Engine.staffById(id)).filter(Boolean);
            const available = Engine.availableStaff(state.game, r.key)
              .slice()
              .sort((a, b) => b.ability - a.ability || a.name.localeCompare(b.name));
            const full = current.length >= r.limit;
            return `
              <section class="staff-classic-col">
                <div class="staff-classic-col-head">${mfont(`${r.label}s ${current.length}/${r.limit}`, "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.3 })}</div>
                <div class="staff-classic-label">${mfont("Current Staff", "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.25 })}</div>
                <div class="staff-classic-list">
                  ${current.length
                    ? current.map((c) => row(c, "fire", r)).join("")
                    : `<div class="staff-classic-empty">${mfont(`No ${r.label.toLowerCase()} employed`, "#d7c99b", "newfont8", { scale: 1.05, tracking: 0.2 })}</div>`}
                </div>
                <div class="staff-classic-label">${mfont(`Available ${r.label}s (${available.length})`, "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.25 })}</div>
                <div class="staff-classic-list">
                  ${full
                    ? `<div class="staff-classic-empty">${mfont(`All ${r.label.toLowerCase()} positions are filled`, "#d7c99b", "newfont8", { scale: 1.05, tracking: 0.2 })}</div>`
                    : available.slice(0, 10).map((c) => row(c, "hire", r)).join("")}
                </div>
              </section>`;
          }).join("")}
        </div>
        <div class="staff-classic-footer">
          <button type="button" class="staff-classic-footer-btn" data-action="chairscr">${mfont("Chairman's Office", "#fff7e4", "newfont8", { scale: 1.3, tracking: 0.4 })}</button>
          <button type="button" class="staff-classic-footer-btn" data-action="staffManagerProfile">${mfont("Manager Profile", "#fff7e4", "newfont8", { scale: 1.3, tracking: 0.4 })}</button>
          <button type="button" class="staff-classic-footer-btn exit" data-action="${state.staffFromBench ? "benchscr" : "main"}">${mfont("Exit", "#fff7e4", "newfont8", { scale: 1.3, tracking: 0.4 })}</button>
        </div>
      </div>`;
  }

  function playersOverlay() {
    const t = currentTeam();
    const squad = Engine.getSquad(t.id, 30, state.game);
    const states = state.game.playerState || {};
    const valueFor = (p) => playerValue(p);
    const wageFor = (p) => playerWage(p);
    const totalValue = squad.reduce((sum, p) => sum + valueFor(p), 0);
    const totalWages = squad.reduce((sum, p) => sum + wageFor(p), 0);
    const avgAbility = squad.length ? Math.round(squad.reduce((sum, p) => sum + avg(p.attrs), 0) / squad.length) : 0;
    const avgAge = squad.length ? Math.round(squad.reduce((sum, p) => sum + ageOf(p), 0) / squad.length) : 0;
    const injuredPlayers = squad.filter((p) => ((states[p.id] || {}).injuries || 0) > 0).length;
    const summaryRows = [
      ["Squad Size", squad.length],
      ["Total Value", money(totalValue)],
      ["Weekly Wage Bill", `${money(totalWages)}/wk`],
      ["Average Ability", avgAbility],
      ["Average Age", avgAge],
      ["Injured Players", injuredPlayers]
    ];
    const selectedId = Number(state.playersSelected || 0);
    const selected = squad.find((p) => Number(p.id) === selectedId) || squad[0];
    const selectedState = selected ? (states[selected.id] || {}) : {};
    const selectedRows = selected ? [
      ["Player", `${selected.first} ${selected.surname}`],
      ["Position", playerFilterPos(selected)],
      ["Age", ageOf(selected)],
      ["Ability", avg(selected.attrs)],
      ["Value", money(valueFor(selected))],
      ["Wages", `${money(wageFor(selected))}/wk`],
      ["Condition", `${selectedState.condition != null ? Math.round(selectedState.condition) : 100}%`],
      ["Apps / Goals", `${selectedState.apps || 0} / ${selectedState.goals || 0}`]
    ] : [];
    return `
      <div class="players-classic">
        <div class="players-classic-head">
          <span>${mfont(`Player Details — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.4, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
          <span class="players-classic-note">${mfont("Contracts, wages, apps & stats", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.25 })}</span>
        </div>
        <div class="players-classic-body">
          <div class="players-classic-left">
            <div class="players-classic-section">${mfont("Squad Contracts", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
            <div class="players-classic-table">
              <div class="players-classic-row players-classic-header">
                <span>#</span><span>Player</span><span>Age</span><span>Avr</span><span>Apps</span><span>Goals</span><span>Cond</span><span>Value</span><span>Wages</span><span>Status</span>
              </div>
              <div class="players-classic-rows">
                ${squad.map((p, i) => {
                  const st = states[p.id] || {};
                  const status = (st.injuries || 0) > 0 ? "Injured" : (st.yellow || 0) >= 2 ? "Suspended" : "Contract OK";
                  const active = selected && Number(p.id) === Number(selected.id);
                  return `<button type="button" class="players-classic-row players-classic-player${active ? " selected" : ""}" data-action="playersSelect" data-player="${p.id}">
                    <span>${i + 1}</span><span class="p-name">${esc(p.first)} ${esc(p.surname)}</span>
                    <span>${ageOf(p)}</span><span class="p-ovr">${avg(p.attrs)}</span>
                    <span>${st.apps || 0}</span><span>${st.goals || 0}</span>
                    <span>${st.condition != null ? Math.round(st.condition) : 100}%</span>
                    <span class="p-value">${money(valueFor(p))}</span><span class="p-wage">${money(wageFor(p))}/wk</span>
                    <span class="p-status">${status}</span>
                  </button>`;
                }).join("")}
              </div>
            </div>
          </div>
          <div class="players-classic-right">
            <div class="players-classic-section">${mfont("Squad Summary", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
            <div class="players-classic-stats">
              ${summaryRows.map(([k, v]) => `<div class="players-classic-stat-row">
                <span>${mfont(k, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            ${selected ? `<div class="players-classic-selected">
              <div class="players-classic-section">${mfont("Selected Player", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
              ${selectedRows.map(([k, v]) => `<div class="players-classic-selected-row">
                <span>${mfont(k, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.18 })}</span>
                <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 0.96, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>` : ""}
            <div class="players-classic-note2 readable-note">Original office sub-screen (FUN_00059094): contract, wages, valuation, morale, stats, apps, status, listed and loan.</div>
          </div>
        </div>
        <div class="players-classic-footer">
          <button type="button" class="players-classic-btn confirm" data-action="playersDetail">${mfont("Player Detail", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.28 })}</button>
          <button type="button" class="players-classic-btn" data-action="manascr">${mfont("Manager's office", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.28 })}</button>
          <button type="button" class="players-classic-btn" data-action="squad">${mfont("Team selection", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.28 })}</button>
          <button type="button" class="players-classic-btn" data-action="officeManagerProfile">${mfont("Manager Profile", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.28 })}</button>
          <button type="button" class="players-classic-btn exit" data-action="groundView">${mfont("Main screen", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.28 })}</button>
        </div>
      </div>`;
  }

  const TRANSFER_FILTER_ATTRS = [
    ["Keeping", 0], ["Tackling", 1], ["Passing", 2], ["Shooting", 3], ["Pace", 4],
    ["Throwing", 5], ["Stamina", 6], ["Inspiration", 7], ["Ball Control", 8], ["Fitness", 9]
  ];

  function defaultTransferFilter() {
    const attrs = {};
    for (const [name] of TRANSFER_FILTER_ATTRS) attrs[name] = { min: 0, max: 100 };
    return { sortBy: "Value", location: "all", pos: "all", minValue: 0, maxValue: 20000000, attrs };
  }

  function playerPositionLabel(p) {
    const role = playerEvaluation(p)?.role || playerFilterPos(p);
    return ({ GK:"Goalkeeper", DEF:"Defender", DF:"Defender", MID:"Midfielder",
      MF:"Midfielder", FWD:"Forward", AT:"Forward" })[role] || "Player";
  }

  function playerFilterPos(p) {
    const a = p.attrs || [];
    if ((Number(a[0]) || 0) >= 60) return "GK";
    if ((Number(a[1]) || 0) >= (Number(a[2]) || 0)) return "DF";
    if ((Number(a[2]) || 0) >= (Number(a[3]) || 0)) return "MF";
    return "AT";
  }

  function transferPage() {
    const t = currentTeam();
    const filter = state.transferFilter || defaultTransferFilter();
    const pool = DATA.players.concat(state.game.newPlayers||[])
      .filter((p) => p.club >= 0 && p.club <= 113 && p.club !== t.id && !state.game.playerState[p.id]?.leftClub && !state.game.playerState[p.id]?.loan)
      .map((p) => ({ p, club: Engine.teamById(p.club), avr: avg(p.attrs) }))
      .filter((x) => x.club && x.avr > 0)
      .filter((x) => {
        if (filter.location !== "all") {
          const domestic = Number(x.club.division) >= 0 && Number(x.club.division) <= 3;
          if (filter.location === "domestic" && !domestic) return false;
          if (filter.location === "european" && domestic) return false;
        }
        if (filter.pos !== "all" && playerFilterPos(x.p) !== filter.pos) return false;
        const attrs = x.p.attrs || [];
        for (const [name, idx] of TRANSFER_FILTER_ATTRS) {
          const range = (filter.attrs && filter.attrs[name]) || { min: 0, max: 99 };
          const v = Number(attrs[idx]) || 0;
          const lo = Number.isFinite(Number(range.min)) ? Number(range.min) : 0;
          const hi = Number.isFinite(Number(range.max)) ? Number(range.max) : 100;
          if (v < lo || v > hi) return false;
        }
        // Evaluate each candidate once per view, even when sort keys tie.
        x.value=playerValue(x.p);
        if (filter.sortBy==="Age") x.age=ageOf(x.p);
        return x.value>=Number(filter.minValue||0) && x.value<=Number(filter.maxValue||20000000);
      });
    const sortBy = filter.sortBy || "Value";
    const attrIdx = (() => {
      const hit = TRANSFER_FILTER_ATTRS.find(([name]) => name === sortBy);
      return hit ? hit[1] : -1;
    })();
    pool.sort((a, b) => {
      if (sortBy === "Name") return `${a.p.surname || ""}${a.p.first || ""}`.localeCompare(`${b.p.surname || ""}${b.p.first || ""}`);
      if (sortBy === "Age") return a.age - b.age || b.value - a.value;
      if (attrIdx >= 0) return (Number((b.p.attrs || [])[attrIdx]) || 0) - (Number((a.p.attrs || [])[attrIdx]) || 0) || b.value - a.value;
      return b.value - a.value || a.p.surname.localeCompare(b.p.surname) || a.p.id - b.p.id;
    });
    const pageSize = 23;
    const maxScroll = Math.max(0, pool.length - pageSize);
    const offset = Math.max(0, Math.min(maxScroll, Number(state.transferScroll) || 0));
    const visible = pool.slice(offset, offset + pageSize);
    return {visible,offset,maxScroll,total:pool.length,sortBy};
  }

  function transfersOverlay() {
    const { visible,offset,maxScroll } = transferPage();
    state.transferScroll = offset;
    const stats = !!state.transferStats;
    if (!visible.some(({p})=>p.id === state.transferSelected)) {
      state.transferSelected = visible[0]?.p.id ?? null;
    }
    const selectedId = state.transferSelected;
    const attrHeaders = ["KP", "TA", "PS", "SH", "PC", "TH", "ST", "IN", "BC", "FT", "PP"];
    const fin = Engine.normalizeFinance(state.game);
    const cash = typeof Engine.cashAvailable === "function" ? Engine.cashAvailable(state.game) : fin.balance;
    return `
      <div class="transfer-classic">
        <div class="transfer-classic-head">
          <div class="transfer-classic-title dos-heading">Transfer List</div>
          <div class="transfer-classic-cash">${esc(`Cash ${money(cash)}`)}</div>
          <button type="button" class="transfer-print" data-action="transferPrint">Print</button>
        </div>
        <div class="transfer-classic-table ${stats ? "with-stats" : ""}">
          <div class="transfer-classic-row transfer-classic-header">
            <span>Name</span><span>Age</span><span>Club</span>
            ${stats ? attrHeaders.map((h) => `<span class="tcc-stat">${esc(h)}</span>`).join("") : ""}
            <span class="tcc-value">Valuation</span>
          </div>
          <div class="transfer-classic-body">
            ${visible.map(({ p, club, value }) => {
              const active = Number(p.id) === selectedId;
              const attrs = (p.attrs || []).slice(0, 11);
              while (attrs.length < 11) attrs.push(0);
              return `<div class="transfer-classic-row${active ? " selected" : ""}" data-action="transferSelect" data-player="${p.id}">
                <span class="tcc-name">${esc(`${p.surname}, ${p.first}`)}</span>
                <span>${esc(String(ageOf(p)))}</span>
                <span class="tcc-club">${esc(club.name)}</span>
                ${stats ? attrs.map((v) => `<span class="tcc-stat">${esc(String(v))}</span>`).join("") : ""}
                <span class="tcc-value">${esc(Math.round(value).toLocaleString("en-GB"))}</span>
              </div>`;
            }).join("")}
          </div>
        </div>
        <div class="transfer-classic-footer">
          <button type="button" class="tcf-btn" data-action="transferApproach" ${selectedId == null ? "disabled" : ""}>Approach</button>
          <button type="button" class="tcf-btn" data-action="transferView" ${selectedId == null ? "disabled" : ""}>View</button>
          <button type="button" class="tcf-btn${stats ? " on" : ""}" data-action="transferStatsToggle">Stats</button>
          <button type="button" class="tcf-btn" data-action="transferSell">Sell</button>
          <button type="button" class="tcf-btn" data-action="openTransferFilter">Filter</button>
          <div class="tcf-arrows">
            <button type="button" class="tcf-arrow" data-action="transferScroll" data-dir="-1" ${offset===0?"disabled":""} aria-label="Scroll transfer list up">▲</button>
            <button type="button" class="tcf-arrow" data-action="transferScroll" data-dir="1" ${offset===maxScroll?"disabled":""} aria-label="Scroll transfer list down">▼</button>
          </div>
          <button type="button" class="tcf-btn tcf-exit" data-action="main">Exit</button>
        </div>
      </div>`;
  }

  function fixtureDisplayRows() {
    const own = currentTeam();
    const t = (state.fixtureClubId != null && Engine.teamById(Number(state.fixtureClubId))) || own;
    const league = Engine.divisionSchedule(state.game,careerDivision(t.id))||state.game;
    const rows = league.fixtures.map((fx,idx)=>{
      const pair = (fx.pairs || []).find((p) => p.home === t.id || p.away === t.id);
      if (!pair) return null;
      const home = Engine.teamById(pair.home);
      const away = Engine.teamById(pair.away);
      const opponent = pair.home === t.id ? away : home;
      let score = "";
      if (idx < league.currentRound) {
        const res = fx.results?.find(r=>r.homeId===pair.home && r.awayId===pair.away);
        if (res) score = `${res.homeGoals}-${res.awayGoals}`;
      }
      return {
        round: fx.round,
        date: fx.date,
        home: home ? home.name : "?",
        away: away ? away.name : "?",
        homeId: pair.home,
        awayId: pair.away,
        opposition: opponent ? opponent.name : "?",
        venue: home ? home.stadium : "",
        isHome: pair.home === t.id,
        competition: pair.competition || fx.competition || "League",
        score
      };
    }).filter(Boolean);
    for(const cup of state.game.cups||[]) {
      for(const fixture of [...cup.rounds,cup.next]) {
        if(!fixture) continue;
        const i=fixture.pairs.findIndex(p=>p.home===t.id || p.away===t.id);
        if(i<0) continue;
        const pair=fixture.pairs[i];
        const home=Engine.teamById(pair.home), away=Engine.teamById(pair.away);
        rows.push({round:fixture.round,date:fixture.date,home:home.name,away:away.name,
          homeId:home.id,awayId:away.id,venue:home.stadium,isHome:home.id===t.id,
          opposition:home.id===t.id?away.name:home.name,competition:fixture.competition,
          cupName:cup.name,score:Engine.cupScore(fixture.scores?.[i])});
      }
    }
    for (const f of state.game.friendlies) {
      if (f.homeId!==t.id && f.awayId!==t.id) continue;
      const home=Engine.teamById(f.homeId),away=Engine.teamById(f.awayId);
      rows.push({...f,home:home.name,away:away.name,venue:home.stadium,isHome:home.id===t.id,
        opposition:home.id===t.id?away.name:home.name,score:Engine.cupScore(f.score)});
    }
    for (const placeholder of Engine.pendingCupDates(state.game,t.id)) rows.push(placeholder);
    rows.sort((a,b)=>a.date.localeCompare(b.date));
    const next=rows.find(r=>!r.score);
    if(next) next.upcoming=true;
    return {t,rows};
  }

  function showCup(key,played=false) {
    const cup=state.game.cups?.find(c=>c.key===key) || state.game.cups?.[0];
    if(!cup) { showToast("Cup draws start with your next season"); return; }
    if(state.modal==="seasonReview") state.modalReturn="seasonReview";
    state.cupKey=cup.key;
    state.cupIndex=played ? cup.rounds.findIndex(r=>r.date===state.game.lastMatch.date) :
      cup.rounds.length-(cup.next?0:1);
    state.cupMode="round";
    state.modal="cupBoard";
    renderOverlay();
  }

  function cupBoard() {
    const game=state.game;
    const cup=game.cups.find(c=>c.key===state.cupKey);
    const rounds=cup.next?[...cup.rounds,cup.next]:cup.rounds;
    const index=Math.max(0,Math.min(rounds.length-1,state.cupIndex));
    const fixture=rounds[index];
    const name=id=>esc(Engine.teamById(id)?.name||"");
    const button=(action,label,value,active=false,disabled=false)=>
      `<button data-action="${action}" data-value="${value}" class="${active?"active":""}" ${disabled?"disabled":""}>${esc(label)}</button>`;
    let title,body;
    if(state.cupMode==="groups") {
      title="Group Tables";
      body=cup.groups.map((leagueIds,i)=>`<section>
        <div class="cup-group"><span>Group ${"ABCD"[i]}</span><span>P</span><span>GD</span><span>Pts</span></div>
        ${Engine.tableRows({leagueIds,table:cup.table}).map(r=>`<div class="cup-group ${r.team.id===game.teamId?"own":""}">
          <span>${name(r.team.id)}</span><span>${r.p}</span><span>${r.gd}</span><span>${r.pts}</span></div>`).join("")}</section>`).join("");
    } else if(state.cupMode==="history") {
      title="Cup Winners";
      body=[...game.archive,{season:game.season,cups:game.cups}].reverse().map(year=>{
        const entry=year.cups?.find(c=>c.key===cup.key);
        if(entry?.winner==null) return "";
        return `<div class="cup-tie"><span>${1995+year.season}</span><span>${name(entry.winner)}</span><span>v ${name(entry.runnerUp)}</span></div>`;
      }).join("")||"<p>No final has been played yet</p>";
    } else {
      title=fixture.competition+" / "+Engine.formatDate(fixture.date);
      body=fixture.pairs.map(({home,away,group},i)=>{
        const score=fixture.scores?.[i];
        return `<div class="cup-tie ${home===game.teamId||away===game.teamId?"own":""}">
          <span>${group!=null?"ABCD"[group]+"  ":""}${name(home)}</span>
          <span>${score?Engine.cupScore(score):"v"}</span><span>${name(away)}</span></div>`;
      }).join("");
      if(cup.winner!=null && index===rounds.length-1) body+=`<p class="own">Winners - ${name(cup.winner)}</p>`;
    }
    return `<div class="modal-backdrop"><div class="cup-board">
      <header class="dos-heading">Cup Competitions</header>
      <nav>${game.cups.map(c=>button("cupPick",c.name,c.key,c===cup)).join("")}</nav>
      <div class="cup-round">${esc(title)}</div>
      <div class="cup-scores ${state.cupMode}">${body}</div>
      <footer>${button("cupStep","Previous",-1,false,index===0)}${button("cupStep","Next",1,false,index===rounds.length-1)}
        ${button("cupMode","Draw","round",state.cupMode==="round")}
        ${cup.groups?button("cupMode","Groups","groups",state.cupMode==="groups"):""}
        ${button("cupMode","History","history",state.cupMode==="history")}
        ${button("closeModal","Exit","")}</footer>
    </div></div>`;
  }


  function fixturesOverlay() {
    const { t, rows } = fixtureDisplayRows();
    const pageSize = 22;
    const maxScroll = Math.max(0, rows.length - pageSize);
    const offset = Math.max(0, Math.min(maxScroll, Number(state.fixtureScroll) || 0));
    const visible = rows.slice(offset, offset + pageSize);
    const year = 1996 + Math.max(0, (Number(state.game.season) || 1) - 1);
    const seasonLabel = `${year}/${year + 1}`;
    const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const ordinal = (n) => (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
    const dateLabel = (iso) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso || "");
      return `${wd[d.getUTCDay()]} ${d.getUTCDate()}${ordinal(d.getUTCDate())} ${mon[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
    };
    return `<div class="season-list dos-panel">
      <header class="dos-heading">${esc(t.name)} - Fixtures ${seasonLabel}
        <button data-action="cupOpen">Cups</button><button data-action="printFixtures">Print</button></header>
      <div><span>Date/Result</span><span>Venue</span><span>Opposition</span><span>Competition</span></div>
      ${visible.map((r,i)=>`<button data-action="fixtureRow" data-index="${offset+i}">
        <span>${esc(r.score || dateLabel(r.date))}</span><span>${r.pending?"":r.isHome?"Home":"Away"}</span>
        <span>${esc(r.opposition)}</span><span>${esc(r.competition)}</span></button>`).join("")}
      <footer><button data-action="openFixtureClub">Select Team</button>
        <button data-action="fixtureScroll" data-dir="-1">▲</button><button data-action="fixtureScroll" data-dir="1">▼</button>
        <button data-action="main">Exit</button></footer></div>`;
  }

  function physioOverlay() {
    const t = currentTeam();
    const squad = Engine.getSquad(t.id, 30, state.game);
    const states = state.game.playerState || {};
    const physios = (Engine.getStaff(state.game).physios || []).map((id) => Engine.staffById(id)).filter(Boolean);
    const affected = squad.map((p) => {
      const st = states[p.id] || {};
      return { p, condition: st.condition != null ? Math.round(st.condition) : 100, injuries: st.injuries || 0, form: st.form != null ? Math.round(st.form) : 50 };
    }).filter((r) => r.injuries > 0 || r.condition < 95);
    if (!affected.length) {
      return `<button type="button" class="dos-panel dos-injuries" data-action="benchscr">There are no injuries in your team</button>`;
    }
    const injuredCount = affected.filter((r) => r.injuries > 0).length;
    const unfitCount = affected.filter((r) => r.injuries <= 0).length;
    const physioRows = [
      ["Physio", physios.length ? physios[0].name : "No physio employed"],
      ["Ability", physios.length ? physios[0].ability : "—"],
      ["Speciality", physios.length ? (physios[0].speciality || "General physiotherapy") : "—"],
      ["Injured Players", injuredCount],
      ["Unfit Players", unfitCount],
      ["Squad Size", squad.length]
    ];
    return `
      <div class="physio-classic">
        <div class="physio-classic-head">${mfont(`Physio & Injuries — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.4, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
        <div class="physio-classic-body">
          <div class="physio-left">
            <div class="physio-section">${mfont("Squad Fitness", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
            ${affected.length
              ? `<div class="physio-table">
                  <div class="physio-row physio-head"><span>Player</span><span>Condition</span><span>Injuries</span><span>Form</span><span>Status</span></div>
                  ${affected.map(({ p, condition, injuries, form }) => `
                    <div class="physio-row">
                      <span class="p-name">${esc(p.first)} ${esc(p.surname)}</span>
                      <span>${condition}%</span><span>${injuries}</span><span>${form}</span>
                      <span>${injuries > 0 ? "Injured" : "Unfit"}</span>
                    </div>`).join("")}
                </div>`
              : `<div class="physio-empty">${mfont("There are no injuries in your team", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.2 })}</div>`}
          </div>
          <div class="physio-right">
            <div class="physio-section">${mfont("Physio Details", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
            <div class="physio-stats">
              ${physioRows.map(([k, v]) => `<div class="physio-stat-row">
                <span>${mfont(k, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="physio-profile-actions">
              <button type="button" class="physio-profile-btn" data-action="staffProfile" data-id="${physios.length ? physios[0].id : 0}">${mfont("View Physio Profile", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</button>
              <button type="button" class="physio-profile-btn" data-action="physioSquad">${mfont("Squad Fitness", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</button>
            </div>
            <div class="physio-note readable-note">Original Physio / Injuries screen (FUN_000424a0): current staff, physio, speciality, injuries, unfit, duration and comment.</div>
          </div>
        </div>
        <div class="physio-classic-footer">
          <button type="button" class="physio-btn" data-action="training">${mfont("Individual Training", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
          <button type="button" class="physio-btn" data-action="squad">${mfont("Team Selection", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
          <button type="button" class="physio-btn" data-action="benchscr">${mfont("Changing Room", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
          <button type="button" class="physio-btn" data-action="groundView">${mfont("Main Screen", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
          <button type="button" class="physio-btn" data-action="physioManagerProfile">${mfont("Profile", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
          <button type="button" class="physio-btn exit" data-action="staff">${mfont("Staff", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
        </div>
      </div>`;
  }

  const tvDivisions=["Premiership","Division 1","Division 2","Division 3","Conference"];
  const tvTitles={300:"FOOTBALL",310:"FIXTURES",330:"RESULTS",340:"TABLES",350:"FORM",360:"TOP SCORERS",370:"TOP PLAYERS",400:"FOOTBALL",410:"FOOTBALL",420:"FOOTBALL"};
  function tvLinks(page) {
    if (page===300) return [[310,"FIXTURES"],[330,"RESULTS"],[340,"LEAGUE TABLES"],[350,"CURRENT FORM"],[360,"TOP SCORERS"],[370,"TOP PLAYERS"],[400,"FOOTBALL EXTRA"]];
    if (page===400) return [[410,"MANAGER OF THE MONTH AWARDS"],[420,"MANAGER OF THE YEAR AWARDS"],[430,"ENGLAND SQUAD"],[431,"UNDER 21 SQUAD"],[440,"TRANSFERS"]];
    const labels=tvDivisions.map(d=>d.toUpperCase());
    if (page===310) labels.push("PLAYOFF","FA CUP","LEAGUE CUP","EUROPEAN CUP","CUP WINNERS CUP","UEFA CUP");
    if (page===340) labels.push("EUROPEAN CUP");
    return labels.map((label,i)=>[page+i+1,label]);
  }
  const tvPages=Object.keys(tvTitles).flatMap(n=>[Number(n),...tvLinks(Number(n)).map(([id])=>id)])
    .filter((n,i,a)=>a.indexOf(n)===i).sort((a,b)=>a-b);

  function tvOverlay() {
    const game=state.game;
    const page=Number(state.tvPage)||300;
    const day=Engine.nextMatchDay(game) || game.fixtures.at(-1);
    const link=(n,name)=>`<button data-action="teletextPage" data-page="${n}">${name}</button>`;
    const move=dir=>tvPages[(tvPages.indexOf(page)+dir+tvPages.length)%tvPages.length];
    const parent=page===300?0:page<330?310:page<400?Math.floor(page/10)*10:400;
    const footer=[[310,"Fixtures"],[330,"Results"],[340,"Tables"],[350,"Form"]].map(([n,name],i)=>
      (n===parent || i===3 && parent>350)?link(300,"Menu"):link(n,name)).join("");
    const frame=body=>`<div class="serra" data-number="${page}">
      <header><span>${link(move(-1),"&lt;")} P${page} ${link(move(1),"&gt;")}</span>
      <span class="yellow">SERRATEXT &nbsp; ${page}</span><span class="red">${longEnglishDate(day?.date)}</span></header>
      ${body}<footer>${footer}</footer></div>`;
    if (tvTitles[page]) {
      const links=tvLinks(page);
      const award=page===410 || page===420;
      const menu=links.map(([n,name])=>link(n,`<span class="red">${n}</span><span>${name}</span>`)).join("");
      return frame(`<main class="serra-index"><h1>${tvTitles[page]}</h1>
        <section class="${award?"awards":""}">${award?`<div>MANAGER OF THE ${page===410?"MONTH":"YEAR"} AWARDS</div>`:""}
        <nav style="--step:${page===310?40:page===300?60:page===400?30:80}px">${menu}</nav></section></main>`);
    }
    const cells=items=>items.map(x=>`<span>${esc(x)}</span>`).join("");
    const heading=items=>`<div class="serra-line">${cells(items)}</div>`;
    const team=id=>Engine.teamById(id)?.name||"";
    const list=(title,body,kind="",pager="")=>frame(`<main class="serra-list ${kind}"><h2>${esc(title)}</h2>${pager}${body}</main>`);
    const message=text=>`<p>${text}</p>`;
    const pager=(i,count)=>`<div class="serra-page"><button data-action="tvScroll" data-index="${i-1}" ${i?"":"disabled"}>&lt;</button>
        ${i+1} / ${count} <button data-action="tvScroll" data-index="${i+1}" ${i+1<count?"":"disabled"}>&gt;</button></div>`;
    const div=page%10-1, division=tvDivisions[div];
    if (page===316) return list("Playoff",message("Fixtures will appear here"));
    if (page===430 || page===431) return list(page===430?"England International Squad":"England Under 21 Squad",message("No Squad Has Been Selected Yet."));
    if (page===440) {
      const current=tr=>tr.round===game.currentRound && tr.season===game.season;
      const recent=(game.transferHistory||[]).filter(tr=>
        (current(tr) || (tr.round==null && tr.date===game.fixtures[game.currentRound]?.date)) &&
        (tr.fromId!=null || tr.fee!=null || / sold to | signed from /.test(tr.text||"")));
      const history=recent.concat((game.marketHistory||[]).filter(current));
      const index=state.tvIndex||0;
      const rows=history.slice(index*20,index*20+20).map(tr=>{
        const player=findPlayerAny(tr.newId ?? tr.playerId) || findPlayerAny(tr.playerId);
        const info=tr.fromId==null?esc(tr.text):cells([player?.surname||"----",team(tr.fromId)||"Free",team(tr.toId)||"----",money(tr.fee)]);
        return `<button class="serra-line" data-action="tvTransferDetail" data-player="${player?.id ?? tr.playerId}">${info}</button>`;
      }).join("");
      return list("Transfer This Week",heading(["Player","From","To","Cost"])+rows,"moves",pager(index,Math.max(1,Math.ceil(history.length/20))));
    }
    const league=Engine.divisionSchedule(game,div);
    if (!league) return list("",message("No information available"));
    if (page<330) {
      const index=state.tvIndex??Math.min(league.currentRound,league.fixtures.length-1);
      const fx=league.fixtures[index];
      if (!fx) return list("",message("Fixtures will appear here"));
      const rows=fx.pairs.map(({home,away})=>`<button class="serra-line" data-action="tvFixture" data-page="${page}" data-round="${fx.round}" data-date="${fx.date}" data-home="${home}" data-away="${away}">
        <span class="${home===game.teamId?"mine":""}">${esc(team(home))}</span><span>V</span><span class="${away===game.teamId?"mine":""}">${esc(team(away))}</span></button>`).join("");
      return list(division+" Fixtures",`<div class="serra-date">${longEnglishDate(fx.date)}</div>`+rows,"pairs",pager(index,league.fixtures.length));
    }
    if (page<340) {
      const fx=league.fixtures[league.currentRound-1];
      if (!fx?.results?.length) return list("",message("Results will appear here"));
      return list(division+" Results",`<div class="serra-date">${longEnglishDate(fx.date)}</div>`+
        resultRowsForDivision(div,currentTeam()).map((r,i)=>`<button class="serra-line" data-action="tvResultRow" data-index="${i}">${cells([r.home,r.score,r.away])}</button>`).join(""),"pairs");
    }
    const table=Engine.tableRows(game,div);
    const played=league.fixtures.filter(f=>f.results?.length);
    if (page<360) {
      const form=page>=350;
      const header=form?["","","Last 6 Games","Last 4 Homes","Last 4 Aways"]:["","","Pld","W","D","L","F","A","Pts"];
      const rows=table.map((r,i)=>{
        const id=r.team.id;
        const games=form?played.flatMap(f=>f.results.filter(m=>m.homeId===id||m.awayId===id)):[];
        const streak=side=>games.filter(m=>!side||m[side]===id).slice(side?-4:-6).map(m=>{
          const diff=(m.homeGoals-m.awayGoals)*(m.homeId===id?1:-1);
          return diff>0?"W":diff<0?"L":"D";
        }).join(" ");
        const data=form?[streak(),streak("homeId"),streak("awayId")]:[r.p,r.w,r.d,r.l,r.gf,r.ga,r.pts];
        const color=id===game.teamId?"yellow":!form&&i>=table.length-[3,3,4,1,0][div]?"red":"";
        return `<button class="serra-line ${color}" data-action="${form?"tvFormRow":"tvTableRow"}" data-page="${page}" data-team="${id}">${cells([i+1,r.team.name,...data])}</button>`;
      }).join("");
      return list(division+(form?" Current Form":" Tables"),heading(header)+rows,form?"form":"tables");
    }
    if (page<400) {
      const goals=page<370;
      const ids=new Set(table.map(r=>r.team.id));
      const players=DATA.players.concat(game.newPlayers||[]).filter(p=>ids.has(p.club)&&!game.playerState?.[p.id]?.leftClub).map(p=>({p,st:game.playerState?.[p.id]||{}}))
        .filter(({st})=>goals?st.goals>0:st.apps>0)
        .map(({p,st})=>({p,score:goals?st.goals:st.form??avg(p.attrs)})).sort((a,b)=>b.score-a.score);
      const rows=Array.from({length:20},(_,i)=>{
        const r=players[i];
        if (!r) return heading([i+1]);
        const breakdown=game.playerState[r.p.id].goalBreakdown;
        const split=breakdown?[breakdown.league,breakdown.cups,breakdown.europe]:["","",""];
        return `<button class="serra-line" data-action="tvPlayerDetail" data-player="${r.p.id}">${cells([i+1,r.p.surname+", "+r.p.first,team(r.p.club),...(goals?split:[]),r.score])}</button>`;
      }).join("");
      return list((goals?"Top scorers":"Top players")+" in the "+division,(goals?heading(["","","","League","Cups","Europe","Total"]):"")+rows,"rank");
    }
    const monthly=page<420;
    const periods=new Map();
    for (const fx of played) {
      const key=fx.date.slice(0,monthly?7:4);
      if (!periods.has(key)) periods.set(key,new Map());
      const scores=periods.get(key);
      for (const m of fx.results) for (const id of [m.homeId,m.awayId]) {
        const d=(m.homeGoals-m.awayGoals)*(id===m.homeId?1:-1);
        scores.set(id,(scores.get(id)||0)+(d>0?3:d===0?1:0));
      }
    }
    const awards=Array.from(periods,([key,scores])=>{
      const [id]=Array.from(scores).sort((a,b)=>b[1]-a[1])[0];
      return `<button class="serra-line" data-action="tvManagerRow" data-team="${id}">${cells([key,id===game.teamId?game.managerName:game.local?.clubs[id]?.managerName || Engine.teamById(id)?.manager,team(id)])}</button>`;
    }).join("");
    return list(division+" Manager of the "+(monthly?"Month":"Year"),awards||message("No Awards Yet"),"managers");
  }

  // ===================== Original USM2 match HUD & overlays =====================
  // Catalogue coordinates are in the original 640x480 screen space and are
  // multiplied by 3 for the 1920x1440 HD stage so every panel/button lines up
  // with the remastered MATCHSCR background.
  const WORLD = (v) => v * 3;
  const MPX = {
    white: "#fff7e8", dim: "#b9c6b7", yellow: "#ffd76a", gold: "#f4e804",
    cyan: "#8fe3e3", red: "#ff5a4a", blue: "#7fb2ff", green: "#9be07f", black: "#101010"
  };
  let matchScene = null;
  let cutsceneTimer = null;
  const PLAYER_INDEX = new Map((DATA.players || []).map((p) => [p.id, p]));
  const HUD_KIT_OVERRIDES = {
    "Arsenal": ["#d92a24", "#fff7e8"],
    "Aston Villa": ["#b3157e", "#fff7e8"],
    "Chelsea": ["#1f4fc4", "#fff7e8"],
    "Sheffield Wednesday": ["#e9e6da", "#101010"],
    "Nottingham Forest": ["#d92a24", "#fff7e8"],
    "Newcastle United": ["#222222", "#fff7e8"],
    "Wimbledon": ["#e8c22a", "#101010"],
    "Liverpool": ["#d92a24", "#fff7e8"],
    "Manchester United": ["#d92a24", "#fff7e8"],
    "Tottenham Hotspur": ["#e9e6da", "#101010"],
    "Everton": ["#1f4fc4", "#fff7e8"],
    "West Ham United": ["#8a1a34", "#fff7e8"],
    "Leeds United": ["#e9e6da", "#101010"],
    "Blackburn Rovers": ["#1f4fc4", "#fff7e8"],
    "Derby County": ["#e9e6da", "#101010"],
    "Southampton": ["#d92a24", "#fff7e8"]
  };
  const HUD_KIT_PALETTE = [
    ["#d92a24", "#fff7e8"], ["#1f4fc4", "#fff7e8"], ["#e9e6da", "#101010"],
    ["#e8c22a", "#101010"], ["#1f8a4c", "#fff7e8"], ["#8a1a34", "#fff7e8"],
    ["#232323", "#fff7e8"], ["#2a9fb8", "#fff7e8"], ["#7a2f9e", "#fff7e8"],
    ["#d96a20", "#fff7e8"], ["#2f55c9", "#fff7e8"], ["#f5f2e8", "#101010"]
  ];
  const TT_FORMATION_ORDER = [
    "4 1 5", "4 2 4", "4 3 3", "4 4 2", "4 5 1", "5 1 4", "5 2 3", "5 3 2",
    "5 4 1", "6 1 3", "6 2 2", "6 3 1", "3 1 6", "3 2 5", "3 3 4", "3 4 3",
    "3 5 2", "3 6 1"
  ];

  function matchBarKit(teamId, otherTeamId) {
    const team = Engine.teamById(teamId) || {};
    const key = team.name || "";
    let kit = HUD_KIT_OVERRIDES[key] || HUD_KIT_PALETTE[(Number(teamId) || 0) % HUD_KIT_PALETTE.length];
    if (otherTeamId != null) {
      const other = Engine.teamById(otherTeamId) || {};
      const otherKit = HUD_KIT_OVERRIDES[other.name || ""] || HUD_KIT_PALETTE[(Number(otherTeamId) || 0) % HUD_KIT_PALETTE.length];
      if (otherKit && otherKit[0] === kit[0]) kit = HUD_KIT_PALETTE.find((k) => k[0] !== otherKit[0]) || kit;
    }
    return kit;
  }
  function mfont(text, color, font, opts) {
    const safe = String(text == null ? "" : text);
    const f = font || "newfont8";
    const base = f === "titlefnt" ? { scale: 3, tracking: 4 }
      : f === "bigfont" ? { scale: 3, tracking: 1 }
      : f === "newfont" ? { scale: 3, tracking: 1.5 }
      : f === "smallfnt" ? { scale: 4, tracking: 1 }
      : { scale: 3, tracking: 1.5 };
    return pix(safe, f, Object.assign(base, opts || {}, { color: color || MPX.white }));
  }
  function mstyle(x, y, w, h) {
    return `left:${WORLD(x)}px;top:${WORLD(y)}px;width:${WORLD(w)}px;height:${WORLD(h)}px`;
  }
  function mbtn(label, attrs, variant, x, y, w, h, opts) {
    const o = opts || {};
    const color = o.color || (variant === "dark" ? "#8c9d8d" : MPX.white);
    const inner = o.raw ? label : mfont(label, color, o.font || "newfont8", o.fontOpts || {});
    return `<button type="button" class="u-btn ${variant || "green"} ${o.cls || ""}" ${attrs || ""} style="${mstyle(x, y, w, h)}${o.style || ""}">${inner}</button>`;
  }
  function findPlayerAny(id) {
    if (id == null) return null;
    const num = Number(id);
    if (PLAYER_INDEX.has(num)) return PLAYER_INDEX.get(num);
    const np = state.game && state.game.newPlayers ? state.game.newPlayers.find((p) => Number(p.id) === num) : null;
    return np || null;
  }
  function playerDisplayName(p) { return p ? `${p.first || ""} ${p.surname || ""}`.trim() : "Unknown"; }
  function playerSurname(p) { return p ? (p.surname || p.first || "Unknown") : "Unknown"; }
  function playerCardAttrs(p) {
    const st = state.game && state.game.playerState ? state.game.playerState[p.id] : null;
    const boosts = st && Array.isArray(st.attrBoosts) ? st.attrBoosts : [];
    const out = [];
    for (let i = 0; i < 10; i++) {
      const base = p.attrs && Number.isFinite(p.attrs[i]) ? p.attrs[i] : 0;
      out.push(Math.round(base + (Number(boosts[i]) || 0)));
    }
    return out;
  }
  function matchSideOf(m, teamId) { return Number(teamId) === Number(m.homeId) ? "home" : "away"; }
  function liveRatingBase(m) { return m && m.live ? 45 : 50; }
  function liveRatingsSnapshot(m, minute) {
    const out = { home: [], away: [] };
    if (!m) return out;
    for (const side of ["home", "away"]) {
      const rows = (m.ratings && m.ratings[side]) || [];
      out[side] = rows.map((r) => ({
        id: r.id, name: r.name, role: r.role,
        rating: minute >= 90 || !m.live ? (Number(r.rating) || 0) : liveRatingBase(m),
        goals: 0, assists: 0, yellow: 0, red: 0, injured: 0
      }));
    }
    if (minute >= 90 || !m.live || minute===m.possessionFrames?.length) {
      for (const side of ["home", "away"]) {
        const rows = (m.ratings && m.ratings[side]) || [];
        out[side] = rows.map((r) => ({
          id: r.id, name: r.name, role: r.role, rating: Number(r.rating) || 0,
          goals: r.goals || 0, assists: r.assists || 0,
          yellow: r.yellow || 0, red: r.red || 0, injured: r.injured || 0
        }));
      }
      return out;
    }
    for (const e of m.events || []) {
      if (e.minute > minute) continue;
      const side = e.teamId === m.homeId ? "home" : (e.teamId === m.awayId ? "away" : null);
      if (!side) continue;
      if (e.type === "goal") {
        const scorer = out[side].find((r) => r.id === e.playerId);
        if (scorer) { scorer.goals++; scorer.rating += 4; }
        if (e.assistId) { const a = out[side].find((r) => r.id === e.assistId); if (a) { a.assists++; a.rating += 2; } }
      } else if (e.type === "yellow") {
        const p = out[side].find((r) => r.id === e.playerId); if (p) { p.yellow++; p.rating -= 1; }
      } else if (e.type === "red") {
        const p = out[side].find((r) => r.id === e.playerId); if (p) { p.red++; p.rating -= 3; }
      } else if (e.type === "injury") {
        const p = out[side].find((r) => r.id === e.playerId); if (p) { p.injured++; p.rating -= 2; }
      } else if (e.kind === "save") {
        const opp = side === "home" ? "away" : "home";
        const k = out[opp].find((r) => r.role === "GK"); if (k) k.rating += 1;
      } else if (e.kind === "offside") {
        const p = out[side].find((r) => r.id === e.playerId); if (p) p.rating -= 1;
      }
    }
    return out;
  }
  function playerLiveRating(m, teamId, playerId, minute) {
    if (!m) return null;
    const side = matchSideOf(m, teamId);
    const snap = liveRatingsSnapshot(m, minute);
    const row = snap[side].find((r) => r.id === Number(playerId));
    return row ? Math.max(15, Math.min(100, Math.round(row.rating))) : null;
  }
  function matchLineupPlayers(teamId) {
    return Engine.getLineup(state.game, Number(teamId));
  }
  function matchBenchPlayers(teamId, count) {
    const line = Engine.getLineup(state.game, Number(teamId));
    const ids = new Set(line.map((p) => p.id));
    for (const id of state.liveMatch?.withdrawn || []) ids.add(id);
    const squad = Engine.getSquad(Number(teamId), 40, state.game).filter((p) => !ids.has(p.id));
    const avail = squad.filter((p) => {
      const st = state.game.playerState ? state.game.playerState[p.id] : null;
      return !(st && (Number(st.injuredWeeks) > 0 || Number(st.suspendedWeeks) > 0));
    });
    return avail.slice(0, count || 3);
  }
  function matchSquadRows(teamId, count) {
    const line = matchLineupPlayers(teamId);
    const bench = matchBenchPlayers(teamId, count || 3);
    return line.concat(bench).slice(0, 11 + (count || 3)).map((p, i) => ({ p, no: i + 1, starter: i < 11 }));
  }
  function matchClockLabel(minute) { return minute > 90 ? "ET: "+minute : "Time: " + Math.max(0, Math.floor(minute)); }

  function readyLabel(text, color, font) {
    return `<span class="ready-label${color === "#101010" ? " dark-ink" : ""}${font === "titlefnt" ? " dos-heading" : ""}">${esc(text)}</span>`;
  }

  function hdAwayKit(home, away) {
    return home[0] === away[0] ? [home[1],home[0]] : away;
  }
  function matchScoreStripHtml(m, score, clockText, phase) {
    const homeTeam = Engine.teamById(m.homeId) || {};
    const awayTeam = Engine.teamById(m.awayId) || {};
    const hk = matchBarKit(m.homeId, m.awayId);
    const ak = matchBarKit(m.awayId, m.homeId);
    const hdAway = hdAwayKit(hk,ak);
    const venue = homeTeam.stadium || "The Stadium";
    const ready = ["details", "pre", "setup"].includes(phase);
    const label = ready ? readyLabel : mfont;
    const drawScore = (val, id, color) => phase === "details" ? "" :
      `<span class="u-score-digits" id="${id}">${ready ? readyLabel(String(val), color) : mfont(String(val), "#fffbe8", "bigfont", { scale: 2.3, tracking: 0 })}</span>`;
    return `<div class="u-scorestrip${ready ? " match-ready" : ""}">
        <div class="u-team-bar home" style="${mstyle(1, 360, 179, 20)};background:${hk[0]}">
          <button type="button" class="u-team-name u-team-link" data-action="liveScoreTeamProfile" data-team="${m.homeId != null ? m.homeId : ""}" title="Open manager profile" style="color:${hk[1]}">${label((ready ? "> " : "") + (homeTeam.name || m.homeName || "Home"), hk[1], "newfont8", { scale: 2.5, tracking: 1 })}</button>
          ${drawScore(score.home, "liveHomeScore", hk[1])}
        </div>
        <div class="u-team-bar away" style="${mstyle(180, 360, 180, 20)};background:${ak[0]};--away-bg:${hdAway[0]};--away-ink:${hdAway[1]}">
          <button type="button" class="u-team-name u-team-link" data-action="liveScoreTeamProfile" data-team="${m.awayId != null ? m.awayId : ""}" title="Open manager profile" style="color:${ak[1]}">${label("< " + (awayTeam.name || m.awayName || "Away"), ak[1], "newfont8", { scale: 2.5, tracking: 1 })}</button>
          ${drawScore(score.away, "liveAwayScore", ak[1])}
        </div>
        <div class="u-comp-bar" style="${mstyle(361, 360, 279, 20)}">
          <span class="u-venue">${label("At " + venue, MPX.white, "newfont8", { scale: 2.5, tracking: 1 })}</span>
          <span class="u-clock" id="liveClock">${label(clockText, MPX.white, "newfont8", { scale: 2.5, tracking: 1 })}</span>
        </div>
      </div>`;
  }

  function matchPlayBarHtml(live, phase) {
    const isLive = phase === "live" || phase === "ft";
    const button = isLive ? mbtn : readyButton;
    const spLabel = live && Number(live.speed) >= 8 ? "X8" : live && Number(live.speed) === 4 ? "X4" : live && Number(live.speed) === 2 ? "X2" : "Norm";
    const pauseLabel = live && live.paused ? "Start" : "Pause";
    const replayDisabled = !isLive;
    const pauseDisabled = !isLive;
    let html = `<div class="u-bottom-strip left" style="${mstyle(0, 449, 360, 31)}"></div>`;
    let buttons = "";
    if (phase === "setup") {
      buttons += button("Kick Off", 'data-action="setupKickOff"', "blue", 6, 455, 112, 18)
        + button("Instant", 'data-action="instantSim"', "blue", 124, 455, 112, 18)
        + button("Cancel", 'data-action="cancelMatch"', "blue", 242, 455, 113, 18);
    } else {
      buttons += button(pauseLabel, 'data-action="toggleLivePause"', "blue", 6, 455, 58, 18, { cls: pauseDisabled ? "is-idle" : "" })
        + button("Replay", 'data-action="openReplay"', "blue", 74, 455, 58, 18, { cls: replayDisabled ? "is-disabled" : "", color: replayDisabled ? "#8fa0ad" : MPX.white })
        + button("Numbers", 'data-action="toggleNumbers"', "blue", 141, 455, 58, 18, { cls: live && live.numbers ? "is-on" : "" })
        + `<button type="button" class="u-btn grey u-arrow" data-action="speedDown" style="${mstyle(213, 457, 15, 14)}" aria-label="Slower">${mfont("<", MPX.yellow, "newfont8", { scale: 2.4, tracking: 0 })}</button>`
        + `<div class="u-speed-label" style="${mstyle(228, 457, 41, 14)}">${(isLive ? mfont : readyLabel)(spLabel, MPX.white, "newfont8", { scale: 2.5, tracking: 1 })}</div>`
        + `<button type="button" class="u-btn grey u-arrow" data-action="speedUp" style="${mstyle(269, 457, 15, 14)}" aria-label="Faster">${mfont(">", MPX.yellow, "newfont8", { scale: 2.4, tracking: 0 })}</button>`
        + (phase === "details" ? "" : button("Subs", 'data-action="requestSub"', "blue", 296, 455, 58, 18, { cls: live && live.subsRequested ? "is-on" : "" }));
    }
    if (phase === "pre") {
      html += `<div class="u-bottom-strip right" style="${mstyle(360, 449, 280, 31)}"></div>`;
      buttons += button("None", 'data-action="preMode" data-mode="none"', (live && live.preMode === "none") ? "red" : "blue", 372, 455, 123, 19)
        + button("Team Talk", 'data-action="preMode" data-mode="teamTalk"', (live && live.preMode !== "none") ? "red" : "blue", 506, 455, 123, 19);
    }
    return html + buttons;
  }

  function trackedPlayerInfo(live, m) {
    if (live && live.cutscene && live.cutscene.player) {
      return { no: live.cutscene.playerNo || "", name: live.cutscene.player, side: live.cutscene.side || null, index: live.cutscene.index != null ? live.cutscene.index : null };
    }
    if (state.matchSelectedPlayer) {
      const sel = state.matchSelectedPlayer;
      const teamId = sel.side === "home" ? m.homeId : m.awayId;
      const lineup = matchLineupPlayers(teamId);
      const p = lineup[sel.index];
      if (p) return { no: sel.index + 1, name: playerDisplayName(p), side: sel.side, index: sel.index };
    }
    if (matchScene && matchScene.tracked) {
      const side = matchScene.tracked.team === 0 ? "home" : "away";
      const teamId = side === "home" ? m.homeId : m.awayId;
      const lineup = matchLineupPlayers(teamId);
      const idx = Math.max(0, Math.min(10, matchScene.tracked.index));
      const p = lineup[idx];
      if (p) return { no: idx + 1, name: playerDisplayName(p), side, index: idx };
    }
    const userTeamId = state.game ? state.game.teamId : m.homeId;
    const side = matchSideOf(m, userTeamId);
    const lineup = matchLineupPlayers(userTeamId);
    const p = lineup[8] || lineup[0];
    return p ? { no: (lineup.indexOf(p) + 1), name: playerDisplayName(p), side, index: lineup.indexOf(p) } : null;
  }

  function matchLeftBlockHtml(live, m, phase, minute) {
    const commentary = live && live.commentaryLine ? live.commentaryLine : "";
    const tracked = phase === "live" || phase === "ft" ? trackedPlayerInfo(live, m) : null;
    const statusText = tracked ? `${tracked.no != null ? tracked.no + " " : ""}${tracked.name}` : "";
    return `<div class="u-left-block" style="${mstyle(0, 382, 360, 67)}">
        <div class="u-commentary" id="liveCommentary">${commentary ? mfont(commentary, MPX.white, "newfont8", { scale: 2.5, tracking: 1 }) : ""}</div>
        <div class="u-divider" style="${mstyle(0, 51, 360, 1)}"></div>
        <div class="u-status" id="liveStatus">${statusText ? mfont(statusText, MPX.white, "newfont8", { scale: 2.5, tracking: 1 }) : ""}</div>
      </div>`;
  }

  function readyButton(label, attrs, variant, x, y, w, h, opts) {
    return mbtn(readyLabel(label), attrs, variant, x, y, w, h, { ...opts, raw: true });
  }

  function preKickoffPanelHtml() {
    return `<div class="u-right-panel" style="${mstyle(361, 381, 279, 68)}"></div>`
      + readyButton("Setup", 'data-action="preSetup"', "green", 372, 388, 123, 19)
      + readyButton("Instant", 'data-action="instantSim"', "green", 506, 388, 123, 19)
      + readyButton("Kick Off", 'data-action="preKickOff"', "green", 372, 411, 123, 19)
      + readyButton("Cancel", 'data-action="preCancel"', "green", 506, 411, 123, 19)
      + `<div class="u-indiv-label" style="${mstyle(361, 431, 279, 17)}">${readyLabel("Individual Instructions")}</div>`;
  }

  const matchOrders=["Normal","Up","Back","Left","Right","Man 2 Man"];

  function matchInstruction(live,playerId) {
    return live.instructions?.[playerId] ?? state.game.tactics.individualInstructions?.[playerId] ?? "Normal";
  }

  function instructionCardHtml(live, m, phase, minute) {
    const sel = state.matchSelectedPlayer;
    if (!sel) return `<div class="u-right-panel" style="${mstyle(360, 382, 280, 98)}"></div>`;
    const teamId = sel.side === "home" ? m.homeId : m.awayId;
    const lineup = matchLineupPlayers(teamId);
    const p = lineup[sel.index];
    if (!p) return `<div class="u-right-panel" style="${mstyle(360, 382, 280, 98)}"></div>`;
    const no = sel.index + 1;
    const readOnly = sel.side !== matchSideOf(m, state.game.teamId);
    const attrs = playerCardAttrs(p);
    const pf = phase === "live" || phase === "ft" ? (playerLiveRating(m, teamId, p.id, minute) != null ? playerLiveRating(m, teamId, p.id, minute) : "--") : "--";
    const labels = ["KP", "TK", "PS", "SH", "PC", "TH", "ST", "IN", "BC", "FT", "PF"];
    const vals = attrs.concat([pf]);
    const cardRows = (cls) => labels.map((lab, i) => `<span class="u-cd-col">${mfont(lab, cls === "head" ? MPX.white : MPX.white, "newfont8", { scale: 2.1, tracking: 0.5 })}</span>`).join("");
    const colX = (i) => 366 + i * 23.6;
    let html = `<div class="u-right-panel tall" style="${mstyle(360, 382, 280, 98)}"></div>`;
    html += `<div class="u-cd-name" style="${mstyle(363, 386, 272, 10)}">${mfont(`${no}   ${playerDisplayName(p)}`, MPX.white, "newfont8", { scale: 2.5, tracking: 1.2 })}</div>`;
    if (live && live.markMode && !readOnly) {
      html += `<div class="u-cd-mark" style="${mstyle(366, 397, 270, 12)}">${mfont("Select Player To Mark", MPX.white, "newfont8", { scale: 2.5, tracking: 1.2 })}</div>`;
      return html;
    }
    html += `<div class="u-cd-row" style="${mstyle(363, 397, 272, 10)}">${labels.map((lab, i) => `<span style="left:${WORLD(colX(i) - 363)}px">${mfont(lab, MPX.white, "newfont8", { scale: 2.05, tracking: 0.2 })}</span>`).join("")}</div>`;
    html += `<div class="u-cd-row" style="${mstyle(363, 408, 272, 10)}">${vals.map((val, i) => `<span style="left:${WORLD(colX(i) - 363)}px">${mfont(String(val), i === 10 ? MPX.cyan : MPX.white, "newfont8", { scale: 2.05, tracking: 0.2 })}</span>`).join("")}</div>`;
    if (!readOnly) {
      const instr=matchOrders.indexOf(matchInstruction(live,p.id));
      const marked=instr===5;
      const active = (ix) => (ix === 5 ? (live && live.markMode) || marked : instr === ix) ? "red" : "green";
      html += mbtn("Norm", `data-action="setInstr" data-instr="0"`, active(0), 368, 431, 84, 14, { fontOpts: { scale: 2.6 } });
      html += mbtn("Up", `data-action="setInstr" data-instr="1"`, active(1), 459, 431, 83, 14, { fontOpts: { scale: 2.6 } });
      html += mbtn("Back", `data-action="setInstr" data-instr="2"`, active(2), 550, 431, 83, 14, { fontOpts: { scale: 2.6 } });
      html += mbtn("Man 2 Man", `data-action="setInstr" data-instr="5"`, active(5), 368, 456, 84, 14, { fontOpts: { scale: 2.5 } });
      html += mbtn("Left", `data-action="setInstr" data-instr="3"`, active(3), 459, 456, 83, 14, { fontOpts: { scale: 2.6 } });
      html += mbtn("Right", `data-action="setInstr" data-instr="4"`, active(4), 550, 456, 83, 14, { fontOpts: { scale: 2.6 } });
    }
    return html;
  }

  function cutsceneHtml(live) {
    const c = live && live.cutscene;
    if (!c) return "";
    return `<div class="u-cutscene-pip" style="${mstyle(273, 104, 91, 92)}"><img src="${esc(c.portrait)}" alt=""></div>`
      + `<div class="u-right-panel" style="${mstyle(360, 382, 280, 67)}"></div>`
      + cutsceneLinesHtml(c);
  }
  function cutsceneLinesHtml(c) {
    if (!c || !Array.isArray(c.lines)) return "";
    let html = "";
    let y = 386;
    c.lines.forEach((line, i) => {
      const gap = (line.t === "YELLOW CARD" || line.t === "RED CARD" || line.t === "Caught Offside") ? 4 : 0;
      html += `<div class="u-cut-line" style="${mstyle(368, y + gap, 265, 10)}">${mfont(line.t, line.c || MPX.white, "newfont8", { scale: 2.5, tracking: 1.1 })}</div>`;
      y += 11 + gap;
    });
    return html;
  }

  function liveMoreButtonHtml(phase) {
    if (phase !== "live" && phase !== "ft") return "";
    return `<button type="button" class="u-more-btn" data-action="liveMore" style="${mstyle(617, 434, 20, 11)}" title="Match menu">${mfont("...", MPX.dim, "newfont8", { scale: 2.1, tracking: 0.5 })}</button>`;
  }

  function teamTalkDiscPositions(label) {
    const table = (typeof window !== "undefined" && window.USM2_FORMATIONS) || {};
    const norm = (s) => String(s || "").replace(/\x00.*$/, "").trim();
    const entry = Object.keys(table).map((k) => table[k]).find((e) => e && norm(e.label) === norm(label));
    if (entry && Array.isArray(entry.slots) && entry.slots.length >= 11) {
      return entry.slots.slice(0, 11).map(([rx, ry]) => ({ x: 44 + rx * 0.65, y: 94 + (ry - 16) * 1.22 }));
    }
    return Engine.formationPositions(label).map((p) => ({ x: 44 + (p.x / 100) * 400 * 0.65, y: 94 + ((p.y / 100) * 212 - 16) * 1.22 }));
  }

  function teamTalkOverlayHtml(live, m, minute) {
    const t = currentTeam();
    const game = state.game;
    const formation = (game.tactics && game.tactics.formation) || "4 4 2";
    const lineup = matchLineupPlayers(t.id);
    const bench = matchBenchPlayers(t.id, 3);
    const positions = teamTalkDiscPositions(formation);
    const tactics = game.tactics || {};
    const captainId = tactics.captainId != null ? Number(tactics.captainId) : null;
    const fkId = tactics.fkTakerId != null ? Number(tactics.fkTakerId) : null;
    const cornerId = tactics.cornerTakerId != null ? Number(tactics.cornerTakerId) : null;
    const penId = tactics.penaltyTakerId != null ? Number(tactics.penaltyTakerId) : null;
    const nameOfId = (id) => {
      if (id == null) return "Any";
      const p = lineup.find((x) => x.id === id) || findPlayerAny(id);
      return p ? playerDisplayName(p) : "Any";
    };
    const mind = tactics.mentality || "balanced";
    const styleLabel = mind === "attacking" ? "Attacking" : mind === "defensive" ? "Defensive" : "Normal";
    const passingLabel = tactics.passing === "long" ? "Long Ball" : "Passing";
    const tackling = tactics.tackling || "normal";
    const tacklingLabel = tackling === "soft" ? "Soft Tackling" : tackling === "hard" ? "Hard Tackling" : "Normal Tackling";
    const winBonus = Number(tactics.winBonus) || 0;
    const selectMode = state.ttSelectMode || null;
    const selBtnCls = (mode) => selectMode === mode ? "red" : "green";
    let html = "";
    // Title bar + body
    html += `<div class="u-tt-shell">`;
    html += `<div class="u-titlebar" style="${mstyle(16, 60, 608, 25)}">${mfont("Team Talk - " + t.name, MPX.yellow, "titlefnt", { scale: 2.4, tracking: 3 })}</div>`;
    html += `<div class="u-tt-body" style="${mstyle(16, 85, 608, 323)}"></div>`;
    // Left formation pitch panel
    html += `<div class="u-tt-pitch" style="${mstyle(20, 88, 208, 232)}"></div>`;
    html += `<svg class="u-tt-lines" style="${mstyle(20, 88, 208, 232)}" viewBox="0 0 208 260" preserveAspectRatio="none" aria-hidden="true">
      <rect x="2" y="2" width="204" height="256" fill="none" stroke="#f4f7ee" stroke-width="1.4"/>
      <line x1="104" y1="2" x2="104" y2="258" stroke="#f4f7ee" stroke-width="1.2"/>
      <circle cx="104" cy="130" r="26" fill="none" stroke="#f4f7ee" stroke-width="1.2"/>
      <rect x="2" y="78" width="34" height="104" fill="none" stroke="#f4f7ee" stroke-width="1.2"/>
      <rect x="172" y="78" width="34" height="104" fill="none" stroke="#f4f7ee" stroke-width="1.2"/>
      <rect x="2" y="108" width="12" height="44" fill="none" stroke="#f4f7ee" stroke-width="1.2"/>
      <rect x="194" y="108" width="12" height="44" fill="none" stroke="#f4f7ee" stroke-width="1.2"/>
    </svg>`;
    positions.forEach((pos, i) => {
      const p = lineup[i];
      const px = pos.x;
      const py = pos.y;
      const full = p ? playerDisplayName(p) : "?";
      const sur = p ? playerSurname(p) : "?";
      const ring = state.ttSelectRing === i ? " selected" : "";
      html += `<button type="button" class="u-tt-disc-wrap${ring}" data-action="ttSelectPlayer" data-index="${i}" style="${mstyle(px - 18, py - 7, 44, 26)}" title="${esc(full)}">
        <span class="u-tt-disc d${i}">${mfont(String(i + 1), MPX.white, "newfont8", { scale: 1.5, tracking: 0 })}</span>
        <span class="u-tt-disc-label"><span class="short">${mfont(sur, MPX.white, "newfont8", { scale: 1.7, tracking: 0.4 })}</span><span class="full">${mfont(full, MPX.yellow, "newfont8", { scale: 1.7, tracking: 0.4 })}</span></span>
      </button>`;
    });
    html += `<div class="u-tt-subs-head" style="${mstyle(78, 321, 120, 11)}">${mfont("Subs", MPX.white, "newfont8", { scale: 2.3, tracking: 1 })}</div>`;
    bench.forEach((p, i) => {
      html += `<div class="u-tt-sub-line" style="${mstyle(55, 334 + i * 14, 160, 11)}">${mfont(playerDisplayName(p), MPX.white, "newfont8", { scale: 2.2, tracking: 0.8 })}</div>`;
    });
    // Middle column buttons
    html += mbtn("Select Captain...", 'data-action="ttMode" data-mode="captain"', selBtnCls("captain"), 273, 85, 152, 16, { fontOpts: { scale: 2.4, tracking: 0.8 } });
    html += `<div class="u-tt-val" style="${mstyle(273, 103, 152, 11)}">${mfont(captainId != null ? nameOfId(captainId) : (lineup[5] ? playerDisplayName(lineup[5]) : "Any"), MPX.white, "newfont8", { scale: 2.4, tracking: 0.8 })}</div>`;
    html += mbtn("Select Free Kick Taker...", 'data-action="ttMode" data-mode="fk"', selBtnCls("fk"), 273, 122, 152, 16, { fontOpts: { scale: 2.25, tracking: 0.4 } });
    html += `<div class="u-tt-val" style="${mstyle(273, 140, 152, 11)}">${mfont(fkId != null ? nameOfId(fkId) : "Any", MPX.white, "newfont8", { scale: 2.4, tracking: 0.8 })}</div>`;
    html += mbtn("Select Corner Taker...", 'data-action="ttMode" data-mode="corner"', selBtnCls("corner"), 273, 159, 152, 16, { fontOpts: { scale: 2.3, tracking: 0.4 } });
    html += `<div class="u-tt-val" style="${mstyle(273, 177, 152, 11)}">${mfont(cornerId != null ? nameOfId(cornerId) : "Any", MPX.white, "newfont8", { scale: 2.4, tracking: 0.8 })}</div>`;
    html += mbtn("Select Penalty Taker...", 'data-action="ttMode" data-mode="penalty"', selBtnCls("penalty"), 273, 196, 152, 16, { fontOpts: { scale: 2.3, tracking: 0.4 } });
    html += `<div class="u-tt-val" style="${mstyle(273, 214, 152, 11)}">${mfont(penId != null ? nameOfId(penId) : "Any", MPX.white, "newfont8", { scale: 2.4, tracking: 0.8 })}</div>`;
    html += `<div class="u-tt-label" style="${mstyle(273, 224, 152, 10)}">${mfont("Win Bonus", MPX.white, "newfont8", { scale: 2.3, tracking: 0.8 })}</div>`;
    [[10, 278, 32], [30, 323, 32], [50, 367, 33]].forEach(([pct, bx, bw]) => {
      html += mbtn(pct + "%", `disabled data-action="ttWinBonus" data-pct="${pct}"`, winBonus === pct ? "red" : "dark", bx, 233, bw, 14, { fontOpts: { scale: 2.2, tracking: 0.5 } });
    });
    html += mbtn("Individual Tactics...", 'data-action="ttIndividual"', "dark", 273, 260, 152, 16, { fontOpts: { scale: 2.3, tracking: 0.5 } });
    html += mbtn("Offside Trap", 'data-action="ttOffside"', live && live.offsideTrap ? "red" : "green", 273, 315, 152, 15, { fontOpts: { scale: 2.4, tracking: 0.6 } });
    html += mbtn("Style: " + styleLabel, 'data-action="ttCycleStyle"', "green", 273, 338, 152, 16, { fontOpts: { scale: 2.4, tracking: 0.6 } });
    html += mbtn(passingLabel, 'data-action="ttTogglePassing"', "green", 273, 362, 152, 16, { fontOpts: { scale: 2.4, tracking: 0.6 } });
    html += mbtn(tacklingLabel, 'data-action="ttCycleTackling"', "green", 273, 386, 152, 16, { fontOpts: { scale: 2.4, tracking: 0.6 } });
    // Right column
    html += `<div class="u-tt-label center" style="${mstyle(464, 86, 158, 10)}">${mfont("Current Formation", MPX.white, "newfont8", { scale: 2.2, tracking: 0.6 })}</div>`;
    html += `<div class="u-tt-form-box" style="${mstyle(465, 98, 156, 20)}">${mfont(formation, MPX.white, "newfont8", { scale: 2.6, tracking: 1.2 })}</div>`;
    html += mbtn("Select Formation...", 'data-action="ttOpenFormation"', "green", 472, 122, 148, 16, { fontOpts: { scale: 2.3, tracking: 0.5 } });
    html += `<div class="u-tt-label center" style="${mstyle(464, 142, 158, 10)}">${mfont("Moves Selected", MPX.white, "newfont8", { scale: 2.2, tracking: 0.6 })}</div>`;
    html += `<div class="u-tt-listbox" style="${mstyle(465, 158, 156, 90)}"></div>`;
    html += mbtn("Select Move...", 'data-action="ttNoMove"', "dark", 472, 256, 148, 16, { fontOpts: { scale: 2.3, tracking: 0.5 } });
    html += `<div class="u-tt-label center" style="${mstyle(464, 276, 158, 10)}">${mfont("Set Pieces Selected", MPX.white, "newfont8", { scale: 2.2, tracking: 0.6 })}</div>`;
    html += `<div class="u-tt-listbox" style="${mstyle(465, 290, 156, 100)}"></div>`;
    html += mbtn("Select Set Piece...", 'data-action="ttNoSetPiece"', "dark", 472, 386, 148, 16, { fontOpts: { scale: 2.25, tracking: 0.4 } });
    html += `</div>`;
    // Footer blue bar
    html += `<div class="u-tt-footer" style="${mstyle(0, 408, 640, 33)}"></div>`;
    html += mbtn("Select Team", 'data-action="ttOpenTeamSel"', "blue", 38, 415, 109, 24);
    html += mbtn("Exit", 'data-action="ttExit"', "blue", 494, 415, 113, 24);
    if (state.ttFormationDialog && state.ttFormationDialog.open) {
      html += `<div class="u-layer" style="z-index:30">${formationDialogHtml()}</div>`;
    }
    html += `</div>`;
    return html;
  }

  function formationDialogHtml() {
    const dlg = state.ttFormationDialog || { open: true, selected: (state.game.tactics && state.game.tactics.formation) || "4 4 2", scroll: 0 };
    const currentLabel = dlg.selected || (state.game.tactics && state.game.tactics.formation) || "4 4 2";
    const list = TT_FORMATION_ORDER;
    const scroll = Math.max(0, Math.min(Math.max(0, list.length - 10), Number(dlg.scroll) || 0));
    const rows = list.slice(scroll, scroll + 10);
    let html = `<div class="u-dialog-backdrop" style="${mstyle(172, 104, 296, 276)}"></div>`;
    html += `<div class="u-tt-body u-dialog-body" style="${mstyle(172, 126, 296, 252)}"></div>`;
    html += `<div class="u-titlebar" style="${mstyle(181, 106, 279, 24)}">${mfont("Select Formation", MPX.yellow, "titlefnt", { scale: 2.1, tracking: 3 })}</div>`;
    html += `<div class="u-dlg-heading" style="${mstyle(172, 134, 296, 12)}">${mfont("Current Formation : " + currentLabel, MPX.white, "newfont8", { scale: 2.4, tracking: 0.9 })}</div>`;
    html += `<div class="u-dlg-list" style="${mstyle(183, 155, 271, 188)}"></div>`;
    rows.forEach((label, i) => {
      const sel = label === currentLabel;
      html += `<button type="button" class="u-dlg-row${sel ? " selected" : ""}" data-action="ttFormationRow" data-label="${esc(label)}" style="${mstyle(188, 158 + i * 18.6, 240, 18)}">${mfont(label, sel ? MPX.yellow : MPX.white, "newfont8", { scale: 2.5, tracking: 1.5 })}</button>`;
    });
    html += `<button type="button" class="u-dlg-arrow up" data-action="ttFormationScroll" data-dir="-1" style="${mstyle(444, 158, 10, 11)}">${mfont("^", MPX.yellow, "newfont8", { scale: 2.1, tracking: 0 })}</button>`;
    html += `<button type="button" class="u-dlg-arrow down" data-action="ttFormationScroll" data-dir="1" style="${mstyle(444, 331, 10, 11)}">${mfont("v", MPX.yellow, "newfont8", { scale: 2.1, tracking: 0 })}</button>`;
    html += `<div class="u-dlg-footer" style="${mstyle(172, 352, 296, 26)}"></div>`;
    html += mbtn("OK", 'data-action="ttFormationOk"', "blue", 190, 355, 72, 21);
    html += mbtn("Cancel", 'data-action="ttFormationCancel"', "blue", 372, 355, 71, 21);
    return html;
  }

  function teamSelectionOverlayHtml(live, m, minute) {
    const t = currentTeam();
    const rows = matchSquadRows(t.id, 3);
    const sel = state.matchSubSel != null ? Number(state.matchSubSel) : null;
    const swapMode = !!state.matchSwapMode;
    const confirm = state.matchSubConfirm || null;
    const userSide = matchSideOf(m, t.id);
    const attrsLabels = ["KP", "TA", "PS", "SH", "PC", "TH", "ST", "IN", "BC", "FT", "PF", "MT"];
    const snapshot = (state.liveMatch && (state.liveMatch.phase === "live" || state.liveMatch.phase === "ft")) ? liveRatingsSnapshot(m, state.liveMatch.phase === "ft" ? 90 : minute) : null;
    let html = `<div class="u-ts-shell">`;
    html += `<div class="u-ts-panel" style="${mstyle(20, 72, 600, 333)}"></div>`;
    html += `<div class="u-ts-title" style="${mstyle(20, 72, 600, 24)}">${mfont("Team Selection - " + t.name, MPX.yellow, "titlefnt", { scale: 2.4, tracking: 3 })}</div>`;
    html += `<div class="u-ts-table" style="${mstyle(20, 96, 458, 234)}"></div>`;
    html += `<div class="u-ts-row u-ts-head" style="${mstyle(20, 99, 458, 17)}">`
      + `<span class="c-no">${mfont("No", MPX.white, "newfont8", { scale: 2.2, tracking: 0.4 })}</span>`
      + `<span class="c-player">${mfont("Player", MPX.white, "newfont8", { scale: 2.2, tracking: 0.4 })}</span>`
      + attrsLabels.map((lab) => `<span class="c-attr">${mfont(lab, MPX.white, "newfont8", { scale: 2.1, tracking: 0.2 })}</span>`).join("")
      + `</div>`;
    rows.forEach((row, i) => {
      const p = row.p;
      const st = state.game.playerState ? state.game.playerState[p.id] : null;
      const boosts = st && Array.isArray(st.attrBoosts) ? st.attrBoosts : [];
      const vals = [];
      for (let a = 0; a < 10; a++) {
        const base = p.attrs && Number.isFinite(p.attrs[a]) ? p.attrs[a] : 0;
        vals.push(Math.round(base + (Number(boosts[a]) || 0)));
      }
      let pf = 0;
      if (snapshot && row.starter) {
        const r = snapshot[userSide].find((x) => x.id === p.id);
        pf = r ? Math.round(r.rating) : 0;
      }
      vals.push(pf, 0);
      const selected = sel === i;
      const nameColor = row.starter ? MPX.white : MPX.dim;
      html += `<button type="button" class="u-ts-row u-ts-player${selected ? " selected" : ""}${row.starter ? "" : " sub"}" data-action="teamSelRow" data-row="${i}" style="${mstyle(20, 122 + i * 11, 458, 11)}">`
        + `<span class="c-no">${mfont(String(row.no), nameColor, "newfont8", { scale: 2.0, tracking: 0.2 })}</span>`
        + `<span class="c-player">${mfont(`${p.surname || ""}, ${p.first || ""}`, nameColor, "newfont8", { scale: 2.0, tracking: 0.2 })}</span>`
        + vals.map((v) => `<span class="c-attr">${mfont(String(v), nameColor, "newfont8", { scale: 2.0, tracking: 0.2 })}</span>`).join("")
        + `</button>`;
    });
    // Right red action column
    html += `<div class="u-ts-side" style="${mstyle(478, 100, 142, 304)}"></div>`;
    html += mbtn("Swap Position", 'data-action="teamSelSwap"', swapMode ? "blue" : "red", 486, 147, 130, 27, { fontOpts: { scale: 2.4, tracking: 0.8 } });
    [["View", 182], ["Asst Manager", 218], ["Injuries", 255], ["Team Talk", 292], ["Start Match", 330]].forEach(([lab, yy]) => {
      html += mbtn(lab, "", "dark", 486, yy, 130, 24, { fontOpts: { scale: 2.2, tracking: 0.5 }, cls: "is-disabled" });
    });
    html += mbtn("Exit", 'data-action="teamSelExit"', "blue", 480, 407, 139, 29, { fontOpts: { scale: 2.6, tracking: 1 } });
    html += `</div>`;
    if (confirm) {
      const inRow = rows[confirm.inIdx];
      const outRow = rows[confirm.outIdx];
      const msg = inRow && outRow ? `${inRow.no} ${inRow.p.surname} for ${outRow.no} ${outRow.p.surname}` : "";
      html += `<div class="u-subconfirm-shell">`
        + `<div class="u-subconfirm" style="${mstyle(168, 195, 306, 94)}"></div>`
        + `<div class="u-subconfirm-title" style="${mstyle(168, 202, 306, 12)}">${mfont("Substitute", MPX.yellow, "titlefnt", { scale: 1.8, tracking: 2 })}</div>`
        + `<div class="u-subconfirm-msg" style="${mstyle(168, 224, 306, 11)}">${mfont(msg, MPX.white, "newfont8", { scale: 2.4, tracking: 0.8 })}</div>`
        + mbtn("Yes", 'data-action="teamSelConfirm"', "green", 213, 240, 53, 22)
        + mbtn("No", 'data-action="teamSelConfirmNo"', "green", 378, 240, 43, 22)
        + `</div>`;
    }
    return html;
  }

  function replayControlsHtml(live) {
    if (!live || !live.replay) return "";
    const rep = live.replay;
    const frame = Math.max(0, Math.min(300, Number(rep.frame) || 0));
    const pct = Math.round((frame / 300) * 100);
    const icons = ["|<", "<<", "<", rep.playing ? "||" : "||", ">", ">>", ">|"];
    let html = `<div class="u-replay-shell">`;
    html += `<div class="u-replay-bg" style="${mstyle(223, 360, 196, 78)}"></div>`;
    html += `<div class="u-titlebar" style="${mstyle(223, 360, 196, 24)}">${mfont("Replay Controls", MPX.yellow, "titlefnt", { scale: 1.7, tracking: 2 })}</div>`;
    html += `<div class="u-replay-body" style="${mstyle(223, 384, 196, 54)}"></div>`;
    const steps = [-300, -6, -1, 0, 1, 6, 300];
    for (let i = 0; i < 7; i++) {
      const x = 259 + i * 20;
      html += `<button type="button" class="u-btn grey u-replay-btn" data-action="replayStep" data-step="${steps[i]}" style="${mstyle(x, 392, 14, 12)}">${mfont(icons[i] === "||" && rep.playing ? ">" : icons[i], MPX.yellow, "newfont8", { scale: 1.7, tracking: 0 })}</button>`;
    }
    html += `<div class="u-replay-bar" style="${mstyle(256, 410, 133, 7)}"><i style="width:${pct}%"></i></div>`;
    html += mbtn("Exit", 'data-action="replayExit"', "green", 278, 419, 83, 17, { fontOpts: { scale: 2.3, tracking: 0.8 } });
    html += `</div>`;
    return html;
  }

  function finalResultPanelHtml(lm, live, m) {
    const goals = (lm.events || []).filter((e) => e.type === "goal");
    const homeGoals = goals.filter((e) => e.teamId === lm.homeId);
    const awayGoals = goals.filter((e) => e.teamId === lm.awayId);
    const hs = (lm.stats && lm.stats.home) || {};
    const as = (lm.stats && lm.stats.away) || {};
    const scorerName = (e) => {
      const p = findPlayerAny(e.playerId);
      return p ? playerSurname(p) : (e.text || "").replace(/^Goal for .*?!\s*/, "").replace(/\s+finds.*$/, "");
    };
    let attendance = Number(lm.attendance) || 0;
    if (!attendance) {
      const homeId = Number(lm.homeId) || 0;
      attendance = 18000 + ((homeId * 1733 + 977) % 19000);
    }
    const statRows = [
      ["Shots", (hs.shotsOn || 0) + (hs.shotsOff || 0), (as.shotsOn || 0) + (as.shotsOff || 0)],
      ["Shots On Target", hs.shotsOn || 0, as.shotsOn || 0],
      ["Free Kicks", hs.freeKicks || 0, as.freeKicks || 0],
      ["Corners", hs.corners || 0, as.corners || 0],
      ["Possession", (hs.possession != null ? hs.possession : 50) + " %", (as.possession != null ? as.possession : 50) + " %"]
    ];
    let html = `<div class="u-fr-shell">`;
    if(lm.cupKey) {
      const cup=state.game.cups.find(c=>c.key===lm.cupKey);
      const verdict=lm.winner!=null ? Engine.teamById(lm.winner).name+(cup.winner!=null?" win the cup":" advance") :
        (cup.rounds.at(-1).mode==="replayable"?"Replay required":"");
      html+=`<div class="cup-verdict">${esc(lm.competition)}<br>${Engine.cupScore(lm)} ${esc(verdict)}</div>`;
    }
    html += `<div class="u-fr-panel" style="${mstyle(50, 136, 540, 204)}"></div>`;
    html += `<div class="u-titlebar" style="${mstyle(50, 136, 540, 27)}">${mfont("Final Result", MPX.yellow, "titlefnt", { scale: 2.6, tracking: 4 })}</div>`;
    html += `<div class="u-fr-body" style="${mstyle(50, 163, 540, 137)}"></div>`;
    html += `<div class="u-fr-team left" data-action="finalTeamProfile" data-team="${lm.homeId != null ? lm.homeId : (m.homeId != null ? m.homeId : "")}" title="Open manager profile" style="${mstyle(84, 172, 200, 14)}">${mfont(lm.homeName || m.homeName || "", MPX.white, "newfont8", { scale: 2.3, tracking: 0.8 })}</div>`;
    html += `<div class="u-fr-team right" data-action="finalTeamProfile" data-team="${lm.awayId != null ? lm.awayId : (m.awayId != null ? m.awayId : "")}" title="Open manager profile" style="${mstyle(354, 172, 200, 14)}">${mfont(lm.awayName || m.awayName || "", MPX.white, "newfont8", { scale: 2.3, tracking: 0.8 })}</div>`;
    html += `<div class="u-fr-score left" style="${mstyle(84, 190, 200, 22)}">${mfont(String(lm.homeGoals), MPX.white, "bigfont", { scale: 1.9, tracking: 1 })}</div>`;
    html += `<div class="u-fr-score right" style="${mstyle(354, 190, 200, 22)}">${mfont(String(lm.awayGoals), MPX.white, "bigfont", { scale: 1.9, tracking: 1 })}</div>`;
    html += `<div class="u-fr-rule" style="${mstyle(50, 214, 540, 1)}"></div>`;
    homeGoals.slice(0, 4).forEach((e, i) => {
      const p = findPlayerAny(e.playerId);
      const content = mfont(`${e.minute}' ${scorerName(e)}`, MPX.yellow, "newfont8", { scale: 2.1, tracking: 0.4 });
      html += p
        ? `<button type="button" class="u-fr-scorer left u-fr-scorer-link" data-action="finalResultPlayer" data-player="${p.id}" title="Open player detail" style="${mstyle(84, 217 + i * 12, 200, 10)}">${content}</button>`
        : `<div class="u-fr-scorer left" style="${mstyle(84, 217 + i * 12, 200, 10)}">${content}</div>`;
    });
    awayGoals.slice(0, 4).forEach((e, i) => {
      const p = findPlayerAny(e.playerId);
      const content = mfont(`${e.minute}' ${scorerName(e)}`, MPX.yellow, "newfont8", { scale: 2.1, tracking: 0.4 });
      html += p
        ? `<button type="button" class="u-fr-scorer right u-fr-scorer-link" data-action="finalResultPlayer" data-player="${p.id}" title="Open player detail" style="${mstyle(354, 217 + i * 12, 200, 10)}">${content}</button>`
        : `<div class="u-fr-scorer right" style="${mstyle(354, 217 + i * 12, 200, 10)}">${content}</div>`;
    });
    statRows.forEach((row, i) => {
      const yy = 230 + i * 14.5;
      html += `<div class="u-fr-stat" style="${mstyle(50, yy, 540, 12)}">`
        + `<span class="hv" style="left:${WORLD(90)}px;top:0;width:${WORLD(56)}px;height:${WORLD(12)}px">${mfont(String(row[1]), MPX.white, "newfont8", { scale: 2.2, tracking: 0.5 })}</span>`
        + `<span class="lab" style="left:${WORLD(230)}px;top:0;width:${WORLD(82)}px;height:${WORLD(12)}px">${mfont(row[0], MPX.white, "newfont8", { scale: 2.2, tracking: 0.5 })}</span>`
        + `<span class="av" style="left:${WORLD(390)}px;top:0;width:${WORLD(72)}px;height:${WORLD(12)}px">${mfont(String(row[2]), MPX.white, "newfont8", { scale: 2.2, tracking: 0.5 })}</span>`
        + `</div>`;
    });
    html += `<div class="u-fr-footer" style="${mstyle(50, 300, 540, 40)}"></div>`;
    html += mbtn("View Player Stats", 'data-action="finalViewStats"', "blue", 59, 315, 137, 21, { fontOpts: { scale: 2.4, tracking: 0.7 } });
    html += `<div class="u-fr-att" style="${mstyle(230, 319, 190, 12)}">${mfont("Attendance: " + Math.round(attendance).toLocaleString("en-GB"), MPX.white, "newfont8", { scale: 2.3, tracking: 0.6 })}</div>`;
    html += mbtn("Exit", 'data-action="finalExit"', "blue", 441, 315, 137, 21, { fontOpts: { scale: 2.6, tracking: 1 } });
    html += `</div>`;
    return html;
  }

  function matchStatisticsPanelHtml(lm) {
    const hs = (lm.stats && lm.stats.home) || {};
    const as = (lm.stats && lm.stats.away) || {};
    const homeRows = (lm.ratings && lm.ratings.home) || [];
    const awayRows = (lm.ratings && lm.ratings.away) || [];
    const homeBench = matchBenchPlayers(lm.homeId, 3);
    const awayBench = matchBenchPlayers(lm.awayId, 3);
    const buildTable = (rows, bench, side) => {
      const all = rows.map((r, i) => {
        const p = findPlayerAny(r.id);
        const nm = r.name || (p ? playerDisplayName(p) : "");
        let nmFmt = nm;
        if (p && p.surname) nmFmt = `${p.surname}, ${p.first || ""}`.trim();
        else {
          const parts = nm.split(" ");
          if (parts.length > 1) nmFmt = `${parts.slice(1).join(", ")}, ${parts[0]}`;
        }
        return { id: r.id != null ? r.id : (p ? p.id : null), no: i + 1, name: nmFmt, rating: r.rating, goals: r.goals || 0, star: (r.goals || 0) > 0, bench: false };
      });
      bench.forEach((p, i) => all.push({ id: p.id, no: rows.length+1+i, name: `${p.surname || ""}, ${p.first || ""}`, rating: null, goals: 0, star: false, bench: true }));
      const avg = rows.length ? Math.round(rows.reduce((s, r) => s + (Number(r.rating) || 0), 0) / rows.length) : 0;
      return { all: all.slice(0, 14), avg };
    };
    const homeT = buildTable(homeRows, homeBench, "home");
    const awayT = buildTable(awayRows, awayBench, "away");
    const statRows = [
      ["Team Average", String(homeT.avg), String(awayT.avg)],
      ["Shots", String((hs.shotsOn || 0) + (hs.shotsOff || 0)), String((as.shotsOn || 0) + (as.shotsOff || 0))],
      ["Shots On Target", String(hs.shotsOn || 0), String(as.shotsOn || 0)],
      ["Free Kicks", String(hs.freeKicks || 0), String(as.freeKicks || 0)],
      ["Corners", String(hs.corners || 0), String(as.corners || 0)],
      ["Possession", String(hs.possession != null ? hs.possession : 50), String(as.possession != null ? as.possession : 50)]
    ];
    const tableHtml = (table, x, side) => {
      let h = `<div class="u-ms-table ${side}" style="${mstyle(x, 104, 276, 200)}">`;
      h += `<div class="u-ms-thead">`
        + `<span class="c-no">${mfont("No", MPX.white, "newfont8", { scale: 1.9, tracking: 0.2 })}</span>`
        + `<span class="c-name">${mfont("Player", MPX.white, "newfont8", { scale: 1.9, tracking: 0.2 })}</span>`
        + `<span class="c-pf">${mfont("PF", MPX.white, "newfont8", { scale: 1.9, tracking: 0.2 })}</span>`
        + `<span class="c-g">${mfont("G", MPX.white, "newfont8", { scale: 1.9, tracking: 0.2 })}</span>`
        + `</div>`;
      table.all.forEach((row) => {
        const col = row.bench ? "#7f9182" : (row.star ? MPX.yellow : MPX.white);
        const nm = (row.star ? "* " : "  ") + row.name;
        h += `<div class="u-ms-prow${row.bench ? " bench" : ""}${row.star ? " scorer" : ""}"${row.id != null ? ` data-action="finalStatsPlayer" data-player="${row.id}" title="Open player detail"` : ""}>`
          + `<span class="c-no">${mfont(String(row.no), col, "newfont8", { scale: 1.9, tracking: 0.1 })}</span>`
          + `<span class="c-name">${mfont(nm, col, "newfont8", { scale: 1.9, tracking: 0.1 })}</span>`
          + `<span class="c-pf">${mfont(row.rating != null ? String(row.rating) : "--", col, "newfont8", { scale: 1.9, tracking: 0.1 })}</span>`
          + `<span class="c-g">${mfont(row.goals ? String(row.goals) : (row.bench ? "" : "0"), col, "newfont8", { scale: 1.9, tracking: 0.1 })}</span>`
          + `</div>`;
      });
      h += `</div>`;
      return h;
    };
    let html = `<div class="u-ms-shell">`;
    html += `<div class="u-ms-panel" style="${mstyle(38, 42, 589, 400)}"></div>`;
    html += `<div class="u-titlebar" style="${mstyle(38, 42, 589, 24)}">${mfont("Match Statistics", MPX.yellow, "titlefnt", { scale: 2.5, tracking: 4 })}</div>`;
    html += `<div class="u-ms-body" style="${mstyle(38, 66, 589, 351)}"></div>`;
    html += `<div class="u-ms-teamhead" style="${mstyle(38, 70, 589, 18)}">`
      + `<span class="u-ms-hname left" style="left:${WORLD(6)}px;top:${WORLD(2)}px;width:${WORLD(250)}px;height:${WORLD(13)}px">${mfont(lm.homeName || "", "#ffb347", "newfont8", { scale: 2.4, tracking: 1 })}</span>`
      + `<span class="u-ms-hscore left" style="left:${WORLD(248)}px;top:${WORLD(2)}px;width:${WORLD(30)}px;height:${WORLD(13)}px">${mfont(String(lm.homeGoals), "#ffe45a", "newfont8", { scale: 2.4, tracking: 1 })}</span>`
      + `<span class="u-ms-hname right" style="left:${WORLD(287)}px;top:${WORLD(2)}px;width:${WORLD(250)}px;height:${WORLD(13)}px">${mfont(lm.awayName || "", "#ffb347", "newfont8", { scale: 2.4, tracking: 1 })}</span>`
      + `<span class="u-ms-hscore right" style="left:${WORLD(558)}px;top:${WORLD(2)}px;width:${WORLD(26)}px;height:${WORLD(13)}px">${mfont(String(lm.awayGoals), "#ffe45a", "newfont8", { scale: 2.4, tracking: 1 })}</span>`
      + `</div>`;
    html += tableHtml(homeT, 42, "home");
    html += tableHtml(awayT, 325, "away");
    statRows.forEach((row, i) => {
      const yy = 318 + i * 17;
      const isAvg = i === 0;
      const labColor = isAvg ? MPX.yellow : MPX.white;
      const valColor = isAvg ? "#ffe45a" : MPX.white;
      html += `<div class="u-ms-stat" style="${mstyle(42, yy, 276, 12)}">`
        + `<span class="lab" style="left:${WORLD(24)}px;top:0;width:${WORLD(170)}px;height:${WORLD(12)}px">${mfont(row[0], labColor, "newfont8", { scale: 2.2, tracking: 0.6 })}</span>`
        + `<span class="hv" style="left:${WORLD(204)}px;top:0;width:${WORLD(54)}px;height:${WORLD(12)}px">${mfont(row[1], valColor, "newfont8", { scale: 2.2, tracking: 0.6 })}</span>`
        + `</div>`;
      html += `<div class="u-ms-stat" style="${mstyle(325, yy, 276, 12)}">`
        + `<span class="lab" style="left:${WORLD(24)}px;top:0;width:${WORLD(170)}px;height:${WORLD(12)}px">${mfont(row[0], labColor, "newfont8", { scale: 2.2, tracking: 0.6 })}</span>`
        + `<span class="av" style="left:${WORLD(204)}px;top:0;width:${WORLD(54)}px;height:${WORLD(12)}px">${mfont(row[2], valColor, "newfont8", { scale: 2.2, tracking: 0.6 })}</span>`
        + `</div>`;
    });
    html += `<div class="u-ms-footer" style="${mstyle(38, 417, 589, 25)}"></div>`;
    html += mbtn("Exit", 'data-action="statsExit"', "blue", 493, 423, 80, 17, { fontOpts: { scale: 2.4, tracking: 0.8 } });
    html += `</div>`;
    return html;
  }

  const JOURNALIST_ANSWERS = [
    { short: "Sleeping giant", text: "This club has been a sleeping giant for too long. I'm going to change that",
      lines: ["This club has been a sleeping giant for too long. I'm going to", "change that"] },
    { short: "Carry on", text: "I want to carry on the great things that have been achieved here before and then go even further",
      lines: ["I want to carry on the great things that have been achieved here", "before and then go even further"] },
    { short: "Work cut out", text: "I can see that I've got my work cut out for me",
      lines: ["I can see that I've got my work cut out for me"] },
    { short: "Outta here", text: "After that performance? I'm outta here!",
      lines: ["After that performance? I'm outta here!"] }
  ];
  function journalistPanelHtml() {
    const mgr = (state.managerName || "G").trim();
    const initial = (mgr.charAt(0) || "G").toUpperCase();
    let html = `<div class="u-jp-shell">`;
    html += `<div class="u-jp-panel" style="${mstyle(148, 42, 360, 318)}"></div>`;
    html += `<div class="u-titlebar" style="${mstyle(148, 42, 360, 46)}">${mfont("Journalist's Question for " + initial, MPX.yellow, "titlefnt", { scale: 1.9, tracking: 3 })}</div>`;
    html += `<div class="u-jp-body" style="${mstyle(148, 88, 360, 272)}"></div>`;
    const q1 = "So you've now got through your first game at the helm. How do";
    const q2 = "you feel about the team's prospects?";
    html += `<div class="u-jp-q" style="${mstyle(160, 98, 336, 12)}">${mfont(q1, MPX.white, "newfont8", { scale: 2.15, tracking: 0.4 })}</div>`;
    html += `<div class="u-jp-q" style="${mstyle(160, 114, 336, 12)}">${mfont(q2, MPX.white, "newfont8", { scale: 2.15, tracking: 0.4 })}</div>`;
    JOURNALIST_ANSWERS.forEach((ans, i) => {
      const yy = [142, 198, 254, 310][i];
      const inner = ans.lines.map((ln) => `<span class="u-jp-line">${mfont(ln, MPX.white, "newfont8", { scale: 2.05, tracking: 0.25 })}</span>`).join("");
      html += `<button type="button" class="u-btn green u-jp-answer" data-action="journalistChoice" data-idx="${i}" style="${mstyle(161, yy, 317, 40)}">${inner}</button>`;
    });
    html += `</div>`;
    return html;
  }

  // One description for the fixture card, pitch artwork and live report.
  const MATCH_PITCHES = [
    {quality:"Good", weather:"Dry / good pitch", image:"matchscr"},
    {quality:"Wet", weather:"Wet pitch", image:"matchwet"},
    {quality:"Muddy", weather:"Muddy pitch", image:"matchmud"},
    {quality:"Icy", weather:"Icy pitch", image:"matchice"},
    {quality:"Firm", weather:"Dry / firm pitch", image:"matchscr"}
  ];
  function matchPitch(m, fixture) {
    const index = Number(fixture?.round || 1) + Number(m.homeId || 0) * 3 + Number(m.awayId || 0) * 5;
    return MATCH_PITCHES[index % MATCH_PITCHES.length];
  }

  function matchCapacity(homeId, game) {
    const ground = homeId === game.teamId ? Engine.ensureGround(game) : Engine.createGround(Engine.teamById(homeId));
    return Engine.groundCapacity(ground);
  }

  function matchDetailsHtml(m, fixture) {
    const homeTeam = Engine.teamById(m.homeId) || {};
    const awayTeam = Engine.teamById(m.awayId) || {};
    const venue = homeTeam.stadium || "The Stadium";
    const competition = fixture && fixture.competition ? fixture.competition : "In The League";
    const referee = m.referee ? m.referee.name : "M Riley";
    const pitch = matchPitch(m, fixture).quality;
    const lines = [
      `${homeTeam.name || m.homeName} Vs ${awayTeam.name || m.awayName}`,
      "At",
      venue,
      competition,
      "Today's Referee Is " + referee,
      "Pitch Quality : " + pitch
    ];
    let html = `<div class="match-details-classic" style="position:absolute;z-index:12;${mstyle(169, 99, 302, 203)}">`;
    html += `<div class="match-details-head">${readyLabel("Match Details", null, "titlefnt")}</div>`;
    html += `<div class="match-details-body">`;
    lines.forEach((ln, i) => {
      if (i === 0 && m.homeId != null && m.awayId != null) {
        html += `<div class="match-details-row fixture match-details-fixture-links">
          <button type="button" class="match-details-team-link" data-action="matchDetailsTeamProfile" data-team="${m.homeId}" title="Open manager profile">${readyLabel(homeTeam.name || m.homeName)}</button>
          <span>${readyLabel("Vs")}</span>
          <button type="button" class="match-details-team-link" data-action="matchDetailsTeamProfile" data-team="${m.awayId}" title="Open manager profile">${readyLabel(awayTeam.name || m.awayName)}</button>
        </div>`;
      } else {
        html += `<div class="match-details-row${i === 0 ? " fixture" : ""}">${readyLabel(ln)}</div>`;
      }
    });
    html += `</div>`;
    html += `<div class="match-details-foot">
        <button type="button" class="mdc-btn exit" data-action="matchDetailsCancel">${readyLabel("Cancel")}</button>
        <button type="button" class="mdc-btn confirm" data-action="matchDetailsOk">${readyLabel("OK")}</button>
      </div></div>`;
    return html;
  }

  function liveEventsHtml(m, minute) {
    const evs = (m.events || []).filter((e) => e.minute <= minute).slice(-9).reverse();
    if (!evs.length) return `<li class="live-event live-kickoff"><span>0'</span>Kick-off — the teams are underway.</li>`;
    return evs.map((e) => {
      const clickable = e.playerId != null && !!findPlayerAny(e.playerId);
      return `<li class="live-event ev-${esc(e.type)}${clickable ? " live-event-clickable" : ""}"${clickable ? ` data-action="liveHighlightPlayer" data-player="${e.playerId}" title="Open player detail"` : ""}><span>${e.minute}'</span><strong>${esc(String(e.type).toUpperCase())}</strong> ${esc(e.text)}</li>`;
    }).join("");
  }

  function liveStatsAt(m, minute) {
    if (m && m.live && Array.isArray(m.events)) {
      const home = { shotsOn: 0, shotsOff: 0, freeKicks: 0, corners: 0, possession: 50, fouls: 0, yellow: 0, red: 0, injuries: 0 };
      const away = { shotsOn: 0, shotsOff: 0, freeKicks: 0, corners: 0, possession: 50, fouls: 0, yellow: 0, red: 0, injuries: 0 };
      if (m.stats && minute >= (m.possessionFrames?.length ?? 90)) {
        return {
          home: Object.assign({}, home, m.stats.home || {}),
          away: Object.assign({}, away, m.stats.away || {})
        };
      }
      if (m.passes) {
        for (const stats of [home,away]) Object.assign(stats,{passes:0,completed:0,passesOut:0,interceptions:0,throwIns:0,saves:0});
        for (const pass of m.passes) {
          if (pass.minute > minute) break;
          const side = pass.home ? home : away;
          side.passes++;
          if (pass.out) side.passesOut++;
          else if (pass.interceptor != null) (pass.home ? away : home).interceptions++;
          else side.completed++;
        }
      }
      for (const e of m.events) {
        if (e.minute > minute) continue;
        const side = e.teamId === m.homeId ? "home" : (e.teamId === m.awayId ? "away" : null);
        const target = side === "home" ? home : side === "away" ? away : null;
        if (target) {
          if (e.type === "goal") target.shotsOn++;
          if (e.stat === "shotOn") target.shotsOn++;
          if (m.passes && e.kind === "save" && e.keeperId != null) (side === "home" ? away : home).saves++;
          if (e.stat === "shotOff") target.shotsOff++;
          if (e.stat === "corner") target.corners++;
          if (e.stat==="throwIn") target.throwIns=(target.throwIns||0)+1;
          if (e.stat === "freekick") target.freeKicks++;
          if (e.type === "yellow") target.yellow++;
          if (e.type === "red") target.red++;
          if (e.type === "injury") target.injuries++;
        }
        if (e.kind === "foul" && e.offenderTeamId != null) {
          const off = e.offenderTeamId === m.homeId ? home : (e.offenderTeamId === m.awayId ? away : null);
          if (off) off.fouls++;
        }
      }
      const frames = m.possessionFrames || [];
      if (frames.length && minute >= 1) {
        const end = Math.min(frames.length, Math.floor(minute));
        let homeFrames = 0;
        for (let i = 0; i < end; i++) homeFrames += Number(frames[i]) || 0;
        const pct = Math.round((homeFrames / (end * 4)) * 100);
        home.possession = pct;
        away.possession = 100 - home.possession;
      }
      return { home, away };
    }
    const frac = Math.max(0, Math.min(1, minute / 90));
    const live = liveScoreAt(m, minute);
    const hs = (m.stats && m.stats.home) || {};
    const as = (m.stats && m.stats.away) || {};
    const sc = (v) => Math.round(Number(v || 0) * frac);
    return {
      home: { shotsOn: Math.max(live.home, sc(hs.shotsOn)), shotsOff: sc(hs.shotsOff), freeKicks: sc(hs.freeKicks), corners: sc(hs.corners), possession: hs.possession != null ? hs.possession : 50, fouls: sc(hs.fouls), yellow: sc(hs.yellow), red: sc(hs.red), injuries: sc(hs.injuries) },
      away: { shotsOn: Math.max(live.away, sc(as.shotsOn)), shotsOff: sc(as.shotsOff), freeKicks: sc(as.freeKicks), corners: sc(as.corners), possession: as.possession != null ? as.possession : 50, fouls: sc(as.fouls), yellow: sc(as.yellow), red: sc(as.red), injuries: sc(as.injuries) }
    };
  }

  function liveStatsHtml(stats, homeName, awayName) {
    const row = (label, hv, av) => `<div class="ms-stat-row"><span class="ms-stat-val">${hv}</span><span class="ms-stat-lab">${esc(label)}</span><span class="ms-stat-val">${av}</span></div>`;
    return `<div class="match-live-stat-head"><span>${esc(homeName)}</span><span></span><span>${esc(awayName)}</span></div>
      ${row("Possession %", stats.home.possession, stats.away.possession)}
      ${stats.home.passes!=null ? [
        row("Passes",stats.home.passes,stats.away.passes),
        row("Completed",stats.home.completed,stats.away.completed),
        row("Interceptions",stats.home.interceptions,stats.away.interceptions),
        row("Throw-ins",stats.home.throwIns??0,stats.away.throwIns??0),
        row("Saves",stats.home.saves,stats.away.saves)
      ].join(""):""}
      ${row("Shots On Target", stats.home.shotsOn, stats.away.shotsOn)}
      ${row("Shots Off Target", stats.home.shotsOff, stats.away.shotsOff)}
      ${row("Corners", stats.home.corners, stats.away.corners)}
      ${row("Free Kicks", stats.home.freeKicks, stats.away.freeKicks)}
      ${row("Fouls", stats.home.fouls, stats.away.fouls)}
      ${row("Yellow Cards", stats.home.yellow, stats.away.yellow)}
      ${row("Red Cards", stats.home.red, stats.away.red)}`;
  }

  function liveRatingsHtml(m, teamId, minute) {
    const side = matchSideOf(m, teamId);
    const snap = liveRatingsSnapshot(m, minute);
    const rows = snap[side] || [];
    if (!rows.length) return `<p class="small-note">Ratings appear after kick-off.</p>`;
    return rows.slice().sort((a, b) => b.rating - a.rating).map((r) => `<div class="live-rating-row" data-action="liveRatingPlayer" data-player="${r.id}" title="Open player detail"><span>${esc(r.name)}</span><small>${r.goals ? r.goals + "G " : ""}${r.assists ? r.assists + "A " : ""}</small><strong>${Math.max(1, Math.min(100, Math.round(r.rating)))}</strong></div>`).join("");
  }

  function teamPosition(teamId) {
    const rows = Engine.tableRows(state.game);
    return rows.findIndex((r) => r.team.id === teamId) + 1;
  }

  function shootoutHtml(m,step) {
    const kicks=m.pens.kicks.slice(0,step);
    const row=(name,side)=>{
      const attempts=kicks.filter((_,i)=>i%2===side);
      const first=Math.max(0,Math.ceil(step/2)-5);
      const cells=Array.from({length:5},(_,i)=>{
        const scored=attempts[first+i];
        return scored==null?'<i>·</i>':scored?'<i class="scored">✓</i>':'<i class="missed">×</i>';
      }).join("");
      return '<div><strong>'+esc(name)+'</strong>'+cells+'<b>'+attempts.filter(Boolean).length+'</b></div>';
    };
    const status=step===0?"Ready":(step%2?m.homeName:m.awayName)+(kicks.at(-1)?" score":" miss");
    return '<section><header>Penalty Shoot-out</header><p>'+m.homeGoals+' − '+m.awayGoals+
      ' after extra time'+(step>10?" · Sudden death":"")+'</p>'+row(m.homeName,0)+row(m.awayName,1)+
      '<p aria-live="polite">'+(step?"Kick "+step+" · ":"")+esc(status)+'</p>'+
      '<footer><button data-action="skipLive">Show Result</button></footer></section>';
  }

  function matchOverlay() {
    const t = currentTeam();
    const game = state.game;
    const live = state.liveMatch;
    if (live) {
      const computed = live.computed || {};
      const m = computed.selectedMatch;
      const fixture = computed.fixture || {};
      const phase = live.phase || "details";
      const minute = live.minute || 0;
      const isFinal = phase === "ft";
      const lm = game.lastMatch;
      let score = { home: 0, away: 0 };
      if (phase === "ft") {
        score = { home: m.homeGoals, away: m.awayGoals };
      } else if (phase === "live") {
        score = liveScoreAt(m, minute);
      }
      const clockText = phase === "live" ? matchClockLabel(minute) : (phase === "ft" ? "Time: Inj" : "Time: 0");
      let html = "";
      html += `<canvas id="matchAnim" class="match-anim" width="1920" height="1440"></canvas>`;
      html += `<div class="u-pitch-click" data-action="matchPitchClick" style="${mstyle(0, 0, 640, 358)}"></div>`;
      html += matchScoreStripHtml(m, score, clockText, phase);
      // Bottom-left / right panels per phase
      if (phase === "setup") {
        html += matchLeftBlockHtml(live, m, phase, minute);
        html += instructionCardHtml(live, m, phase, minute);
      } else if (phase === "details") {
        html += `<div class="u-left-block" style="${mstyle(0, 382, 360, 67)}"><div class="u-divider" style="${mstyle(0, 51, 360, 1)}"></div></div>`;
        html += `<div class="u-right-panel" style="${mstyle(360, 382, 280, 67)}"></div>`;
        html += `<div class="u-right-panel tall" style="${mstyle(360, 449, 280, 31)}"></div>`;
      } else if (phase === "pre") {
        html += matchLeftBlockHtml(live, m, phase, minute);
        html += preKickoffPanelHtml();
        const homeKit = matchBarKit(m.homeId,m.awayId);
        const awayKit = hdAwayKit(homeKit,matchBarKit(m.awayId,m.homeId));
        html += `<div class="hd-fixture">
          <i style="--shirt:${homeKit[0]};--trim:${homeKit[1]}"></i>
          <div>${esc(fixture.competition || "League match")}<strong>${esc(Engine.teamById(m.homeId)?.stadium || "Match day")}</strong>
          ${esc(fixture.date ? longEnglishDate(fixture.date) : "")}</div>
          <i style="--shirt:${awayKit[0]};--trim:${awayKit[1]}"></i></div>`;
      } else if (phase === "live" || phase === "ft") {
        html += matchLeftBlockHtml(live, m, phase, minute);
        if (state.matchSelectedPlayer) {
          html += instructionCardHtml(live, m, phase, minute);
        } else if (live && live.cutscene) {
          html += cutsceneHtml(live);
        } else {
          html += `<div class="u-right-panel tall" style="${mstyle(360, 382, 280, 98)}"></div>`;
          if (phase==="live") html += '<canvas class="hd-radar" width="440" height="260" aria-hidden="true"></canvas>';
          html += liveMoreButtonHtml(phase);
        }
      }
      html += matchPlayBarHtml(live, phase);
      // Goal flash overlay
      html += `<div id="goalFlash" class="u-goal-flash"><span id="goalFlashText"></span></div>`;
      // Phase overlays
      if (phase === "details") {
        html += `<div class="u-layer" style="z-index:50">${matchDetailsHtml(m, fixture)}</div>`;
      } else if (phase === "ft") {
        const view = live.view || "final";
        if (view === "stats") {
          html += `<div class="u-layer" style="z-index:47">${matchStatisticsPanelHtml(lm || m)}</div>`;
        } else {
          html += `<div class="u-layer" style="z-index:46">${finalResultPanelHtml(lm || m, live, m)}</div>`;
        }
        if (live.journalist) html += `<div class="u-layer" style="z-index:50">${journalistPanelHtml()}</div>`;
      }
      if (live.shootoutStep!=null) html+='<div id="cupShootout">'+shootoutHtml(m,live.shootoutStep)+'</div>';
      if (live.tacticsOverlay) html += `<div class="u-layer u-tt-layer" style="z-index:40">${teamTalkOverlayHtml(live, m, minute)}</div>`;
      if (live.teamSelection) html += `<div class="u-layer" style="z-index:44">${teamSelectionOverlayHtml(live, m, minute)}</div>`;
      if (live.replay) html += `<div class="u-layer" style="z-index:52">${replayControlsHtml(live)}</div>`;
      return html;
    }
    // No live match object: this is the old standalone match-day overview
    // (used for the Result / Match Stats screens reachable from the office).
    if (lm) {
      const homeName = lm.homeName || "";
      const awayName = lm.awayName || "";
      return `
        <div class="match-ft-screen">
          <div class="match-ft-head">
            <div class="mp-kicker">FINAL RESULT${lm.isHome != null ? " · " + (lm.isHome ? "HOME" : "AWAY") : ""}</div>
            <div class="mp-teams"><div><strong>${esc(homeName)}</strong></div><span class="mp-v">${lm.homeGoals} - ${lm.awayGoals}</span><div><strong>${esc(awayName)}</strong></div></div>
            <div class="mp-meta">${lm.date ? Engine.formatDate(lm.date) : ""}${lm.referee ? " · Referee: " + esc(lm.referee.name) : ""}</div>
          </div>
          <div class="mp-actions">
            <button class="btn primary" data-action="matchstats">Full Match Statistics</button>
            <button class="btn" data-action="results">Results</button>
            <button class="btn" data-action="main">Back to office</button>
          </div>
        </div>`;
    }
    const next = Engine.getNextFixture(game, t.id);
    if (next) {
      return `
        <div class="match-prematch-screen">
          <div class="match-prematch-head">
            <div class="mp-kicker">NEXT FIXTURE · ROUND ${esc(String(next.round || ""))} · ${esc(Engine.formatDate(next.date))}</div>
            <div class="mp-teams"><div><strong>${esc(next.homeName)}</strong></div><span class="mp-v">v</span><div><strong>${esc(next.awayName)}</strong></div></div>
            <div class="mp-meta"><span>${esc(next.venue)}</span><span>Manager: ${esc(t.manager)}</span></div>
          </div>
          <div class="mp-actions">
            <button class="btn primary" data-action="advance">Play next round</button>
            <button class="btn" data-action="squad">Team Selection</button>
            <button class="btn" data-action="tactics">Tactics</button>
            <button class="btn" data-action="main">Back to dashboard</button>
          </div>
        </div>`;
    }
    return `<div class="match-prematch-screen"><div class="match-prematch-head"><div class="mp-kicker">SEASON COMPLETE</div><p class="small-note">Start a new season from the dashboard.</p></div></div>`;
  }

  let liveTimer = null;

  function liveScoreAt(match, minute) {
    let home = 0;
    let away = 0;
    for (const e of match.events || []) {
      if (e.type !== "goal" || e.minute > minute) continue;
      if (e.teamId === match.homeId) home++;
      else if (e.teamId === match.awayId) away++;
    }
    return { home, away };
  }

  function stopLiveTimer() {
    if (liveTimer) {
      clearInterval(liveTimer);
      liveTimer = null;
    }
  }

  function stopCutsceneTimer() {
    if (cutsceneTimer) {
      clearTimeout(cutsceneTimer);
      cutsceneTimer = null;
    }
  }
  function injuryDescFor(playerId) {
    const words = ["A Dead Leg", "A Knock", "Pulled Muscle", "A Twisted Ankle"];
    return words[Math.abs(Number(playerId) || 0) % words.length];
  }
  function cutsceneForEvent(m, e) {
    if (!e) return null;
    const teamIdForPlayer = e.type === "yellow" || e.type === "red" ? e.teamId : (e.teamId || null);
    const teamId = teamIdForPlayer != null ? teamIdForPlayer : m.homeId;
    const lineup = matchLineupPlayers(teamId);
    const idx = lineup.findIndex((p) => Number(p.id) === Number(e.playerId));
    const p = idx >= 0 ? lineup[idx] : findPlayerAny(e.playerId);
    const full = p ? playerDisplayName(p) : "Player";
    const first = p && p.first ? p.first : "";
    const sur = p ? playerSurname(p) : full;
    const side = teamId === m.homeId ? "home" : "away";
    const playerNo = idx >= 0 ? idx + 1 : "";
    const base = { player: full, playerNo, side, index: idx >= 0 ? idx : null, playerId: e.playerId, minute: e.minute };
    if (e.type === "yellow") {
      return Object.assign(base, {
        kind: "yellow", portrait: "assets/match/cutscene_referee_yellow.png",
        lines: [
          { t: first || full, c: MPX.red }, { t: "Fouls", c: MPX.white }, { t: sur, c: MPX.blue },
          { t: "YELLOW CARD", c: "#ffe45a" }, { t: injuryDescFor(e.playerId), c: MPX.white }
        ]
      });
    }
    if (e.type === "red") {
      return Object.assign(base, {
        kind: "red", portrait: "assets/match/cutscene_referee_red.png",
        lines: [{ t: "Stamped On", c: MPX.white }, { t: full, c: MPX.blue }, { t: "RED CARD", c: MPX.red }]
      });
    }
    if (e.kind === "offside" || /offside/i.test(e.text || "")) {
      return Object.assign(base, {
        kind: "offside", portrait: "assets/match/cutscene_manager.png",
        lines: [{ t: sur, c: MPX.blue }, { t: "Caught Offside", c: MPX.white }]
      });
    }
    if (e.kind === "penalty") {
      return Object.assign(base, {
        kind: "penalty", portrait: "assets/match/cutscene_referee_red.png",
        lines: [{ t: "PENALTY", c: "#ffe45a" }]
      });
    }
    if (e.kind === "foul") {
      return Object.assign(base, {
        kind: "foul", portrait: "assets/match/cutscene_manager.png",
        lines: [{ t: e.foulWord || "Trips", c: MPX.white }, { t: sur, c: MPX.blue }]
      });
    }
    if (e.type === "injury") {
      return Object.assign(base, {
        kind: "injury", portrait: "assets/match/cutscene_manager.png",
        lines: [{ t: sur, c: MPX.blue }, { t: "Injured", c: MPX.red }]
      });
    }
    return null;
  }
  function processLiveEvents(live, m, target) {
    if (!live || !m) return;
    if (!live.seenEvents) live.seenEvents = new Set();
    let candidate = null;
    let candidatePriority = 99;
    const priorityOf = (e) => {
      if (e.type === "red") return 1;
      if (e.type === "yellow") return 2;
      if (e.kind === "penalty") return 3;
      if (e.kind === "offside") return 4;
      if (e.type === "injury") return 5;
      if (e.kind === "foul") return 6;
      return 99;
    };
    (m.events || []).forEach((e, i) => {
      if (e.minute > target) return;
      const key = `${e.minute}-${i}-${e.type || ""}-${e.kind || ""}`;
      if (live.seenEvents.has(key)) return;
      live.seenEvents.add(key);
      if (e.minute >= (live.commentaryMinute || 0)) {
        live.commentaryMinute = e.minute;
        live.commentaryLine = `${e.minute}' ${e.text}`;
      }
      if (e.type !== "goal") {
        const cs = cutsceneForEvent(m, e);
        if (cs) {
          const pr = priorityOf(e);
          if (pr < candidatePriority) { candidate = cs; candidatePriority = pr; }
        }
      }
    });
    if (candidate && !live.cutscene) {
      live.cutscene = candidate;
      stopCutsceneTimer();
      cutsceneTimer = setTimeout(() => {
        const lv = state.liveMatch;
        if (lv && lv.cutscene === candidate) {
          lv.cutscene = null;
          if (document.body.dataset.screen === "matchscr" && lv.phase === "live") renderOverlay();
        }
      }, 2100);
      renderOverlay();
    }
  }

  function updateLiveDom() {
    if (!state.liveMatch || typeof document.getElementById !== "function") return;
    const live = state.liveMatch;
    if (live.phase !== "live" && live.phase !== "ft") return;
    const m = live.computed.selectedMatch;
    const minute = live.minute;
    const score = live.phase === "ft" ? { home: m.homeGoals, away: m.awayGoals } : liveScoreAt(m, minute);
    const hs = document.getElementById("liveHomeScore");
    const as = document.getElementById("liveAwayScore");
    const clk = document.getElementById("liveClock");
    const com = document.getElementById("liveCommentary");
    const status = document.getElementById("liveStatus");
    if (hs) hs.innerHTML = mfont(String(score.home), "#fffbe8", "bigfont", { scale: 2.3, tracking: 0 });
    if (as) as.innerHTML = mfont(String(score.away), "#fffbe8", "bigfont", { scale: 2.3, tracking: 0 });
    if (clk) clk.dataset.minute=String(minute);
    if (clk) clk.innerHTML = mfont(live.phase === "ft" ? "Time: Inj" : matchClockLabel(minute), MPX.white, "newfont8", { scale: 2.5, tracking: 1 });
    // Commentary line: latest processed event, otherwise ambient original text.
    if (com && !live.cutscene) {
      const plainPool = (typeof window !== "undefined" && Array.isArray(window.USM2_COMMENTARY_PLAIN)) ? window.USM2_COMMENTARY_PLAIN : [];
      const ambient = plainPool.length ? plainPool[(Math.floor(minute / 3) + Number((live.computed.fixture || {}).round || 0) * 17) % plainPool.length] : "";
      const line = live.commentaryLine || ambient || "Kick-off — the teams are underway.";
      com.innerHTML = mfont(line, MPX.white, "newfont8", { scale: 2.5, tracking: 1 });
    }
    if (status) {
      const tracked = trackedPlayerInfo(live, m);
      const text = tracked ? `${tracked.no != null && tracked.no !== "" ? tracked.no + " " : ""}${tracked.name}` : "";
      status.innerHTML = text ? mfont(text, MPX.white, "newfont8", { scale: 2.5, tracking: 1 }) : "";
    }
    // Goal flash overlay (goal popup retained; original GOAL! string is
    // referenced from the commentary helpers rather than a PiP cutscene).
    if (live.phase === "live") {
      const goalEv = (m.events || []).find((e) => e.type === "goal" && e.minute <= minute && live.minute - e.minute <= 1 && `${e.minute}-${e.playerId || ""}` !== live.flashKey);
      if (goalEv) {
        live.flashKey = `${goalEv.minute}-${goalEv.playerId || ""}`;
        const flash = document.getElementById("goalFlash");
        const flashText = document.getElementById("goalFlashText");
        if (flash && flashText) {
          const p = findPlayerAny(goalEv.playerId);
          const nm = p ? playerSurname(p) : "";
          flashText.textContent = `GOAL! ${(Engine.teamById(goalEv.teamId) || {}).name || ""}${nm ? " — " + nm : ""} (${goalEv.minute}')`;
          flash.classList.add("show");
          playSfx("ROAR.WAV");
          if (typeof setTimeout === "function") setTimeout(() => flash.classList.remove("show"), 1700);
        }
      }
    }
    const feed = document.getElementById("liveEventFeed");
    if (feed) feed.innerHTML = liveEventsHtml(m, minute);
    const statsBox = document.getElementById("liveStatsBox");
    if (statsBox) statsBox.innerHTML = liveStatsHtml(liveStatsAt(m, minute), m.homeName, m.awayName);
    const ratingsBox = document.getElementById("liveRatingsBox");
    if (ratingsBox) ratingsBox.innerHTML = liveRatingsHtml(m, currentTeam().id, minute);
  }

  function openTeamTalkFromSubs(live) {
    if (!live || live.phase !== "live") return;
    live.subsRequested = false;
    live.teamSelection = false;
    live.tacticsOverlay = true;
    state.ttSelectMode = null;
    state.ttSelectRing = null;
    state.ttFormationDialog = null;
    state.matchSelectedPlayer = null;
    renderOverlay();
    showToast("Stoppage — Team Talk: Substitutes / tactics");
  }

  function startLiveTimer() {
    stopLiveTimer();
    if (typeof setInterval !== "function") return;
    liveTimer = setInterval(() => {
      if (hub?.open) return;
      const live = state.liveMatch;
      if (!live || live.phase !== "live" || document.body.dataset.screen !== "matchscr") {
        if (!live || document.body.dataset.screen !== "matchscr") stopLiveTimer();
        return;
      }
      if (live.paused || live.cutscene || state.modal || live.tacticsOverlay || live.teamSelection || live.replay) return;
      const speed = Math.max(1, Math.min(8, Number(live.speed) || 1));
      const m = live.computed.selectedMatch;
      const prevMinute = live.minute;
      if (live.shootoutStep!=null) {
        if (live.shootoutStep>=m.pens.kicks.length) {finishLiveMatch();return;}
        live.shootoutStep++;
        const panel=document.getElementById("cupShootout");
        if (panel) panel.innerHTML=shootoutHtml(m,live.shootoutStep);
        return;
      }
      if ([45,90,105,120].includes(prevMinute)) {
        const scene=matchScene?.match===m?matchScene:null;
        // Allow the last attack to finish even at eight times normal speed.
        if (scene && pendingMatchVisual(scene)) {
          if (live.boundaryTicks++<12) return;
          // Skip stale frames after a background tab resumes.
          scene.eventCursor=scene.events.length;
          scene.eventQueue.length=0;
        }
        if (prevMinute===(m.extraTime?120:90)) {
          if (m.pens) {
            live.shootoutStep=0;
            state.matchSelectedPlayer=null;
            renderOverlay();
          } else finishLiveMatch();
          return;
        }
        if (scene) resetMatchKickoff(scene,prevMinute===90?0:1);
        playSfx("WHISLONG.WAV");
        showToast(prevMinute===90?"Extra time — first half":prevMinute===105?"Extra time — second half":"Half time — second half under way");
      }
      live.boundaryTicks=0;
      const boundary=prevMinute<45?45:prevMinute<90?90:prevMinute<105?105:120;
      const target = Math.min(boundary,prevMinute+(live.subsRequested?1:speed));
      advanceLive(live,target);
      live.minute = target;
      processLiveEvents(live, m, target);
      // A queued substitution request is served at the next stoppage.
      const crossedEvent = (m.events || []).some((e) => e.minute > prevMinute && e.minute <= live.minute);
      if (live.minute<(m.extraTime?120:90) && live.subsRequested && !live.tacticsOverlay && (live.minute >= (live.pendingStoppageMinute || 999) || crossedEvent)) {
        openTeamTalkFromSubs(live);
        updateLiveDom();
        return;
      }
      updateLiveDom();
    }, 650);
  }

  function advanceLive(live,target) {
    const game=state.game;
    const tactics={...game.tactics,marks:live.marks,individualInstructions:{...game.tactics.individualInstructions,...live.instructions}};
    const result=live.simulation.advance(target,{...game,tactics},live.message);
    if (matchScene?.match===result) syncPitch(matchScene);
    return result;
  }

  function applySubstitution(live,ids,outId) {
    const m=live.computed.selectedMatch;
    if (live.phase!=="live" || live.minute>=(m.extraTime?120:90) || live.subsUsed>=3) return false;
    const rows=m.ratings[matchSideOf(m,state.game.teamId)];
    if (rows.some(r=>r.id===outId && r.red) || ids.some(id=>live.withdrawn.has(id))) return false;
    if (!Engine.setLineup(state.game,ids)) return false;
    live.withdrawn.add(outId);
    live.subsUsed++;
    advanceLive(live,live.minute);
    return true;
  }

  function ensureLiveResult(live) {
    if (live.liveResult) return live.liveResult;
    const computed = live.computed;
    const m = computed.selectedMatch;
    const game = state.game;
    const seedBase = ((computed.friendly?Date.parse(computed.fixture.date)/86400000:0) ^ ((game.seed == null ? 19960817 : game.seed) >>> 0) ^ Math.imul((game.teamId || 0) + 1, 2654435761) ^ Math.imul((game.currentRound || 0) + 1, 7919) ^ 0x5bd1e995) >>> 0;
    const rng = Engine.createOriginalRng(seedBase || 0x51ed270b);
    Engine.setLineup(game,Engine.getLineup(game,game.teamId).map(p=>p.id));
    live.simulation=Engine.createLiveMatch(m.homeId,m.awayId,rng,game,m.referee,computed.cupKey?computed.fixture:null);
    const liveResult=advanceLive(live,0);
    const idx = computed.results.findIndex((r) => r.homeId === m.homeId && r.awayId === m.awayId);
    if (idx >= 0) computed.results[idx] = liveResult;
    computed.selectedMatch = liveResult;
    live.liveResult = liveResult;
    return liveResult;
  }

  function beginMatchDay(computed) {
    const live = {
      computed,
      minute: 0,
      phase: "details",
      paused: false,
      speed: 1,
      halfTime: false,
      numbers: false,
      boundaryTicks: 0,
      subsUsed: 0,
      withdrawn: new Set(),
      subsRequested: false,
      pendingStoppageMinute: null,
      preMode: "teamTalk",
      selectedPlayer: null,
      markMode: false,
      instructions: {},
      offsideTrap: !!state.game.tactics.offsideTrap,
      cutscene: null,
      replay: null,
      view: "final",
      journalist: false,
      tacticsOverlay: false,
      teamSelection: false,
      applied: false,
      instant: false,
      livePlayed: false,
      seenEvents: new Set(),
      commentaryMinute: 0,
      commentaryLine: "",
      flashKey: ""
    };
    state.liveTeamTalkChoice="encourage";
    state.liveMatch = live;
    state.matchSelectedPlayer = null;
    state.ttSelectMode = null;
    state.ttSelectRing = null;
    state.ttFormationDialog = null;
    state.matchSubSel = null;
    state.matchSwapMode = false;
    state.matchSubConfirm = null;
    state.liveGoals = -1;
    state.liveSubOutId = null;
    matchScene = null;
    setScreen("matchscr");
  }

  function startLiveMatchPhase() {
    const live = state.liveMatch;
    if (!live) return;
    ensureLiveResult(live);
    live.phase = "live";
    live.minute = 0;
    live.halfTime = false;
    live.paused = false;
    live.cutscene = null;
    live.lastEventKey = "";
    live.tacticsOverlay = false;
    live.teamSelection = false;
    live.replay = null;
    live.seenEvents = new Set();
    live.commentaryMinute = 0;
    live.commentaryLine = "";
    live.flashKey = "";
    state.matchSelectedPlayer = null;
    state.matchSubSel = null;
    state.matchSwapMode = false;
    state.matchSubConfirm = null;
    state.liveEventKey = "";
    playSfx("INICHEER.WAV");
    matchScene = null;
    renderOverlay();
    startLiveTimer();
    showToast(live.computed.friendly?"Kick-off — Friendly":"Kick-off — Round " + ((live.computed.fixture || {}).round || ""));
  }

  function completeLiveMinutes(live) {
    if (!live.simulation) return;
    if (!live.liveResult.extraTime) advanceLive(live,90);
    if (live.liveResult.extraTime) advanceLive(live,120);
    live.minute=live.liveResult.extraTime?120:90;
  }

  function updateLiveCurrency() {
    const live = state.liveMatch;
    if (!live) return;
    const m = live.computed.selectedMatch;
    completeLiveMinutes(live);
    const res = Engine.applyRound(state.game, live.computed);
    live.applied = true;
    playSfx("WHISLONG.WAV");
    renderOverlay();
    const fm = state.game.lastMatch;
    if (fm) showToast(`FT: ${fm.homeName} ${Engine.cupScore(fm)} ${fm.awayName}`+(fm.winBonusPaid?" · Win bonus "+money(fm.winBonusPaid):"")+(fm.bet?(fm.bet.payout?" · Bet return "+money(fm.bet.payout):" · Bet lost"):""));
    return res;
  }

  function instantSim() {
    const live = state.liveMatch;
    if (!live) return;
    state.modal = null;
    stopLiveTimer();
    stopCutsceneTimer();
    live.phase = "ft";
    live.instant = true;
    live.livePlayed = false;
    live.minute = 90;
    live.view = "final";
    live.journalist = false;
    live.tacticsOverlay = false;
    live.teamSelection = false;
    live.replay = null;
    live.cutscene = null;
    state.matchSelectedPlayer = null;
    if (!live.applied) updateLiveCurrency();
    else renderOverlay();
  }

  function leaveMatchToOffice() {
    stopLiveTimer();
    stopCutsceneTimer();
    stopReplayTicker();
    state.liveMatch = null;
    state.matchSelectedPlayer = null;
    state.ttSelectMode = null;
    state.ttSelectRing = null;
    state.ttFormationDialog = null;
    state.matchSubSel = null;
    state.matchSwapMode = false;
    state.matchSubConfirm = null;
    state.modal = null;
    stopMatchAnim();
    matchScene = null;
    setScreen("manascr");
  }

  function finishLiveMatch() {
    stopLiveTimer();
    stopCutsceneTimer();
    stopReplayTicker();
    state.modal = null;
    const live = state.liveMatch;
    if (!live) return;
    if (live.phase === "ft") return;
    live.phase = "ft";
    live.livePlayed = true;
    live.instant = false;
    live.shootoutStep=null;
    live.cutscene = null;
    live.replay = null;
    live.tacticsOverlay = false;
    live.teamSelection = false;
    live.view = "final";
    live.journalist = false;
    state.matchSelectedPlayer = null;
    if (!live.applied) updateLiveCurrency();
    else renderOverlay();
  }

  let replayTicker = null;
  function stopReplayTicker() {
    if (replayTicker) {
      clearInterval(replayTicker);
      replayTicker = null;
    }
  }

  let matchAnimFrame = null;
  const MATCH_B2C = [-13, 0, 14, 28, 43, 59, 74, 91, 108, 126, 144, 163, 183, 203, 224, 246, 269, 292];
  const MATCH_B52 = [13, 14, 14, 15, 15, 16, 17, 17, 18, 18, 19, 20, 20, 21, 22, 23, 23, 24];

  // Original MATCHSCR pitch is horizontal: goals are on the left (home) and
  // right (away). Field coordinates are u = length left->right (0..1) and
  // v = width far/top->near/bottom (0..1). The original perspective tables
  // (FUN_0008ea44) produce the far/near touchline depth; the left/right
  // bounds widen symmetrically from the far to the near line.
  function matchFieldToScreen(u, v) {
    const uu = Math.max(0, Math.min(1, u));
    const vv = Math.max(0, Math.min(1, v));
    const fy = vv * 440;
    const row = Math.max(0, Math.min(17, Math.floor(fy / 25)));
    const persp = MATCH_B2C[row] + Math.floor(((fy % 25) * MATCH_B52[row]) / 25);
    const inset = Math.floor((292 - persp) * 100 / 365);
    const x640 = Math.max(2, Math.min(638, inset + uu * (640 - 2 * inset)));
    const y640 = 54 + ((persp + 13) / 319) * 293;
    return { x: x640 * 3, y: y640 * 3 };
  }

  // 0=up, 1=up-right, 2=right, 3=down-right, 4=down, 5=down-left, 6=left, 7=up-left
  function matchFacingFrom(dx, dy) {
    const adx = Math.abs(dx), ady = Math.abs(dy);
    if (2 * adx < ady) return dy < 0 ? 0 : 4;
    if (2 * ady < adx) return dx < 0 ? 6 : 2;
    return dx < 0 ? (dy < 0 ? 7 : 5) : (dy < 0 ? 1 : 3);
  }

  function matchHexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return [204, 0, 0];
    const v = parseInt(m[1], 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function recolorMatchSheet(img, mappings) {
    if (!img || !img.width) return img;
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const cx = c.getContext("2d");
    cx.drawImage(img, 0, 0);
    const id = cx.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    const lut = new Map();
    for (const m of mappings) {
      const avgLum = m.fromRgb.reduce((s, col) => s + (col[0] + col[1] + col[2]) / 3, 0) / m.fromRgb.length;
      for (const col of m.fromRgb) {
        lut.set((col[0] << 16) | (col[1] << 8) | col[2], { to: m.toRgb, avgLum });
      }
    }
    for (let i = 0; i < d.length; i += 4) {
      const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      const m = lut.get(key);
      if (m) {
        const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
        const f = lum / Math.max(1, m.avgLum);
        d[i] = Math.min(255, Math.round(m.to[0] * f));
        d[i + 1] = Math.min(255, Math.round(m.to[1] * f));
        d[i + 2] = Math.min(255, Math.round(m.to[2] * f));
      }
    }
    cx.putImageData(id, 0, 0);
    return c;
  }

  function matchFormationLayout(label, away) {
    const norm = (s) => String(s || "").replace(/\x00.*$/, "").trim();
    const table = (typeof window !== "undefined" && window.USM2_FORMATIONS) || {};
    const entry = Object.keys(table).map((k) => table[k]).find((e) => e && norm(e.label) === norm(label));
    let slots = entry && Array.isArray(entry.slots) ? entry.slots.slice(0, 11) : null;
    if (!slots || slots.length < 11) {
      slots = [[21, 98], [142, 185], [143, 28], [131, 140], [113, 79], [190, 200], [215, 16], [210, 154], [197, 75], [251, 87], [238, 136]];
    }
    let roles;
    try {
      roles = (typeof Engine !== "undefined" && Engine.formationPositions)
        ? Engine.formationPositions(label).map((p) => p.role)
        : null;
    } catch (_) { roles = null; }
    return slots.map(([x, y], i) => {
      const len = Math.max(0.05, Math.min(0.93, x / 400));
      const wid = Math.max(0.05, Math.min(0.95, (y - 16) / 196));
      if (i === 0) return { u: away ? 0.972 : 0.028, v: 0.5, role: "GK" };
      return {
        u: away ? 1 - len : len,
        v: away ? 1 - wid : wid,
        role: (roles && roles[i]) || (len < 0.38 ? "DEF" : len < 0.53 ? "MID" : "FWD")
      };
    });
  }

  function createMatchSpriteSet() {
    const SPR = (typeof window !== "undefined" && window.USM2_MATCH_SPRITES) || null;
    const set = {
      SPR, playerImg: new Image(), keeperImg: new Image(), ballImg: new Image(),
      playerReady: false, keeperReady: false, ballReady: false,
      homeSheet: null, awaySheet: null, keeperSheet: null, recolored: false,
      homeKit: null, awayKit: null
    };
    if (SPR) {
      set.playerImg.onload = () => { set.playerReady = true; };
      set.playerImg.src = SPR.player.src;
      set.keeperImg.onload = () => { set.keeperReady = true; };
      set.keeperImg.src = SPR.keeper.src;
      set.ballImg.onload = () => { set.ballReady = true; };
      set.ballImg.src = SPR.ball.src;
    }
    return set;
  }

  function prepareMatchSprites(scene, live, homeName, awayName) {
    const set = scene.sprites;
    const SPR = set.SPR;
    if (!SPR || set.recolored || !set.playerReady || !set.keeperReady) return;
    const KIT_PALETTES = [
      ["#d6352f", "#fff4dc", "#ffffff", "#d6352f", "#1b1b1b"],
      ["#2f55c9", "#fff4dc", "#ffffff", "#2f55c9", "#f4f1e6"],
      ["#f5f2e8", "#1c2f63", "#1c2f63", "#f5f2e8", "#1b1b1b"],
      ["#f2c230", "#1b1b1b", "#1b1b1b", "#f2c230", "#f4f1e6"],
      ["#2f8f4e", "#fff4dc", "#ffffff", "#2f8f4e", "#1b1b1b"],
      ["#7a2f9e", "#fff4dc", "#ffffff", "#7a2f9e", "#f4f1e6"],
      ["#e86a20", "#1b1b1b", "#1b1b1b", "#e86a20", "#1b1b1b"],
      ["#1f9fb0", "#fff4dc", "#1c2f63", "#1f9fb0", "#f4f1e6"],
      ["#8b1a2b", "#f2c230", "#ffffff", "#8b1a2b", "#1b1b1b"],
      ["#39424f", "#f5f2e8", "#f5f2e8", "#39424f", "#f4f1e6"]
    ];
    const hk = matchBarKit(scene.match.homeId, scene.match.awayId);
    const ak = matchBarKit(scene.match.awayId, scene.match.homeId);
    const homeShirt = matchHexToRgb(hk[0]);
    const awayShirt = matchHexToRgb(ak[0]);
    let homeShorts = matchHexToRgb("#ffffff");
    let homeSocks = matchHexToRgb(hk[0]);
    let awayShorts = matchHexToRgb("#1b1b1b");
    let awaySocks = matchHexToRgb(ak[0]);
    const hkName = String(homeName || "");
    const akName = String(awayName || "");
    if (hkName === "Arsenal" || hkName === "Liverpool" || hkName === "Manchester United" || hkName === "Nottingham Forest") homeShorts = matchHexToRgb("#ffffff");
    if (akName === "Arsenal" || akName === "Liverpool" || akName === "Manchester United") awayShorts = matchHexToRgb("#ffffff");
    if (hkName === "Newcastle United") homeSocks = matchHexToRgb("#1b1b1b");
    const keeperRgb = matchHexToRgb("#38acdc");
    set.homeSheet = recolorMatchSheet(set.playerImg, [
      { fromRgb: SPR.shirtHome, toRgb: homeShirt },
      { fromRgb: SPR.shortsHome, toRgb: homeShorts },
      { fromRgb: SPR.socks, toRgb: homeSocks }
    ]);
    set.awaySheet = recolorMatchSheet(set.playerImg, [
      { fromRgb: SPR.shirtAway, toRgb: awayShirt },
      { fromRgb: SPR.shortsAway, toRgb: awayShorts },
      { fromRgb: SPR.socks, toRgb: awaySocks }
    ]);
    set.keeperSheet = recolorMatchSheet(set.keeperImg, [{ fromRgb: SPR.shirtKeeper, toRgb: keeperRgb }]);
    set.recolored = true;
    set.homeKit = hk; set.awayKit = ak;
    set.KIT_PALETTES = KIT_PALETTES;
  }

  function createMatchScene(live) {
    const m = live.computed.selectedMatch;
    const fixture = live.computed.fixture || {};
    const homeId = m.homeId, awayId = m.awayId;
    const homeName = m.homeName || (Engine.teamById(homeId) || {}).name || "Home";
    const awayName = m.awayName || (Engine.teamById(awayId) || {}).name || "Away";
    const homeFormation = (state.game && Number(state.game.teamId) === Number(homeId) && state.game.tactics && state.game.tactics.formation) ? state.game.tactics.formation : "4 4 2";
    const awayFormation = (state.game && Number(state.game.teamId) === Number(awayId) && state.game.tactics && state.game.tactics.formation) ? state.game.tactics.formation : "4 4 2";
    const homeSlots = matchFormationLayout(homeFormation, false);
    const awaySlots = matchFormationLayout(awayFormation, true);
    const ownAway=state.game.teamId===awayId;
    const plans=restart=>Array.from({length:10},(_,i)=>Engine.boardPlan(state.game.tactics,i,ownAway,restart));
    const homeLineup = matchLineupPlayers(homeId);
    const awayLineup = matchLineupPlayers(awayId);
    const players = [];
    const makePlayers = (slots, team, lineup) => {
      slots.forEach((s, i) => {
        const pl = lineup[i] || {};
        players.push({
          team, n: i + 1, role: s.role,
          playerName: pl.first || pl.surname ? playerDisplayName(pl) : (i === 0 ? "Goalkeeper" : "Player " + (i + 1)),
          playerId: pl.id,
          baseU: s.u, baseV: s.v, u: s.u, v: s.v, targetU: s.u, targetV: s.v,
          facing: team === 0 ? 2 : 6,
          animClock: (i * 0.73 + team * 1.91) % 5,
          moving: false,
          kickCool: 0.7, baseX: 0, baseY: 0, vDrift: 0, chaser: false
        });
      });
    };
    makePlayers(homeSlots, 0, homeLineup);
    makePlayers(awaySlots, 1, awayLineup);
    for (const p of players) {
      const s = matchFieldToScreen(p.u, p.v);
      p.baseX = s.x; p.baseY = s.y;
    }
    const scene = {
      key: `${fixture.round || 0}:${fixture.date || ""}:${homeId}:${awayId}`,
      match: m, fixture, players, slots:players, formation:state.game.tactics.formation,
      tactics:state.game.tactics,ownSide:ownAway?1:0, restarts:plans(true), openPlay:plans(false),
      sprites: createMatchSpriteSet(),
      homeName, awayName,
      events: m.events || [],
      eventCursor: 0, eventQueue: [], passCursor:0,
      ball: { u: 0.5, v: 0.5, z: 0, owner: null, flight: null, lastTeam: 0, looseT: 0 },
      holdTimer: 0, holdTeam: 0, simTime: 0, possessionTeam: 0, lastMinute: -1,
      tracked: null, selectedRing: null, fieldToScreen: matchFieldToScreen
    };
    resetMatchKickoff(scene, 0);
    return scene;
  }

  function syncPitch(scene) {
    const {match,slots,ball,ownSide,tactics}=scene;
    if (scene.formation!==tactics.formation) {
      scene.formation=tactics.formation;
      const layout=matchFormationLayout(scene.formation,!!ownSide);
      for (const p of slots) if (p.team===ownSide) {
        const pos=layout[p.n-1];
        p.baseU=pos.u;
        p.baseV=pos.v;
        p.role=pos.role;
      }
      const plans=restart=>Array.from({length:10},(_,i)=>Engine.boardPlan(tactics,i,!!ownSide,restart));
      scene.openPlay=plans(false);
      scene.restarts=plans(true);
      startBoardSequence(scene,scene.possessionTeam,3,false);
    }
    scene.players=slots.filter(p=>{
      const row=match.ratings[p.team?"away":"home"][p.n-1];
      if (!row || row.red || row.injured) return false;
      p.playerId=row.id;
      p.playerName=row.name;
      return true;
    });
    if (ball.owner && !scene.players.includes(ball.owner)) ball.owner=null;
    if (ball.flight?.targetPlayer && !scene.players.includes(ball.flight.targetPlayer)) ball.flight=null;
  }

  function matchDist(a, b) { return Math.hypot(a.u - b.u, a.v - b.v); }

  function startBoardSequence(scene,team,zone=3,restart=true) {
    scene.boardTeam=team;
    const index=zone+(team===scene.ownSide?0:5);
    const plan=(restart?scene.restarts:scene.openPlay)[index];
    if (!plan && zone!==3) return startBoardSequence(scene,team,3,false);
    scene.sequence=plan?{plan,index,start:scene.simTime,frame:null,used:new Set()}:null;
  }

  function tickBoardSequence(scene) {
    const team=scene.ball.owner?.team ?? scene.ball.flight?.team ?? scene.possessionTeam;
    if (team!==scene.boardTeam) startBoardSequence(scene,team,3,false);
    const seq=scene.sequence;
    if (!seq) return;
    const step=Math.floor((scene.simTime-seq.start)/1.15);
    const frame=seq.plan.frames[step];
    if (frame!==seq.frame) {
      seq.frame=frame;
      seq.used.clear();
    }
    if (!frame && seq.index%5!==3 && step>=Math.max(2,seq.plan.frames.length))
      startBoardSequence(scene,team,3,false);
  }

  function boardTarget(scene,p) {
    if (p.team!==scene.ownSide || !scene.sequence) return null;
    const {plan,frame}=scene.sequence;
    return frame?.players[p.n-1] || plan.shape?.[p.n-1];
  }

  function followBoardOrder(scene,owner) {
    const seq=scene.sequence;
    if (!seq?.frame || owner.team!==scene.ownSide || seq.used.has(owner.n)) return false;
    const order=boardTarget(scene,owner)?.move;
    if (!order || order==="Move") return false;
    if (order==="Pass") {
      if (!chooseMatchPass(scene,owner)) return false;
      seq.used.add(owner.n);
      return true;
    }
    if (order==="Dribble" || order==="Wait") {
      owner.kickCool=0.1;
      return true;
    }
    if (order==="Shoot" && (owner.team?1-owner.u:owner.u)>0.62) {
      seq.used.add(owner.n);
      // Shoot affects the simulation. Only a recorded shot can send the ball towards goal.
      owner.facing=owner.team===0?2:6;
      owner.kickCool=0.25;
      return true;
    }
    return false;
  }

  function resetMatchKickoff(scene, teamWithBall) {
    scene.contact = null;
    startBoardSequence(scene,teamWithBall);
    for (const p of scene.players) {
      // Keep tactical targets intact while both teams line up in their own half.
      const setup=boardTarget(scene,p);
      const u=setup?.u ?? p.baseU;
      const depth = p.team ? 1 - u : u;
      const start = p.role === "GK" ? 0.06 : Math.min(0.47, depth * 0.69);
      p.u = p.team ? 1 - start : start;
      p.v = 0.5 + ((setup?.v ?? p.baseV) - 0.5) * 0.84;
      p.targetU = p.baseU; p.targetV = p.baseV;
      p.facing = p.team === 0 ? 2 : 6; p.animClock = 0; p.moving = false; p.kickCool = 0.6;
      p.vDrift = 0;
      const s = matchFieldToScreen(p.u, p.v);
      p.baseX = s.x; p.baseY = s.y;
    }
    const ball = scene.ball;
    ball.u = 0.5; ball.v = 0.5; ball.z = 0; ball.flight = null; ball.owner = null; ball.looseT = 0;
    scene.holdTimer = 0;
    scene.possessionTeam = teamWithBall;
    // Kick-off taker: the central outfield player closest to the centre spot.
    const dir = teamWithBall === 0 ? 1 : -1;
    let taker = null, bestD = Infinity;
    for (const p of scene.players) {
      if (p.team !== teamWithBall || p.role === "GK") continue;
      const d = Math.hypot(p.u - 0.5, p.v - 0.5);
      if (d < bestD) { bestD = d; taker = p; }
    }
    if (taker) {
      taker.u = 0.5 - dir * 0.018; taker.v = 0.5;
      taker.facing = dir > 0 ? 2 : 6;
      ball.owner = taker;
      scene.possessionTeam = teamWithBall;
      scene.tracked = { team: teamWithBall, index: taker.n - 1 };
      const s = matchFieldToScreen(taker.u, taker.v);
      taker.baseX = s.x; taker.baseY = s.y;
    }
    ball.u = taker ? taker.u + dir * 0.014 : 0.5;
    ball.v = 0.5;
  }

  function matchNearestPlayer(scene, u, v, filter) {
    let best = null, bestD = Infinity;
    for (const p of scene.players) {
      if (filter && !filter(p)) continue;
      const d = Math.hypot(p.u - u, p.v - v);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best ? { p: best, d: bestD } : null;
  }

  function startMatchFlight(scene, opts) {
    const ball = scene.ball;
    ball.owner = null;
    ball.looseT = 0;
    ball.flight = {
      fromU: opts.fromU, fromV: opts.fromV,
      toU: Math.max(-0.03, Math.min(1.03, opts.toU)),
      toV: Math.max(0, Math.min(1, opts.toV)),
      t: 0, dur: Math.max(0.22, opts.dur || 0.6),
      height: opts.height || 0,
      kind: opts.kind || "pass",
      team: opts.team,
      targetPlayer: opts.targetPlayer || null,
      keeperId:opts.keeperId, recorded:!!opts.recorded, restart:opts.restart
    };
    ball.lastTeam = opts.team;
    ball.z = 0;
  }

  // Show a recent simulated pass during fast playback.
  // Move the interceptor to the point where they meet the pass.
  function recordedPass(scene,owner) {
    const passes=scene.match?.passes;
    if (!passes?.length || scene.passCursor>=passes.length) return false;
    const start=Math.max(scene.passCursor,passes.length-4);
    let index=start;
    while (index<passes.length-1 && passes[index].from!==owner.playerId) index++;
    const pass=passes[index];
    const id=pass.interceptor??pass.to;
    const recipient=scene.players.find(p=>p.playerId===id);
    scene.passCursor=index+1;
    if (pass.out || !recipient || recipient===owner) return false;
    const intercepted=recipient.team!==owner.team;
    const receiver=scene.players.find(p=>p.playerId===pass.to);
    const dir=owner.team===0?1:-1;
    const dist=Math.hypot(recipient.u-owner.u,recipient.v-owner.v);
    const lead=intercepted?0:dir*Math.min(0.045,dist*0.15);
    let cutU=0,cutV=0;
    if (intercepted && receiver && receiver!==recipient) {
      const dx=receiver.u-owner.u,dy=receiver.v-owner.v;
      const t=Math.max(0.1,Math.min(1,((recipient.u-owner.u)*dx+(recipient.v-owner.v)*dy)/(dx*dx+dy*dy||1)));
      cutU=owner.u+t*dx-recipient.u;
      cutV=owner.v+t*dy-recipient.v;
      const scale=Math.min(1,0.07/(Math.hypot(cutU,cutV)||1));
      cutU*=scale;cutV*=scale;
    }
    startMatchFlight(scene,{
      fromU:owner.u,fromV:owner.v,
      toU:Math.max(0.03,Math.min(0.97,recipient.u+lead+cutU)),
      toV:recipient.v+cutV,
      dur:Math.max(0.24,Math.min(0.8,dist/0.8)),height:intercepted?6:Math.min(34,dist*55),
      kind:"pass",team:owner.team,targetPlayer:recipient,recorded:true
    });
    return true;
  }

  function chooseMatchPass(scene, owner) {
    if (scene.match?.passes) return recordedPass(scene,owner);
    const dir = owner.team === 0 ? 1 : -1;
    const cands = [];
    for (const p of scene.players) {
      if (p.team !== owner.team || p === owner || p.role === "GK") continue;
      const dist = Math.hypot(p.u - owner.u, p.v - owner.v);
      if (dist < 0.055 || dist > 0.72) continue;
      const prog = (p.u - owner.u) * dir;
      const roleW = p.role === "FWD" ? 1.35 : p.role === "MID" ? 1.12 : 0.82;
      const w = Math.max(0.08, ((1.15 + prog * 2.2) / (0.45 + dist * 1.15)) * roleW);
      const order=boardTarget(scene,p)?.move;
      const factor=order==="Move" || order==="Shoot" ? 2 : order==="Wait" ? 0.5 : 1;
      const style=owner.team===scene.ownSide ? scene.tactics?.passing : null;
      const distanceWeight=style==="long"?0.6+dist*2:style==="short"?1/(0.6+dist*2):1;
      cands.push({p,w:w*factor*distanceWeight});
    }
    if (!cands.length) {
      // Fallback: find any teammate, including a safe back pass.
      const mates = scene.players.filter((p) => p.team === owner.team && p !== owner);
      for (const p of mates) {
        const dist = Math.hypot(p.u - owner.u, p.v - owner.v);
        if (dist > 0.04) cands.push({ p, w: 1 / (0.4 + dist) });
      }
    }
    if (!cands.length) return false;
    let total = cands.reduce((s, c) => s + c.w, 0);
    let roll = Math.random() * total;
    let target = cands[cands.length - 1].p;
    for (const c of cands) {
      roll -= c.w;
      if (roll <= 0) { target = c.p; break; }
    }
    const dist = Math.hypot(target.u - owner.u, target.v - owner.v);
    const lead = dir * (0.035 + dist * 0.06);
    startMatchFlight(scene, {
      fromU: owner.u, fromV: owner.v,
      toU: target.u + lead, toV: target.v + (Math.random() - 0.5) * 0.025,
      dur: Math.max(0.32, Math.min(1.25, dist / 0.62)),
      height: Math.min(52, 12 + dist * 42),
      kind: "pass", team: owner.team, targetPlayer: target
    });
    owner.kickCool = 0.35;
    return true;
  }

  function startMatchShot(scene, team, goal, shotType, shooter=null) {
    const dir = team === 0 ? 1 : -1;
    const goalU = team === 0 ? 1 : 0;
    const ownGoalU = team === 0 ? 0 : 1;
    if (shotType?.playerId != null) {
      const byId = scene.players.find((p) => p.team === team && Number(p.playerId) === Number(shotType.playerId));
      if (byId) shooter = byId;
    }
    if (!shooter) {
      const attackers = scene.players.filter((p) => p.team === team && p.role !== "GK");
      const targetU = team === 0 ? 0.76 : 0.24;
      attackers.sort((a, b) => {
        const ra = a.role === "FWD" ? 0 : a.role === "MID" ? 1 : 2;
        const rb = b.role === "FWD" ? 0 : b.role === "MID" ? 1 : 2;
        if (ra !== rb) return ra - rb;
        return Math.abs(a.u - targetU) - Math.abs(b.u - targetU);
      });
      shooter = attackers[0] || scene.players.find((p) => p.team === team);
    }
    const fromU = shotType?.penalty ? (team===0?0.86:0.14) : team === 0
      ? Math.max(0.62, Math.min(0.9, shooter ? shooter.u : 0.78))
      : Math.min(0.38, Math.max(0.1, shooter ? shooter.u : 0.22));
    const fromV = shotType?.penalty ? 0.5 : shooter ? Math.max(0.22, Math.min(0.78, shooter.v)) : 0.5;
    if (shooter) {
      shooter.u = fromU; shooter.v = fromV;
      shooter.facing = dir > 0 ? 2 : 6;
      shooter.moving = false;
      shooter.kickCool = 0.8;
      const s = matchFieldToScreen(shooter.u, shooter.v);
      shooter.baseX = s.x; shooter.baseY = s.y;
    }
    let targetV;
    let kind;
    if (goal) {
      const side = Math.random() < 0.5 ? -1 : 1;
      targetV = 0.5 + side * (0.04 + Math.random() * 0.13);
      kind = "goal";
    } else if (shotType === "save" || shotType?.kind==="save") {
      const side = Math.random() < 0.5 ? -1 : 1;
      targetV = 0.5 + side * (0.02 + Math.random() * 0.14);
      kind = "save";
    } else {
      targetV = Math.random() < 0.5 ? 0.08 + Math.random() * 0.10 : 0.82 + Math.random() * 0.10;
      kind = "wide";
    }
    const gk = scene.players.find((p) => p.team === (1 - team) && p.role === "GK");
    if (gk) {
      gk.targetU = ownGoalU === 0 ? 0.028 : 0.972;
      gk.targetV = Math.max(0.37, Math.min(0.63, targetV));
    }
    const dist = Math.abs(goalU - fromU);
    startMatchFlight(scene, {
      fromU, fromV,
      toU: goalU + dir * 0.025, toV: targetV,
      dur: Math.max(0.38, Math.min(0.95, dist / 0.55)),
      height: Math.min(28, 8 + dist * 24),
      kind, team, targetPlayer: shooter, keeperId:shotType?.keeperId
    });
  }

  function startMatchCorner(scene, team, playerId) {
    const dir = team === 0 ? 1 : -1;
    const cornerU = team === 0 ? 1 : 0;
    const cornerV = Math.random() < 0.5 ? 0.075 : 0.925;
    const leftCorner=team===0 ? cornerV<0.5 : cornerV>0.5;
    startBoardSequence(scene,team,leftCorner?0:1);
    const attackers = scene.players.filter((p) => p.team === team && p.role !== "GK");
    const taker = scene.players.find(p=>p.team===team && p.playerId===playerId) || attackers[0];
    if (taker) {
      taker.u = cornerU - dir * 0.04;
      taker.v = cornerV < 0.5 ? cornerV + 0.03 : cornerV - 0.03;
      taker.facing = dir > 0 ? 2 : 6;
      taker.kickCool = 0.7;
      const s = matchFieldToScreen(taker.u, taker.v);
      taker.baseX = s.x; taker.baseY = s.y;
    }
    startMatchFlight(scene, {
      fromU: cornerU - dir * 0.025, fromV: cornerV,
      toU: cornerU - dir * (0.16 + Math.random() * 0.08),
      toV: 0.33 + Math.random() * 0.34,
      dur: 0.85, height: 40, kind: "cross", team
    });
    scene.possessionTeam = team;
  }

  function takeThrowIn(scene,e,team) {
    const taker=scene.players.find(p=>p.team===team && p.playerId===e.playerId) ||
      matchNearestPlayer(scene,e.u,e.v,p=>p.team===team && p.role!=="GK")?.p;
    const receiver=scene.players.find(p=>p.team===team && p!==taker && p.playerId===e.receiverId) ||
      matchNearestPlayer(scene,e.targetU,e.targetV,p=>p.team===team && p!==taker)?.p;
    scene.possessionTeam=team;
    if (!taker || !receiver) return;
    taker.u=e.u;
    taker.v=e.v?0.98:0.02;
    taker.facing=e.v?0:4;
    taker.kickCool=0.45;
    receiver.u=e.targetU;
    receiver.v=e.targetV;
    startMatchFlight(scene,{fromU:e.u,fromV:e.v,toU:e.targetU,toV:e.targetV,
      kind:"throwIn",team,targetPlayer:receiver,recorded:true,
      dur:e.long?0.72:0.42,height:e.long?36:20});
  }

  function startEventVisual(scene, e) {
    if (!e) return false;
    const m = scene.match;
    const team = e.teamId === m.homeId ? 0 : (e.teamId === m.awayId ? 1 : null);
    if (e.type === "goal" && team != null) {
      startMatchShot(scene, team, true, e);
      return true;
    }
    if (e.kind==="throwIn" && team!=null) {
      scene.passCursor=Math.max(scene.passCursor??0,e.passIndex+1);
      startMatchFlight(scene,{fromU:scene.ball.u,fromV:scene.ball.v,toU:e.u,toV:e.v,
        kind:"out",team:1-team,dur:0.38,height:5,restart:e});
      return true;
    }
    if (e.type === "chance" && team != null) {
      if (e.kind === "save" || e.stat === "shotOn") { startMatchShot(scene, team, false, e); return true; }
      if (e.kind === "shotoff" || e.stat === "shotOff") { startMatchShot(scene, team, false, {playerId:e.playerId,kind:"wide"}); return true; }
      if (e.kind === "corner" || e.stat === "corner") { startMatchCorner(scene, team,e.playerId); return true; }
      if (e.kind === "penalty" || e.stat === "penalty") {
        const dir = team === 0 ? 1 : -1;
        scene.possessionTeam=team;
        startBoardSequence(scene,team,4);
        const spotU = team === 0 ? 0.86 : 0.14;
        for (const p of scene.players) {
          if (p.team === (1 - team) && p.role === "GK") { p.u = team === 0 ? 0.972 : 0.028; p.v = 0.5; break; }
        }
        const shooter=scene.players.find(p=>p.team===team && p.playerId===e.playerId);
        scene.penaltyTaker=shooter;
        if (shooter) { shooter.u = spotU - dir * 0.03; shooter.v = 0.5; }
        scene.ball.owner = null; scene.ball.flight = null;
        scene.ball.u = spotU; scene.ball.v = 0.5;
        scene.holdTimer = 0.55; scene.holdTeam = team; scene.holdAction = "penalty";
        return true;
      }
      if (e.kind === "foul") {
        const fouledTeam = team;
        const taker=scene.players.find(p=>p.team===team && p.playerId===e.takerId);
        const victim=scene.players.find(p=>p.team===team && p.playerId===e.playerId);
        const spot=victim || scene.ball;
        const cand = taker ? {p:taker} : matchNearestPlayer(scene,spot.u,spot.v,p=>p.team===team && p.role!=="GK");
        if (cand) {
          cand.p.u=spot.u; cand.p.v=spot.v;
          scene.ball.flight = null; scene.ball.owner = cand.p;
          scene.ball.u = cand.p.u; scene.ball.v = cand.p.v;
          scene.possessionTeam = fouledTeam;
          cand.p.kickCool=0.45;
          return true;
        }
        return false;
      }
    }
    return false;
  }

  function resolveMatchFlight(scene) {
    const ball = scene.ball;
    const f = ball.flight;
    if (!f) return;
    // Retain the completed flight only for the renderer's follow-through.
    scene.contact = {flight:f,time:scene.simTime};
    ball.flight = null;
    ball.z = 0;
    ball.u = Math.max(0.02, Math.min(0.98, f.toU));
    ball.v = Math.max(0.03, Math.min(0.97, f.toV));
    const homeId = scene.match.homeId, awayId = scene.match.awayId;
    const gkTeam = 1 - f.team;
    const gk = scene.players.find(p=>p.team===gkTeam &&
      (f.keeperId!=null?p.playerId===f.keeperId:p.role==="GK"));
    if (f.kind==="out") {
      takeThrowIn(scene,f.restart,1-f.team);
      return;
    }
    if (f.kind === "goal") {
      ball.owner = null;
      ball.u = f.team === 0 ? 0.995 : 0.005;
      scene.holdTimer = 0.95;
      scene.holdTeam = gkTeam;
      scene.holdAction = "kickoff";
      scene.possessionTeam = gkTeam;
      return;
    }
    if (f.kind === "save" || f.kind === "wide") {
      if (gk) {
        gk.u = gkTeam === 0 ? 0.028 : 0.972;
        gk.v = f.kind === "save" ? Math.max(0.39, Math.min(0.61, f.toV)) : 0.5;
        gk.kickCool = 0.7;
        gk.moving = false;
        const s = matchFieldToScreen(gk.u, gk.v);
        gk.baseX = s.x; gk.baseY = s.y;
        ball.owner = gk;
        ball.u = gk.u; ball.v = gk.v;
        scene.possessionTeam = gkTeam;
        if (f.kind==="wide") startBoardSequence(scene,gkTeam,2);
        scene.tracked = { team: gkTeam, index: 0 };
      }
      return;
    }
    if (f.kind === "pass" || f.kind === "cross" || f.kind==="throwIn") {
      let cand = null;
      if (f.targetPlayer) {
        const d = Math.hypot(f.targetPlayer.u - ball.u, f.targetPlayer.v - ball.v);
        if (d < 0.085 || f.recorded) cand = { p: f.targetPlayer, d };
      }
      if (!cand) {
        const nearest = matchNearestPlayer(scene, ball.u, ball.v, (p) => p.role !== "GK" || Math.abs(p.u - (p.team === 0 ? 0 : 1)) < 0.12);
        if (nearest && nearest.d < 0.075) cand = nearest;
      }
      if (cand && cand.p) {
        const p = cand.p;
        ball.owner = p;
        p.kickCool = f.recorded?0.12:0.35;
        scene.possessionTeam = p.team;
        scene.tracked = { team: p.team, index: p.n - 1 };
      } else {
        ball.owner = null;
        ball.looseT = 0;
        scene.possessionTeam = f.team;
      }
      return;
    }
    ball.owner = null;
    ball.looseT = 0;
  }

  function pendingMatchVisual(scene) {
    return scene.eventCursor<scene.events.length || scene.eventQueue.length>0 ||
      scene.holdTimer>0 || (scene.ball.flight && scene.ball.flight.kind!=="pass");
  }

  function updateMatchScene(scene, live, dt) {
    const m = scene.match;
    const ball = scene.ball;
    const minute = Math.max(0, Math.min(120, Number(live.minute) || 0));
    if (minute !== scene.lastMinute) {
      while (scene.eventCursor < scene.events.length && (Number(scene.events[scene.eventCursor].minute) || 0) <= minute) {
        scene.eventQueue.push(scene.events[scene.eventCursor++]);
      }
      scene.lastMinute = minute;
    }
    scene.simTime += dt;

    // Hold phases: goal celebration, penalty pause, etc.
    if (scene.holdTimer > 0) {
      scene.holdTimer -= dt;
      // Keep players gently returning to shape while the ball is dead.
      moveMatchPlayers(scene, live, dt, true);
      if (scene.holdTimer <= 0) {
        const action = scene.holdAction;
        scene.holdAction = null;
        if (action === "kickoff") resetMatchKickoff(scene, scene.holdTeam);
        else if (action === "penalty") {
          const shooter=scene.penaltyTaker;
          scene.penaltyTaker=null;
          if (shooter) { ball.owner = shooter; shooter.kickCool = 0.45; }
        }
      }
      updateTracked(scene);
      return;
    }

    tickBoardSequence(scene);

    // Play the next queued match event when the ball is not in flight.
    if (!ball.flight && scene.eventQueue.length) {
      let guard = 0;
      while (scene.eventQueue.length && guard++ < 4) {
        const ev = scene.eventQueue.shift();
        if (startEventVisual(scene, ev)) break;
      }
    }

    if (ball.flight) {
      const f = ball.flight;
      f.t += dt;
      const k = Math.max(0, Math.min(1, f.t / f.dur));
      ball.u = f.fromU + (f.toU - f.fromU) * k;
      ball.v = f.fromV + (f.toV - f.fromV) * k;
      ball.z = Math.sin(Math.PI * k) * f.height;
      if (k >= 1) resolveMatchFlight(scene);
    } else if (!ball.owner) {
      ball.z = Math.max(0, ball.z - dt * 90);
      // Let the team with the minute's possession bias pick up a loose ball.
      if (!scene.looseTeamSet) {
        const frames = Array.isArray(m.possessionFrames) ? Number(m.possessionFrames[Math.max(0, minute - 1)]) : 2;
        const bias = Number.isFinite(frames) ? Math.max(0, Math.min(1, frames / 4)) : 0.5;
        scene.possessionTeam = Math.random() < bias ? 0 : 1;
        scene.looseTeamSet = true;
      }
      const cand = matchNearestPlayer(scene, ball.u, ball.v, (p) => {
        if (p.role !== "GK") return true;
        const ownU = p.team === 0 ? 0.09 : 0.91;
        return (p.team === 0 ? ball.u < ownU : ball.u > ownU) && Math.abs(p.v - ball.v) < 0.26;
      });
      if (cand && (cand.d < 0.055 || (cand.p.role === "GK" && cand.d < 0.10 && Math.abs(ball.u - (cand.p.team === 0 ? 0 : 1)) < 0.10))) {
        ball.owner = cand.p;
        cand.p.kickCool = 0.35;
        scene.possessionTeam = cand.p.team;
        scene.looseTeamSet = false;
        scene.tracked = { team: cand.p.team, index: cand.p.n - 1 };
      }
    } else {
      const owner = ball.owner;
      const dir = owner.team === 0 ? 1 : -1;
      ball.u = Math.max(0.015, Math.min(0.985, owner.u + dir * 0.014));
      ball.v = Math.max(0.03, Math.min(0.97, owner.v));
      ball.z = 0;
      scene.looseTeamSet = false;
      owner.kickCool -= dt;
      if (owner.kickCool <= 0 && !followBoardOrder(scene,owner)) {
        if (!chooseMatchPass(scene,owner)) owner.kickCool=0.12;
      }
    }

    moveMatchPlayers(scene, live, dt, false);
    updateTracked(scene);
  }

  function updateTracked(scene) {
    if (scene.ball.owner) {
      scene.tracked = { team: scene.ball.owner.team, index: scene.ball.owner.n - 1 };
    } else if (!scene.tracked) {
      const near = matchNearestPlayer(scene, scene.ball.u, scene.ball.v, (p) => p.role !== "GK");
      if (near && near.p) scene.tracked = { team: near.p.team, index: near.p.n - 1 };
    }
  }

  function moveMatchPlayers(scene, live, dt, deadBall) {
    const ball = scene.ball;
    const possTeam = ball.owner ? ball.owner.team : (ball.flight ? ball.flight.team : scene.possessionTeam);
    const dirOf = (p) => (p.team === 0 ? 1 : -1);
    const chasers = [null, null];
    for (let t = 0; t < 2; t++) {
      let best = null, bestD = Infinity;
      for (const p of scene.players) {
        if (p.team !== t || p.role === "GK") continue;
        const d = Math.hypot(p.u - ball.u, p.v - ball.v);
        if (d < bestD) { bestD = d; best = p; }
      }
      chasers[t] = best;
    }
    const owner = ball.owner;
    for (const p of scene.players) {
      const dir = dirOf(p);
      let targetU, targetV;
      if (p.role === "GK") {
        const ownU = p.team === 0 ? 0.028 : 0.972;
        targetU = ownU;
        targetV = 0.5 + (ball.v - 0.5) * 0.34;
        const shot=ball.flight;
        if (shot && shot.team!==p.team && ["save","goal","wide"].includes(shot.kind)) {
          targetV=shot.toV;
          targetU=ownU+dir*(shot.kind==="save"?0.025:0);
        } else if (scene.holdTimer <= 0 && !ball.owner && !ball.flight) {
          const ownBox = p.team === 0 ? ball.u < 0.10 : ball.u > 0.90;
          if (ownBox && Math.abs(ball.v - 0.5) < 0.28 && Math.hypot(ball.u - p.u, ball.v - p.v) < 0.12) {
            targetU = ball.u;
            targetV = ball.v;
          }
        }
        targetV = Math.max(0.36, Math.min(0.64, targetV));
      } else if (owner === p && !deadBall) {
        targetU = Math.max(0.04, Math.min(0.96, p.u + dir * 0.09));
        targetV = Math.max(0.07, Math.min(0.93, p.v + (0.5 - p.v) * 0.10 + Math.sin(scene.simTime * 0.9 + p.n * 1.3) * 0.02));
      } else {
        const hasBall = possTeam === p.team;
        const ballAdv = (ball.u - 0.5) * dir; // -0.5..0.5 in own attacking direction
        const baseShift = hasBall
          ? 0.055 + ballAdv * 0.17
          : -0.035 + ballAdv * 0.12;
        targetU = p.baseU + dir * baseShift;
        const depth=p.team===0?targetU:1-targetU;
        const limit=p.role==="DEF"?[0.10,0.80]:p.role==="MID"?[0.16,0.88]:[0.26,0.94];
        const bounded=Math.max(limit[0],Math.min(limit[1],depth));
        targetU=p.team===0?bounded:1-bounded;
        targetV = p.baseV * 0.82 + ball.v * 0.18 + Math.sin(scene.simTime * 0.55 + p.n * 1.7 + p.team) * 0.018;
        targetV = Math.max(0.055, Math.min(0.945, targetV));
        if (!deadBall) {
          const chase = p === chasers[p.team];
          const dOwner = owner ? Math.hypot(owner.u - p.u, owner.v - p.v) : 9;
          if (chase && (!owner || owner.team !== p.team || owner === p)) {
            targetU = ball.u; targetV = ball.v;
          } else if (owner && owner.team !== p.team && dOwner<0.15) {
            targetU=owner.u-dir*0.07;
            targetV=owner.v+(p.baseV<owner.v?-0.055:0.055);
          } else if (owner && hasBall) {
            const nearby=matchNearestPlayer(scene,p.u,p.v,q=>q!==p);
            if (nearby && nearby.d<0.13) {
              const shift=p.v===nearby.p.v?(p.n%2?1:-1):Math.sign(p.v-nearby.p.v);
              targetV=Math.max(0.055,Math.min(0.945,targetV+shift*(0.13-nearby.d)));
            }
          } else if (!owner && !ball.flight && Math.hypot(ball.u - p.u, ball.v - p.v) < 0.18) {
            targetU = ball.u; targetV = ball.v;
          }
        }
      }
      const target=boardTarget(scene,p);
      if (target && p.role!=="GK" && !deadBall) {
        const press=p===chasers[p.team] && (possTeam!==p.team || (!owner && !ball.flight));
        if (ball.flight?.targetPlayer===p && ball.flight.kind==="pass") {
          targetU=ball.flight.toU; targetV=ball.flight.toV;
        } else if (target.move==="Wait") {
          targetU=p.u; targetV=p.v;
        } else if (!press && (p!==owner || target.move==="Dribble" || target.move==="Move")) {
          targetU=target.u; targetV=target.v;
        }
      }
      if (p.team===scene.ownSide && p.role!=="GK" && !deadBall && p!==owner &&
          p!==ball.flight?.targetPlayer && target?.move!=="Wait") {
        const order=live.instructions?.[p.playerId] ?? scene.tactics?.individualInstructions?.[p.playerId];
        const pressing=chasers[p.team]===p && possTeam!==p.team;
        if (order==="Man 2 Man" && possTeam!==p.team) {
          const id=live.marks?.[p.playerId];
          const opponent=scene.players.find(q=>q.team!==p.team && (id!=null?q.playerId===id:q.n===13-p.n));
          if (opponent) { targetU=opponent.u-dir*0.035; targetV=opponent.v; }
        } else if (!pressing) {
          if (order==="Up") targetU+=dir*0.1;
          if (order==="Back") targetU-=dir*0.1;
          if (order==="Left") targetV-=dir*0.14;
          if (order==="Right") targetV+=dir*0.14;
          if (live.offsideTrap && p.role==="DEF" && possTeam!==p.team) targetU+=dir*0.05;
        }
        targetU=Math.max(0.03,Math.min(0.97,targetU));
        targetV=Math.max(0.04,Math.min(0.96,targetV));
      }
      if (!deadBall && (ball.flight?.kind==="pass" || ball.flight?.kind==="throwIn") && ball.flight.targetPlayer===p) {
        targetU=ball.flight.toU; targetV=ball.flight.toV;
      }
      const restart=ball.flight?.restart;
      const throwing=restart && p.playerId===restart.playerId;
      const receiving=restart && p.playerId===restart.receiverId;
      if (throwing || receiving) {
        targetU=throwing?restart.u:restart.targetU;
        targetV=throwing?restart.v:restart.targetV;
      }
      p.targetU = targetU; p.targetV = targetV;
      let speed;
      if (p.role === "GK") speed = ball.flight?.kind==="save"?0.36:0.13;
      else if (owner === p) speed = 0.155;
      else if (p === chasers[p.team]) speed = 0.27;
      else speed = p.role === "FWD" ? 0.205 : p.role === "MID" ? 0.19 : 0.17;
      if (p.team===scene.ownSide && p.role!=="GK") {
        if (live.message==="demand") speed*=1.08;
        if (live.message==="calm") speed*=0.96;
      }
      if (throwing || receiving) speed=0.36;
      if (deadBall) speed *= 0.55;
      const oldU = p.u, oldV = p.v;
      const dx = targetU - p.u, dy = targetV - p.v;
      const dist = Math.hypot(dx, dy);
      let moved = false;
      if (dist > 0.004) {
        const step = Math.min(dist, speed * dt);
        p.u = Math.max(0.02, Math.min(0.98, p.u + (dx / dist) * step));
        p.v = Math.max(0.035, Math.min(0.965, p.v + (dy / dist) * step));
        if (p.role === "GK") {
          const ownU = p.team === 0 ? 0.028 : 0.972;
          if (Math.abs(p.u - ownU) > 0.085) p.u = ownU + Math.sign(p.u - ownU) * 0.085;
        }
        const oldS = matchFieldToScreen(oldU, oldV);
        const newS = matchFieldToScreen(p.u, p.v);
        const sdx = newS.x - oldS.x, sdy = newS.y - oldS.y;
        if (Math.hypot(sdx, sdy) > 2.5) {
          p.facing = matchFacingFrom(sdx, sdy);
          p.moving = true;
          p.animClock += dt * (speed > 0.23 ? 11 : 8.5);
          moved = true;
        }
      }
      if (!moved) {
        p.moving = false;
        const s = matchFieldToScreen(p.u, p.v);
        const bs = matchFieldToScreen(ball.u, ball.v);
        p.facing = matchFacingFrom(bs.x - s.x, bs.y - s.y);
      }
      const s = matchFieldToScreen(p.u, p.v);
      p.baseX = s.x; p.baseY = s.y;
    }
  }

  function stopMatchAnim() {
    if (matchAnimFrame && typeof cancelAnimationFrame === "function") cancelAnimationFrame(matchAnimFrame);
    matchAnimFrame = null;
  }

  function startMatchAnim() {
    if (typeof requestAnimationFrame !== "function") return;
    const canvas = overlay.querySelector("#matchAnim");
    if (!canvas || typeof canvas.getContext !== "function") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const liveInfo0 = (state.liveMatch && state.liveMatch.computed && state.liveMatch.computed.selectedMatch) || null;
    const fixture0 = (state.liveMatch && state.liveMatch.computed && state.liveMatch.computed.fixture) || {};
    const key = `${fixture0.round || 0}:${fixture0.date || ""}:${liveInfo0 ? liveInfo0.homeId : 0}:${liveInfo0 ? liveInfo0.awayId : 0}`;
    if (!matchScene || matchScene.key !== key) {
      matchScene = liveInfo0 ? createMatchScene(state.liveMatch) : {
        key, match: null, players: [], sprites: createMatchSpriteSet(), ball: { u: 0.5, v: 0.5, z: 0, owner: null, flight: null }, fieldToScreen: matchFieldToScreen
      };
    }
    const scene = matchScene;
    // Keep the displayed names in sync after substitutions or lineup swaps.
    if (scene.match) {
      try {
        const hl = matchLineupPlayers(scene.match.homeId);
        const al = matchLineupPlayers(scene.match.awayId);
        for (const p of scene.players) {
          const pl = (p.team === 0 ? hl : al)[p.n - 1];
          if (pl) {p.playerName=playerDisplayName(pl); p.playerId=pl.id;}
        }
      } catch (_) { /* ignore */ }
    }

    const radar = overlay.querySelector(".hd-radar");
    const kits = liveInfo0 && [
      matchBarKit(liveInfo0.homeId,liveInfo0.awayId),
      matchBarKit(liveInfo0.awayId,liveInfo0.homeId)
    ];
    if (kits) kits[1] = hdAwayKit(kits[0], kits[1]);
    function drawSprite(p, x, y, facing, loopFrame, scale) {
      const set = scene.sprites, SPR = set.SPR;
      if (!SPR) return;
      const isKeeper = p.role === "GK";
      const img = isKeeper ? (set.keeperSheet || set.keeperImg) : (p.team === 0 ? (set.homeSheet || set.playerImg) : (set.awaySheet || set.playerImg));
      const ready = isKeeper ? set.keeperReady : set.playerReady;
      if (!ready || !img) {
        // Fallback silhouette while the sprite sheets are still loading.
        const col = isKeeper ? "#38acdc" : (p.team === 0 ? (p.team === 0 && set.homeSheet ? "#d6352f" : "#d6352f") : "#7a1f3d");
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,.28)";
        ctx.beginPath();
        ctx.ellipse(x, y - 2, 15 * scale, 6 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.fillRect(x - 6 * scale, y - 24 * scale, 12 * scale, 18 * scale);
        ctx.fillStyle = "#f0c29b";
        ctx.beginPath();
        ctx.arc(x, y - 29 * scale, 5 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      const fw = SPR.player.w, fh = SPR.player.h;
      let frameIdx;
      if (isKeeper) {
        const group = (facing === 4 || facing === 5 || facing === 6 || facing === 7) ? 1 : 0;
        frameIdx = group * 5 + (loopFrame % 5);
      } else {
        frameIdx = (p.team === 0 ? 0 : 40) + (facing % 8) * 5 + (loopFrame % 5);
      }
      const px = fw * scale, py = fh * scale;
      ctx.drawImage(img, frameIdx * fw, 0, fw, fh, Math.round(x - px / 2), Math.round(y - py), px, py);
    }

    const start = (typeof performance !== "undefined" ? performance.now() : Date.now());
    let lastNow = start;

    function draw(now) {
      if (document.body.dataset.screen !== "matchscr") {
        matchAnimFrame = null;
        return;
      }
      const delta = Math.max(0, Math.min(0.08, (now - lastNow) / 1000));
      lastNow = now;
      const liveNow = state.liveMatch;
      const isLiveNow = !!(liveNow && liveNow.phase === "live");
      const animPaused = !isLiveNow || liveNow.shootoutStep!=null || liveNow.paused || liveNow.halfTime || liveNow.cutscene || liveNow.replay || liveNow.tacticsOverlay || liveNow.teamSelection || !!state.modal;
      const hd = document.documentElement.dataset.mode === "hd" && window.USM2HDMatch;
      if (hd) hd.mount(canvas, bg.src, matchFieldToScreen);
      ctx.clearRect(0, 0, 1920, 1440);
      if (scene.match && liveNow?.phase !== "details") {
        prepareMatchSprites(scene, liveNow, scene.homeName, scene.awayName);
        if (!animPaused) {
          const speed = Math.max(1, Math.min(8, Number(liveNow.speed) || 1));
          updateMatchScene(scene, liveNow, delta * speed);
        }
        const set = scene.sprites, SPR = set.SPR;
        const ball = scene.ball;
        const pose = hd && hd.motion(scene,matchFieldToScreen);
        if (hd && radar) hd.radar(radar,scene,kits);
        const bs = matchFieldToScreen(ball.u, ball.v);
        // Draw players + ball in depth order so nearer players overlap farther ones.
        const items = [];
        for (const p of scene.players) {
          const s = matchFieldToScreen(p.u, p.v);
          p.baseX = s.x; p.baseY = s.y;
          items.push({ kind: "p", p, x: s.x, y: s.y });
        }
        items.push({ kind: "b", x: bs.x, y: bs.y - Math.max(0, ball.z || 0) * 1.15 });
        // Keep the HD ball visible at the feet of nearby players.
        items.sort((a, b) => hd && a.kind !== b.kind ? (a.kind === "b" ? 1 : -1) : a.y - b.y);
        for (const it of items) {
          if (it.kind === "b") {
            if (hd) hd.ball(ctx,it.x,it.y,bs.y,pose);
            else if (SPR && set.ballReady) {
              const bw = SPR.ball.w, bh = SPR.ball.h;
              const s = 1.35;
              ctx.drawImage(set.ballImg, Math.round(it.x - bw * s / 2), Math.round(it.y - bh * s / 2), bw * s, bh * s);
            } else {
              ctx.beginPath();
              ctx.arc(it.x, it.y, 7, 0, Math.PI * 2);
              ctx.fillStyle = "#f4f4f4"; ctx.fill();
              ctx.strokeStyle = "#222"; ctx.lineWidth = 2; ctx.stroke();
            }
          } else {
            const p = it.p;
            const depthScale = 2.15 + p.v * 1.15;
            const loopFrame = p.moving ? (Math.floor(p.animClock) % 5 + 5) % 5 : 0;
            if (hd) hd.player(ctx,p,it.x,it.y,depthScale,kits[p.team],pose);
            else drawSprite(p, it.x, it.y, p.facing, loopFrame, depthScale);
          }
        }
        if (isLiveNow && liveNow.numbers) {
          ctx.save();
          ctx.font = "bold 26px monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "rgba(0,0,0,.78)";
          ctx.lineWidth = 5;
          for (const q of scene.players) {
            const sc = 2.15 + q.v * 1.15;
            const yy = q.baseY - (hd ? 39 : 43) * sc;
            ctx.strokeText(String(q.n), q.baseX, yy);
            ctx.fillText(String(q.n), q.baseX, yy);
          }
          ctx.restore();
        }
        if (state.matchSelectedPlayer) {
          const sel = state.matchSelectedPlayer;
          const target = scene.players.find((q) => (sel.side === "home" ? q.team === 0 : q.team === 1) && q.n === sel.index + 1);
          if (target) {
            ctx.save();
            ctx.strokeStyle = "#7dffb0";
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.ellipse(target.baseX, target.baseY, 62, 24, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      matchAnimFrame = requestAnimationFrame(draw);
    }
    matchAnimFrame = requestAnimationFrame(draw);
  }
  const TICKET_AREAS = [
    { key: "terraces", label: "Terraces", color: "#3b79ad" },
    { key: "coveredTerraces", label: "Covered Terraces", color: "#24527a" },
    { key: "seating", label: "Seating", color: "#e33b32" },
    { key: "coveredSeating", label: "Covered Seating", color: "#f2c230" },
    { key: "boxes", label: "Boxes", color: "#f28c28" },
    { key: "school", label: "Free School Tickets", color: "#8fbf7a" }
  ];
  const TICKET_COMPS = ["League", "Cup", "Season"];
  const TICKET_DEFAULT_PRICES=Engine.TICKET_DEFAULTS;

  function ticketPriceBook() {
    if (!state.game.ticketPrices || typeof state.game.ticketPrices !== "object") {
      state.game.ticketPrices = JSON.parse(JSON.stringify(TICKET_DEFAULT_PRICES));
    }
    for (const area of TICKET_AREAS) {
      if (!state.game.ticketPrices[area.key]) state.game.ticketPrices[area.key] = { ...TICKET_DEFAULT_PRICES[area.key] };
      for (const comp of TICKET_COMPS) {
        const v = Number(state.game.ticketPrices[area.key][comp]);
        state.game.ticketPrices[area.key][comp] = Number.isFinite(v) ? Math.max(0, Math.min(500, Math.round(v))) : TICKET_DEFAULT_PRICES[area.key][comp];
      }
    }
    const fin = Engine.normalizeFinance(state.game);
    const book = state.game.ticketPrices;
    fin.ticketPrice = Math.max(1, Math.round((Number(book.terraces.League) * 2 + Number(book.coveredTerraces.League) + Number(book.seating.League) * 2 + Number(book.coveredSeating.League)) / 6));
    return book;
  }

  function officeMenu(buttons) {
    return `<div class="modal-backdrop office-popup"><div class="dos-start">
      <div class="dos-panel office-menu">${buttons}</div></div></div>`;
  }

  function officeMessage(message) {
    return `<div class="modal-backdrop office-popup">
      <button class="dos-panel dos-injuries" data-action="closeModal">${esc(message)}</button></div>`;
  }

  function managerDialog() {
    const g = state.game, m = g.manager;
    const {reason, offers} = Engine.managerReview(g);
    const button = (action,label,id="") =>
      `<button type="button" data-action="${action}" data-job="${id}">${esc(label)}</button>`;
    const name = id=>Engine.teamById(id).name;
    const frame = (title, body, actions) => `<div class="modal-backdrop office-popup">
      <div class="season-review career-panel" role="dialog" aria-label="${esc(title)}">
        <header class="dos-heading">${esc(title)}</header>
        <div class="season-club">${esc(state.managerName)} &nbsp; / &nbsp; ${esc(currentTeam().name)}</div>
        <div class="career-body">${body}</div><footer>${actions}</footer>
      </div></div>`;
    if (state.modal === "passTurn") return frame("Pass to "+state.managerName,
      "Set up your team, then choose Play Match. The last manager due controls the match. Other games finish automatically.",
      button("closeModal","Continue"));
    if (state.modal === "resignConfirm") return frame("Resign",
      "Leave your current club? If no other club offers you a job, you will have to retire.",
      button("managerCancel","Back")+button("managerResign","Resign"));
    if (state.modal === "retireConfirm") return frame("Retire",
      "Decline all offers and end this career?",
      button("managerCancel","Back")+button("managerRetire","Retire"));
    if (reason === "retired") return frame("Retirement",
      "Your managerial career has ended. Your previous manual save is unchanged.",
      button("managerEnd","Main Menu"));
    const titles = {expiry:"Your contract has expired", dismissed:"You have been dismissed",
      resigned:"You have resigned", approach:"You have been approached"};
    const stay = reason === "approach";
    const rows = offers.map(o=>{
      const d = g.seasonSummary?.next.findIndex(ids=>ids.includes(o.teamId)) ?? careerDivision(o.teamId);
      return `<div class="career-row"><span>${esc(name(o.teamId))}<small>${esc(DIVISION_NAMES[d] || "League")}</small></span>
        <span>${o.years} years</span><span>${money(o.salary)} / yr</span>
        ${button("managerAccept",o.renewal?"Renew":"Accept",o.teamId)}</div>`;
    }).join("");
    return frame(titles[reason], offers.length ?
      `<div class="season-status">${stay ? "Choose another club or keep your current contract" : "Choose a contract"}</div>${rows}` :
      "No club has offered you a contract. You are forced to retire.",
      (m.status==="active" ? button("managerBack","Back") : "") +
      (stay ? button("managerStay","Stay at Club") : button(offers.length?"managerDecline":"managerRetire","Retire")));
  }

  function passTurn() {
    const g=state.game;
    state.managerName=g.managerName;
    state.teamId=g.teamId;
    state.division=state.resultsComp=DIVISION_CODES[currentTeam().division];
    state.fixtureClubId=state.cabinetTeamId=state.managerProfileTeamId=null;
    state.fixtureScroll=state.newsIndex=state.faxIndex=0;
    state.trainingSelected=state.teamSelSelected=state.transferSelected=null;
    state.resultsPage=state.selectedPlayerId=state.modal=null;
    state.tool="";
    setScreen("manascr");
    state.modal=g.currentRound===g.fixtures.length ? "seasonReview" : "passTurn";
    renderOverlay();
  }

  function takeManagerJob(choice) {
    const shared=!!state.game.local;
    const old = state.game.teamId;
    state.game = Engine.decideManager(state.game, choice);
    if (shared) {
      passTurn();
      return;
    }
    if (choice === "retire") {
      state.modal = "managerReview";
      renderOverlay();
      return;
    }
    state.teamId = state.game.teamId;
    state.division = state.resultsComp = DIVISION_CODES[currentTeam().division];
    state.fixtureClubId = state.cabinetTeamId = state.managerProfileTeamId = null;
    state.fixtureScroll = state.newsIndex = state.faxIndex = 0;
    state.resultsPage = state.selectedPlayerId = state.modal = null;
    state.tool = "";
    setScreen("manascr");
    showToast(old!==state.teamId ? "Appointed at "+currentTeam().name :
      choice==="stay" ? "Season "+state.game.season+" started" : "Manager contract renewed");
  }

  function seasonReview() {
    const game = state.game, summary = Engine.finishLeagues(game);
    const current = currentTeam().division, club = game.teamId;
    const movement = summary.moves.find(m=>m.id===club);
    const destination = movement?.to ?? current;
    const position = summary.standings[current].find(r=>r.id===club);
    const status = movement ? (destination<current?"Promoted":"Relegated") : position.position===1 ? "Champions" : "Season complete";
    const name = id=>esc(Engine.teamById(id).name);
    const list = (d,dir)=>summary.moves.filter(m=>m.from===d && m.to===d+dir).map(m=>name(m.id)).join(", ") || "-";
    const year = 1995+game.season;
    return `<div class="modal-backdrop"><div class="season-review">
      <header class="dos-heading">Season Review ${year}/${String(year+1).slice(-2)}</header>
      <div class="season-club">${name(club)} &nbsp; ${DIVISION_NAMES[current]} &nbsp; Position ${position.position} &nbsp; ${position.pts} points</div>
      <div class="season-status">${status} &nbsp; / &nbsp; Next season in ${DIVISION_NAMES[destination]}</div>
      <section>${summary.standings.map((rows,d)=>`<article>
        <div>${DIVISION_NAMES[d]} &nbsp; Champions &nbsp; ${name(rows[0].id)}</div>
        ${d>0?`<div>Promoted &nbsp; ${list(d,-1)}</div>`:""}
        ${d<4?`<div>Relegated &nbsp; ${list(d,1)}</div>`:""}
      </article>`).join("")}</section>
      <div class="season-finals">Play-off Finals</div>
      ${summary.playoffs.map(p=>{
        const tie=p.ties.at(-1), l=tie.legs[0];
        return `<div>${DIVISION_NAMES[p.division]} &nbsp; ${name(l.home)} ${l.homeGoals} - ${l.awayGoals} ${name(l.away)} ${tie.penalties?" ("+name(tie.winner)+" on penalties)":""}</div>`;
      }).join("")}
      <footer><button data-action="closeModal">Back</button>
        ${game.cups?.length?'<button data-action="cupOpen">Cup Finals</button>':""}
        <button data-action="newSeason">Start New Season</button></footer>
    </div></div>`;
  }


  function shopSelection() {
    const ground=state.game.ground, shop=state.shop, all=Engine.outletList(ground);
    const current=all.find(o=>o.key===shop.key)||all[0];
    const outlets=shop.scope==="one"?[current]:shop.scope==="type"?all.filter(o=>o.id===current.id):all;
    const items=[...new Set(outlets.flatMap(o=>Engine.OUTLETS[o.id]))];
    return {ground,shop,all,current,outlets,items};
  }

  function shopWindow() {
    const {ground,shop,current,outlets,items}=shopSelection();
    const label=Engine.GROUND_FACILITIES.find(f=>f.id===current.id).name;
    const title=shop.scope==="all"?"All Outlets":shop.scope==="type"?"All "+label:label+" "+current.number;
    const image=shop.scope==="all"?"goods":({smallShops:"goods",largeShops:"goods",stalls:"goods",burgerBars:"burgers"})[current.id]||current.id;
    const gbp=n=>"£"+(n/100).toFixed(2);
    const data=items.map(name=>{
      const [cost,standard]=Engine.PRODUCTS[name];
      const shops=outlets.filter(o=>Engine.OUTLETS[o.id].includes(name));
      const price=ground.prices?.[shops[0].key]?.[name]??standard;
      const series=(ground.sales||[]).map(day=>shops.reduce((v,o)=>{
        const [qty,paid]=day[o.key]?.[name]||[0,0];
        return [v[0]+qty,v[1]+qty*paid];
      },[0,0]));
      const sold=series.reduce((n,r)=>n+r[0],0), income=series.reduce((n,r)=>n+r[1],0);
      return {name,cost,price,sold,income,profit:income-cost*sold,series};
    });
    const row=data.find(d=>d.name===shop.focus)||data[0];
    const chart=(name,values)=>{
      const peak=Math.max(0,...values.map(Math.abs));
      return `<div>${esc(name)}<output>${peak}</output><svg viewBox="0 0 250 64"><polyline fill="none" stroke="gold" points="${values.map((v,i)=>[i*6+2,61-Math.max(0,v)*58/(peak||1)].join(",")).join(" ")}"/></svg></div>`;
    };
    const arrows=dir=>`<button data-action="shopCycle" data-dir="${dir}">${dir<0?"◀":"▶"}</button>`;
    const value=n=>Math.round(n/100).toLocaleString("en-GB");
    return `<div class="modal-backdrop office-popup"><div class="shop dos-panel">
      <header class="dos-heading">Merchandise &amp; Catering</header>
      <section>${arrows(-1)}${esc(title)}${arrows(1)}</section>
      <div class="goods" style="background-image:url(assets/classic/${image}227.png)"></div>
      <aside>${chart(row.name+" Sold",row.series.map(r=>r[0]))}${chart("Profit",row.series.map(r=>Math.round((r[1]-r[0]*row.cost)/100)))}</aside>
      <main><div><span>Item</span><span>Cost Of Goods</span><span>Price</span><span>Quantity Sold</span><span>Income</span><span>Profit</span></div>
      ${data.slice(shop.offset,shop.offset+6).map(d=>`<div><button data-action="shopFocus" data-item="${d.name}">${d.name}</button><span>${gbp(d.cost)}</span>
      <span><button data-action="shopPrice" data-dir="-1" data-item="${d.name}">◀</button>${d.price>=300?gbp(d.price):d.price+"p"}<button data-action="shopPrice" data-dir="1" data-item="${d.name}">▶</button></span>
      <span>${d.sold}</span><span>${value(d.income)}</span><span>${value(d.profit)}</span></div>`).join("")}
      ${items.length>6?'<button data-action="shopScroll" data-dir="-1">▲</button><button data-action="shopScroll" data-dir="1">▼</button>':""}
      <div class="shop-total">Total<span>${value(data.reduce((n,d)=>n+d.income,0))}</span><span>${value(data.reduce((n,d)=>n+d.profit,0))}</span></div></main>
      <footer><button data-action="shopScope">${shop.scope==="one"?"All "+label:"Individual"}</button><button data-action="shopAll">All Outlets</button><button data-action="closeModal">Exit</button></footer></div></div>`;
  }

  function modalHtml() {
    if (["passTurn","managerReview","resignConfirm","retireConfirm"].includes(state.modal)) return managerDialog();
    if (state.modal==="shop") return shopWindow();
    if (state.modal==="cupBoard") return cupBoard();
    if (state.modal==="seasonReview") return seasonReview();
    if (!state.modal) return "";
    const t = currentTeam();
    if (state.modal === "groundStats") return buildingStats();
    if (state.modal === "groundConfirm") {
      const c = state.groundConfirm || {};
      const confirmRows = [
        ["Costing", money(c.cost || 0)],
        ["Construction Time", c.weeks ? `${c.weeks} week${c.weeks === 1 ? "" : "s"}` : "Immediate"],
        ["Cash Available", money((state.game.finances || {}).balance || 0)],
        ["Current Capacity", Engine.groundCapacity(state.game.ground).toLocaleString("en-GB")]
      ];
      return `
        <div class="modal-backdrop">
          <div class="ground-confirm-classic">
            <div class="save-head">${mfont("Ground Improvements — Are You Sure?", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="gc-body">
              <div class="gc-left">
                <div class="save-section">${mfont("Project Summary", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
                <div class="save-rows">
                  ${confirmRows.map(([k, v]) => `<div class="save-row">
                    <span>${mfont(k, "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                    <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.18 })}</strong>
                  </div>`).join("")}
                </div>
              </div>
              <div class="gc-right">
                <div class="save-section">${mfont("Proposed Work", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
                <div class="gc-panel">
                  <div class="gc-label">${mfont(c.label || "Improvement", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.22 })}</div>
                  ${c.warning ? `<div class="gc-warning">${mfont(c.warning, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.16 })}</div>` : ""}
                  <div class="gc-note">${mfont("The city council has approved the plans. You cannot start work until the cost has been paid in full.", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.16 })}</div>
                </div>
              </div>
            </div>
            <div class="save-footer">
              <button type="button" class="save-btn exit" data-action="cancelGroundConfirm">${mfont("No / Cancel", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
              <button type="button" class="save-btn confirm" data-action="confirmGround">${mfont("Yes — start work", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "save") {
      const date = state.game.lastMatch
        ? Engine.formatDate(state.game.lastMatch.date)
        : (state.game.fixtures[0] ? Engine.formatDate(state.game.fixtures[0].date) : "17 Aug 1996");
      const saveRows = [
        ["Team name", t.name],
        ["Manager", state.managerName],
        ["Date", date],
        ["Season / round", `${state.game.season || 1} · ${Math.min(state.game.currentRound + 1, state.game.fixtures.length)}`]
      ];
      return `
        <div class="modal-backdrop">
          <div class="save-classic">
            <div class="save-head">${mfont("Save Game", "#ffd76a", "titlefnt", { scale: 1.5, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="save-body">
              <div class="save-section">${mfont("Save Slot", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
              <div class="save-rows">
                ${saveRows.map(([k, v]) => `<div class="save-row">
                  <span>${mfont(k, "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.18 })}</strong>
                </div>`).join("")}
              </div>
              <div class="slot-controls">
                <label>Slot <select id="saveSlot">${slotNumbers.map(n=>
                  `<option value="${n}" ${n===state.saveSlot?"selected":""} ${n!==1 && (!slotsReady||slotError)?"disabled":""}>${n} · ${esc(slotCache.get(n)?.name||"Empty")}</option>`).join("")}</select></label>
                <label>Name <input id="saveName" maxlength="20" value="${esc(state.game.saveName||state.managerName)}"></label>
              </div>
              <div class="slot-note">${slotCache.has(state.saveSlot)?"Saving replaces this slot only.":"Empty slot"}${slotError?" · Additional slots unavailable":""}</div>
            </div>
            <div class="save-footer">
              <button type="button" class="save-btn confirm" data-action="doSave">${mfont("Save / Overwrite", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
              <button type="button" class="save-btn" data-action="deleteSavePrompt" ${slotCache.has(state.saveSlot)?"":"disabled"}>${mfont("Delete", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
              <button type="button" class="save-btn exit" data-action="closeModal">${mfont("Exit", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "deleteSaveClassic") {
      const row=slotCache.get(state.deleteSlot);
      const target=JSON.parse(row.raw);
      const clubName=row.cells[1];
      const date = target.lastMatch
        ? Engine.formatDate(target.lastMatch.date)
        : (target.fixtures[0] ? Engine.formatDate(target.fixtures[0].date) : "17 Aug 1996");
      const cells = [
        ["Team name", clubName],
        ["Manager", target.managerName],
        ["Date", date],
        ["Season / round", `${target.season || 1} · ${Math.min(target.currentRound + 1, target.fixtures.length)}`]
      ];
      return `
        <div class="modal-backdrop">
          <div class="delete-save-classic">
            <div class="delsv-head">${mfont("Delete Slot "+state.deleteSlot, "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="delsv-name">${mfont(`${clubName} · ${row.name}`, "#fff7e4", "newfont8", { scale: 1.16, tracking: 0.24 })}</div>
            <div class="delsv-meta">${mfont(`Season ${target.season || 1} · ${date}`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="delsv-grid">
              ${cells.map(([k, v]) => `<div class="delsv-cell">
                <span class="delsv-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="delsv-note readable-note">This permanently removes the browser save slot. Choose Cancel to keep the save.</div>
            <div class="delsv-footer">
              <button type="button" class="delsv-btn confirm" data-action="deleteSaveConfirm">${mfont("Delete Save", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
              <button type="button" class="delsv-btn exit" data-action="deleteSaveCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "teamEdit") return teamEditor();
    if (state.modal === "customFiles") return customDialog();
    if (state.modal === "tvFixtureClassic") {
      const home = Engine.teamById(Number(state.tvFixtureHome));
      const away = Engine.teamById(Number(state.tvFixtureAway));
      if (!home || !away) return "";
      const page = state.tvFixturePage || "311";
      const div = Number(page) - 311;
      const divNames = ["Premiership", "Division 1", "Division 2", "Division 3", "Conference"];
      const division = divNames[div] || "Fixtures";
      const league=Engine.divisionSchedule(state.game,div);
      const fx = state.tvFixtureRound != null ? { round: state.tvFixtureRound, date: state.tvFixtureDate } : league?.fixtures[league.currentRound];
      const t = currentTeam();
      const own = home.id === t.id || away.id === t.id;
      const cells = [
        ["Division", division],
        ["Round", fx ? String(fx.round) : "—"],
        ["Date", fx ? Engine.formatDate(fx.date) : "—"],
        ["Venue", home.stadium || "—"],
        ["Home", home.name],
        ["Away", away.name],
        ["Competition", division],
        ["Own Club", own ? t.name : "Neutral"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="tv-fixture-classic">
            <div class="tvf-head">${mfont("Fixture Detail", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="tvf-fixture">
              <button type="button" class="tvf-team-link" data-action="tvFixtureTeamProfile" data-team="${home.id}" title="Open manager profile">${mfont(home.name, "#fff7e4", "newfont8", { scale: 1.18, tracking: 0.26 })}</button>
              <span>${mfont("v", "#ffd76a", "newfont8", { scale: 1.18, tracking: 0.26 })}</span>
              <button type="button" class="tvf-team-link" data-action="tvFixtureTeamProfile" data-team="${away.id}" title="Open manager profile">${mfont(away.name, "#fff7e4", "newfont8", { scale: 1.18, tracking: 0.26 })}</button>
            </div>
            <div class="tvf-meta">${mfont(state.tvFixtureFromOverview ? `${division} · Club Overview` : `${division} · SERRATEXT P${page}`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="tvf-grid">
              ${cells.map(([k, v]) => `<div class="tvf-cell">
                <span class="tvf-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="tvf-note readable-note">${state.tvFixtureFromOverview ? "Upcoming fixture from the Club Overview. Select OK to return to Club Overview." : "Fixture from the SERRATEXT fixtures page. Select OK to return to the fixture list."}</div>
            <div class="tvf-footer">
              <button type="button" class="tvf-btn" data-action="tvFixtureClose">${mfont("OK", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "tvClubClassic") {
      const teamId = Number(state.tvClubId) || 0;
      const page = state.tvClubPage || "341";
      const table = Engine.tableRows(state.game,careerDivision(teamId));
      const idx = table.findIndex((r) => Number(r.team.id) === teamId);
      const r = table[idx >= 0 ? idx : 0];
      if (!r) return "";
      const divNames = { "341": "Premiership", "342": "Division 1", "343": "Division 2", "344": "Division 3", "345": "Conference" };
      const division = divNames[page] || "Premiership";
      const cells = [
        ["Position", String((idx >= 0 ? idx : 0) + 1)],
        ["Played", String(r.p)],
        ["Won", String(r.w)],
        ["Drawn", String(r.d)],
        ["Lost", String(r.l)],
        ["Goals For", String(r.gf)],
        ["Goals Against", String(r.ga)],
        ["Goal Difference", (r.gd > 0 ? "+" : "") + r.gd],
        ["Points", String(r.pts)],
        ["Division", division]
      ];
      return `
        <div class="modal-backdrop">
          <div class="tt-club-classic">
            <div class="ttc-head">${mfont("Club League Record", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="ttc-club">${mfont(r.team.name, "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.26 })}</div>
            <div class="ttc-meta">${mfont(state.tvClubFromOverview ? `${division} · Club Overview` : `${division} · SERRATEXT P${page}`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="ttc-grid">
              ${cells.map(([k, v]) => `<div class="ttc-cell">
                <span class="ttc-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="ttc-note readable-note">${state.tvClubFromOverview ? "Live league record from the current season table. Select OK to return to Club Overview." : "Live league record from the current season table. Select OK to return to the teletext table."}</div>
            <div class="ttc-footer">
              ${state.tvClubReturnModal === "managerProfile" ? "" : `<button type="button" class="ttc-btn" data-action="tvClubManager">${mfont("Manager Profile", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>`}
              <button type="button" class="ttc-btn" data-action="tvClubStadium">${mfont("Stadium", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
              <button type="button" class="ttc-btn" data-action="tvClubClose">${mfont("OK", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "staffProfileClassic") {
      const id = Number(state.staffProfileId) || 0;
      const c = Engine.staffById(id);
      if (!c) return "";
      const staff = Engine.getStaff(state.game);
      const roles = [
        ["Physio", "physios", "physio"],
        ["Scout", "scouts", "scout"],
        ["Coach", "coaches", "coach"]
      ];
      let role = "Staff";
      let status = "Available";
      for (const [label, key, kind] of roles) {
        if ((staff[key] || []).map(Number).includes(id)) { role = label; status = "Current"; break; }
        if ((Engine.availableStaff(state.game, kind) || []).some((s) => Number(s.id) === id)) role = label;
      }
      const cells = [
        ["Name", String(c.name || "")],
        ["Role", role],
        ["Age", String(c.age || "—")],
        ["Ability", String(c.ability || "—")],
        ["Grade", "G" + String(c.grade || "")],
        ["Wage", money(staffPay(c))],
        ["Speciality", c.speciality || "General"],
        ["Status", status]
      ];
      return `
        <div class="modal-backdrop">
          <div class="staff-profile-classic">
            <div class="sp-head">${mfont("Staff Profile", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="sp-name">${mfont(`${c.name || "Staff Member"} — ${role}`, "#fff7e4", "newfont8", { scale: 1.16, tracking: 0.24 })}</div>
            <div class="sp-meta">${mfont(`${currentTeam().name} · ${status}`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="sp-grid">
              ${cells.map(([k, v]) => `<div class="sp-cell">
                <span class="sp-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="sp-note readable-note">Staff record from COACH.DAT. Use Hire or Fire on the Staff screen to change employment.</div>
            <div class="sp-footer">
              <button type="button" class="sp-btn" data-action="staffProfileClose">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "resultDetailClassic") {
      const t = currentTeam();
      const activePage = state.resultDetailFromTv ? (state.tvPage || "331") : (state.resultsPage || "341");
      const compIdx = Math.max(0, Number(activePage) - 331);
      const divNames = ["Premiership", "Division 1", "Division 2", "Division 3", "Conference"];
      const divName = divNames[compIdx] || "Premiership";
      const rows = resultRowsForDivision(compIdx, t);
      const r = rows[Number(state.resultDetailIndex) || 0] || rows[0];
      if (!r) return "";
      const resultLeague = Engine.divisionSchedule(state.game,compIdx) || state.game;
      const lastFixture = resultLeague.fixtures[Math.max(0,resultLeague.currentRound-1)];
      const dateLong = longEnglishDate(lastFixture ? lastFixture.date : null);
      const cells = [
        ["Competition", divName],
        ["Round", resultLeague.currentRound > 0 ? `Round ${resultLeague.currentRound}` : "Next fixture"],
        ["Date", dateLong],
        ["Home", r.home],
        ["Away", r.away],
        ["Score", r.score],
        ["Own Club", r.own ? t.name : "Neutral"],
        ["Status", r.score === "V" ? "Upcoming" : "Final"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="result-detail-classic">
            <div class="rd-head">${mfont("Result Detail", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="rd-result">${mfont(`${r.home} ${r.score} ${r.away}`, "#fff7e4", "newfont8", { scale: 1.16, tracking: 0.24 })}</div>
            <div class="rd-meta">${mfont(`${divName} · ${dateLong}`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="rd-grid">
              ${cells.map(([k, v]) => `<div class="rd-cell">
                <span class="rd-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                ${k === "Home" && r.homeId != null
                  ? `<button type="button" class="rd-team-link" data-action="resultDetailTeamProfile" data-team="${r.homeId}" title="Open manager profile"><strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.18 })}</strong></button>`
                  : k === "Away" && r.awayId != null
                    ? `<button type="button" class="rd-team-link" data-action="resultDetailTeamProfile" data-team="${r.awayId}" title="Open manager profile"><strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.18 })}</strong></button>`
                    : `<strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.18 })}</strong>`}
              </div>`).join("")}
            </div>
            <div class="rd-note readable-note">Result detail from the SERRATEXT Results page. Select OK to return to the result list.</div>
            <div class="rd-footer">
              <button type="button" class="rd-btn" data-action="resultDetailStadium">${mfont("Stadium", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
              <button type="button" class="rd-btn" data-action="resultDetailClose">${mfont("OK", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "scoutReportClassic") {
      const reports = state.scoutReports || [];
      const idx = Math.max(0, Math.min(reports.length - 1, Number(state.scoutReportIndex) || 0));
      const rep = reports[idx];
      if (!rep) return "";
      const regionLabel = rep.division;
      const posLabel = scoutPositions[rep.criteria.position];
      const cells = [
        ["Player", rep.name],
        ["Club", rep.clubName],
        ["Age", String(rep.age)],
        ["Position", rep.pos],
        ["Rating", String(rep.rating)],
        ["Scout", rep.scout],
        ["Region", regionLabel],
        ["Focus", posLabel]
      ];
      return `
        <div class="modal-backdrop">
          <div class="scout-report-classic">
            <div class="srp-head">${mfont("Scout Report", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="srp-player">${mfont(`${rep.name} — ${rep.clubName}`, "#fff7e4", "newfont8", { scale: 1.16, tracking: 0.24 })}</div>
            <div class="srp-meta">${mfont(`${rep.scout} · Age ${rep.age} · ${rep.pos} · Rating ${rep.rating}`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="srp-grid">
              ${cells.map(([k, v]) => `<div class="srp-cell">
                <span class="srp-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="srp-note readable-note">${esc(rep.note)} Use View Player or Approach Player on the Scouts screen for the next action.</div>
            <div class="srp-footer">
              ${reports.filter(Boolean).length > 1 ? `<button type="button" class="srp-btn" data-action="scoutReportPrev">${mfont("Previous", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
              <button type="button" class="srp-btn" data-action="scoutReportNext">${mfont("Next", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>` : ""}
              <button type="button" class="srp-btn" data-action="scoutReportView">${mfont("View Player", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
              <button type="button" class="srp-btn" data-action="scoutReportApproach" ${rep.observations?.length?"":"disabled"}>${mfont("Approach", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
              <button type="button" class="srp-btn" data-action="scoutReportClose">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "fixtureDetailClassic") {
      const { t, rows } = fixtureDisplayRows();
      const r = rows[Number(state.fixtureDetailIndex) || 0] || rows[0];
      if (!r) return "";
      const year = 1996 + Math.max(0, (Number(state.game.season) || 1) - 1);
      const d = new Date(r.date);
      const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const dateLabel = Number.isNaN(d.getTime()) ? String(r.date || "") : `${wd[d.getUTCDay()]} ${d.getUTCDate()} ${mon[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
      const status = r.score || (r.upcoming ? "Next Fixture" : "Scheduled");
      const cells = [
        ["Round", String(r.round)],
        ["Season", `${year}/${year + 1}`],
        ["Date", dateLabel],
        ["Venue", r.venue || (r.isHome ? "Home" : "Away")],
        ["Competition", r.competition],
        ["Result / Status", status]
      ];
      return `
        <div class="modal-backdrop">
          <div class="fixture-detail-classic">
            <div class="fd-head">${mfont("Fixture Detail", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="fd-fixture">
              ${r.homeId != null ? `<button type="button" class="fd-team-link" data-action="fixtureDetailTeamProfile" data-team="${r.homeId}" title="Open manager profile">${mfont(r.home, "#fff7e4", "newfont8", { scale: 1.18, tracking: 0.26 })}</button>` : mfont(r.home, "#fff7e4", "newfont8", { scale: 1.18, tracking: 0.26 })}
              <span>${mfont("v", "#ffd76a", "newfont8", { scale: 1.18, tracking: 0.26 })}</span>
              ${r.awayId != null ? `<button type="button" class="fd-team-link" data-action="fixtureDetailTeamProfile" data-team="${r.awayId}" title="Open manager profile">${mfont(r.away, "#fff7e4", "newfont8", { scale: 1.18, tracking: 0.26 })}</button>` : mfont(r.away, "#fff7e4", "newfont8", { scale: 1.18, tracking: 0.26 })}
            </div>
            <div class="fd-meta">${mfont(`${t.name} · ${r.isHome ? "Home" : "Away"} · ${r.date}`, "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.16 })}</div>
            <div class="fd-grid">
              ${cells.map(([k, v]) => `<div class="fd-cell">
                <span class="fd-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.02, tracking: 0.18 })}</span>
                <strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="fd-note readable-note">Fixture detail from the season schedule. Select OK to return to the fixture list.</div>
            <div class="fd-footer">
              <button type="button" class="fd-btn" data-action="fixtureDetailStadium">${mfont("Stadium", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
              <button type="button" class="fd-btn" data-action="fixtureDetailClose">${mfont("OK", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "accountEntryClassic") {
      const period = state.accountsPeriod === "season" ? "season" : "week";
      const ledger = Engine.getAccountsLedger(state.game, period);
      const row = ledger.rows[Number(state.accountEntryIndex) || 0] || ledger.rows[0];
      const team = currentTeam();
      const num = (n) => Math.round(Number(n) || 0).toLocaleString("en-GB");
      const net = Math.round((Number(row.income) || 0) - (Number(row.expenditure) || 0));
      const totalSide = row.income ? ledger.totalIncome : ledger.totalExpenditure;
      const share = totalSide ? Math.round(((row.income || row.expenditure || 0) / totalSide) * 100) : 0;
      const periodLabel = period === "season" ? `Season ${state.game.season || 1}` : "This Week";
      return `
        <div class="modal-backdrop">
          <div class="acc-entry-classic">
            <div class="ae-head">${mfont(`Ledger Detail — ${row.label}`, "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="ae-sub">${mfont(`${team.name} · ${periodLabel}`, "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.22 })}</div>
            <div class="ae-grid">
              <div class="ae-cell"><span class="ae-label">${mfont("Expenditure", "#ffd76a", "newfont8", { scale: 1.02, tracking: 0.18 })}</span><strong>${mfont("£" + num(row.expenditure), "#ff9b7a", "newfont8", { scale: 1.12, tracking: 0.2 })}</strong></div>
              <div class="ae-cell"><span class="ae-label">${mfont("Income", "#ffd76a", "newfont8", { scale: 1.02, tracking: 0.18 })}</span><strong>${mfont("£" + num(row.income), "#fff7e4", "newfont8", { scale: 1.12, tracking: 0.2 })}</strong></div>
              <div class="ae-cell"><span class="ae-label">${mfont("Net", "#ffd76a", "newfont8", { scale: 1.02, tracking: 0.18 })}</span><strong>${mfont((net >= 0 ? "+£" : "-£") + num(Math.abs(net)), net >= 0 ? "#fff7e4" : "#ff9b7a", "newfont8", { scale: 1.12, tracking: 0.2 })}</strong></div>
              <div class="ae-cell"><span class="ae-label">${mfont("Share of Total", "#ffd76a", "newfont8", { scale: 1.02, tracking: 0.18 })}</span><strong>${mfont(share + "%", "#fff7e4", "newfont8", { scale: 1.12, tracking: 0.2 })}</strong></div>
            </div>
            <div class="ae-note readable-note">${row.income ? "Income accrued to this ledger category for the selected period." : "Expenditure recorded in this ledger category for the selected period."} Select OK to return to the Accounts screen.</div>
            <div class="ae-footer">
              <button type="button" class="ae-btn" data-action="accountEntryClose">${mfont("OK", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "tacticLoadClassic") {
      const name = state.tacticLoadName || "";
      const entry = (state.game.tactics && state.game.tactics.saved && state.game.tactics.saved[name]) || null;
      if (!entry) return "";
      const cells = [
        ["Tactics Name", name],
        ["Formation", entry.formation || "—"],
        ["Mentality", entry.mentality || "—"],
        ["Lineup", Array.isArray(entry.lineup) ? `${entry.lineup.length} players` : "Not saved"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="tactic-load-classic">
            <div class="tl-head">${mfont("Load Saved Tactics", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="tl-name">${mfont(name, "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.26 })}</div>
            <div class="tl-meta">${mfont("Loading replaces the current team tactics", "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="tl-grid">
              ${cells.map(([k, v]) => `<div class="tl-cell">
                <span class="tl-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="tl-note readable-note">Load this saved tactics setup and replace formation, mentality and lineup?</div>
            <div class="tl-footer">
              <button type="button" class="tl-btn confirm" data-action="loadTacticConfirm">${mfont("Load", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
              <button type="button" class="tl-btn exit" data-action="loadTacticCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "tacticDeleteClassic") {
      const name = state.tacticDeleteName || "";
      const entry = (state.game.tactics && state.game.tactics.saved && state.game.tactics.saved[name]) || null;
      if (!entry) return "";
      const cells = [
        ["Tactics Name", name],
        ["Formation", entry.formation || "—"],
        ["Mentality", entry.mentality || "—"],
        ["Lineup", Array.isArray(entry.lineup) ? `${entry.lineup.length} players` : "Not saved"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="tactic-delete-classic">
            <div class="td-head">${mfont("Delete Saved Tactics", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="td-name">${mfont(name, "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.26 })}</div>
            <div class="td-meta">${mfont("This action cannot be undone", "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="td-grid">
              ${cells.map(([k, v]) => `<div class="td-cell">
                <span class="td-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="td-note readable-note">Delete this saved tactics setup? The current team tactics are not changed.</div>
            <div class="td-footer">
              <button type="button" class="td-btn confirm" data-action="deleteTacticConfirm">${mfont("Delete", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
              <button type="button" class="td-btn exit" data-action="deleteTacticCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "saveTactics") {
      const saved = (state.game.tactics && state.game.tactics.saved) || {};
      const names = Object.keys(saved);
      const tacticRows = [
        ["Formation", state.game.tactics.formation],
        ["Mentality", state.game.tactics.mentality]
      ];
      return `
        <div class="modal-backdrop">
          <div class="tactics-save-classic">
            <div class="save-head">${mfont("Save Tactics", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="ts-body">
              <div class="ts-left">
                <div class="save-section">${mfont("Current Tactics", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
                <div class="save-rows">
                  ${tacticRows.map(([k, v]) => `<div class="save-row">
                    <span>${mfont(k, "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                    <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.18 })}</strong>
                  </div>`).join("")}
                </div>
                <div class="save-section" style="margin-top:14px">${mfont("Tactics Name", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
                <div class="te-input-panel">
                  <label for="tacticSaveName" class="te-label">${mfont("Tactics name", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.18 })}</label>
                  <input id="tacticSaveName" class="manager-input te-input" type="text" maxlength="24" value="Tactics ${names.length + 1}" autocomplete="off">
                </div>
              </div>
              <div class="ts-right">
                <div class="save-section">${mfont("Saved Tactics", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
                <div class="ts-list">
                  ${names.length ? names.map((name) => `
                    <div class="ts-list-row">
                      <span>${mfont(`${name} — ${saved[name].formation || ""} · ${saved[name].mentality || ""}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.16 })}</span>
                      <button type="button" class="ts-btn" data-action="loadTacticNamed" data-name="${esc(name)}">${mfont("Load", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.22 })}</button>
                      <button type="button" class="ts-btn" data-action="deleteTacticNamed" data-name="${esc(name)}">${mfont("Delete", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.22 })}</button>
                    </div>`).join("") : `<div class="ts-empty">${mfont("No saved tactics yet.", "#d7c99b", "newfont8", { scale: 1.05, tracking: 0.18 })}</div>`}
                </div>
              </div>
            </div>
            <div class="save-footer">
              <button type="button" class="save-btn exit" data-action="closeModal">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
              <button type="button" class="save-btn confirm" data-action="saveTacticNamed">${mfont("Save", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "exit" && state.screen === "start") {
      return `<div class="dos-start"><div class="dos-panel dos-confirm">Are You Sure
        <button data-action="exitSetup">Yes</button><button data-action="closeModal">No</button>
      </div></div>`;
    }
    if (state.modal === "exit") {
      return `
        <div class="modal-backdrop">
          <div class="exit-classic">
            <div class="exit-head">${mfont("Are You Sure", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="exit-body">
              <div class="exit-panel">
                <div class="exit-title">${mfont("Return to the title screen?", "#ffd76a", "newfont8", { scale: 1.3, tracking: 0.28 })}</div>
                <div class="exit-text">${mfont("Unsaved progress since the last save will be lost.", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.18 })}</div>
                <div class="exit-sub">${mfont(`${t.name} · ${state.managerName} · Season ${state.game.season || 1} · Round ${state.game.currentRound || 0}`, "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.15 })}</div>
              </div>
            </div>
            <div class="exit-footer">
              <button type="button" class="save-btn exit" data-action="closeModal">${mfont("No", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
              <button type="button" class="save-btn confirm" data-action="confirmExit">${mfont("Yes", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "liveMore") {
      if (!state.liveMatch) {
        return `<div class="modal-backdrop"><div class="live-classic live-empty-classic"><div class="live-classic-head">${mfont("Match Day", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</div><div class="live-classic-body"><p class="lead">No live match in progress.</p></div><div class="live-classic-footer"><button type="button" class="live-classic-btn exit" data-action="closeModal">${mfont("Back", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button></div></div></div>`;
      }
      const m = state.liveMatch.computed.selectedMatch;
      const score = liveScoreAt(m, state.liveMatch.minute);
      const items = [
        ["liveReports", "Reports — team stats &amp; player ratings"],
        ["liveHighlights", "Highlights — match event timeline"],
        ["liveInfo", "Match Info — venue, weather, referee, capacity"],
        ["openTeamTalkOverlay", "Team Talk — tactics &amp; substitutions overlay"],
        ["liveTeamTalk", "Team Talk Message — Encourage / Calm / Demand"],
        ["liveSubs", "Substitutes — take off / bring on"],
        ["liveTactics", "Tactics — formation &amp; mentality"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="live-classic live-menu-classic">
            <div class="live-classic-head">${mfont(`Match Menu — ${m.homeName} ${score.home} - ${score.away} ${m.awayName} · ${state.liveMatch.minute}'`, "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.05, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="live-classic-body live-menu-body">
              <div class="live-classic-list">
                ${items.map(([act, label]) => `<button type="button" class="live-classic-btn live-menu-btn" data-action="${act}">${mfont(label.replace(/&amp;/g, "&"), "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.24 })}</button>`).join("")}
              </div>
            </div>
            <div class="live-classic-footer">
              <button type="button" class="live-classic-btn exit" data-action="closeModal">${mfont("Back to match", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (["liveTactics", "liveReports", "liveTeamTalk", "liveSubs", "liveHighlights", "liveInfo"].includes(state.modal)) {
      const live = state.liveMatch;
      if (!live) {
        return `<div class="modal-backdrop"><div class="live-classic live-empty-classic"><div class="live-classic-head">${mfont("Match Day", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</div><div class="live-classic-body"><p class="lead">No live match in progress.</p></div><div class="live-classic-footer"><button type="button" class="live-classic-btn exit" data-action="closeModal">${mfont("Back", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button></div></div></div>`;
      }
      const m = live.computed.selectedMatch;
      const minute = live.minute;
      const stats = liveStatsAt(m, minute);
      const score = liveScoreAt(m, minute);
      let title = "Match Day";
      let body = "";
      if (state.modal === "liveTactics") {
        title = "Tactics";
        const formations = ["4 4 2", "4 3 3", "3 5 2", "5 3 2", "4 5 1", "3 4 3"];
        const mentalities = ["defensive", "balanced", "attacking"];
        const chosenFormation = formations.includes(state.liveTacticsFormation) ? state.liveTacticsFormation : state.game.tactics.formation;
        const chosenMentality = mentalities.includes(state.liveTacticsMentality) ? state.liveTacticsMentality : state.game.tactics.mentality;
        body = `<div class="live-tac-classic">
          <div class="live-tac-section">${mfont("Formation", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
          <div class="live-tac-grid formation">
            ${formations.map((f) => `<button type="button" class="live-tac-option${f === chosenFormation ? " selected" : ""}" data-action="liveTacticPick" data-label="${f}">${mfont(f, "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.24 })}</button>`).join("")}
          </div>
          <div class="live-tac-section">${mfont("Mentality", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
          <div class="live-tac-grid mentality">
            ${mentalities.map((f) => `<button type="button" class="live-tac-option${f === chosenMentality ? " selected" : ""}" data-action="liveTacticMentalityPick" data-label="${esc(f)}">${mfont(f, "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.24 })}</button>`).join("")}
          </div>
          <div class="live-tac-summary">${mfont(`Selected tactics: ${chosenFormation} · ${chosenMentality}`, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</div>
          <div class="live-tac-note readable-note">Changes are applied to the team's tactics; the match engine result is already fixed for this fixture.</div>
        </div>`;
      } else if (state.modal === "liveReports") {
        title = "Match Reports";
        body = `<div class="live-reports-classic">
          <div class="live-reports-score">
            ${m.homeId != null
              ? `<button type="button" class="live-reports-team-link" data-action="liveReportsTeamProfile" data-team="${m.homeId}" title="Open manager profile">${mfont(m.homeName, "#ffd76a", "titlefnt", { scale: 1.15, tracking: 0.8, highlight: "#fff7e4", shadow: "#4a1200" })}</button>`
              : mfont(m.homeName, "#ffd76a", "titlefnt", { scale: 1.15, tracking: 0.8, highlight: "#fff7e4", shadow: "#4a1200" })}
            <span>${mfont(`${score.home} - ${score.away}`, "#ffd76a", "titlefnt", { scale: 1.15, tracking: 0.8, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
            ${m.awayId != null
              ? `<button type="button" class="live-reports-team-link" data-action="liveReportsTeamProfile" data-team="${m.awayId}" title="Open manager profile">${mfont(m.awayName, "#ffd76a", "titlefnt", { scale: 1.15, tracking: 0.8, highlight: "#fff7e4", shadow: "#4a1200" })}</button>`
              : mfont(m.awayName, "#ffd76a", "titlefnt", { scale: 1.15, tracking: 0.8, highlight: "#fff7e4", shadow: "#4a1200" })}
          </div>
          <div class="live-reports-section">${mfont("Team Statistics", "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.26 })}</div>
          <div class="live-reports-stats">${liveStatsHtml(stats, m.homeName, m.awayName)}</div>
          <div class="live-reports-section">${mfont("Player Ratings", "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.26 })}</div>
          <div class="live-reports-ratings live-ratings-grid">${liveRatingsHtml(m, t.id, minute)}</div>
        </div>`;
      } else if (state.modal === "liveTeamTalk") {
        title = "Team Talk";
        const choices = [
          ["encourage", "Encourage", "Keep their spirits up"],
          ["calm", "Stay Calm", "Keep the shape"],
          ["demand", "Demand More", "Raise the tempo"]
        ];
        const choice = ["encourage", "calm", "demand"].includes(state.liveTeamTalkChoice) ? state.liveTeamTalkChoice : "encourage";
        const choiceLabel = (choices.find(([id]) => id === choice) || choices[0])[2];
        body = `<div class="live-tt-classic">
          <div class="live-tt-title">${mfont("What message do you give the squad?", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.26 })}</div>
          <div class="live-tt-options">
            ${choices.map(([id, label, desc]) => `<button type="button" class="live-tt-option${id === choice ? " selected" : ""}" data-action="liveTeamTalkPick" data-choice="${id}">
              <span class="ltt-main">${mfont(label, "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.24 })}</span>
              <span class="ltt-sub">${mfont(desc, "#d7c99b", "newfont8", { scale: 0.95, tracking: 0.16 })}</span>
            </button>`).join("")}
          </div>
          <div class="live-tt-summary">${mfont(`Selected message: ${choiceLabel}`, "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.22 })}</div>
        </div>`;
      } else if (state.modal === "liveSubs") {
        title = "Substitutes";
        const lineup = Engine.getLineup(state.game, t.id);
        const lineIds = new Set(lineup.map((p) => p.id));
        const bench = Engine.getSquad(t.id, 30, state.game).filter((p) => {
          if (lineIds.has(p.id) || state.liveMatch.withdrawn.has(p.id)) return false;
          const st = state.game.playerState ? state.game.playerState[p.id] : null;
          return !(st && (Number(st.injuredWeeks) > 0 || Number(st.suspendedWeeks) > 0));
        });
        const outId = Number(state.liveSubOutId) || null;
        const ratingOf = (p) => Math.round((p.attrs || []).reduce((a, b) => a + b, 0) / 11);
        body = `<div class="live-subs-classic">
          <div class="live-subs-hint${outId ? " active" : ""}">${mfont(outId ? "Player selected — now pick a replacement from the bench." : "Choose a player to take off, then bring on a substitute.", outId ? "#ffd76a" : "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.2 })}</div>
          <div class="live-subs-cols">
            <div class="live-subs-panel">
              <div class="live-subs-head">${mfont("On The Pitch", "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.26 })}</div>
              <div class="live-subs-list">
                ${lineup.map((p, i) => `<div class="live-subs-row${outId === p.id ? " selected" : ""}">
                  <span class="lsr-num">${i + 1}</span>
                  <span class="lsr-name">${esc(p.first)} ${esc(p.surname)}</span>
                  <span class="lsr-rating">${ratingOf(p)}</span>
                  <button type="button" class="live-subs-btn${outId === p.id ? " selected" : ""}" data-action="liveSubOut" data-player="${p.id}">${mfont(outId === p.id ? "Selected" : "Take Off", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</button>
                </div>`).join("")}
              </div>
            </div>
            <div class="live-subs-panel">
              <div class="live-subs-head">${mfont("Bench", "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.26 })}</div>
              <div class="live-subs-list">
                ${bench.length ? bench.map((p, i) => `<div class="live-subs-row">
                  <span class="lsr-num">${i + 1}</span>
                  <span class="lsr-name">${esc(p.first)} ${esc(p.surname)}</span>
                  <span class="lsr-rating">${ratingOf(p)}</span>
                  <button type="button" class="live-subs-btn bring" data-action="liveSub" data-player="${p.id}">${mfont("Bring On", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</button>
                </div>`).join("") : `<div class="live-subs-empty">${mfont("No available substitutes.", "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.18 })}</div>`}
              </div>
            </div>
          </div>
        </div>`;
      } else if (state.modal === "liveHighlights") {
        title = "Highlights";
        const evCount = (m.events || []).filter((e) => e.minute <= minute).length;
        body = `<div class="live-highlights-classic">
          <div class="live-highlights-note">${mfont(`Match highlights · ${minute}' · ${evCount} recorded event${evCount === 1 ? "" : "s"}`, "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.2 })}</div>
          <ul class="live-event-feed classic-feed">${liveEventsHtml(m, minute)}</ul>
        </div>`;
      } else {
        title = "Match Info";
        const fixture = live.computed.fixture;
        const {weather} = matchPitch(m, fixture);
        const capacity = matchCapacity(m.homeId, state.game);
        const infoRows = [
          ["Fixture", `${m.homeName} v ${m.awayName}`],
          ["Round", String(fixture.round || "")],
          ["Date", Engine.formatDate(fixture.date)],
          ["Venue", (Engine.teamById(m.homeId) || {}).stadium || ""],
          ["Weather", weather],
          ["Capacity", capacity.toLocaleString("en-GB")],
          ["Referee", m.referee ? m.referee.name : "TBC"],
          ["Status", live.paused ? "Paused" : "In progress"]
        ];
        body = `<div class="live-info-classic">
          <div class="live-info-grid">
            ${infoRows.map(([label, value]) => `<div class="live-info-cell">
              <span class="lif-label">${mfont(label, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.18 })}</span>
              ${label === "Fixture" && m.homeId != null && m.awayId != null
                ? `<div class="live-info-fixture-links">
                    <button type="button" class="live-info-team-link" data-action="liveInfoTeamProfile" data-team="${m.homeId}" title="Open manager profile">${mfont(m.homeName, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</button>
                    <span>${mfont("v", "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                    <button type="button" class="live-info-team-link" data-action="liveInfoTeamProfile" data-team="${m.awayId}" title="Open manager profile">${mfont(m.awayName, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</button>
                  </div>`
                : `<strong>${mfont(String(value), "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</strong>`}
            </div>`).join("")}
          </div>
          <div class="live-info-actions">
            <button type="button" class="live-info-btn" data-action="toggleLivePause">${mfont(live.paused ? "Resume Match" : "Pause Match", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.22 })}</button>
            <button type="button" class="live-info-btn" data-action="cycleLiveSpeed">${mfont(`Match Speed ×${live.speed || 1}`, "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.22 })}</button>
            <button type="button" class="live-info-btn skip" data-action="skipLive">${mfont("Skip to Full Time", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.22 })}</button>
          </div>
          <div class="live-info-note readable-note">Use Pause to stop the clock, change speed for the live simulation, or skip straight to the final result.</div>
        </div>`;
      }
      return `
        <div class="modal-backdrop">
          <div class="live-classic live-detail-classic ${state.modal==="liveReports"?"live-report-panel":""}">
            <div class="live-classic-head">${mfont(`${title} — ${m.homeName} ${score.home} - ${score.away} ${m.awayName} · ${minute}'`, "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.05, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="live-classic-body">${body}</div>
            <div class="live-classic-footer">
              ${state.modal === "liveTeamTalk" ? `<button type="button" class="live-classic-btn confirm" data-action="liveTeamTalkSend">${mfont("Send Message", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>` : ""}
              ${state.modal === "liveTactics" ? `<button type="button" class="live-classic-btn confirm" data-action="liveTacticsApply">${mfont("Apply Tactics", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>` : ""}
              <button type="button" class="live-classic-btn exit" data-action="closeModal">${mfont("Back to match", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "preInstructionsClassic") {
      const t = currentTeam();
      const lineup = Engine.getLineup(state.game, t.id);
      const squad = Engine.getSquad(t.id, 30, state.game);
      const players = (lineup.length ? lineup : squad).slice(0, 11);
      const idx = Math.max(0, Math.min(Math.max(0, players.length - 1), Number(state.preInstrIndex) || 0));
      const p = players[idx] || null;
      const map = (state.game.tactics && state.game.tactics.individualInstructions) || {};
      const value = state.preInstrValue || (p ? (map[p.id] || "Normal") : "Normal");
      const options = ["Normal", "Up", "Back", "Left", "Right", "Man 2 Man"];
      return `
        <div class="modal-backdrop">
          <div class="ctt-instr-classic pre-instr-classic">
            <div class="ctt-instr-head">${mfont("Individual Instructions — Pre-Kickoff", "#ffd76a", "titlefnt", { scale: 1.25, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="ctt-instr-body">
              <div class="ctt-instr-left">
                <div class="ctt-instr-section">${mfont("Starting XI", "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.24 })}</div>
                <div class="ctt-instr-list">
                  ${players.map((pl, i) => `<button type="button" class="ctt-instr-player${i === idx ? " selected" : ""}" data-action="preInstrPlayer" data-index="${i}">
                    <span class="ip-num">${i + 1}</span>
                    <span class="ip-name">${esc(pl.first || "")} ${esc(pl.surname || "")}</span>
                    <span class="ip-instr">${esc(map[pl.id] || "Normal")}</span>
                  </button>`).join("")}
                </div>
              </div>
              <div class="ctt-instr-right">
                <div class="ctt-instr-section">${mfont(p ? `Instruction — ${p.surname || p.first}` : "Instruction", "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.24 })}</div>
                <div class="ctt-instr-options">
                  ${options.map((opt) => `<button type="button" class="ctt-instr-option${opt === value ? " active" : ""}" data-action="preInstrSet" data-instruction="${esc(opt)}">${mfont(opt, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.22 })}</button>`).join("")}
                </div>
                <div class="ctt-instr-summary">${mfont(`${p ? `${p.first || ""} ${p.surname || ""}`.trim() : "No player"}: ${value}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</div>
              </div>
            </div>
            <div class="ctt-instr-footer">
              <button type="button" class="tt-pick-btn confirm" data-action="preInstrApply">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.26 })}</button>
              <button type="button" class="tt-pick-btn exit" data-action="preInstrCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "preTeamTalkClassic") {
      const talkChoices = [
        ["encourage", "Encourage", "Keep their spirits up"],
        ["calm", "Stay Calm", "Keep the shape"],
        ["demand", "Demand More", "Raise the tempo"]
      ];
      const draft = talkChoices.some(([id]) => id === state.preTeamTalkDraft) ? state.preTeamTalkDraft : "encourage";
      const draftLabel = (talkChoices.find(([id]) => id === draft) || talkChoices[0])[2];
      return `
        <div class="modal-backdrop">
          <div class="pre-talk-classic">
            <div class="ptt-head">${mfont("Team Talk — Pre-Kickoff", "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="ptt-body">
              <div class="ptt-title">${mfont("What message do you give the squad before kick-off?", "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.24 })}</div>
              <div class="ptt-options">
                ${talkChoices.map(([id, label, desc]) => `<button type="button" class="ptt-option${id === draft ? " selected" : ""}" data-action="preTeamTalkPick" data-choice="${id}">
                  <span class="ptt-main">${mfont(label, "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.24 })}</span>
                  <span class="ptt-sub">${mfont(desc, "#d7c99b", "newfont8", { scale: 0.94, tracking: 0.16 })}</span>
                </button>`).join("")}
              </div>
              <div class="ptt-summary">${mfont(`Selected message: ${draftLabel}`, "#ffd76a", "newfont8", { scale: 1.04, tracking: 0.22 })}</div>
            </div>
            <div class="ptt-footer">
              <button type="button" class="ptt-btn confirm" data-action="preTeamTalkConfirm">${mfont("Send Message", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="ptt-btn exit" data-action="preTeamTalkCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "teamTalk") {
      const choices = [
        ["encourage", "Encourage the team — keep their spirits up"],
        ["calm", "Stay calm and keep the shape"],
        ["demand", "Demand more in the next fixture"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="talk-classic">
            <div class="talk-head">${mfont("Team Talk", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="talk-body">
              <div class="talk-panel">
                <div class="talk-quote">${mfont("What message do you give the squad after the match?", "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.24 })}</div>
                <div class="talk-options">
                  ${choices.map(([id, label]) => `<button type="button" class="talk-option" data-action="teamTalkChoice" data-choice="${id}">${mfont(label, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</button>`).join("")}
                </div>
              </div>
            </div>
            <div class="talk-footer">
              <button type="button" class="talk-btn exit" data-action="closeModal">${mfont("Back", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "journalist") {
      const answers = [
        ["We showed great character and deserved the points.", "Praise the performance"],
        ["We must keep working hard and take it one game at a time.", "Stay grounded"],
        ["The referee made it difficult for us today.", "Blame the referee"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="talk-classic">
            <div class="talk-head">${mfont("Journalist's Question", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="talk-body">
              <div class="talk-panel">
                <div class="talk-quote">${mfont(`“What did you make of the match today, ${state.managerName}?”`, "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.22 })}</div>
                <div class="talk-options">
                  ${answers.map(([answer, label]) => `<button type="button" class="talk-option" data-action="journalistAnswer" data-answer="${esc(answer)}">
                    <span>${mfont(answer, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                    <small>${mfont(label, "#ffd76a", "newfont8", { scale: 0.95, tracking: 0.16 })}</small>
                  </button>`).join("")}
                </div>
              </div>
            </div>
            <div class="talk-footer">
              <button type="button" class="talk-btn exit" data-action="closeModal">${mfont("Back", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.3 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "audioPlayer") {
      const groups = SPEECH_DATA.groups || {};
      const speechGroups = Object.keys(groups);
      return `
        <div class="modal-backdrop audio-test-backdrop">
          <div class="media-classic audio-classic">
            <div class="media-head">${mfont("Original USM2 Audio", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="media-body">
              <div class="media-section">${mfont("Music — Original WAV Tracks", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
              <div class="audio-grid media-grid">
                ${MUSIC_TRACKS.map((file, i) =>
                  `<button class="btn small media-item" data-action="playMusicTrack" data-track="${i}">${mfont(MUSIC_TRACK_LABELS[i], "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>`
                ).join("")}
                <button class="btn small media-item primary" data-action="nextMusicTrack">${mfont("Next music track", "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
              </div>
              <p class="media-note readable-note">Current music: ${state.options.music ? "On" : "Off"} · Speech: ${state.options.speech ? "On" : "Off"} · Sound effects: ${state.options.sound ? "On" : "Off"}. Original mapping: main screen MUSIC1, Manager's office MUSIC2, Chairman MUSIC3, Changing room MUSIC4, Bank MUSIC5, Match MUSIC6.</p>
              <div class="media-section">${mfont(`English Speech Clips (${speechGroups.reduce((n, g) => n + (groups[g] || []).length, 0)} files)`, "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
              <div class="audio-grid media-grid">
                ${speechGroups.map((group) =>
                  `<button class="btn small media-item" data-action="playSpeechSample" data-group="${esc(group)}">${mfont(`${group} — speech sample`, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>`
                ).join("")}
              </div>
              <p class="media-note readable-note">In game: Chairman's Office plays D1–D84, the telephone with Rigging On plays Bill's C1–C9 messages, and Assistant's Training Programme plays the E clips.</p>
              <div class="media-section">${mfont("Original Movies", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
              <div class="audio-grid media-grid">
                ${ORIGINAL_MOVIES.map((m) =>
                  `<button class="btn small media-item" data-action="playVideo" data-movie="${m.key}">${mfont(`▶ ${m.title}`, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>`
                ).join("")}
              </div>
            </div>
            <div class="media-footer">
              <button type="button" class="media-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.35 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "videoMenu") {
      return `
        <div class="modal-backdrop video-menu-backdrop">
          <div class="media-classic video-classic">
            <div class="media-head">${mfont("Original USM2 Movies", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="media-body movie-list">
              ${ORIGINAL_MOVIES.map((m) => `
                <button class="movie-row media-movie-row" data-action="playVideo" data-movie="${m.key}">
                  <strong>${mfont(m.title, "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.25 })}</strong><span>${mfont(m.note, "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.16 })}</span>
                </button>`).join("")}
            </div>
            <div class="media-footer">
              <button type="button" class="media-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.35 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "video") {
      const movie = ORIGINAL_MOVIES.find((m) => m.key === state.movieKey) || ORIGINAL_MOVIES[0];
      return `
        <div class="modal-backdrop movie-classic-backdrop">
          <div class="movie-classic">
            <div class="movie-classic-head">${mfont(`Original Movie — ${movie.title}`, "#ffd76a", "titlefnt", { scale: 1.4, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="movie-classic-body">
              <video id="moviePlayer" src="${esc(movie.file)}" autoplay playsinline preload="auto"></video>
              <div class="movie-classic-note">${mfont(`Original ${movie.note}`, "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.18 })}</div>
            </div>
            <div class="movie-classic-footer">
              <button type="button" class="movie-classic-btn exit" data-action="closeModal">${mfont("Skip / Close", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.32 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "noticeBoard") {
      const notices = officeNotices();
      if (!notices.length) {
        return officeMessage("No Messages Received");
      }
      state.noticeIndex = Math.max(0, Math.min(notices.length - 1, Number(state.noticeIndex) || 0));
      const n = notices[state.noticeIndex];
      const noticeDate = (state.game.fixtures && state.game.fixtures[0] && state.game.fixtures[0].date) || null;
      return `
        <div class="modal-backdrop">
          <div class="doc-classic">
            <div class="doc-classic-head">
              <span>${mfont("Notice Board", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="doc-classic-date">${mfont(noticeDate ? Engine.formatDate(noticeDate).toUpperCase() : `Notice ${state.noticeIndex + 1} / ${notices.length}`, "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.4 })}</span>
            </div>
            <div class="doc-classic-body">
              <div class="doc-classic-page-info">${mfont(`Notice ${state.noticeIndex + 1} of ${notices.length}`, "#d7c99b", "newfont8", { scale: 1.05, tracking: 0.25 })}</div>
              <div class="doc-classic-letterhead">${mfont("THE MANAGER'S OFFICE — NOTICE BOARD", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.4 })}</div>
              <div class="doc-classic-title">${esc(n.title)}</div>
              <div class="doc-classic-text">${esc(n.text)}</div>
            </div>
            <div class="doc-classic-footer">
              ${notices.length > 1 ? `<button type="button" class="doc-classic-btn" data-action="prevNotice">${mfont("Previous", "#fff7e4", "newfont8", { scale: 1.4, tracking: 0.5 })}</button>
              <button type="button" class="doc-classic-btn" data-action="nextNotice">${mfont("Next", "#fff7e4", "newfont8", { scale: 1.4, tracking: 0.5 })}</button>` : ""}
              <button type="button" class="doc-classic-btn" data-action="closeModal">${mfont("Exit", "#fff7e4", "newfont8", { scale: 1.4, tracking: 0.5 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "fax") {
      const items = [
        ["transferList", "Transfer List"],
        ["loanList", "Loan List"],
        ["arrangeFriendlies", "Arrange Friendlies"],
        ["approachPlayer", "Approach Player"],
        ["viewFaxes", "View Faxes"],
        ["exit", "Exit"]
      ];
      return officeMenu(items.map(([target,label]) =>
        `<button data-action="faxMenuGo" data-target="${target}">${label}</button>`).join(""));
    }
    if (state.modal === "loanList") {
      const t = currentTeam();
      const pool = DATA.players.concat(state.game.newPlayers||[])
        .filter((p) => p.club >= 0 && p.club <= 113 && p.club !== t.id && !state.game.playerState[p.id]?.leftClub && !state.game.playerState[p.id]?.loan)
        .map((p) => ({ p, club: Engine.teamById(p.club), avr: avg(p.attrs) }))
        .filter((x) => x.club && x.avr > 0)
        .sort((a, b) => playerValue(a.p) - playerValue(b.p) || a.p.surname.localeCompare(b.p.surname) || a.p.id - b.p.id);
      const pageSize = 18;
      const maxScroll = Math.max(0, pool.length - pageSize);
      const offset = Math.max(0, Math.min(maxScroll, Number(state.loanListScroll) || 0));
      const visible = pool.slice(offset, offset + pageSize);
      state.loanListScroll = offset;
      if (!visible.some(({p})=>p.id === state.loanListSelected)) {
        state.loanListSelected = visible[0]?.p.id ?? null;
      }
      const selectedId = state.loanListSelected;
      return `
        <div class="modal-backdrop">
          <div class="loan-classic">
            <div class="loan-classic-head">
              <span>${mfont(`Loan List — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.4, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="loan-classic-note">${mfont(`${pool.length} players available · ${offset + 1}-${Math.min(pool.length, offset + pageSize)}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="loan-classic-body">
              <div class="loan-classic-table">
                <div class="loan-classic-row loan-classic-header">
                  <span>Player</span><span>Club</span><span>Pos</span><span>Age</span><span>Avr</span><span>Value</span>
                </div>
                <div class="loan-classic-rows">
                  ${visible.map(({ p, club, avr }) => {
                    const pos = playerFilterPos(p);
                    return `<button type="button" class="loan-classic-row loan-classic-player${Number(p.id) === selectedId ? " selected" : ""}" data-action="loanListSelect" data-player="${p.id}">
                      <span class="p-name">${esc(p.first)} ${esc(p.surname)}</span>
                      <span>${esc(club.name)}</span><span>${esc(pos)}</span><span>${ageOf(p)}</span>
                      <span class="p-ovr">${avr}</span><span>${money(playerValue(p))}</span>
                    </button>`;
                  }).join("")}
                </div>
              </div>
            </div>
            <div class="loan-classic-footer">
              <button type="button" class="loan-classic-btn confirm" data-action="loanListApproach">${mfont("Approach", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.26 })}</button>
              <button type="button" class="loan-classic-btn" data-action="loanListView">${mfont("View", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.26 })}</button>
              <button type="button" class="loan-classic-btn" data-action="loanListEnquire">${mfont("Enquire", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.26 })}</button>
              <button type="button" class="loan-classic-btn" data-action="loanListScroll" data-dir="-1"${offset <= 0 ? " disabled" : ""}>${mfont("Previous", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.26 })}</button>
              <button type="button" class="loan-classic-btn" data-action="loanListScroll" data-dir="1"${offset >= maxScroll ? " disabled" : ""}>${mfont("Next", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.26 })}</button>
              <button type="button" class="loan-classic-btn exit" data-action="closeModal">${mfont("Exit", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "loanEnquiryClassic") {
      const p = findPlayerAny(Number(state.loanEnquiryId));
      if (!p) return "";
      const club = Engine.teamById(p.club);
      const st = (state.game.playerState || {})[p.id] || {};
      const cells = [
        ["Player", `${p.first || ""} ${p.surname || ""}`.trim()],
        ["Club", club ? club.name : "—"],
        ["Position", playerFilterPos(p)],
        ["Age", String(ageOf(p))],
        ["Rating", String(avg(p.attrs || []))],
        ["Value", money(playerValue(p))],
        ["Wages", `${money(playerWage(p))}/wk`],
        ["Status", Number(st.injuries) > 0 ? "Injured" : "Loan Enquiry Made"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="loan-enquiry-classic">
            <div class="lenq-head">${mfont("Loan Enquiry", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="lenq-name">${mfont(`${p.first || ""} ${p.surname || ""}`.trim(), "#fff7e4", "newfont8", { scale: 1.18, tracking: 0.26 })}</div>
            <div class="lenq-meta">${mfont(`${club ? club.name : "Club"} · Loan enquiry summary`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="lenq-grid">
              ${cells.map(([k, v]) => `<div class="lenq-cell">
                <span class="lenq-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="lenq-note readable-note">Your share ${money(Math.ceil(playerWage(p)/2))}/wk · League rounds
              <select id="loanRounds" aria-label="League rounds" data-action="loanDuration">
                ${[4,8,12].filter(n=>n===4 || n-4<state.game.fixtures.length-state.game.currentRound).map(n=>`<option value="${n}" ${n===state.loanRounds?"selected":""}>${Math.min(n,state.game.fixtures.length-state.game.currentRound)}</option>`).join("")}
              </select></div>
            <div class="lenq-footer">
              <button type="button" class="lenq-btn" data-action="loanEnquiryViewPlayer">${mfont("View Player", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
              <button type="button" class="lenq-btn" data-action="loanSign">${mfont("Sign on loan", "#ffd76a", "newfont8", {scale:1.08})}</button>
              <button type="button" class="lenq-btn" data-action="loanEnquiryClose">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "arrangeFriendlies") {
      const t = currentTeam();
      const pool = (DATA.teams || [])
        .filter((team) => Number(team.id) !== Number(t.id))
        .sort((a, b) => (Number(a.division) || 0) - (Number(b.division) || 0) || a.name.localeCompare(b.name));
      const pageSize = 18;
      const maxScroll = Math.max(0, pool.length - pageSize);
      const offset = Math.max(0, Math.min(maxScroll, Number(state.friendlyScroll) || 0));
      const visible = pool.slice(offset, offset + pageSize);
      const selectedId = state.friendlySelected;
      const venue = state.friendlyVenue === "A" ? "A" : "H";
      const arranged = state.game.friendlies.filter(f=>!f.score).length;
      const booked = state.game.friendlies.find(f=>!f.score && (f.homeId===selectedId || f.awayId===selectedId));
      const available = selectedId!=null && !booked && Engine.friendlyDate(state.game,selectedId);
      const selectedTeam = pool.find((team) => Number(team.id) === selectedId);
      return `
        <div class="modal-backdrop">
          <div class="friendly-classic">
            <div class="friendly-classic-head">
              <span>${mfont(`Arrange Friendlies — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.4, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="friendly-classic-note">${mfont(`${pool.length} clubs · ${offset + 1}-${Math.min(pool.length, offset + pageSize)}${arranged ? ` · ${arranged} arranged` : ""}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="friendly-classic-body">
              <div class="friendly-classic-table">
                <div class="friendly-classic-row friendly-classic-header">
                  <span>Club</span><span>Division</span><span>Stadium</span><span>Rating</span>
                </div>
                <div class="friendly-classic-rows">
                  ${visible.map((team) => `<button type="button" class="friendly-classic-row friendly-classic-club${Number(team.id) === selectedId ? " selected" : ""}" data-action="friendlySelect" data-team="${team.id}">
                      <span class="p-name">${esc(team.name)}</span>
                      <span>${esc(DIVISION_NAMES[Number(team.division) || 0] || "League")}</span>
                      <span>${esc(team.stadium || "The Stadium")}</span>
                      <span class="p-rating">${Number(team.ratingA) || 0}</span>
                    </button>`).join("")}
                </div>
              </div>
              <div class="friendly-classic-summary">
                ${mfont(selectedTeam
                  ? booked ? `Arranged: ${Engine.formatDate(booked.date)} - ${selectedTeam.name} (${booked.homeId===t.id?"H":"A"})`
                    : !available ? "No free date before your next competitive match"
                    : `${Engine.formatDate(available)} - ${venue === "H" ? `${t.name} v ${selectedTeam.name}` : `${selectedTeam.name} v ${t.name}`}`
                  : "Select an opponent club from the list above", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}
              </div>
            </div>
            <div class="friendly-classic-footer">
              <button type="button" class="friendly-btn confirm" data-action="friendlyArrange">${mfont("Arrange", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.24 })}</button>
              <button type="button" class="friendly-btn" data-action="friendlyScroll" data-dir="-1"${offset <= 0 ? " disabled" : ""}>${mfont("Previous", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.24 })}</button>
              <button type="button" class="friendly-btn" data-action="friendlyScroll" data-dir="1"${offset >= maxScroll ? " disabled" : ""}>${mfont("Next", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.24 })}</button>
              <button type="button" class="friendly-btn venue${venue === "H" ? " active" : ""}" data-action="friendlyVenue" data-venue="H">${mfont("Home", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.24 })}</button>
              <button type="button" class="friendly-btn venue${venue === "A" ? " active" : ""}" data-action="friendlyVenue" data-venue="A">${mfont("Away", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.24 })}</button>
              <button type="button" class="friendly-btn" data-action="friendlyStadium">${mfont("Stadium", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.24 })}</button>
              <button type="button" class="friendly-btn exit" data-action="closeModal">${mfont("Exit", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.24 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "faxViewer") {
      const faxes = officeFaxes();
      if (!faxes.length) return officeMessage("No Faxes Received");
      state.faxIndex = Math.max(0, Math.min(faxes.length - 1, Number(state.faxIndex) || 0));
      const f = faxes[state.faxIndex];
      if (!f.bid) (state.openFaxes ||= new Set()).add(f.key);
      const date=new Date(f.date);
      const n=date.getUTCDate();
      const ordinal=n+([11,12,13].includes(n)?"th":({1:"st",2:"nd",3:"rd"}[n%10]||"th"));
      const stamp=date.toLocaleString("en-GB",{weekday:"long",timeZone:"UTC"})+" "+ordinal+" "+date.toLocaleString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"});
      return `<div class="modal-backdrop office-popup"><div class="dos-start"><div class="fax-letter dos-panel">
        <header><b class="dos-heading">Fax Message</b><time>${esc(stamp)}</time></header>
        <section>To: &nbsp; ${esc(t.name)}<br>From: &nbsp;${esc(f.from)}${f.bid ? transferFax(f.bid) : `<p>${f.body.split(/\s+/).map(w=>`<span>${esc(w)}</span>`).join(" ")}</p>`}</section>
        <footer>${faxes.length>1?'<button data-action="prevFax">Previous</button><button data-action="nextFax">Next</button>':""}
        <button data-action="closeModal">Exit</button></footer></div></div></div>`;
    }
    if (state.modal === "cabinet") {
      return cabinetPlayersView();
    }
    if (state.modal === "fileClub") {
      return cabinetClubView();
    }
    if (state.modal === "fileManager") {
      return cabinetManagerView();
    }
    if (state.modal === "filePlayer" || state.modal === "cabDetails") {
      return cabinetPlayersView();
    }
    if (state.modal === "fileMisc") {
      return cabinetMiscView();
    }
    if (state.modal === "phone") {
      const bill = SPEECH_DATA.bill || [];
      if (state.game.rigging && bill.length) {
        state.billIndex = ((Number(state.billIndex) || 0) % bill.length + bill.length) % bill.length;
        const msg = bill[state.billIndex];
        return `
          <div class="modal-backdrop">
            <div class="answerphone-classic">
              <div class="answerphone-head">
                <span>${mfont("Answerphone — Bill", "#ffd76a", "titlefnt", { scale: 1.4, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
                <span class="answerphone-counter">${mfont(`${state.billIndex + 1} / ${bill.length}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</span>
              </div>
              <div class="answerphone-body">
                <div class="answerphone-quote">${esc(fillSpeechText(msg.text)).replace(/\n/g, "<br>")}</div>
                <div class="answerphone-note">${mfont(`Original English speech clip ${msg.sid} · ${state.options.speech ? "Speech On" : "Speech Off"}`, "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</div>
              </div>
              <div class="answerphone-footer">
                ${bill.length > 1 ? `<button type="button" class="answerphone-btn" data-action="nextBill">${mfont("Next message", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.4 })}</button>` : ""}
                <button type="button" class="answerphone-btn exit" data-action="closeModal">${mfont("Hang up", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.4 })}</button>
              </div>
            </div>
          </div>`;
      }
      return officeMessage("No Phone Calls Received");
    }
    if (state.modal === "phoneMenu") {
      return officeMenu(`
        <button data-action="phoneMenuGo" data-target="rig" ${state.game.rigging?"":"disabled"}>Rig Match</button>
        <button data-action="phoneMenuGo" data-target="bung" ${state.game.rigging?"":"disabled"}>Offer 'Bung'</button>
        <button data-action="phoneMenuGo" data-target="bet">Place Bet</button>
        <button data-action="openModal" data-modal="phone">Answerphone</button>
        <button data-action="closeModal">Exit</button>`);
    }
    if (state.modal === "transferPrintClassic") {
      const t = currentTeam();
      const { visible,offset,total,sortBy } = transferPage();
      const printed = !!state.transferPrintPrinted;
      const year = 1996 + Math.max(0, (Number(state.game.season) || 1) - 1);
      const seasonLabel = `${year}/${year + 1}`;
      return `
        <div class="modal-backdrop">
          <div class="transfer-print-classic">
            <div class="transfer-print-head">
              <span>${mfont(`Transfer List Print Preview — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="transfer-print-note">${mfont(`${seasonLabel} · ${offset + 1}-${offset + visible.length} of ${total} · sort ${sortBy}`, "#fff7e4", "newfont8", { scale: 0.95, tracking: 0.18 })}</span>
            </div>
            <div class="transfer-print-paper">
              <div class="tp2-head">
                <div class="tp2-club">${mfont(t.name.toUpperCase(), "#7d1612", "titlefnt", { scale: 1.2, tracking: 1.4 })}</div>
                <div class="tp2-meta">${mfont(`TRANSFER LIST · ${seasonLabel}`, "#3a2a16", "newfont8", { scale: 0.95, tracking: 0.22 })}</div>
              </div>
              <div class="tp2-table">
                <div class="tp2-row tp2-headrow">
                  <span>Name</span><span>Age</span><span>Club</span><span>Pos</span><span>Valuation</span>
                </div>
                ${visible.map(({ p, club, avr }) => `<div class="tp2-row tp2-data-row">
                  <span class="tp2-name">${esc(`${p.surname}, ${p.first}`)}</span>
                  <span>${ageOf(p)}</span>
                  <span>${esc(club.name)}</span>
                  <span>${esc(playerFilterPos(p))}</span>
                  <span class="tp2-val">${money(playerValue(p))}</span>
                </div>`).join("")}
              </div>
              <div class="tp2-stamp">${mfont(printed ? "PRINTED" : "READY TO PRINT", printed ? "#1f6b24" : "#8a5a12", "newfont8", { scale: 1.05, tracking: 0.3 })}</div>
            </div>
            <div class="transfer-print-footer">
              <button type="button" class="transfer-print-btn confirm" data-action="transferPrintConfirm">${mfont("Print", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="transfer-print-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "resultsPrintClassic") {
      const t = currentTeam();
      const compIdx = Math.max(0, Number(state.resultsPrintComp) || 0);
      const divNames = ["Premiership", "Division 1", "Division 2", "Division 3", "Conference"];
      const divName = divNames[compIdx] || "Premiership";
      const rows = resultRowsForDivision(compIdx, t);
      const resultLeague = Engine.divisionSchedule(state.game,compIdx) || state.game;
      const lastFixture = resultLeague.fixtures[Math.max(0,resultLeague.currentRound-1)];
      const dateLong = longEnglishDate(lastFixture ? lastFixture.date : null);
      const printed = !!state.resultsPrintPrinted;
      return `
        <div class="modal-backdrop">
          <div class="results-print-classic">
            <div class="rp-head">
              <span>${mfont(`Results Print Preview — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="rp-note">${mfont(`${divName} · ${rows.length} match${rows.length === 1 ? "" : "es"}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="rp-paper">
              <div class="rp-paper-head">
                <div class="rp-paper-club">${mfont(t.name.toUpperCase(), "#7d1612", "titlefnt", { scale: 1.2, tracking: 1.4 })}</div>
                <div class="rp-paper-meta">${mfont(`${divName.toUpperCase()} RESULTS · ${dateLong.toUpperCase()}`, "#3a2a16", "newfont8", { scale: 0.95, tracking: 0.22 })}</div>
              </div>
              <div class="rp-paper-table">
                <div class="rp-paper-row rp-paper-headrow"><span>Home</span><span>Score</span><span>Away</span></div>
                ${rows.length ? rows.map((r) => `<div class="rp-paper-row rp-row${r.own ? " own" : ""}">
                  <span class="home">${esc(r.home)}</span><span class="score">${esc(r.score)}</span><span class="away">${esc(r.away)}</span>
                </div>`).join("") : `<div class="rp-paper-row rp-row"><span>No results recorded</span><span>—</span><span>—</span></div>`}
              </div>
              <div class="rp-stamp">${mfont(printed ? "PRINTED" : "READY TO PRINT", printed ? "#1f6b24" : "#8a5a12", "newfont8", { scale: 1.05, tracking: 0.3 })}</div>
            </div>
            <div class="rp-footer">
              <button type="button" class="rp-btn confirm" data-action="resultsPrintConfirm">${mfont("Print", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="rp-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "fixturePrintClassic") {
      const {t,rows} = fixtureDisplayRows();
      const offset = Math.max(0, Math.min(Math.max(0, rows.length - 18), Number(state.fixtureScroll) || 0));
      const visible = rows.slice(offset, offset + 18);
      const year = 1996 + Math.max(0, (Number(state.game.season) || 1) - 1);
      const seasonLabel = `${year}/${year + 1}`;
      const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const ordinal = (n) => (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
      const dateLabel = (iso) => {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return String(iso || "");
        return `${wd[d.getUTCDay()]} ${d.getUTCDate()}${ordinal(d.getUTCDate())} ${mon[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
      };
      const printed = !!state.fixturePrintPrinted;
      return `
        <div class="modal-backdrop">
          <div class="fixture-print-classic">
            <div class="fixture-print-head">
              <span>${mfont(`Fixtures Print Preview — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="fixture-print-note">${mfont(`${seasonLabel} · ${offset + 1}-${offset + visible.length} of ${rows.length}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="fixture-print-paper">
              <div class="fp-paper-head">
                <div class="fp-paper-club">${mfont(t.name.toUpperCase(), "#7d1612", "titlefnt", { scale: 1.2, tracking: 1.4 })}</div>
                <div class="fp-paper-meta">${mfont(`FIXTURE LIST · ${seasonLabel}`, "#3a2a16", "newfont8", { scale: 0.95, tracking: 0.22 })}</div>
              </div>
              <div class="fp-paper-table">
                <div class="fp-paper-row fp-paper-headrow">
                  <span>Date</span><span>Venue</span><span>Opposition</span><span>Competition</span>
                </div>
                ${visible.map((r) => `<div class="fp-paper-row fp-row">
                  <span>${esc(dateLabel(r.date))}</span>
                  <span>${r.isHome ? "Home" : "Away"}</span>
                  <span>${esc(r.opposition)}</span>
                  <span>${esc(r.score ? `${r.competition} ${r.score}` : r.competition)}</span>
                </div>`).join("")}
              </div>
              <div class="fp-paper-stamp">${mfont(printed ? "PRINTED" : "READY TO PRINT", printed ? "#1f6b24" : "#8a5a12", "newfont8", { scale: 1.05, tracking: 0.3 })}</div>
            </div>
            <div class="fixture-print-footer">
              <button type="button" class="fixture-print-btn confirm" data-action="fixturePrintConfirm">${mfont("Print", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="fixture-print-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "transferSellClassic") {
      const t = currentTeam();
      const game = state.game;
      const squad = Engine.getSquad(t.id, 30, game);
      const states = game.playerState || {};
      const selectedId = squad.some((p) => Number(p.id) === Number(state.transferSellId))
        ? Number(state.transferSellId) : (squad[0] ? Number(squad[0].id) : 0);
      const sel = squad.find((p) => Number(p.id) === selectedId) || null;
      const st = sel ? (states[sel.id] || {}) : {};
      const nameOf = (p) => `${p.first || ""} ${p.surname || ""}`.trim();
      const statusOf = (p) => {
        const ps = states[p.id] || {};
        if (ps.listed) return "Listed";
        if (Number(ps.injuries) > 0) return "Injured";
        return "Available";
      };
      const offerCount = game.transferOffers.filter(o=>o.playerId===selectedId).length;
      const listedCount = squad.filter((p) => (states[p.id] || {}).listed).length;
      return `
        <div class="modal-backdrop">
          <div class="transfer-sell-classic">
            <div class="transfer-sell-head">
              <span>${mfont(`Sell Player — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="transfer-sell-note">${mfont(`${squad.length} players · ${listedCount} listed`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="transfer-sell-body">
              <div class="transfer-sell-list">
                <div class="transfer-sell-columns">
                  <span>No</span><span>Player</span><span>Pos</span><span>Age</span><span>Rating</span><span>Value</span><span>Status</span>
                </div>
                <div class="transfer-sell-rows">
                  ${squad.map((p, i) => {
                    const ps = states[p.id] || {};
                    const status = statusOf(p);
                    return `<button type="button" class="transfer-sell-row${Number(p.id) === selectedId ? " selected" : ""}${ps.listed ? " listed" : ""}" data-action="transferSellRow" data-player="${p.id}">
                      <span>${i + 1}</span>
                      <span class="tsr-name">${esc(nameOf(p))}</span>
                      <span>${esc(playerFilterPos(p))}</span>
                      <span>${ageOf(p)}</span>
                      <span>${avg(p.attrs)}</span>
                      <span>${money(playerValue(p))}</span>
                      <span class="tsr-status">${esc(status)}</span>
                    </button>`;
                  }).join("")}
                </div>
              </div>
              <div class="transfer-sell-side">
                <div class="transfer-sell-section">${mfont("Selected Player", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                ${sel ? `<div class="transfer-sell-player">${esc(nameOf(sel))}</div>
                <div class="transfer-sell-summary">
                  ${[
                    ["Position", playerFilterPos(sel)],
                    ["Age", ageOf(sel)],
                    ["Ability", avg(sel.attrs)],
                    ["Valuation", money(playerValue(sel))],
                    ["Wages", `${money(playerWage(sel))} / week`],
                    ["Status", st.listed ? "On transfer list" : "Not listed"]
                  ].map(([k, v]) => `<div class="transfer-sell-summary-row"><span>${mfont(k, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</span><strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.16 })}</strong></div>`).join("")}
                </div>
                <div class="transfer-sell-hint">${mfont(st.listed ? "Check the fax machine for offers. Only accepting an offer completes the sale." : "Place this player on the transfer list so other clubs can make an offer.", "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.14 })}</div>` : `<div class="transfer-sell-hint">No players in the squad.</div>`}
              </div>
            </div>
            <div class="transfer-sell-footer">
              <button type="button" class="transfer-sell-btn confirm" data-action="transferSellToggle">${mfont(st.listed ? "Remove From List" : "List Player", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              ${offerCount ? `<button type="button" class="transfer-sell-btn" data-action="viewSaleOffers" data-player="${selectedId}">${mfont("Offers ("+offerCount+")", "#fff7e4", "newfont8")}</button>` : ""}
              <button type="button" class="transfer-sell-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "teamSortClassic") {
      const t = currentTeam();
      const modes = [
        ["number", "Squad Number", "Keep the current squad registration order."],
        ["name", "Player Name", "Sort alphabetically by surname and first name."],
        ["rating", "Ability Rating", "Sort by average ability, highest rated first."],
        ["position", "Position", "Group goalkeepers, defenders, midfielders and forwards."]
      ];
      const draft = modes.some(([id]) => id === state.teamSortDraft) ? state.teamSortDraft : (state.teamSortMode || "number");
      const activeLabel = (modes.find(([id]) => id === draft) || modes[0])[1];
      return `
        <div class="modal-backdrop">
          <div class="team-sort-classic">
            <div class="team-sort-head">
              <span>${mfont(`Sort Team Sheet — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="team-sort-note">${mfont(`${Engine.getSquad(t.id, 30, state.game).length} players`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="team-sort-body">
              <div class="team-sort-section">${mfont("Sort By", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
              <div class="team-sort-options">
                ${modes.map(([id, label, desc]) => `<button type="button" class="team-sort-option${id === draft ? " selected" : ""}" data-action="teamSortPick" data-value="${id}">
                  <span class="tsort-label">${mfont(label, "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.24 })}</span>
                  <span class="tsort-desc">${mfont(desc, "#d7c99b", "newfont8", { scale: 0.94, tracking: 0.14 })}</span>
                </button>`).join("")}
              </div>
              <div class="team-sort-summary">${mfont(`Sort by: ${activeLabel}`, "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.22 })}</div>
            </div>
            <div class="team-sort-footer">
              <button type="button" class="team-sort-btn confirm" data-action="teamSortConfirm">${mfont("Sort", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="team-sort-btn exit" data-action="teamSortCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "teamPrintClassic") {
      const t = currentTeam();
      const game = state.game;
      const lineup = Engine.getLineup(game, t.id);
      const positions = Engine.formationPositions((game.tactics && game.tactics.formation) || "4 4 2");
      const squad = Engine.getSquad(t.id, 30, game);
      const lineupIds = new Set(lineup.map((p) => Number(p.id)));
      const subs = squad.filter((p) => !lineupIds.has(Number(p.id))).slice(0, 5);
      const nameOf = (p) => `${p.first || ""} ${p.surname || ""}`.trim();
      const printed = !!state.teamPrintPrinted;
      return `
        <div class="modal-backdrop">
          <div class="team-print-classic">
            <div class="team-print-head">
              <span>${mfont(`Team Sheet — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="team-print-note">${mfont(`${game.tactics.formation} · ${game.tactics.mentality}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="team-print-paper">
              <div class="tp-paper-head">
                <div class="tp-paper-club">${mfont(t.name.toUpperCase(), "#1a1208", "titlefnt", { scale: 1.2, tracking: 1.4 })}</div>
                <div class="tp-paper-meta">${mfont(`OFFICIAL TEAM SHEET · ${game.tactics.formation} · ${String(game.tactics.mentality || "balanced").toUpperCase()}`, "#3a2a16", "newfont8", { scale: 0.95, tracking: 0.22 })}</div>
              </div>
              <div class="tp-paper-cols">
                <div class="tp-paper-col">
                  <div class="tp-paper-section">${mfont("Starting XI", "#7d1612", "newfont8", { scale: 1.05, tracking: 0.25 })}</div>
                  ${lineup.map((p, i) => `<div class="tp-paper-row tp-start-row">
                    <span class="tp-num">${i + 1}</span>
                    <span class="tp-pos">${esc((positions[i] && positions[i].role) || "")}</span>
                    <span class="tp-name">${esc(nameOf(p))}</span>
                    <span class="tp-val">${avg(p.attrs)}</span>
                  </div>`).join("")}
                </div>
                <div class="tp-paper-col">
                  <div class="tp-paper-section">${mfont("Substitutes", "#7d1612", "newfont8", { scale: 1.05, tracking: 0.25 })}</div>
                  ${subs.length ? subs.map((p, i) => `<div class="tp-paper-row tp-sub-row">
                    <span class="tp-num">${i + 12}</span>
                    <span class="tp-pos">${esc(playerFilterPos(p))}</span>
                    <span class="tp-name">${esc(nameOf(p))}</span>
                    <span class="tp-val">${avg(p.attrs)}</span>
                  </div>`).join("") : `<div class="tp-paper-empty">No substitutes available</div>`}
                  <div class="tp-paper-stamp">${mfont(printed ? "PRINTED" : "READY TO PRINT", printed ? "#1f6b24" : "#8a5a12", "newfont8", { scale: 1.05, tracking: 0.3 })}</div>
                </div>
              </div>
            </div>
            <div class="team-print-footer">
              <button type="button" class="team-print-btn confirm" data-action="teamPrintConfirm">${mfont("Print", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="team-print-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }

    if (state.modal === "tacticMode") {
      const t = currentTeam();
      const game = state.game;
      const rawMode = ["Attack Posn", "Defend Posn", "Move"].includes(state.tacticModeName) ? state.tacticModeName : "Attack Posn";
      const title = rawMode === "Attack Posn" ? "Attack Position" : rawMode === "Defend Posn" ? "Defend Position" : "Player Moves";
      const optionList = rawMode === "Move" ? ["Run Forward", "Hold Position", "Drop Deep"] : ["Deep", "Normal", "High"];
      const defaultOption = rawMode === "Move" ? "Hold Position" : "Normal";
      const formation = (game.tactics && game.tactics.formation) || "4 4 2";
      const positions = Engine.formationPositions(formation);
      const lineup = Engine.getLineup(game, t.id);
      if (!game.tactics.modeSettings || typeof game.tactics.modeSettings !== "object") game.tactics.modeSettings = {};
      if (!game.tactics.modeSettings[rawMode] || typeof game.tactics.modeSettings[rawMode] !== "object") game.tactics.modeSettings[rawMode] = {};
      const savedMap = game.tactics.modeSettings[rawMode];
      const slot = Math.max(0, Math.min(Math.max(0, positions.length - 1), Number(state.tacticModeSlot) || 0));
      const p = lineup[slot] || { first: "?", surname: "", attrs: [] };
      const playerName = `${p.first || ""} ${p.surname || ""}`.trim() || "Squad Player";
      const value = optionList.includes(state.tacticModeValue) ? state.tacticModeValue : (savedMap[slot] || defaultOption);
      return `
        <div class="modal-backdrop">
          <div class="tacticmode-classic">
            <div class="tacticmode-head">
              <span>${mfont(`Tactics — ${title}`, "#ffd76a", "titlefnt", { scale: 1.4, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="tacticmode-note">${mfont(`${formation} · ${positions.length} positions`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="tacticmode-body">
              <div class="tacticmode-left">
                <div class="tacticmode-section">${mfont("Starting XI", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                <div class="tacticmode-list">
                  ${positions.map((pos, i) => {
                    const lp = lineup[i] || { first: "?", surname: "", attrs: [] };
                    const nm = `${lp.first || ""} ${lp.surname || ""}`.trim() || "Empty";
                    const setting = savedMap[i] || defaultOption;
                    return `<button type="button" class="tacticmode-row${i === slot ? " selected" : ""}" data-action="tacticModeSlot" data-index="${i}">
                      <span class="tm-num">${i + 1}</span>
                      <span class="tm-role">${esc(pos.role || "")}</span>
                      <span class="tm-name">${esc(nm)}</span>
                      <span class="tm-setting">${esc(setting)}</span>
                    </button>`;
                  }).join("")}
                </div>
              </div>
              <div class="tacticmode-right">
                <div class="tacticmode-section">${mfont(`${title} — ${playerName}`, "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.26 })}</div>
                <div class="tacticmode-options">
                  ${optionList.map((opt) => `<button type="button" class="tacticmode-option${opt === value ? " active" : ""}" data-action="tacticModeSet" data-value="${esc(opt)}">${mfont(opt, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.24 })}</button>`).join("")}
                </div>
                <div class="tacticmode-summary">${mfont(`${playerName}: ${value}`, "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.22 })}</div>
                <div class="tacticmode-info">${mfont(rawMode === "Move" ? "Choose how the selected player moves off the ball." : "Choose how the selected player positions for this phase of play.", "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.16 })}</div>
              </div>
            </div>
            <div class="tacticmode-footer">
              <button type="button" class="tacticmode-btn confirm" data-action="tacticModeApply">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="tacticmode-btn" data-action="tacticModeReset">${mfont("Reset", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="tacticmode-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "setPieces") {
      const t = currentTeam();
      const tactics = state.game.tactics || {};
      const defaults = {
        fkLeft: "Far Post", fkCentre: "Direct Shot", fkRight: "Cross",
        cornerLeft: "Near Post", cornerRight: "Far Post", penalty: "Right", throwIn: "Short"
      };
      if (!tactics.setPieces || typeof tactics.setPieces !== "object") tactics.setPieces = {};
      Object.keys(defaults).forEach((key) => { if (!tactics.setPieces[key]) tactics.setPieces[key] = defaults[key]; });
      const pieces = [
        { key: "fkLeft", label: "Free Kick — Left", kind: "fk" },
        { key: "fkCentre", label: "Free Kick — Centre", kind: "fk" },
        { key: "fkRight", label: "Free Kick — Right", kind: "fk" },
        { key: "cornerLeft", label: "Corner — Left", kind: "corner" },
        { key: "cornerRight", label: "Corner — Right", kind: "corner" },
        { key: "penalty", label: "Penalty", kind: "penalty" },
        { key: "throwIn", label: "Throw-In", kind: "throw" }
      ];
      const routinesFor = {
        fk: ["Direct Shot", "Cross", "Short", "Far Post"],
        corner: ["Near Post", "Far Post", "Short"],
        penalty: ["Left", "Centre", "Right"],
        throw: ["Short", "Long"]
      };
      const sel = Math.max(0, Math.min(pieces.length - 1, Number(state.setPieceSel) || 0));
      const piece = pieces[sel];
      const current = tactics.setPieces[piece.key] || defaults[piece.key];
      const options = routinesFor[piece.kind] || ["Short"];
      const lineup = Engine.getLineup(state.game, t.id);
      const squad = Engine.getSquad(t.id, 30, state.game);
      const nameOf = (id, fallbackIndex) => {
        const hit = squad.find((p) => Number(p.id) === Number(id)) || lineup[fallbackIndex] || lineup[0];
        return hit ? `${hit.first || ""} ${hit.surname || ""}`.trim() : "Not selected";
      };
      const takers = [
        ["Free Kick Taker", nameOf(tactics.fkTakerId, 7)],
        ["Corner Taker", nameOf(tactics.cornerTakerId, 8)],
        ["Penalty Taker", nameOf(tactics.penaltyTakerId, 9)]
      ];
      return `
        <div class="modal-backdrop">
          <div class="setpiece-classic">
            <div class="setpiece-classic-head">
              <span>${mfont(`Set-Piece Routines — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.4, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="setpiece-classic-note">${mfont(`${pieces.length} situations · ${lineup.length} XI`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="setpiece-classic-body">
              <div class="setpiece-left">
                <div class="setpiece-section">${mfont("Set-Piece Situations", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                <div class="setpiece-list">
                  ${pieces.map((pc, i) => `<button type="button" class="setpiece-row${i === sel ? " selected" : ""}" data-action="setPieceSelect" data-index="${i}">
                    <span class="sp-label">${esc(pc.label)}</span>
                    <span class="sp-routine">${esc(tactics.setPieces[pc.key] || defaults[pc.key])}</span>
                  </button>`).join("")}
                </div>
              </div>
              <div class="setpiece-right">
                <div class="setpiece-section">${mfont("Set-Piece Takers", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                <div class="setpiece-takers">
                  ${takers.map(([label, name]) => `<div class="setpiece-taker-row">
                    <span>${mfont(label, "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.18 })}</span>
                    <strong>${mfont(name, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.18 })}</strong>
                  </div>`).join("")}
                </div>
                <div class="setpiece-section">${mfont(`${piece.label} Routine`, "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                <div class="setpiece-routines">
                  ${options.map((opt) => `<button type="button" class="setpiece-routine-btn${opt === current ? " active" : ""}" data-action="setPieceRoutine" data-routine="${esc(opt)}">${mfont(opt, "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.22 })}</button>`).join("")}
                </div>
                <div class="setpiece-summary">${mfont(`${piece.label}: ${current}`, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</div>
              </div>
            </div>
            <div class="setpiece-classic-footer">
              <button type="button" class="setpiece-btn confirm" data-action="setPieceSave">${mfont("Save Routines", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
              <button type="button" class="setpiece-btn" data-action="setPieceReset">${mfont("Reset", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
              <button type="button" class="setpiece-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal==="bungClub") return cabinetClubView();
    if (state.modal==="phoneReply") return officeMessage(state.phoneReply);
    if (state.modal==="bet") {
      const bet=state.phoneKind==="bet", rig=state.phoneKind==="rig";
      const title=bet?"How Much Do You Wish To Bet?":rig?
        "How Much Do You Wish To offer<br>them to lose the match?":
        "How much do you wish to offer<br>them for preferential<br>treatment in the transfer market?";
      return `<div class="modal-backdrop office-popup"><div class="bet-classic dos-bet ${bet?"":"phone-offer"}">
        <div>${title}</div>
        ${bet?["Win","draw","lose"].map((label,i)=>`<button data-action="betType" data-type="${i}" aria-pressed="${i===state.betType}">Odds To ${label}<span>${state.phoneQuote.odds[i].join(" / ")}</span></button>`).join(""):""}
        <div class="stake"><button data-action="betStake" data-delta="-10000" aria-label="Decrease stake">&lt;</button>
        <input aria-label="Stake" inputmode="numeric" maxlength="8" value="${state.betStake||""}">
        <button data-action="betStake" data-delta="10000" aria-label="Increase stake">&gt;</button></div>
        <footer><button data-action="closeModal">Cancel</button><button data-action="betPlace">${bet?"Place Bet":rig?"Offer":"'Bung'"}</button></footer>
      </div></div>`;
    }
    if (state.modal === "bankSummaryClassic") {
      const fin = Engine.normalizeFinance(state.game);
      const rates = Engine.interestRates(state.game);
      const weekLedger = Engine.getAccountsLedger(state.game, "week");
      const seasonLedger = Engine.getAccountsLedger(state.game, "season");
      const cells = [
        ["Current Account", money(fin.balance)],
        ["Deposit Account", money(fin.deposit)],
        ["Loan Balance", money(fin.loan)],
        ["Overdraft Limit", money(fin.overdraftLimit)],
        ["Overdraft Rate", rates.overdraft + "%"],
        ["Loan Rate", rates.loan + "%"],
        ["Deposit Rate", rates.deposit + "%"],
        ["Cash Available", money(Engine.cashAvailable(state.game))]
      ];
      return `
        <div class="modal-backdrop">
          <div class="bank-summary-classic">
            <div class="bsm-head">${mfont("Bank Account Summary", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="bsm-bank">${mfont(`${state.managerName || "Manager"} · ${currentTeam().name}`, "#fff7e4", "newfont8", { scale: 1.16, tracking: 0.24 })}</div>
            <div class="bsm-meta">${mfont(`This week ${money(weekLedger.profitLoss)} · Season ${money(seasonLedger.profitLoss)}`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="bsm-grid">
              ${cells.map(([k, v]) => `<div class="bsm-cell">
                <span class="bsm-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="bsm-note readable-note">Live finance board summary. Select OK to return to the Bank screen.</div>
            <div class="bsm-footer">
              <button type="button" class="bsm-btn" data-action="bankSummaryClose">${mfont("OK", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "bankManager") {
      const fin = Engine.normalizeFinance(state.game);
      const bankLines = SPEECH_DATA.bank || [];
      const bankLine = bankLines.length ? bankLines[((Number(state.bankIndex) || 0) % bankLines.length + bankLines.length) % bankLines.length] : null;
      return `
        <div class="modal-backdrop">
          <div class="bank-classic bank-manager-classic">
            <div class="bank-classic-head">
              <span>${mfont("Bank Manager", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              ${bankLine ? `<span class="bank-classic-note">${mfont(`Original English speech ${bankLine.sid} · ${((Number(state.bankIndex) || 0) % Math.max(1, bankLines.length)) + 1} / ${bankLines.length}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>` : ""}
            </div>
            <div class="bank-classic-body">
              <div class="bank-quote">${mfont(`“${bankLine ? fillSpeechText(bankLine.text) : `Hello Mr. ${state.managerName}, how can I help you?`}”`, "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.2 })}</div>
              <div class="bank-options-classic">
                <button type="button" class="bank-option-btn" data-action="openAccounts" data-period="week">${mfont("Look at Accounts", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
                <button type="button" class="bank-option-btn" data-action="openModal" data-modal="bankLoan">${mfont("Loan Application and Loan Details", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
                <button type="button" class="bank-option-btn" data-action="openModal" data-modal="bankLoan">${mfont("Repay Your Loan", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
                <button type="button" class="bank-option-btn" data-action="openModal" data-modal="bankOverdraft">${mfont("Overdraft Details", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
                <button type="button" class="bank-option-btn" data-action="openModal" data-modal="bankDeposit">${mfont("Deposit Account Details", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
                <button type="button" class="bank-option-btn" data-action="openAccounts" data-period="season">${mfont("The Yearly Accounts", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
                <button type="button" class="bank-option-btn exit" data-action="ground">${mfont("Exit To Main Screen", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</button>
              </div>
            </div>
            <div class="bank-classic-footer">
              ${bankLine ? `<button type="button" class="bank-btn" data-action="nextBankSpeech">${mfont("Next comment", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>` : ""}
              <button type="button" class="bank-btn" data-action="playBankSpeech">${mfont("Play speech", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn" data-action="bankManagerProfile">${mfont("Manager Profile", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn exit" data-action="closeModal">${mfont("Exit", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "bankLoan") {
      const fin = Engine.normalizeFinance(state.game);
      const num = (n) => Math.round(Number(n) || 0).toLocaleString("en-GB");
      const years = Math.max(1, Math.round((fin.loanMonths || 48) / 12));
      const monthly = Math.round((Number(fin.loan) || 0) / Math.max(1, fin.loanMonths || 48));
      return `
        <div class="modal-backdrop">
          <div class="bank-classic bank-detail-classic">
            <div class="bank-classic-head">${mfont("LOAN ACCOUNT", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="bank-classic-body">
              <div class="bank-classic-grid">
                <div><span class="label">Loan Balance</span><strong>${num(fin.loan)}</strong></div>
                <div><span class="label">Current</span><strong>${num(fin.balance)}</strong></div>
                <div><span class="label">New Total</span><strong>${num(fin.loan)}</strong></div>
                <div><span class="label">Repayment Period</span><strong>${fin.loanMonths || 48} months</strong></div>
                <div><span class="label">Monthly Payment</span><strong>${num(monthly)}</strong></div>
                <div><span class="label">Yrs</span><strong>${years}</strong></div>
              </div>
              <div class="bank-classic-note2">${mfont(`Borrow or repay in £50,000 steps. Interest is charged weekly at ${Engine.interestRates(state.game).loan}%.`, "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.15 })}</div>
            </div>
            <div class="bank-classic-footer">
              <button type="button" class="bank-btn" data-action="bankBorrow" data-amount="50000">${mfont("Borrow £50,000", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn" data-action="bankRepay" data-amount="50000">${mfont("Repay £50,000", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn confirm" data-action="openModal" data-modal="bankManager">${mfont("Back", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "bankOverdraft") {
      const fin = Engine.normalizeFinance(state.game);
      const num = (n) => Math.round(Number(n) || 0).toLocaleString("en-GB");
      const max = Engine.maxOverdraftLimit(state.game);
      return `
        <div class="modal-backdrop">
          <div class="bank-classic bank-detail-classic">
            <div class="bank-classic-head">${mfont("Overdraft Details", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="bank-classic-body">
              <div class="bank-classic-grid">
                <div><span class="label">OD Limit</span><strong>${num(fin.overdraftLimit)}</strong></div>
                <div><span class="label">Current</span><strong>${num(fin.balance)}</strong></div>
                <div><span class="label">Deposit</span><strong>${num(fin.deposit)}</strong></div>
                <div><span class="label">Cash Available</span><strong>${num(Engine.cashAvailable(state.game))}</strong></div>
              </div>
              <div class="bank-classic-note2">${mfont(`You may apply for an overdraft upto ${money(max)}. ${fin.overdraftLimit ? `Current authorised limit: ${money(fin.overdraftLimit)}.` : "No overdraft facility is currently arranged."}`, "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.15 })}</div>
            </div>
            <div class="bank-classic-footer">
              <button type="button" class="bank-btn" data-action="bankODDelta" data-delta="25000">${mfont("Increase £25,000", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn" data-action="bankODDelta" data-delta="50000">${mfont("Increase £50,000", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn" data-action="bankODDelta" data-delta="-25000">${mfont("Reduce £25,000", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn confirm" data-action="openModal" data-modal="bankManager">${mfont("Back", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "bankDeposit") {
      const fin = Engine.normalizeFinance(state.game);
      const num = (n) => Math.round(Number(n) || 0).toLocaleString("en-GB");
      return `
        <div class="modal-backdrop">
          <div class="bank-classic bank-detail-classic">
            <div class="bank-classic-head">${mfont("Deposit Account Details", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="bank-classic-body">
              <div class="bank-classic-grid">
                <div><span class="label">Current</span><strong>${num(fin.balance)}</strong></div>
                <div><span class="label">Deposit</span><strong>${num(fin.deposit)}</strong></div>
                <div><span class="label">Cash Available</span><strong>${num(Engine.cashAvailable(state.game))}</strong></div>
                <div><span class="label">Deposit Interest</span><strong>${Engine.interestRates(state.game).deposit}%</strong></div>
              </div>
              <div class="bank-classic-note2">${mfont("How much would you like to transfer? Transfers between your Current and Deposit accounts are made today.", "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.15 })}</div>
            </div>
            <div class="bank-classic-footer bank-transfer-footer">
              <button type="button" class="bank-btn" data-action="bankTransfer" data-dir="toDeposit" data-amount="10000">${mfont("Transfer £10,000 To Deposit", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.22 })}</button>
              <button type="button" class="bank-btn" data-action="bankTransfer" data-dir="toDeposit" data-amount="50000">${mfont("Transfer £50,000 To Deposit", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.22 })}</button>
              <button type="button" class="bank-btn" data-action="bankTransfer" data-dir="toCurrent" data-amount="10000">${mfont("Transfer £10,000 To Current", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.22 })}</button>
              <button type="button" class="bank-btn" data-action="bankTransfer" data-dir="toCurrent" data-amount="50000">${mfont("Transfer £50,000 To Current", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.22 })}</button>
              <button type="button" class="bank-btn confirm" data-action="openModal" data-modal="bankManager">${mfont("Back", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
              <button type="button" class="bank-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "chairman") {
      const confidence = boardConfidence();
      const lines = SPEECH_DATA.chairman || [];
      if (lines.length) {
        state.speechIndex = ((Number(state.speechIndex) || 0) % lines.length + lines.length) % lines.length;
      }
      const line = lines.length ? lines[state.speechIndex] : null;
      return `
        <div class="modal-backdrop">
          <div class="chairman-classic">
            <div class="chairman-classic-head">
              <span>${mfont("Chairman's Office", "#ffd76a", "titlefnt", { scale: 1.8, tracking: 1.5, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              ${line ? `<span class="chairman-speech-id">${mfont(`Speech ${line.sid} · ${state.speechIndex + 1}/${lines.length}`, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>` : ""}
            </div>
            <div class="chairman-classic-body">
              <div class="chairman-classic-quote">
                ${line ? esc(fillSpeechText(line.text)).replace(/\n/g, "<br>") : `“We have backed the manager in the transfer market and the supporters expect a team that competes every week. Keep ${esc(t.name)} moving forward.”`}
              </div>
              <div class="chairman-classic-confidence-row">
                <span>${mfont("Board Confidence", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.25 })}</span>
                <div class="chairman-classic-meter"><i style="width:${Math.max(0, Math.min(100, confidence))}%"></i></div>
                <strong>${mfont(`${confidence}%`, "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.25 })}</strong>
              </div>
              <div class="chairman-classic-expect">
                <div class="chairman-classic-section">${mfont("Expectations", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
                <div class="chairman-classic-list">
                  ${["Top-half league finish", "Cup run to round three", "Balanced books by May"].map((x) => `<div class="chairman-classic-item">${mfont("• " + x, "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.2 })}</div>`).join("")}
                </div>
              </div>
            </div>
            <div class="chairman-classic-footer">
              ${line ? `<button type="button" class="chairman-classic-btn" data-action="nextChairmanSpeech">${mfont("Next comment", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>` : ""}
              <button type="button" class="chairman-classic-btn" data-action="playChairmanSpeech">${mfont("Play speech", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
              <button type="button" class="chairman-classic-btn" data-action="bankscr">${mfont("Visit the Bank", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
              <button type="button" class="chairman-classic-btn" data-action="main">${mfont("Dashboard", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
              <button type="button" class="chairman-classic-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "trophies") {
      const table = Engine.tableRows(state.game);
      const pos = table.findIndex((r) => r.team.id === t.id) + 1;
      const trophies = Array.isArray(state.game.trophies) ? state.game.trophies : [];
      const statRows = [
        ["Division", DIVISION_NAMES[t.division] || "League"],
        ["League position", pos || "—"],
        ["Seasons managed", state.game.season || 1],
        ["Rounds played", state.game.currentRound || 0],
        ["Stadium", t.stadium],
        ["Board confidence", `${boardConfidence()}%`]
      ];
      const slots = [
        ["League Champions", "league"],
        ["FA Cup", "fa"],
        ["League Cup", "lc"],
        ["European Cup", "European"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="trophy-classic">
            <div class="trophy-classic-head">${mfont(`Trophy Cabinet — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.55, tracking: 1.3, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="trophy-classic-body">
              <div class="trophy-classic-left">
                <div class="trophy-classic-section">${mfont("Club Record", "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.35 })}</div>
                <div class="trophy-classic-stats">
                  ${statRows.map(([k, v]) => `<div class="trophy-classic-stat-row">
                    <span>${mfont(k, "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.2 })}</span>
                    <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.2 })}</strong>
                  </div>`).join("")}
                </div>
              </div>
              <div class="trophy-classic-right">
                <div class="trophy-classic-section">${mfont("Honours Cabinet", "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.35 })}</div>
                <div class="trophy-classic-cabinet">
                  ${slots.map(([label, key]) => {
                    const won = trophies.filter(x=>x.key ? (key==="European"?["ec","cw","ue"].includes(x.key):x.key===key) :
                      (x.title||x.name||x.competition||x)===label).length;
                    return `<div class="trophy-classic-slot${won ? " won" : ""}">
                      <div class="trophy-slot-icon">${mfont(won ? "★" : "☆", won ? "#ffd76a" : "#6b5b2a", "newfont8", { scale: 2.0, tracking: 0.2 })}</div>
                      <div class="trophy-slot-label">${mfont(label, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</div>
                      <div class="trophy-slot-count">${mfont(won ? `${won} win${won > 1 ? "s" : ""}` : "—", won ? "#ffd76a" : "#d7c99b", "newfont8", { scale: 0.95, tracking: 0.15 })}</div>
                    </div>`;
                  }).join("")}
                </div>
                <div class="trophy-classic-note">${mfont(trophies.length ? `${trophies.length} honour${trophies.length > 1 ? "s" : ""} recorded in the cabinet` : "No major honours recorded yet — the cabinet awaits its first trophy", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.18 })}</div>
              </div>
            </div>
            <div class="trophy-classic-footer">
              <button type="button" class="trophy-classic-btn" data-action="openModal" data-modal="fileClub" data-return="trophies">${mfont("Club File", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
              <button type="button" class="trophy-classic-btn" data-action="trophyLeagueRecord">${mfont("League Record", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
              <button type="button" class="trophy-classic-btn" data-action="trophyStadium">${mfont("Stadium", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
              <button type="button" class="trophy-classic-btn" data-action="trophyProfile">${mfont("Manager Profile", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
              <button type="button" class="trophy-classic-btn" data-action="playVideo" data-movie="trophy">${mfont("Play trophy movie", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
              <button type="button" class="trophy-classic-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "cabPlayerActionClassic") {
      const { states, selected } = cabinetPlayerData();
      const info = state.cabPlayerAction || {};
      const doType = info.do || "contract";
      const st = selected ? (states[selected.id] || {}) : {};
      if (!selected) {
        return `<div class="modal-backdrop"><div class="player-action-classic"><div class="pac-head">Player Action</div><div class="pac-body">No player selected.</div><div class="pac-footer"><button type="button" class="pac-btn exit" data-action="cancelCabPlayerAction">Cancel</button></div></div></div>`;
      }
      const t = currentTeam();
      const titleMap = {
        contract: "New Contract",
        list: st.listed ? "Remove From Transfer List" : "Transfer List",
        insurance: st.insured ? "Uninsure Player" : "Player Insurance",
        approach: "Approach Player"
      };
      const descMap = {
        contract: "Offer the player a new contract on improved terms. The board will review the wage commitment before it is added to the club's weekly bill.",
        list: st.listed ? "Remove the player from the transfer list so he is no longer offered to other clubs." : "Place the player on the transfer list. Other clubs will be able to approach him for a transfer fee.",
        insurance: st.insured ? "Cancel the player's insurance policy and remove the weekly premium from the club's outgoings." : "Insure the player against injury. The club pays a weekly premium while the policy is active.",
        approach: "Open the transfer market with this player as the approach target and begin negotiations with his club."
      };
      const actionTitle = titleMap[doType] || "Player Action";
      const actionDesc = descMap[doType] || "";
      const posLabel = playerPositionLabel(selected);
      const summary = [
        ["Player", `${selected.first} ${selected.surname}`],
        ["Club", t.name],
        ["Position", posLabel],
        ["Age", ageOf(selected)],
        ["Ability", avg(selected.attrs)],
        ["Wages", `${money(st.wage ?? playerWage(selected))}/wk`],
        ["Valuation", money(playerValue(selected))],
        ["Current status", st.injuries > 0 ? `Injured (${st.injuries} wk)` : st.listed ? "On transfer list" : "Available"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="player-action-classic">
            <div class="pac-head">${mfont(`Player Information — ${actionTitle}`, "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="pac-body">
              <div class="pac-left">
                <div class="pac-section">${mfont("Player Summary", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
                <div class="pac-stats">
                  ${summary.map(([k, v]) => `<div class="pac-stat-row">
                    <span>${mfont(k, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                    <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.16 })}</strong>
                  </div>`).join("")}
                </div>
              </div>
              <div class="pac-right">
                <div class="pac-section">${mfont(actionTitle, "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</div>
                <div class="pac-action-panel">
                  <div class="pac-action-title">${mfont(`${selected.first} ${selected.surname}`, "#ffd76a", "newfont8", { scale: 1.35, tracking: 0.25 })}</div>
                  <div class="pac-action-sub">${mfont(`${t.name} · ${posLabel} · Age ${ageOf(selected)}`, "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.18 })}</div>
                  <div class="pac-action-desc">${mfont(actionDesc, "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.16 })}</div>
                  <div class="pac-action-value">${mfont(doType === "contract" ? `Proposed wage: ${money(wageDemand(selected))} per week` : doType === "list" ? (st.listed ? "Action: remove from transfer list" : `Action: list for ${money(playerValue(selected))}`) : doType === "insurance" ? (st.insured ? "Action: cancel insurance cover" : "Action: add insurance cover") : `Action: approach ${t.name}`, "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.2 })}</div>
                </div>
                <div class="pac-note">${mfont("Confirm this action to update the player file. The change is saved in the current game session.", "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.15 })}</div>
              </div>
            </div>
            <div class="pac-footer">
              <button type="button" class="pac-btn" data-action="cancelCabPlayerAction">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.35 })}</button>
              <button type="button" class="pac-btn confirm" data-action="confirmCabPlayerAction">${mfont(actionTitle, "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.35 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "transferOffer") {
      const offer = state.transferOffer || {};
      const p = findPlayerAny(Number(offer.playerId ?? state.transferSelected));
      if (!p) {
        return `<div class="modal-backdrop offer-backdrop"><div class="offer-classic"><div class="offer-head">Give your offer</div><div class="offer-body">No player selected.</div><div class="offer-footer"><button type="button" class="offer-btn" data-action="transferOfferCancel">Cancel</button></div></div></div>`;
      }
      const club = Engine.teamById(p.club);
      const clubFee = Math.max(0, Number(offer.clubFee) || 0);
      const wages = Math.max(0, Number(offer.wages) || 0);
      const signingFee = Math.max(0, Number(offer.signingFee) || 0);
      const contract = Math.max(1, Number(offer.contract) || 1);
      const games = Math.max(0, Number(offer.games) || 0);
      const extra = Math.max(0, Number(offer.extra) || 0);
      const offerRow = (label, key, value, delta, fmt = (v) => String(v)) => `
        <div class="offer-row">
          <span class="offer-row-label">${mfont(label, "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</span>
          <button type="button" class="offer-arrow" data-action="transferOfferStep" data-key="${key}" data-delta="-${delta}">◀</button>
          <span class="offer-value">${mfont(fmt(value), "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</span>
          <button type="button" class="offer-arrow" data-action="transferOfferStep" data-key="${key}" data-delta="${delta}">▶</button>
        </div>`;
      return `
        <div class="modal-backdrop offer-backdrop">
          <div class="offer-classic">
            <div class="offer-head">
              <span class="offer-badge">${mfont("G", "#2a1800", "newfont8", { scale: 1.25, tracking: 0.2 })}</span>
              <span class="offer-title">${mfont(`Give your offer for - ${p.first} ${p.surname}`, "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
            </div>
            <div class="offer-subhead">${mfont("The Player Wants", "#ffd76a", "newfont8", { scale: 1.35, tracking: 0.4 })}</div>
            <div class="offer-wants">
              <div class="offer-want-row"><span>${mfont("Contract", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</span><strong>${mfont("2 yrs", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</strong></div>
              <div class="offer-want-row"><span>${mfont("Wages", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</span><strong>${mfont(String(playerWage(p)), "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</strong></div>
              <div class="offer-want-row"><span>${mfont("Signing Fee", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</span><strong>${mfont(String(playerEvaluation(p).signingFee), "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</strong></div>
              <div class="offer-want-row"><span>${mfont("Club Fee", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</span><strong>${mfont(String(playerValue(p)), "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</strong></div>
            </div>
            <div class="offer-subhead">${mfont("You Offer", "#ffd76a", "newfont8", { scale: 1.35, tracking: 0.4 })}</div>
            <div class="offer-offer">
              ${offerRow("Contract", "contract", contract, 1)}
              ${offerRow("Wages", "wages", wages, 100)}
              ${offerRow("Signing Fee", "signingFee", signingFee, 10000)}
              ${offerRow("Club Fee", "clubFee", clubFee, 100000)}
              ${offerRow("Number of games", "games", games, 1)}
              ${offerRow("Extra Fee", "extra", extra, 50000)}
            </div>
            <div class="offer-footer">
              <button type="button" class="offer-btn" data-action="transferOfferCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.35, tracking: 0.4 })}</button>
              <button type="button" class="offer-btn" data-action="transferOfferView">${mfont("View", "#fff7e4", "newfont8", { scale: 1.35, tracking: 0.4 })}</button>
              <button type="button" class="offer-btn ${offer.counter ? "ok" : "disabled"}" data-action="meetTerms" ${offer.counter ? "" : "disabled"}>${mfont(offer.counter ? "Meet" : "Next", offer.counter ? "#fff7e4" : "#607080", "newfont8", { scale: 1.35, tracking: 0.4 })}</button>
              <button type="button" class="offer-btn ok" data-action="transferOfferOk">${mfont("Ok", "#fff7e4", "newfont8", { scale: 1.35, tracking: 0.4 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "playerDetailClassic") {
      const allPlayers = (DATA.players || []).concat((state.game && state.game.newPlayers) || []);
      const p = allPlayers.find((x) => Number(x.id) === Number(state.playerDetailId ?? state.transferSelected));
      if (!p) {
        return `<div class="modal-backdrop"><div class="player-detail-classic"><div class="pdc-title">Player Detail</div><div class="pdc-body">No player selected.</div><div class="pdc-footer"><button type="button" class="pdc-btn" data-action="closeModal">Exit</button></div></div></div>`;
      }
      const club = Engine.teamById(p.club);
      const ownPlayer = Number(p.club) === Number(currentTeam().id);
      const attrs = playerCardAttrs(p);
      const pos = playerFilterPos(p);
      const statsRows = [
        ["Keeping", attrs[0]], ["Tackling", attrs[1]], ["Passing", attrs[2]], ["Shooting", attrs[3]],
        ["Pace", attrs[4]], ["Throwing", attrs[5]], ["Inspiration", attrs[7]], ["Ball Control", attrs[8]],
        ["Stamina", attrs[6]], ["Fitness", attrs[9]], ["Age", ageOf(p)], ...(p.character?[["Character",p.character]]:[])
      ];
      const pstat = (state.game.playerState && state.game.playerState[p.id]) || {};
      const apps = Number(pstat.apps) || 0;
      const goals = Number(pstat.goals) || 0;
      const fromBid=state.playerDetailReturnModal==="faxViewer";
      if (fromBid || (!ownPlayer && ["transfers","scouts","tv"].includes(state.screen))) {
        const waiting=state.screen==="scouts" && !state.scoutReports?.[state.scoutSelected]?.observations?.length;
        const info=[["Wages",pstat.wage?money(pstat.wage):"----"],["Contract",pstat.contractWeeks!=null?pstat.contractWeeks+" weeks":"----"],
          ["Value",playerValue(p).toLocaleString("en-GB")],["Joined Club",pstat.joined||"----"],["Insured",pstat.insured?"Yes":"----"]];
        const lines=items=>items.map(([name,value])=>`<div><span>${name}</span><span>${esc(value??"--")}</span></div>`).join("");
        const stats=items=>items.map(value=>`<span>${esc(value)}</span>`).join("");
        return `<div class="modal-backdrop office-popup"><div class="player-detail-classic dos-view">
          <header><div class="dos-heading">${esc(p.first)} ${esc(p.surname)}</div>
          ${esc(club?.name||"Europe")} (${state.screen==="transfers"?"Listed":pos}) &nbsp; Nationality - ${esc(p.nationality||p.nat||"----")}</header>
          <main><section><div class="stat-title">Personal Stats</div>${lines(statsRows)}
            <div class="stat-title">Contract Info</div>${lines(info)}</section>
            <article><div>${stats(["Total","Apps (Subs)","Gls","Assts","MOM","Perf","Yellow","Red"])}</div>
            <div>${stats(["This Season",apps||"--",goals||"--",pstat.assists??"--",pstat.mom??"--",apps?pstat.form??"--":"--",pstat.yellow??"--",pstat.red??"--"])}</div></article></main>
          <footer>${fromBid?"":`<button data-action="transferApproach" ${waiting?"disabled":""}>Approach Player</button>`}<button data-action="closeModal">Exit</button></footer>
          </div></div>`;
      }
      return `
        <div class="modal-backdrop player-detail-backdrop">
          <div class="player-detail-classic">
            <div class="pdc-title">${mfont(`${p.first} ${p.surname}`, "#ffd76a", "titlefnt", { scale: 1.8, tracking: 1.5, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="pdc-subtitle">${mfont(`${club ? club.name : "European Player"} (${ownPlayer ? "Squad" : "Listed"})   Position - ${pos}   Age - ${ageOf(p)}`, "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</div>
            <div class="pdc-body">
              <div class="pdc-left">
                <div class="pdc-section-title">${mfont("Personal Stats", "#ffd76a", "newfont8", { scale: 1.35, tracking: 0.4 })}</div>
                <div class="pdc-stats-grid">
                  ${statsRows.map(([label, val]) => `<div class="pdc-stat-row"><span>${mfont(label, "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.25 })}</span><strong>${mfont(String(Number(val) || 0), "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.25 })}</strong></div>`).join("")}
                </div>
                <div class="pdc-section-title contract">${mfont("Contract Info", "#ffd76a", "newfont8", { scale: 1.3, tracking: 0.4 })}</div>
                <div class="pdc-contract">
                  ${[["Wages", `${money(playerWage(p))} / week`], ["Contract", pstat.loan ? "Loan · "+pstat.loan.remaining+" rounds" : pstat.contractWeeks != null ? pstat.contractWeeks+" weeks" : pstat.contract || "—"], ["Value", money(playerValue(p))], ["Joined Club", club ? club.name : "—"], ["Insured", pstat.insured ? "Yes" : "No"]].map(([k, v]) => `<div class="pdc-contract-row"><span>${mfont(k, "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.2 })}</span><strong>${mfont(v, "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.2 })}</strong></div>`).join("")}
                </div>
              </div>
              <div class="pdc-right">
                <div class="pdc-career-head">
                  ${["Total", "Apps", "(Subs)", "Gls", "Asst", "MOM", "Pen", "Yellow", "Red"].map((h) => `<span>${mfont(h, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.15 })}</span>`).join("")}
                </div>
                <div class="pdc-career-row">
                  <span>${mfont("This Season", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <span>${mfont(String(apps), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <span>${mfont("—", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <span>${mfont(String(goals), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <span>${mfont("—", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <span>${mfont("—", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <span>${mfont("—", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <span>${mfont("—", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <span>${mfont("—", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                </div>
                <div class="pdc-note">${mfont("Season statistics are tracked from the current career.", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</div>
              </div>
            </div>
            <div class="pdc-footer${ownPlayer ? " many" : ""}">
              ${ownPlayer
                ? `<button type="button" class="pdc-btn primary" data-action="training">${mfont("Individual Training", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.3 })}</button>
                   <button type="button" class="pdc-btn" data-action="playerDetailAction" data-do="contract">${mfont("New Contract", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.3 })}</button>
                   <button type="button" class="pdc-btn" data-action="playerDetailAction" data-do="list">${mfont(pstat.listed ? "Remove From List" : "Transfer List", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.3 })}</button>
                   <button type="button" class="pdc-btn" data-action="playerDetailAction" data-do="insurance">${mfont(pstat.insured ? "Uninsure" : "Insurance", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.3 })}</button>`
                : `<button type="button" class="pdc-btn primary" data-action="transferApproach">${mfont("Approach Player", "#fff7e4", "newfont8", { scale: 1.45, tracking: 0.5 })}</button>`}
              <button type="button" class="pdc-btn" data-action="playerDetailManager">${mfont("Manager Profile", "#fff7e4", "newfont8", { scale: ownPlayer ? 1.12 : 1.3, tracking: ownPlayer ? 0.22 : 0.35 })}</button>
              <button type="button" class="pdc-btn" data-action="closeModal">${mfont("Exit", "#fff7e4", "newfont8", { scale: ownPlayer ? 1.25 : 1.45, tracking: ownPlayer ? 0.3 : 0.5 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "transferFilter") {
      const filter = state.transferFilter || defaultTransferFilter();
      const sortOptions = ["Value", "Name", "Age", ...TRANSFER_FILTER_ATTRS.map(([n]) => n)];
      const moneyLabel = (v) => Math.round(Number(v) || 0).toLocaleString("en-GB");
      return `
        <div class="modal-backdrop transfer-filter-backdrop">
          <div class="transfer-filter-dialog">
            <div class="tff-title">${mfont("Transfer List Sort & Filter Criteria", "#ffd76a", "newfont8", { scale: 1.65, tracking: 0.55 })}</div>
            <div class="tff-body">
              <div class="tff-left">
                <div class="tff-section-title">${mfont("Sort By", "#ffd76a", "newfont8", { scale: 1.3, tracking: 0.4 })}</div>
                <div class="tff-sort-list">
                  ${sortOptions.map((opt) => `<button type="button" class="tff-sort-btn${filter.sortBy === opt ? " selected" : ""}" data-action="transferFilterSort" data-value="${esc(opt)}">${mfont(opt, "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.3 })}</button>`).join("")}
                </div>
              </div>
              <div class="tff-right">
                <div class="tff-section-title">${mfont("Filter", "#ffd76a", "newfont8", { scale: 1.3, tracking: 0.4 })}</div>
                <div class="tff-label">${mfont("Players", "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.25 })}</div>
                <div class="tff-option-row">
                  <button type="button" class="tff-opt${filter.location === "domestic" ? " selected" : ""}" data-action="transferFilterLocation" data-value="domestic">${mfont("Domestic", "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.25 })}</button>
                  <button type="button" class="tff-opt${filter.location === "european" ? " selected" : ""}" data-action="transferFilterLocation" data-value="european">${mfont("European", "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.25 })}</button>
                </div>
                <div class="tff-label">${mfont("Position", "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.25 })}</div>
                <div class="tff-option-row">
                  ${[["GK", "GK"], ["DF", "DF"], ["MF", "MF"], ["AT", "AT"]].map(([val, label]) => `<button type="button" class="tff-opt${filter.pos === val ? " selected" : ""}" data-action="transferFilterPos" data-value="${val}">${mfont(label, "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.25 })}</button>`).join("")}
                </div>
                <div class="tff-label">${mfont("Value", "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.25 })}</div>
                <div class="tff-spin-row">
                  <button type="button" class="tff-spin" data-action="transferFilterStep" data-key="minValue" data-delta="-100000">◀</button>
                  <span class="tff-spin-val">${mfont("To " + moneyLabel(filter.minValue), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <button type="button" class="tff-spin" data-action="transferFilterStep" data-key="minValue" data-delta="100000">▶</button>
                  <button type="button" class="tff-spin" data-action="transferFilterStep" data-key="maxValue" data-delta="-100000">◀</button>
                  <span class="tff-spin-val">${mfont("To " + moneyLabel(filter.maxValue), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                  <button type="button" class="tff-spin" data-action="transferFilterStep" data-key="maxValue" data-delta="100000">▶</button>
                </div>
                <div class="tff-attr-list">
                  ${TRANSFER_FILTER_ATTRS.map(([name]) => {
                    const range = (filter.attrs && filter.attrs[name]) || { min: 0, max: 100 };
                    return `<div class="tff-attr-row">
                      <button type="button" class="tff-spin" data-action="transferFilterStep" data-attr="${esc(name)}" data-bound="min" data-delta="-1">◀</button>
                      <span class="tff-spin-val small">${mfont(String(range.min), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                      <button type="button" class="tff-spin" data-action="transferFilterStep" data-attr="${esc(name)}" data-bound="min" data-delta="1">▶</button>
                      <span class="tff-attr-name">${mfont(name, "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                      <button type="button" class="tff-spin" data-action="transferFilterStep" data-attr="${esc(name)}" data-bound="max" data-delta="-1">◀</button>
                      <span class="tff-spin-val small">${mfont(String(range.max), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.2 })}</span>
                      <button type="button" class="tff-spin" data-action="transferFilterStep" data-attr="${esc(name)}" data-bound="max" data-delta="1">▶</button>
                    </div>`;
                  }).join("")}
                </div>
              </div>
            </div>
            <div class="tff-footer">
              <button type="button" class="tff-footer-btn" data-action="transferFilterReset">${mfont("Reset", "#fff7e4", "newfont8", { scale: 1.35, tracking: 0.4 })}</button>
              <button type="button" class="tff-footer-btn ok" data-action="transferFilterOk">${mfont("Ok", "#fff7e4", "newfont8", { scale: 1.35, tracking: 0.4 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "ttFormationClassic") {
      const forms = Engine.FORMATIONS.map((f) => f.label);
      const selected = forms.includes(state.ttFormationClassicSelected) ? state.ttFormationClassicSelected : state.game.tactics.formation;
      return `
        <div class="modal-backdrop">
          <div class="ttf-classic">
            <div class="ttf-head">
              <span>${mfont("Select Formation", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="ttf-note">${mfont("Team Talk", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="ttf-body">
              <div class="ttf-section">${mfont("Choose Match Formation", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="ttf-grid">
                ${forms.map((f) => `<button type="button" class="ttf-option${f === selected ? " selected" : ""}" data-action="ttFormationClassicPick" data-value="${esc(f)}">${mfont(f, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.24 })}</button>`).join("")}
              </div>
              <div class="ttf-summary">${mfont(`Selected formation: ${selected}`, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.22 })}</div>
            </div>
            <div class="ttf-footer">
              <button type="button" class="ttf-btn confirm" data-action="ttFormationClassicApply">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="ttf-btn exit" data-action="ttFormationClassicCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "ttBonusClassic") {
      const bonusOptions = [
        [0, "None", "No bonus"],
        [10, "10%", "Modest bonus"],
        [30, "30%", "Standard bonus"],
        [50, "50%", "Maximum bonus"]
      ];
      const draft = bonusOptions.some(([v]) => v === Number(state.ttBonusDraft)) ? Number(state.ttBonusDraft) : 0;
      const estimate=Engine.bonusAmount(state.game,Engine.getLineup(state.game,state.game.teamId).map(p=>p.id),draft);
      return `
        <div class="modal-backdrop">
          <div class="tt-bonus-classic">
            <div class="ttb-head">
              <span>${mfont("Win Bonus", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="ttb-note">${mfont("Team Talk", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="ttb-body">
              <div class="ttb-section">${mfont("Choose Win Bonus", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="ttb-options">
                ${bonusOptions.map(([value, label, desc]) => `<button type="button" class="ttb-option${value === draft ? " selected" : ""}" data-action="ttBonusPick" data-value="${value}">
                  <span class="ttb-main">${mfont(label, "#fff7e4", "newfont8", { scale: 1.12, tracking: 0.24 })}</span>
                  <span class="ttb-sub">${mfont(desc, "#d7c99b", "newfont8", { scale: 0.94, tracking: 0.16 })}</span>
                </button>`).join("")}
              </div>
              <div class="ttb-summary">${mfont(`${draft}% of weekly pay · Starting XI: ${money(estimate)}`, "#ffd76a", "newfont8", { scale: 1.04, tracking: 0.22 })}</div>
            </div>
            <div class="ttb-footer">
              <button type="button" class="ttb-btn confirm" data-action="ttBonusApply">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="ttb-btn exit" data-action="ttBonusCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "ttInstructionsClassic") {
      const offsideOn = !!state.ttInstrDraftOffside;
      const longBallOn = !!state.ttInstrDraftLongBall;
      return `
        <div class="modal-backdrop">
          <div class="tt-instructions-classic">
            <div class="tti-head">
              <span>${mfont("Match Instructions", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="tti-note">${mfont("Team Talk", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="tti-body">
              <div class="tti-section">${mfont("Offside Trap", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="tti-options">
                <button type="button" class="tti-option${!offsideOn ? " selected" : ""}" data-action="ttMatchInstrOffside" data-value="off">
                  <span class="tti-main">${mfont("Off", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.22 })}</span>
                  <span class="tti-sub">${mfont("Hold the defensive line", "#d7c99b", "newfont8", { scale: 0.92, tracking: 0.14 })}</span>
                </button>
                <button type="button" class="tti-option${offsideOn ? " selected" : ""}" data-action="ttMatchInstrOffside" data-value="on">
                  <span class="tti-main">${mfont("On", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.22 })}</span>
                  <span class="tti-sub">${mfont("Step up to catch attackers offside", "#d7c99b", "newfont8", { scale: 0.92, tracking: 0.14 })}</span>
                </button>
              </div>
              <div class="tti-section">${mfont("Passing Style", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="tti-options two">
                <button type="button" class="tti-option${!longBallOn ? " selected" : ""}" data-action="ttMatchInstrPassing" data-value="short">
                  <span class="tti-main">${mfont("Short Passing", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.22 })}</span>
                  <span class="tti-sub">${mfont("Keep possession on the ground", "#d7c99b", "newfont8", { scale: 0.92, tracking: 0.14 })}</span>
                </button>
                <button type="button" class="tti-option${longBallOn ? " selected" : ""}" data-action="ttMatchInstrPassing" data-value="long">
                  <span class="tti-main">${mfont("Long Ball", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.22 })}</span>
                  <span class="tti-sub">${mfont("Play direct balls forward", "#d7c99b", "newfont8", { scale: 0.92, tracking: 0.14 })}</span>
                </button>
              </div>
              <div class="tti-summary">${mfont(`Offside Trap: ${offsideOn ? "On" : "Off"} · Passing: ${longBallOn ? "Long Ball" : "Short"}`, "#ffd76a", "newfont8", { scale: 1.04, tracking: 0.22 })}</div>
            </div>
            <div class="tti-footer">
              <button type="button" class="tti-btn confirm" data-action="ttMatchInstrApply">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="tti-btn exit" data-action="ttMatchInstrCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "ttTacticsClassic") {
      const styleOptions = [
        ["Defensive", "Defensive", "Sit deep and protect the lead"],
        ["Normal", "Normal", "Balanced approach"],
        ["Attacking", "Attacking", "Push forward and take risks"]
      ];
      const tackleOptions = [
        ["Soft", "Soft", "Stand off and jockey"],
        ["Normal", "Normal", "Balanced challenges"],
        ["Hard", "Hard", "Win the ball aggressively"]
      ];
      const draftStyle = styleOptions.some(([id]) => id === state.ttStyleDraft) ? state.ttStyleDraft : "Normal";
      const draftTackle = tackleOptions.some(([id]) => id === state.ttTackleDraft) ? state.ttTackleDraft : "Normal";
      return `
        <div class="modal-backdrop">
          <div class="tt-tactics-classic">
            <div class="ttt-head">
              <span>${mfont("Style & Tackling", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="ttt-note">${mfont("Team Talk", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="ttt-body">
              <div class="ttt-section">${mfont("Playing Style", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="ttt-options">
                ${styleOptions.map(([id, label, desc]) => `<button type="button" class="ttt-option${id === draftStyle ? " selected" : ""}" data-action="ttTacticsStylePick" data-value="${id}">
                  <span class="ttt-main">${mfont(label, "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.22 })}</span>
                  <span class="ttt-sub">${mfont(desc, "#d7c99b", "newfont8", { scale: 0.92, tracking: 0.14 })}</span>
                </button>`).join("")}
              </div>
              <div class="ttt-section">${mfont("Tackling", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="ttt-options">
                ${tackleOptions.map(([id, label, desc]) => `<button type="button" class="ttt-option${id === draftTackle ? " selected" : ""}" data-action="ttTacticsTacklePick" data-value="${id}">
                  <span class="ttt-main">${mfont(label, "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.22 })}</span>
                  <span class="ttt-sub">${mfont(desc, "#d7c99b", "newfont8", { scale: 0.92, tracking: 0.14 })}</span>
                </button>`).join("")}
              </div>
              <div class="ttt-summary">${mfont(`Style: ${draftStyle} · Tackling: ${draftTackle}`, "#ffd76a", "newfont8", { scale: 1.04, tracking: 0.22 })}</div>
            </div>
            <div class="ttt-footer">
              <button type="button" class="ttt-btn confirm" data-action="ttTacticsApply">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="ttt-btn exit" data-action="ttTacticsCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "classicTeamTalk") {
      const game = state.game;
      const t = currentTeam();
      const formation = game.tactics.formation;
      const positions = Engine.formationPositions(formation);
      const lineup = Engine.getLineup(game, t.id);
      const squad = Engine.getSquad(t.id, 18, state.game);
      const roles = state.ttRoles || { captain: 0, freekick: 0, corner: 0, penalty: 0 };
      const roleIdMap = {
        captain: game.tactics.captainId,
        freekick: game.tactics.fkTakerId,
        corner: game.tactics.cornerTakerId,
        penalty: game.tactics.penaltyTakerId
      };
      const pick = (role) => {
        const storedId = Number(roleIdMap[role] || 0);
        const stored = storedId ? (squad.find((p) => Number(p.id) === storedId) || lineup.find((p) => Number(p.id) === storedId)) : null;
        if (stored) return String(stored.surname || stored.first || "—");
        const count = Math.max(1, squad.length);
        const idx = ((Number(roles[role]) || 0) % count + count) % count;
        const p = squad[idx];
        return p ? String(p.surname || p.first || "—") : "—";
      };
      const offsideOn = !!state.game.tactics.offsideTrap;
      const longBallOn = state.game.tactics.passing === "long";
      const mind = state.game.tactics.mentality || "balanced";
      const styleLabel = mind === "attacking" ? "Attacking" : mind === "defensive" ? "Defensive" : "Normal";
      const tackle = state.game.tactics.tackling || "normal";
      const tackleLabel = tackle === "soft" ? "Soft" : tackle === "hard" ? "Hard" : "Normal";
      const pitchTokens = positions.map((pos, i) => {
        const p = lineup[i] || { first: "?", surname: "", attrs: [] };
        return `<div class="ctt-token role-${pos.role}" style="left:${pos.x}%;top:${pos.y}%">
          <span class="ctt-num">${i + 1}</span><span class="ctt-name">${mfont(String(p.surname || p.first || "?").slice(0, 9), "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.1 })}</span>
        </div>`;
      }).join("");
      const subs = squad.filter((p) => !lineup.some((x) => x.id === p.id)).slice(0, 3).map((p) => `${p.surname || p.first}`).join(", ");
      const miniPitch = (label) => `<div class="ctt-mini"><div class="ctt-mini-pitch">
        ${Array.from({ length: 6 }, (_, i) => `<i style="left:${18 + (i % 3) * 30}%;top:${22 + Math.floor(i / 3) * 46}%"></i>`).join("")}
      </div><div class="ctt-mini-label">${mfont(label, "#fff7e4", "newfont8", { scale: 1.1, tracking: 0.2 })}</div></div>`;
      const moveOptions = ["Pass & Move", "Overlap", "Through Ball", "One-Two", "Run With Ball", "Cross Over"];
      const setPieceDefaults = {
        fkLeft: "Far Post", fkCentre: "Direct Shot", fkRight: "Cross",
        cornerLeft: "Near Post", cornerRight: "Far Post", penalty: "Right", throwIn: "Short"
      };
      const setPieceMap = Object.assign({}, setPieceDefaults, (game.tactics && game.tactics.setPieces) || {});
      const setPieceOptions = [
        `Free Kick — Left (${setPieceMap.fkLeft})`,
        `Free Kick — Centre (${setPieceMap.fkCentre})`,
        `Free Kick — Right (${setPieceMap.fkRight})`,
        `Corner — Left (${setPieceMap.cornerLeft})`,
        `Corner — Right (${setPieceMap.cornerRight})`,
        `Penalty (${setPieceMap.penalty})`,
        `Throw-In (${setPieceMap.throwIn})`
      ];
      const pickedMoves = Array.isArray(game.tactics.selectedMoves) ? game.tactics.selectedMoves : (Array.isArray(state.ttMoves) ? state.ttMoves : []);
      const pickedSetPieces = Array.isArray(game.tactics.selectedSetPieces) ? game.tactics.selectedSetPieces : (Array.isArray(state.ttSetPieces) ? state.ttSetPieces : []);
      const pickMode = state.ttPickMode || null;
      const pickOptions = pickMode === "move" ? moveOptions : (pickMode === "setPiece" ? setPieceOptions : []);
      const pickIndex = Math.max(0, Math.min(Math.max(0, pickOptions.length - 1), Number(state.ttPickIndex) || 0));
      const instrOpen = !!state.ttInstrOpen;
      const instrPlayers = (lineup.length ? lineup : squad).slice(0, 11);
      const instrIndex = Math.max(0, Math.min(Math.max(0, instrPlayers.length - 1), Number(state.ttInstrPlayer) || 0));
      const instrPlayer = instrPlayers[instrIndex] || null;
      const instrMap = (game.tactics && game.tactics.individualInstructions && typeof game.tactics.individualInstructions === "object")
        ? game.tactics.individualInstructions : {};
      const instrValue = instrOpen ? (state.ttInstr || "Normal") : "Normal";
      const instructionOptions = matchOrders;
      const rolePick = ["captain", "freekick", "corner", "penalty"].includes(state.ttRolePick) ? state.ttRolePick : null;
      const roleTitles = {
        captain: "Select Captain",
        freekick: "Select Free Kick Taker",
        corner: "Select Corner Taker",
        penalty: "Select Penalty Taker"
      };
      const rolePlayers = (lineup.length ? lineup : squad).slice(0, 18);
      const roleIdx = Math.max(0, Math.min(Math.max(0, rolePlayers.length - 1), Number(state.ttRolePlayer) || 0));
      const roleCurrentId = rolePick ? Number(roleIdMap[rolePick] || 0) : 0;
      return `
        <div class="modal-backdrop team-talk-backdrop">
          <div class="team-talk-classic">
            <div class="team-talk-title">${mfont("Team Talk", "#ffd76a", "titlefnt", { scale: 2.0, tracking: 2.4, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="team-talk-main">
              <div class="ctt-left">
                <div class="ctt-pitch">
                  <i class="ctt-half"></i><i class="ctt-circle"></i><i class="ctt-box left"></i><i class="ctt-box right"></i>
                  ${pitchTokens}
                </div>
                <div class="ctt-subs">${mfont("Subs " + (subs || "—"), "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.35 })}</div>
              </div>
              <div class="ctt-middle">
                ${[["captain", "Select Captain..."], ["freekick", "Free Kick Taker..."], ["corner", "Corner Taker..."], ["penalty", "Penalty Taker..."]].map(([role, label]) =>
                  `<button type="button" class="ctt-row-btn" data-action="ttCycleRole" data-role="${role}">${mfont(label, "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.3 })}<span>${mfont(pick(role), "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</span></button>`
                ).join("")}
                <div class="ctt-bonus">
                  <span>${mfont("Win Bonus", "#ffd76a", "newfont8", { scale: 1.2, tracking: 0.3 })}</span>
                  ${[10, 30, 50].map((v) => `<button type="button" class="ctt-small-btn${Number(state.game.tactics.winBonus || 0) === v ? " selected" : ""}" data-action="ttBonus" data-value="${v}">${mfont(v + "%", "#fff7e4", "newfont8", { scale: 1.15, tracking: 0.25 })}</button>`).join("")}
                </div>
                <button type="button" class="ctt-row-btn" data-action="ttIndividualTactics">${mfont("Individual Tactics...", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.3 })}</button>
                <button type="button" class="ctt-toggle${offsideOn ? " on" : ""}" data-action="ttToggle" data-key="ttOffside">${mfont("Offside Trap", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</button>
                <button type="button" class="ctt-toggle" data-action="ttCycleStyle">${mfont("Style: " + styleLabel, "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</button>
                <button type="button" class="ctt-toggle${longBallOn ? " on" : ""}" data-action="ttToggle" data-key="ttLongBall">${mfont("Long Ball", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</button>
                <button type="button" class="ctt-toggle" data-action="ttCycleTackling">${mfont(tackleLabel + " Tackling", "#fff7e4", "newfont8", { scale: 1.2, tracking: 0.3 })}</button>
              </div>
              <div class="ctt-right">
                <div class="ctt-current-formation">
                  <span>${mfont("Current Formation", "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.3 })}</span>
                  <strong>${mfont(formation, "#fff7e4", "titlefnt", { scale: 1.35, tracking: 1.2 })}</strong>
                </div>
                <button type="button" class="ctt-row-btn" data-action="ttCycleFormation">${mfont("Select Formation...", "#fff7e4", "newfont8", { scale: 1.25, tracking: 0.3 })}</button>
                ${miniPitch("Moves Selected")}
                <div class="ctt-selected-line">${mfont(pickedMoves.length ? pickedMoves.join(", ") : "None", "#d7c99b", "newfont8", { scale: 0.95, tracking: 0.16 })}</div>
                <button type="button" class="ctt-row-btn" data-action="ttSelectMove">${mfont("Select Move...", "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.3 })}</button>
                ${miniPitch("Set Pieces Selected")}
                <div class="ctt-selected-line">${mfont(pickedSetPieces.length ? pickedSetPieces.join(", ") : "None", "#d7c99b", "newfont8", { scale: 0.95, tracking: 0.16 })}</div>
                <button type="button" class="ctt-row-btn" data-action="ttSelectSetPiece">${mfont("Select Set Piece...", "#ffd76a", "newfont8", { scale: 1.25, tracking: 0.3 })}</button>
              </div>
            </div>
            <div class="team-talk-footer">
              <button type="button" class="ctt-footer-btn" data-action="ttSelectTeam">${mfont("Select Team", "#fff7e4", "newfont8", { scale: 1.45, tracking: 0.5 })}</button>
              <button type="button" class="ctt-footer-btn" data-action="ttStartMatch">${mfont("Start Match", "#fff7e4", "newfont8", { scale: 1.45, tracking: 0.5 })}</button>
              <button type="button" class="ctt-footer-btn" data-action="closeModal">${mfont("Exit", "#fff7e4", "newfont8", { scale: 1.45, tracking: 0.5 })}</button>
            </div>
            ${pickMode ? `<div class="tt-pick-classic">
              <div class="tt-pick-head">${mfont(pickMode === "move" ? "Select Move" : "Select Set Piece", "#ffd76a", "titlefnt", { scale: 1.25, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
              <div class="tt-pick-list">
                ${pickOptions.map((opt, i) => `<button type="button" class="tt-pick-option${i === pickIndex ? " selected" : ""}" data-action="ttPickRow" data-index="${i}">${mfont(opt, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</button>`).join("")}
              </div>
              <div class="tt-pick-footer">
                <button type="button" class="tt-pick-btn confirm" data-action="ttPickConfirm">${mfont("Select", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.26 })}</button>
                <button type="button" class="tt-pick-btn exit" data-action="ttPickCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.26 })}</button>
              </div>
            </div>` : ""}
            ${instrOpen ? `<div class="ctt-instr-classic">
              <div class="ctt-instr-head">${mfont("Individual Tactics", "#ffd76a", "titlefnt", { scale: 1.25, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
              <div class="ctt-instr-body">
                <div class="ctt-instr-left">
                  <div class="ctt-instr-section">${mfont("Starting XI", "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.24 })}</div>
                  <div class="ctt-instr-list">
                    ${instrPlayers.map((p, i) => `<button type="button" class="ctt-instr-player${i === instrIndex ? " selected" : ""}" data-action="ttInstrPlayer" data-index="${i}">
                      <span class="ip-num">${i + 1}</span>
                      <span class="ip-name">${esc(p.first || "")} ${esc(p.surname || "")}</span>
                      <span class="ip-instr">${esc(i===instrIndex ? instrValue : instrMap[p.id] || "Normal")}</span>
                    </button>`).join("")}
                  </div>
                </div>
                <div class="ctt-instr-right">
                  <div class="ctt-instr-section">${mfont(instrPlayer ? `Instruction — ${instrPlayer.surname || instrPlayer.first}` : "Instruction", "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.24 })}</div>
                  <div class="ctt-instr-options">
                    ${instructionOptions.map((opt) => `<button type="button" class="ctt-instr-option${opt === instrValue ? " active" : ""}" data-action="ttInstrSet" data-instruction="${esc(opt)}">${mfont(opt, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.22 })}</button>`).join("")}
                  </div>
                  <div class="ctt-instr-summary">${mfont(`${instrPlayer ? `${instrPlayer.first || ""} ${instrPlayer.surname || ""}`.trim() : "No player"}: ${instrValue}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</div>
                </div>
              </div>
              <div class="ctt-instr-footer">
                <button type="button" class="tt-pick-btn confirm" data-action="ttInstrApply">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.26 })}</button>
                <button type="button" class="tt-pick-btn exit" data-action="ttInstrCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.26 })}</button>
              </div>
            </div>` : ""}
            ${rolePick ? `<div class="ctt-role-classic">
              <div class="ctt-role-head">${mfont(roleTitles[rolePick], "#ffd76a", "titlefnt", { scale: 1.25, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
              <div class="ctt-role-list">
                ${rolePlayers.map((p, i) => `<button type="button" class="ctt-role-row${i === roleIdx ? " selected" : ""}${Number(p.id) === roleCurrentId ? " current" : ""}" data-action="ttRolePickRow" data-index="${i}">
                  <span class="rp-num">${i + 1}</span>
                  <span class="rp-name">${esc(p.first || "")} ${esc(p.surname || "")}</span>
                  <span class="rp-tag">${Number(p.id) === roleCurrentId ? "Current" : esc(playerFilterPos(p))}</span>
                </button>`).join("")}
              </div>
              <div class="ctt-role-footer">
                <button type="button" class="tt-pick-btn confirm" data-action="ttRolePickConfirm">${mfont("Select", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.26 })}</button>
                <button type="button" class="tt-pick-btn exit" data-action="ttRolePickCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.26 })}</button>
              </div>
            </div>` : ""}
          </div>
        </div>`;
    }
    if (state.modal === "assistantTraining") {
      const t = currentTeam();
      const squad = Engine.getSquad(t.id, 30, state.game);
      const staff = Engine.getStaff(state.game);
      const assistant = (staff.coaches || []).map((id) => Engine.staffById(id)).find(Boolean)
        || (staff.physios || []).map((id) => Engine.staffById(id)).find(Boolean)
        || { name: "Assistant Manager", ability: 60 };
      const attrLabels = ["Keeping", "Tackling", "Passing", "Shooting", "Pace", "Throwing", "Stamina", "Inspiration", "Ball Control", "Fitness"];
      const attrAverages = attrLabels.map((label, idx) => {
        const total = squad.reduce((sum, p) => sum + (Number((p.attrs || [])[idx]) || 0), 0);
        return { label, idx, avg: squad.length ? Math.round(total / squad.length) : 0 };
      });
      const sorted = attrAverages.slice().sort((a, b) => a.avg - b.avg || a.idx - b.idx);
      const weakest = sorted.slice(0, 3);
      const strongest = sorted.slice(-3).reverse();
      const focusFor = (idx) => {
        if ([1, 6, 9].includes(idx)) return "Fitness";
        if ([2, 8].includes(idx)) return "Tactics";
        if (idx === 3) return "Attack";
        if (idx === 1) return "Defence";
        return "General";
      };
      const recommendedFocus = focusFor(weakest[0] ? weakest[0].idx : 9);
      const programme = [
        ["Fitness / Physical", 59], ["Passing", 58], ["Ball Skills", 54],
        ["Defending", 52], ["Attacking", 53], ["Set Pieces", 54]
      ];
      const summaryRows = [
        ["Assistant", assistant.name],
        ["Ability", assistant.ability],
        ["Squad Size", squad.length],
        ["Weakest Area", weakest[0] ? `${weakest[0].label} (${weakest[0].avg})` : "—"],
        ["Strongest Area", strongest[0] ? `${strongest[0].label} (${strongest[0].avg})` : "—"],
        ["Recommended Focus", recommendedFocus]
      ];
      const clips = (SPEECH_DATA.groups && SPEECH_DATA.groups.E) || [];
      return `
        <div class="modal-backdrop">
          <div class="asst-classic">
            <div class="asst-classic-head">
              <span>${mfont(`Assistant's Training Programme — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="asst-classic-note">${mfont(`${clips.length} speech clips`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="asst-classic-body">
              <div class="asst-left">
                <div class="asst-section">${mfont("Weekly Programme", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                <div class="asst-programme">
                  ${programme.map(([name, pct], i) => `<div class="asst-programme-row">
                    <span class="asst-programme-index">${i + 1}</span>
                    <span class="asst-programme-name">${mfont(name, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</span>
                    <span class="asst-programme-pct">${mfont(`${pct}%`, "#ffd76a", "newfont8", { scale: 1.05, tracking: 0.22 })}</span>
                  </div>`).join("")}
                </div>
                <div class="asst-focus">
                  <div class="asst-section">${mfont("Squad Focus Areas", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                  ${weakest.map((a) => `<div class="asst-focus-row">
                    <span>${mfont(`Weakest: ${a.label}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</span>
                    <strong>${mfont(`${a.avg}`, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.2 })}</strong>
                  </div>`).join("")}
                </div>
              </div>
              <div class="asst-right">
                <div class="asst-section">${mfont("Programme Summary", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                <div class="asst-stats">
                  ${summaryRows.map(([k, v]) => `<div class="asst-stat-row">
                    <span>${mfont(k, "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</span>
                    <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</strong>
                  </div>`).join("")}
                </div>
                <div class="asst-summary">
                  ${mfont(`The assistant recommends focusing this week on ${weakest[0] ? weakest[0].label : "Fitness"} (${recommendedFocus}).`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}
                </div>
              </div>
            </div>
            <div class="asst-classic-footer">
              <button type="button" class="asst-btn confirm" data-action="assistantApply">${mfont("Implement Programme", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.25 })}</button>
              <button type="button" class="asst-btn" data-action="assistantSpeech">${mfont("Play Speech", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.25 })}</button>
              <button type="button" class="asst-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.25 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "trainingCamp") {
      const t = currentTeam();
      const venues=Engine.CAMP_VENUES;
      const intensities = [
        { name: "Light", focus: "General", note: "Recovery" },
        { name: "Medium", focus: "Tactics", note: "Teamwork" },
        { name: "Intense", focus: "Fitness", note: "Endurance" }
      ];
      const sel = Math.max(0, Math.min(venues.length - 1, Number(state.campVenue) || 0));
      const intensityKey = intensities.some((i) => i.name === state.campIntensity) ? state.campIntensity : "Medium";
      const intIdx = Math.max(0, intensities.findIndex((i) => i.name === intensityKey));
      const intensity = intensities[intIdx];
      const venue = venues[sel];
      const cost = Math.round(venue.cost * [1, 1.5, 2][intIdx]);
      const booked=state.game.trainingCamp ? 1 : 0;
      return `
        <div class="modal-backdrop">
          <div class="camp-classic">
            <div class="camp-classic-head">
              <span>${mfont(`Training Camp — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.4, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="camp-classic-note">${mfont(`${venues.length} venues · 7 days${booked ? ` · ${booked} booked` : ""}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="camp-classic-body">
              <div class="camp-left">
                <div class="camp-section">${mfont("Camp Venues", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                <div class="camp-list">
                  ${venues.map((v, i) => `<button type="button" class="camp-venue-row${i === sel ? " selected" : ""}" data-action="campSelectVenue" data-index="${i}">
                    <span class="camp-venue-name">${mfont(v.name, "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.22 })}</span>
                    <span class="camp-venue-meta">${mfont(`${v.country} · ${v.climate}`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.18 })}</span>
                  </button>`).join("")}
                </div>
              </div>
              <div class="camp-right">
                <div class="camp-section">${mfont("Camp Intensity", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                <div class="camp-intensities">
                  ${intensities.map((i) => `<button type="button" class="camp-intensity-btn${i.name === intensityKey ? " active" : ""}" data-action="campIntensity" data-intensity="${i.name}">
                    <span>${mfont(i.name, "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.22 })}</span>
                    <small>${mfont(`${i.note} · ${i.focus}`, "#d7c99b", "newfont8", { scale: 0.9, tracking: 0.15 })}</small>
                  </button>`).join("")}
                </div>
                <div class="camp-section">${mfont("Camp Summary", "#ffd76a", "newfont8", { scale: 1.15, tracking: 0.28 })}</div>
                <div class="camp-stats">
                  <div class="camp-stat-row"><span>${mfont("Venue", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</span><strong>${mfont(`${venue.name} (${venue.country})`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</strong></div>
                  <div class="camp-stat-row"><span>${mfont("Climate", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</span><strong>${mfont(venue.climate, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</strong></div>
                  <div class="camp-stat-row"><span>${mfont("Duration", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</span><strong>${mfont("7 Days", "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</strong></div>
                  <div class="camp-stat-row"><span>${mfont("Intensity", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</span><strong>${mfont(`${intensity.name} — ${intensity.note}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</strong></div>
                  <div class="camp-stat-row"><span>${mfont("Training Focus", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</span><strong>${mfont(intensity.focus, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</strong></div>
                  <div class="camp-stat-row"><span>${mfont("Estimated Cost", "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.2 })}</span><strong>${mfont(money(cost), "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</strong></div>
                </div>
                <div class="camp-summary">${mfont(`${venue.name} (${venue.country}) · ${intensity.name} · 7 days · ${money(cost)}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</div>
              </div>
            </div>
            <div class="camp-classic-footer">
              <button type="button" class="camp-btn confirm" data-action="campBook">${mfont("Book Camp", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
              <button type="button" class="camp-btn" data-action="campReset">${mfont("Reset", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
              <button type="button" class="camp-btn exit" data-action="closeModal">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.06, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "tacticsSetupClassic") {
      const formationList = Engine.FORMATIONS.map((f) => f.label);
      const mentalityList = Engine.MENTALITIES.slice();
      const chosenFormation = formationList.includes(state.tacticsSetupFormation) ? state.tacticsSetupFormation : state.game.tactics.formation;
      const chosenMentality = mentalityList.includes(state.tacticsSetupMentality) ? state.tacticsSetupMentality : state.game.tactics.mentality;
      return `
        <div class="modal-backdrop">
          <div class="tactics-setup-classic">
            <div class="tsc-head">
              <span>${mfont("Formation & Mentality", "#ffd76a", "titlefnt", { scale: 1.35, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="tsc-note">${mfont("Tactics Editor", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="tsc-body">
              <div class="tsc-section">${mfont("Formation", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="tsc-formations">
                ${formationList.map((f) => `<button type="button" class="tsc-formation${f === chosenFormation ? " selected" : ""}" data-action="tacticsSetupFormationPick" data-value="${esc(f)}">${mfont(f, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.22 })}</button>`).join("")}
              </div>
              <div class="tsc-section">${mfont("Mentality", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="tsc-mentalities">
                ${mentalityList.map((m) => `<button type="button" class="tsc-mentality${m === chosenMentality ? " selected" : ""}" data-action="tacticsSetupMentalityPick" data-value="${esc(m)}">${mfont(m, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.22 })}</button>`).join("")}
              </div>
              <div class="tsc-summary">${mfont(`Selected tactics: ${chosenFormation} · ${chosenMentality}`, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.2 })}</div>
            </div>
            <div class="tsc-footer">
              <button type="button" class="tsc-btn confirm" data-action="tacticsSetupApply">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="tsc-btn exit" data-action="tacticsSetupCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "trainingFocusClassic") {
      const t = currentTeam();
      const squad = Engine.getSquad(t.id, 30, state.game);
      const p = squad.find((x) => Number(x.id) === Number(state.trainingFocusPlayer)) || squad[0];
      const focuses = [
        ["General", "Balanced squad work"],
        ["Fitness", "Condition and stamina"],
        ["Tactics", "Shape and decision making"],
        ["Attack", "Shooting and movement"],
        ["Defence", "Tackling and positioning"]
      ];
      if (!p) {
        return `<div class="modal-backdrop"><div class="training-focus-classic"><div class="tfc-head">${mfont("Training Focus", "#ffd76a", "titlefnt", { scale: 1.25, tracking: 1.2, highlight: "#fff7e4", shadow: "#4a1200" })}</div><div class="tfc-body"><div class="tfc-summary">No players in the squad.</div></div><div class="tfc-footer"><button type="button" class="tfc-btn exit" data-action="trainingFocusCancel">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button></div></div></div>`;
      }
      const current = (state.game.training && state.game.training[p.id]) || (state.training && state.training[p.id]) || "General";
      const draft = focuses.some(([id]) => id === state.trainingFocusDraft) ? state.trainingFocusDraft : current;
      const name = `${p.first || ""} ${p.surname || ""}`.trim();
      return `
        <div class="modal-backdrop">
          <div class="training-focus-classic">
            <div class="tfc-head">
              <span>${mfont(`Training Focus — ${name}`, "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="tfc-note">${mfont(`${playerFilterPos(p)} · Rating ${avg(p.attrs)}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="tfc-body">
              <div class="tfc-section">${mfont("Choose Individual Programme", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="tfc-options">
                ${focuses.map(([id, desc]) => `<button type="button" class="tfc-option${id === draft ? " selected" : ""}" data-action="trainingFocusPick" data-value="${id}">
                  <span class="tfc-opt-main">${mfont(id, "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.24 })}</span>
                  <span class="tfc-opt-sub">${mfont(desc, "#d7c99b", "newfont8", { scale: 0.92, tracking: 0.14 })}</span>
                </button>`).join("")}
              </div>
              <div class="tfc-summary">${mfont(`Selected focus: ${draft}`, "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.2 })}</div>
            </div>
            <div class="tfc-footer">
              <button type="button" class="tfc-btn confirm" data-action="trainingFocusConfirm">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="tfc-btn exit" data-action="trainingFocusCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal==="noCoach") return officeMessage("You can't do any training if you don't have a coach!");
    if (state.modal==="teamTraining") {
      const proposed=state.teamTrainingPrompt, plan=proposed ? state.teamSuggestion : state.game.teamTrainingPlan || defaultWeek();
      const names=trainingDrills;
      const icon=name=>{
        const i=names.indexOf(name);
        return i<0?"":`<i style="background-position:-${370+i%2*120}px -${100+40*Math.floor(i/2)}px"></i>`;
      };
      return `<div class="modal-backdrop office-popup"><div class="team-training-classic week-plan">
        <header class="dos-heading">${proposed?"Assistant Manager Team Training":"Team Training"}</header>
        <section><div class="slots"><span></span>${["9-10","10-11","11-12","1-2","2-3","3-4"].map(t=>`<span>${t}</span>`).join("")}</div>
        ${["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map((day,d)=>`<div class="slots"><span>${day}</span>
          ${Array.from({length:d===6?3:6},(_,j)=>{
            const drill=plan[d+"-"+j];
            return `<button data-action="scheduleDrill" data-key="${d}-${j}" title="${esc(drill)}" ${proposed?"disabled":""}>${icon(drill)}</button>`;
          }).join("")}</div>`).join("")}
          ${proposed?`<div class="plan-question">Implement This Training Plan?<br><button data-action="teamTrainingPromptYes">Yes</button><button data-action="teamTrainingPromptNo">No</button></div>`:""}
        </section><aside>${names.map((name,i)=>`<button data-action="teamTrainingSelectDrill" data-drill="${name}" aria-pressed="${state.teamTrainingSelectedDrill===name}" ${proposed?"disabled":""}>${icon(name)}<span>${name}<br>${i<14?Engine.drillRating(state.game,name)+"%":""}</span></button>`).join("")}</aside>
        <footer><button data-action="teamTrainingIndividuals">Individuals</button>
        ${proposed?"":'<button data-action="teamTrainingCamp">Training Camp</button><button data-action="teamTrainingAssistant">Assistant Manager</button>'}
        <button data-action="benchscr">Exit</button></footer></div></div>`;
    }
    if (state.modal === "fixtureClub") {
      const div = Math.max(0, Math.min(4, Number(state.fixtureClubDiv) || 0));
      const divNames = ["Premiership", "Division 1", "Division 2", "Division 3", "Conference"];
      const teams = (DATA.teams || []).filter((team) => careerDivision(team.id) === div);
      const list = teams.length ? teams : (DATA.teams || []).slice(0, 20);
      const own = currentTeam();
      const activeId = Number(state.fixtureClubId != null ? state.fixtureClubId : (own && own.id));
      return `
        <div class="modal-backdrop fixture-club-backdrop">
          <div class="fixture-club-dialog" role="dialog" aria-label="Select Club">
            <div class="fixture-club-title">${mfont("Select Club", "#ffd76a", "newfont8", { scale: 1.7, tracking: 0.8 })}</div>
            <div class="fixture-club-division">${mfont(divNames[div], "#fff7e4", "newfont8", { scale: 1.45, tracking: 0.6 })}</div>
            <div class="fixture-club-list">
              ${list.map((team) => `<button type="button" class="fixture-club-item${Number(team.id) === activeId ? " selected" : ""}" data-action="fixtureSelectClub" data-team="${team.id}">${mfont(team.name, "#fff7e4", "newfont8", { scale: 1.35, tracking: 0.45 })}</button>`).join("")}
            </div>
            <div class="fixture-club-footer">
              <button type="button" class="fixture-club-arrow" data-action="fixtureClubDiv" data-dir="-1" aria-label="Previous division">◀</button>
              <button type="button" class="fixture-club-exit" data-action="closeModal">${mfont("Exit", "#c9c9c9", "newfont8", { scale: 1.45, tracking: 0.6 })}</button>
              <button type="button" class="fixture-club-arrow" data-action="fixtureClubDiv" data-dir="1" aria-label="Next division">▶</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "contractOfferClassic") {
      const offer = state.contractOffer || {};
      const allPlayers = (DATA.players || []).concat((state.game && state.game.newPlayers) || []);
      const p = allPlayers.find((x) => Number(x.id) === Number(offer.playerId));
      if (!p) return "";
      const t = currentTeam();
      const baseWage = Number(offer.baseWage) || playerWage(p);
      const wage = Number(offer.wage) || baseWage;
      const years = Math.max(1, Math.min(5, Number(offer.years) || 3));
      const st = state.game.playerState ? (state.game.playerState[p.id] || {}) : {};
      const posLabel = playerPositionLabel(p);
      const rows = [
        ["Player", `${p.first || ""} ${p.surname || ""}`.trim()],
        ["Club", t.name],
        ["Position", posLabel],
        ["Age", String(ageOf(p))],
        ["Ability", String(avg(p.attrs))],
        ["Current Wage", `${money(baseWage)}/wk`],
        ["Valuation", money(playerValue(p))],
        ["Current Contract", st.contract || "Standard terms"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="contract-offer-classic">
            <div class="coc-head">
              <span>${mfont(`Contract Negotiation — ${p.first || ""} ${p.surname || ""}`.trim(), "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="coc-note">${mfont("Player Details", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="coc-body">
              <div class="coc-left">
                <div class="coc-section">${mfont("Player Summary", "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.24 })}</div>
                <div class="coc-grid">
                  ${rows.map(([k, v]) => `<div class="coc-cell">
                    <span class="coc-label">${mfont(k, "#d7c99b", "newfont8", { scale: 0.94, tracking: 0.16 })}</span>
                    <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.18 })}</strong>
                  </div>`).join("")}
                </div>
              </div>
              <div class="coc-right">
                <div class="coc-section">${mfont("Offer Terms", "#ffd76a", "newfont8", { scale: 1.1, tracking: 0.24 })}</div>
                <div class="coc-wage-row">
                  <button type="button" class="coc-step" data-action="contractOfferWage" data-dir="-1" aria-label="Lower wage">◀</button>
                  <div class="coc-wage-box">
                    <span>${mfont("Weekly Wage", "#d7c99b", "newfont8", { scale: 0.92, tracking: 0.16 })}</span>
                    <strong>${mfont(`${money(wage)}/wk`, "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.22 })}</strong>
                  </div>
                  <button type="button" class="coc-step" data-action="contractOfferWage" data-dir="1" aria-label="Raise wage">▶</button>
                </div>
                <div class="coc-label-line">${mfont("Contract Length", "#ffd76a", "newfont8", { scale: 0.98, tracking: 0.2 })}</div>
                <div class="coc-years">
                  ${[1, 2, 3, 4, 5].map((y) => `<button type="button" class="coc-year${y === years ? " selected" : ""}" data-action="contractOfferYears" data-years="${y}">${mfont(`${y} yr${y > 1 ? "s" : ""}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.2 })}</button>`).join("")}
                </div>
                <div class="coc-terms">
                  <div class="coc-term-row"><span>${mfont("Offered Wage", "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</span><strong>${mfont(`${money(wage)} per week`, "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.18 })}</strong></div>
                  <div class="coc-term-row"><span>${mfont("Contract Length", "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</span><strong>${mfont(`${years} year${years > 1 ? "s" : ""}`, "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.18 })}</strong></div>
                  <div class="coc-term-row"><span>${mfont("Total Commitment", "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</span><strong>${mfont(money(wage * 52 * years), "#ffd76a", "newfont8", { scale: 1.02, tracking: 0.18 })}</strong></div>
                </div>
                <div class="coc-summary">${mfont(`Offer: ${money(wage)}/wk · ${years} year${years > 1 ? "s" : ""}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</div>
              </div>
            </div>
            <div class="coc-footer">
              <button type="button" class="coc-btn confirm" data-action="contractOfferConfirm">${mfont("Offer Contract", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="coc-btn exit" data-action="contractOfferCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "autoLineupClassic") {
      const t = currentTeam();
      const backup = Array.isArray(state.game.tactics.lineup) ? state.game.tactics.lineup.slice() : null;
      Engine.autoLineup(state.game);
      const suggested = Engine.getLineup(state.game, t.id).slice();
      if (backup) state.game.tactics.lineup = backup;
      else delete state.game.tactics.lineup;
      const positions = Engine.formationPositions(state.game.tactics.formation);
      const avgSuggested = suggested.length ? Math.round(suggested.reduce((sum, p) => sum + avg(p.attrs), 0) / suggested.length) : 0;
      return `
        <div class="modal-backdrop">
          <div class="auto-lineup-classic">
            <div class="alc-head">
              <span>${mfont("Auto Pick Best XI", "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="alc-note">${mfont(`Formation ${state.game.tactics.formation}`, "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="alc-body">
              <div class="alc-section">${mfont("Suggested Starting XI", "#ffd76a", "newfont8", { scale: 1.12, tracking: 0.26 })}</div>
              <div class="alc-list">
                ${suggested.map((p, i) => {
                  const role = positions[i] && positions[i].role ? positions[i].role : playerFilterPos(p);
                  return `<div class="alc-row">
                    <span class="alc-num">${i + 1}</span>
                    <span class="alc-role">${mfont(role, "#ffd76a", "newfont8", { scale: 0.98, tracking: 0.18 })}</span>
                    <span class="alc-name">${mfont(`${p.first || ""} ${p.surname || ""}`.trim(), "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.2 })}</span>
                    <span class="alc-rating">${mfont(String(avg(p.attrs)), "#d7c99b", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                  </div>`;
                }).join("")}
              </div>
              <div class="alc-summary">${mfont(`Suggested XI: ${suggested.length} players · Average rating ${avgSuggested}`, "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.2 })}</div>
            </div>
            <div class="alc-footer">
              <button type="button" class="alc-btn confirm" data-action="autoLineupApply">${mfont("Apply", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
              <button type="button" class="alc-btn exit" data-action="autoLineupCancel">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.26 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal==="staffTerms") {
      const c=Engine.staffById(state.staffChoice);
      const wage=staffPay(c);
      const renew=state.staffField==="contract";
      const expiry=state.game.staffTerms?.[c.id]?.until||"----";
      return `<div class="modal-backdrop office-popup"><div class="staff-terms">
        <div>${renew?"New Contract":"Input New Wages"}</div><div>${({physio:"Physio",coach:"Coach",scout:"Scout"})[c.role]} - ${esc(c.name)}</div>
        <div>${renew?"Current contract expires - "+expiry+"    Wages "+money(wage):"Current Wages - "+money(wage)+"    Wages Wanted - "+money(state.staffWanted)}</div>
        ${renew?`<div>He wants a 3 year contract with wages of ${money(state.staffWanted)}</div>`:
          `<div>Wages Offered</div><div><button data-action="staffAdjust" data-delta="-10">&lt;</button>
          <input aria-label="Wages Offered" value="${state.staffOffer}" maxlength="6" inputmode="numeric">
          <button data-action="staffAdjust" data-delta="10">&gt;</button></div>`}
        <footer><button data-action="staffAgree">${renew?"Accept":"OK"}</button><button data-action="closeModal">${renew?"Reject":"Cancel"}</button></footer>
      </div></div>`;
    }
    if (state.modal === "staffConfirmClassic") {
      const info = state.staffConfirm || {};
      const coach = Engine.staffById(info.id);
      if (!coach) return "";
      const hiring = info.mode === "hire";
      if (state.screen==="staff" && state.staffFromBench) return `<div class="modal-backdrop office-popup">
        <div class="staff-terms confirm-staff"><div>${hiring?"Hire":"Fire"} ${esc(coach.name)}?</div>
          <footer><button data-action="confirmStaffAction">Yes</button><button data-action="cancelStaffAction">No</button></footer>
        </div></div>`;
      const rows = [
        ["Name", coach.name || "—"],
        ["Role", coach.role || "—"],
        ["Age", String(coach.age || "—")],
        ["Ability", String(coach.ability || "—")],
        ["Grade", "G" + String(coach.grade || "—")],
        ["Weekly Wage", money(staffPay(coach))],
        ["Speciality", coach.speciality || (coach.role === "coach" ? "Coaching" : coach.role === "scout" ? "Scouting" : "Physiotherapy")],
        ["Employment", hiring ? "Available for hire" : "Currently employed"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="staff-confirm-classic">
            <div class="scc-head">
              <span>${mfont(`${hiring ? "Hire Staff" : "Release Staff"} — ${coach.name || "Staff"}`, "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="scc-note">${mfont("Club Staff", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="scc-body">
              <div class="scc-grid">
                ${rows.map(([k, v]) => `<div class="scc-cell">
                  <span class="scc-label">${mfont(k, "#d7c99b", "newfont8", { scale: 0.95, tracking: 0.18 })}</span>
                  <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.2 })}</strong>
                </div>`).join("")}
              </div>
              <div class="scc-summary">${mfont(hiring ? `Add ${coach.name} to the club staff?` : `Release ${coach.name} from the club staff?`, "#fff7e4", "newfont8", { scale: 1.02, tracking: 0.2 })}</div>
            </div>
            <div class="scc-footer">
              <button type="button" class="scc-btn confirm" data-action="confirmStaffAction">${mfont("Confirm", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.28 })}</button>
              <button type="button" class="scc-btn exit" data-action="cancelStaffAction">${mfont("Cancel", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "loadGameClassic") return careerList();
    if (state.modal === "stadiumInfo") {
      const fromFriendly = !!state.stadiumFromFriendly;
      const fromRecord = !!state.stadiumFromClubRecord;
      const fromManagerProfile = !!state.stadiumReturnManagerProfile;
      const opponentMode = fromFriendly || fromRecord;
      const oppTeam = opponentMode ? Engine.teamById(Number(state.stadiumTeamId) || 0) : null;
      const t = oppTeam || currentTeam();
      const ground = Engine.ensureGround(state.game);
      const capacity = Engine.groundCapacity(ground);
      const fin = Engine.normalizeFinance(state.game);
      const last = state.game.lastMatch || {};
      const attendance = fin.gates?.at(-1)?.attendance ?? fin.lastAttendance ?? 0;
      const divisionName = DIVISION_NAMES[Number(t.division) || 0] || "League";
      const stadiumRows = opponentMode ? [
        ["Stadium", t.stadium || "—"],
        ["Club", t.name],
        ["Nickname", t.nickname || "—"],
        ["Division", divisionName],
        ["Manager", t.manager || "—"],
        ["Rating A", String(Number(t.ratingA) || 0)],
        ["Rating B", String(Number(t.ratingB) || 0)],
        ["Visit", fromRecord ? "Club Record" : "Friendly Opponent"]
      ] : [
        ["Stadium", t.stadium || "—"],
        ["Club", t.name],
        ["Division", divisionName],
        ["Capacity", capacity.toLocaleString("en-GB")],
        ["Last Attendance", attendance.toLocaleString("en-GB")],
        ["Ticket Price", `£${Number(fin.ticketPrice) || 18}`],
        ["Bank Balance", money(fin.balance)],
        ["Ground Map", `${Engine.GROUND_MAP_COLS} × ${Engine.GROUND_MAP_ROWS}`]
      ];
      return `
        <div class="modal-backdrop">
          <div class="stadium-info-classic">
            <div class="sic-head">
              <span>${mfont(`Club Grounds & Stadium — ${t.name}`, "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="sic-note">${mfont(fromRecord ? "Club Stadium" : fromFriendly ? "Opponent Ground" : "Club Facilities", "#fff7e4", "newfont8", { scale: 0.98, tracking: 0.2 })}</span>
            </div>
            <div class="sic-body">
              <div class="sic-grid">
                ${stadiumRows.map(([k, v]) => `<div class="sic-cell">
                  <span class="sic-label">${mfont(k, "#d7c99b", "newfont8", { scale: 0.95, tracking: 0.18 })}</span>
                  <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.2 })}</strong>
                </div>`).join("")}
              </div>
              <div class="sic-summary">${mfont(opponentMode
                ? `${t.stadium || "Away Ground"} · ${divisionName} · Rating ${Number(t.ratingA) || 0}`
                : `${t.stadium || "Home Ground"} · Capacity ${capacity.toLocaleString("en-GB")} · Ticket Price £${Number(fin.ticketPrice) || 18}`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</div>
            </div>
            <div class="sic-footer">
              <button type="button" class="sic-btn exit" data-action="${state.stadiumReturnResultDetail ? "resultDetailStadiumClose" : state.stadiumReturnFixtureDetail ? "fixtureDetailStadiumClose" : state.stadiumReturnClubFile ? "clubFileStadiumClose" : fromManagerProfile ? "closeModal" : fromRecord ? "clubRecordStadiumClose" : fromFriendly ? "friendlyStadiumClose" : "closeModal"}">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "physioSquadClassic") {
      const t = currentTeam();
      const squad = Engine.getSquad(t.id, 30, state.game);
      const states = state.game.playerState || {};
      const rows = squad.map((p) => {
        const st = states[p.id] || {};
        const condition = st.condition != null ? Math.round(st.condition) : 100;
        const injuries = Number(st.injuries) || 0;
        return {
          id: p.id,
          name: `${p.surname || ""}, ${String(p.first || "").charAt(0)}`,
          pos: playerFilterPos(p),
          condition,
          status: injuries > 0 ? "Injured" : (condition < 95 ? "Unfit" : "Fit")
        };
      });
      const injured = rows.filter((r) => r.status === "Injured").length;
      const unfit = rows.filter((r) => r.status === "Unfit").length;
      const half = Math.ceil(rows.length / 2);
      const columns = [rows.slice(0, half), rows.slice(half)];
      return `
        <div class="modal-backdrop">
          <div class="squad-fitness-classic">
            <div class="sfr-head">${mfont("Squad Fitness Report", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="sfr-club">${mfont(t.name, "#fff7e4", "newfont8", { scale: 1.18, tracking: 0.26 })}</div>
            <div class="sfr-meta">${mfont(`Squad ${rows.length} · Fit ${rows.length - injured - unfit} · Unfit ${unfit} · Injured ${injured}`, "#d7c99b", "newfont8", { scale: 0.98, tracking: 0.16 })}</div>
            <div class="sfr-columns">
              ${columns.map((col, ci) => `<div class="sfr-column">
                <div class="sfr-row sfr-header"><span>Player</span><span>Pos</span><span>Cond</span><span>Status</span></div>
                ${col.map((r) => `<div class="sfr-row sfr-player" data-action="fitnessPlayer" data-player="${r.id}" title="Open player detail">
                  <span class="sfr-name">${esc(r.name)}</span><span>${esc(r.pos)}</span><span>${r.condition}%</span><span class="sfr-status ${r.status.toLowerCase()}">${r.status}</span>
                </div>`).join("")}
              </div>`).join("")}
            </div>
            <div class="sfr-note readable-note">Squad condition and injury report from the current engine state.</div>
            <div class="sfr-footer">
              <button type="button" class="sfr-btn" data-action="physioSquadClose">${mfont("OK", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "managerProfile") {
      const ownTeam = currentTeam();
      const t = (state.managerProfileTeamId != null && careerTeam(Number(state.managerProfileTeamId))) || ownTeam;
      const ownProfile = t.id === ownTeam.id;
      const table = Engine.tableRows(state.game,t.division);
      const row = table.find((r) => r.team && r.team.id === t.id) || {};
      const pos = table.findIndex((r) => r.team && r.team.id === t.id) + 1;
      const played = Number(row.p != null ? row.p : row.played) || 0;
      const won = Number(row.w != null ? row.w : row.won) || 0;
      const drawn = Number(row.d != null ? row.d : row.drawn) || 0;
      const lost = Number(row.l != null ? row.l : row.lost) || 0;
      const confidence = ownProfile ? boardConfidence() : null;
      const balance = ownProfile ? (Number(state.game.finances && state.game.finances.balance) || 0) : null;
      const managerName = ownProfile ? (state.managerName || "Manager") : (t.manager || "Manager");
      const profileRows = [
        ["Manager", managerName],
        ["Club", t.name],
        ["Division", DIVISION_NAMES[Number(t.division) || 0] || "League"],
        ["Season", String(state.game.season || 1)],
        ["League Position", pos > 0 ? String(pos) : "—"],
        ["Matches Played", String(played)],
        ["Record", `${won}W ${drawn}D ${lost}L`],
        ["Board Confidence", confidence != null ? `${confidence}%` : "—"]
      ];
      return `
        <div class="modal-backdrop">
          <div class="manager-profile-classic">
            <div class="mpc-head">
              <span>${mfont(`Manager Profile — ${managerName}`, "#ffd76a", "titlefnt", { scale: 1.3, tracking: 1.15, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <span class="mpc-club">${mfont(t.name, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.24 })}</span>
            </div>
            <div class="mpc-body">
              <div class="mpc-grid">
                ${profileRows.map(([k, v]) => `<div class="mpc-cell">
                  <span class="mpc-label">${mfont(k, "#d7c99b", "newfont8", { scale: 0.95, tracking: 0.18 })}</span>
                  <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.2 })}</strong>
                </div>`).join("")}
              </div>
              <div class="mpc-summary">${mfont(`Club balance: ${balance != null ? money(balance) : "—"} · Season ${state.game.season || 1} · ${played} match${played === 1 ? "" : "es"} played`, "#fff7e4", "newfont8", { scale: 1.0, tracking: 0.18 })}</div>
            </div>
            <div class="mpc-footer">
              ${[0, 1, 2, 3, 4].includes(Number(t.division)) ? `<button type="button" class="mpc-btn" data-action="managerProfileLeagueRecord">${mfont("League Record", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.28 })}</button>` : ""}
              <button type="button" class="mpc-btn" data-action="managerProfileStadium">${mfont("Stadium", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.28 })}</button>
              ${Number(t.id) === Number(currentTeam().id) ? `<button type="button" class="mpc-btn" data-action="managerProfileManagerFile">${mfont("Manager File", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.28 })}</button>` : ""}
              ${Number(t.id) === Number(currentTeam().id) ? `<button type="button" class="mpc-btn" data-action="managerProfileMiscFile">${mfont("Misc File", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.28 })}</button>` : ""}
              <button type="button" class="mpc-btn" data-action="managerProfileClubFile">${mfont("Club File", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.28 })}</button>
              <button type="button" class="mpc-btn exit" data-action="${state.managerProfileReturnModal ? "managerProfileClose" : "closeModal"}">${mfont("Close", "#fff7e4", "newfont8", { scale: 1.05, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "ticketSummaryClassic") {
      const t = currentTeam();
      const fin = Engine.normalizeFinance(state.game);
      const book = ticketPriceBook();
      const selected = state.ticketSelectedArea || "terraces";
      const area = TICKET_AREAS.find((a) => a.key === selected) || TICKET_AREAS[0];
      const capacity = Math.max(1, Number(fin.stadiumCapacity) || 37700);
      const last = state.game.lastMatch || {};
      const attendance = fin.gates?.at(-1)?.attendance ?? fin.lastAttendance ?? 0;
      const income = fin.gates?.at(-1)?.receipts ?? 0;
      const cells = [
        ["Selected Area", area.label],
        ["League Price", money(book[area.key].League)],
        ["Capacity", capacity.toLocaleString("en-GB")],
        ["Last Attendance", attendance.toLocaleString("en-GB")],
        ["Ticket Income", money(income)],
        ["Boxes League", money(book.boxes.League)],
        ["Covered League", money(book.coveredSeating.League)],
        ["Terrace League", money(book.terraces.League)]
      ];
      return `
        <div class="modal-backdrop">
          <div class="ticket-summary-classic">
            <div class="tsc-head">${mfont("Ticket Price Summary", "#ffd76a", "titlefnt", { scale: 1.45, tracking: 1.1, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="tsc-club">${mfont(`${t.name} · ${t.stadium || "Home Ground"}`, "#fff7e4", "newfont8", { scale: 1.16, tracking: 0.24 })}</div>
            <div class="tsc-meta">${mfont(`Selected ${area.label} · League £${book[area.key].League} · Last Gate ${attendance.toLocaleString("en-GB")}`, "#d7c99b", "newfont8", { scale: 0.96, tracking: 0.16 })}</div>
            <div class="tsc-grid">
              ${cells.map(([k, v]) => `<div class="tsc-cell">
                <span class="tsc-label">${mfont(k, "#ffd76a", "newfont8", { scale: 1.0, tracking: 0.18 })}</span>
                <strong>${mfont(String(v), "#fff7e4", "newfont8", { scale: 1.04, tracking: 0.18 })}</strong>
              </div>`).join("")}
            </div>
            <div class="tsc-note readable-note">Current selected area pricing and live gate summary. Select OK to return to Ticket Prices.</div>
            <div class="tsc-footer">
              <button type="button" class="tsc-btn" data-action="ticketSummaryClose">${mfont("OK", "#fff7e4", "newfont8", { scale: 1.08, tracking: 0.28 })}</button>
            </div>
          </div>
        </div>`;
    }
    if (state.modal === "tickets") {
      const fin = Engine.normalizeFinance(state.game);
      const book = ticketPriceBook();
      const selected = state.ticketSelectedArea || "terraces";
      const capacity = Math.max(1, Number(fin.stadiumCapacity) || 37700);
      const last = state.game.lastMatch || {};
      const attendance = fin.gates?.at(-1)?.attendance ?? fin.lastAttendance ?? 0;
      const income = fin.gates?.at(-1)?.receipts ?? 0;
      const graphTicks = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45];
      const graphSvg = (label, maxLabel, lastLabel, isIncome) => `
        <div class="ticket-graph" data-action="ticketSummary" title="Open ticket price summary" role="button" tabindex="0">
          <div class="ticket-graph-title">${esc(label)}</div>
          <svg class="ticket-graph-svg" viewBox="0 0 520 150" preserveAspectRatio="none" aria-label="${esc(label)} graph">
            <line x1="42" y1="14" x2="42" y2="118" stroke="#fff7e4" stroke-width="2"/>
            <line x1="42" y1="118" x2="506" y2="118" stroke="#fff7e4" stroke-width="2"/>
            ${(()=>{
              const values=(fin.gates||[]).slice(-46).map(row=>isIncome?row.receipts:row.attendance);
              const max=Math.max(1,...values);
              const points=values.map((v,i)=>(42+i*464/45)+","+(118-v*102/max));
              return '<polyline fill="none" stroke="#ffd76a" stroke-width="2" points="'+points.join(" ")+'"/>'+
                points.map(x=>'<circle fill="white" r="2" cx="'+x.split(",")[0]+'" cy="'+x.split(",")[1]+'"/>').join("");
            })()}
            ${graphTicks.map((t) => `<line x1="${42 + (t / 45) * 464}" y1="118" x2="${42 + (t / 45) * 464}" y2="124" stroke="#fff7e4" stroke-width="1"/>`).join("")}
          </svg>
          <div class="ticket-graph-meta"><span>Max: ${esc(maxLabel)}</span><span>Last Game: ${esc(lastLabel)}</span></div>
        </div>`;
      const pitchZone = (cls, areaKey, label) => {
        const active = selected === areaKey ? " selected" : "";
        return `<button type="button" class="tp-zone ${cls}${active}" data-action="ticketSelectArea" data-area="${areaKey}" aria-label="${esc(label)}">
          <span>${esc(money(book[areaKey].League))}</span>
        </button>`;
      };
      return `
        <div class="modal-backdrop ticket-backdrop">
          <div class="ticket-screen">
            <div class="ticket-title">${mfont("Ticket Prices", "#ffd76a", "titlefnt", { scale: 2.4, tracking: 3, highlight: "#fff7e4", shadow: "#4a1200" })}</div>
            <div class="ticket-content">
              <div class="ticket-left">
                <div class="ticket-pitch">
                  ${pitchZone("tp-top", "boxes", "Boxes")}
                  ${pitchZone("tp-bottom", "boxes", "Boxes")}
                  ${pitchZone("tp-left", "coveredSeating", "Covered Seating")}
                  ${pitchZone("tp-right", "coveredSeating", "Covered Seating")}
                  ${pitchZone("tp-end tl", "terraces", "Terraces")}
                  ${pitchZone("tp-end tr", "terraces", "Terraces")}
                  ${pitchZone("tp-end bl", "terraces", "Terraces")}
                  ${pitchZone("tp-end br", "terraces", "Terraces")}
                  <div class="tp-field">
                    <i class="tp-half"></i><i class="tp-circle"></i>
                    <i class="tp-box tp-box-l"></i><i class="tp-box tp-box-r"></i>
                  </div>
                </div>
                <div class="ticket-legend">
                  ${TICKET_AREAS.slice(0, 4).map((a) =>
                    `<button type="button" class="ticket-legend-item${selected === a.key ? " selected" : ""}" data-action="ticketSelectArea" data-area="${a.key}">
                      <i style="background:${a.color}"></i><span>${mfont(a.label, "#fff7e4", "newfont8", { scale: 1.55, tracking: 0.8 })}</span>
                    </button>`
                  ).join("")}
                </div>
              </div>
              <div class="ticket-right">
                <div class="ticket-table">
                  <div class="ticket-table-head"><span></span>${TICKET_COMPS.map((c) => `<span>${mfont(c, "#fff7e4", "newfont8", { scale: 1.75, tracking: 0.8 })}</span>`).join("")}</div>
                  ${TICKET_AREAS.map((area) => `
                    <div class="ticket-table-row${selected === area.key ? " selected" : ""}">
                      <button type="button" class="ticket-area-name" data-action="ticketSelectArea" data-area="${area.key}">${mfont(area.label, "#fff7e4", "newfont8", { scale: 1.55, tracking: 0.5 })}</button>
                      ${TICKET_COMPS.map((comp) => `
                        <div class="ticket-price-cell">
                          <button type="button" class="ticket-arrow" data-action="ticketAdjust" data-area="${area.key}" data-comp="${comp}" data-dir="-1" aria-label="Decrease ${esc(area.label)} ${esc(comp)}">◀</button>
                          <span class="ticket-value">${mfont(String(book[area.key][comp]), "#fff7e4", "bigfont", { scale: 1.35, tracking: 0.5 })}</span>
                          <button type="button" class="ticket-arrow" data-action="ticketAdjust" data-area="${area.key}" data-comp="${comp}" data-dir="1" aria-label="Increase ${esc(area.label)} ${esc(comp)}">▶</button>
                        </div>`).join("")}
                    </div>`).join("")}
                </div>
              </div>
            </div>
            <div class="ticket-allbar">
              <button type="button" class="ticket-all-arrow" data-action="ticketAllAdjust" data-dir="-1" aria-label="Decrease all areas">◀</button>
              <span>${mfont("All Areas", "#fff7e4", "titlefnt", { scale: 1.6, tracking: 2, highlight: "#fff7e4", shadow: "#4a1200" })}</span>
              <button type="button" class="ticket-all-arrow" data-action="ticketAllAdjust" data-dir="1" aria-label="Increase all areas">▶</button>
            </div>
            <div class="ticket-graphs">
              ${graphSvg("Attendance", capacity.toLocaleString("en-GB"), attendance.toLocaleString("en-GB"), false)}
              ${graphSvg("Ticket Income", money(Math.max(income, capacity * (Number(fin.ticketPrice) || 18))), money(income), true)}
            </div>
            <div class="ticket-footer">
              <span>${mfont(`Last Attendance ${attendance.toLocaleString("en-GB")}`, "#fff7e4", "newfont8", { scale: 1.9, tracking: 1 })}</span>
              <button type="button" class="ticket-exit" data-action="closeModal">${mfont("Exit", "#fff7e4", "newfont8", { scale: 2, tracking: 1 })}</button>
            </div>
          </div>
        </div>`;
    }
    return "";
  }

  document.addEventListener("change",e=>{
    if (e.target.id==="loanRounds") state.loanRounds = Number(e.target.value);
  });

  function renderOverlay() {
    if (!state.liveMatch && !["start","title"].includes(state.screen) &&
        state.game?.manager?.status !== "active" && state.game?.manager && state.modal !== "retireConfirm")
      state.modal = "managerReview";
    stopMatchAnim();
    stopCreditsTimer();
    stopGroundAnim();
    if (!ROOM_SCREEN_SET.has(state.screen)) stopOfficeEffects();
    let html = "";
    switch (state.screen) {
      case "title": html = titleOverlay(); break;
      case "start": html = startOverlay(); break;
      case "overview": html = mainOverlay(); break;
      case "tables": html = tablesOverlay(); break;
      case "ground": html = groundOverlay(); break;
      case "advertising": html = advertisingOverlay(); break;
      case "training": html = state.modal==="teamTraining"?"":teamTable(true); break;
      case "scouts": html = scoutsOverlay(); break;
      case "manascr": html = officeOverlay(); break;
      case "bankscr": html = bankOverlay(); break;
      case "accounts": html = accountsOverlay(); break;
      case "benchscr": html = benchOverlay(); break;
      case "squad": html = teamTable(false); break;
      case "chairscr": html = chairOverlay(); break;
      case "staff": html = state.staffFromBench ? trainingStaffHtml() : staffOverlay(); break;
      case "players": html = playersOverlay(); break;
      case "transfers": html = transfersOverlay(); break;
      case "fixtures": html = fixturesOverlay(); break;
      case "physio": html = physioOverlay(); break;
      case "news": html = newsOverlay(); break;
      case "tv": html = tvOverlay(); break;
      case "matchscr": html = matchOverlay(); break;
      case "tactics": html = tacticsOverlay(); break;
      case "results": html = resultsOverlay(); break;
      case "matchstats": html = matchStatsOverlay(); break;
      default: html = "";
    }
    overlay.innerHTML = html + modalHtml();
    if (state.screen === "manascr") drawOfficePhoto();
    overlay.querySelectorAll(".bank-finance-board,.bank-status-line,.chair-quote").forEach(root =>
      window.USM2Fonts?.classicLabels(root, "newfont", 2));
    overlay.querySelectorAll(".transfer-classic-head,.transfer-classic-footer,.transfer-classic-header,.transfer-classic-body").forEach(root =>
      window.USM2Fonts?.classicLabels(root, root.classList.contains("transfer-classic-body") ? "newfont8" : "newfont", 1));
    overlay.querySelectorAll(".season-review,.cup-board,.fixture-cups,.cup-verdict").forEach(root=>window.USM2Fonts?.classicLabels(root,"newfont",1));
    overlay.querySelectorAll(".season-list,.board-room > header,.board-room footer,.board-room main header").forEach(root=>window.USM2Fonts?.classicLabels(root,"newfont",1));
    overlay.querySelectorAll(".board-row,.board-room aside").forEach(root=>window.USM2Fonts?.classicLabels(root,"newfont8",1));
    overlay.querySelectorAll(".serra h1,.serra-index section,.serra header,.serra footer,.serra-list").forEach(root =>
      window.USM2Fonts?.classicLabels(root, root.matches("section") ? "bigfont" : root.matches("h1")?"newfont8":"newfont",root.matches("h1")?1:root.matches("section")?3:2));
    overlay.querySelectorAll(".dos-bet,.staff-terms").forEach(root=>window.USM2Fonts?.classicLabels(root,"newfont",1));
    overlay.querySelectorAll(".bench-staff > *, .dos-view > *").forEach(root =>
      window.USM2Fonts?.classicLabels(root, root.tagName==="FOOTER" ? "newfont" : "newfont8",1));
    overlay.querySelectorAll(".week-plan").forEach(root=>window.USM2Fonts?.classicLabels(root,"newfont",1));
    overlay.querySelectorAll(".strategy nav,.strategy aside,.strategy .board-tools,.strategy header").forEach(root=>window.USM2Fonts?.classicLabels(root,"newfont8",1));
    overlay.querySelectorAll(".shop").forEach(root=>window.USM2Fonts?.classicLabels(root,"newfont",1));
    if (state.screen === "matchscr" && state.liveMatch?.phase === "details" && !state.modal) {
      for (const layer of overlay.children) layer.inert = !layer.classList.contains("u-layer");
    }
    overlay.querySelectorAll(".ready-label").forEach(root =>
      window.USM2Fonts?.classicLabels(root, root.closest(".mdc-btn") ? "newfont" : "newfont8", 1));
    const ownTie=overlay.querySelector(".cup-scores.round .cup-tie.own");
    if(ownTie) {
      const list=ownTie.parentElement;
      list.scrollTop=Math.max(0,ownTie.offsetTop-list.offsetTop-7*ownTie.offsetHeight);
    }
    overlay.querySelectorAll(".dos-works").forEach(root => window.USM2Fonts?.classicLabels(root,"newfont",1));
    overlay.querySelectorAll(".dos-scouts > *").forEach(root =>
      window.USM2Fonts?.classicLabels(root, root.tagName === "FOOTER" ? "newfont" : "newfont8", 1));
    const book = overlay.querySelector(".account-book");
    if (book) window.USM2Fonts?.classicLabels(book);
    if (state.modal && ["start","manascr","benchscr","staff","tv","scouts","transfers","bankscr","chairscr","accounts"].includes(state.screen)) {
      for (const layer of overlay.children) {
        if (layer !== overlay.lastElementChild) layer.inert = true;
      }
    }
    overlay.className = "overlay screen-" + state.screen;
    overlay.querySelectorAll(".dos-start, .dos-injuries").forEach(root => window.USM2Fonts?.classicLabels?.(root));
    overlay.querySelectorAll(".dos-team-table > *").forEach(root =>
      window.USM2Fonts?.classicLabels(root, root.classList.contains("team-lines") ? "newfont8" : "newfont", 1));
    overlay.querySelectorAll(".dos-roster > :not(.mfc-tabs,:has(svg))").forEach(root =>
      window.USM2Fonts?.classicLabels(root, root.classList.contains("file-body") ? "newfont8" : "newfont", 1));
    if (state.screen === "start" && !state.modal) {
      overlay.querySelector("#managerNameInput")?.focus({preventScroll:true});
      const teams = overlay.querySelector(".dos-teams");
      if (teams) teams.scrollTop = state.teamScroll || 0;
    }
    if (state.modal === "video" && typeof overlay.querySelector === "function") {
      const movie = overlay.querySelector("#moviePlayer");
      if (movie) {
        try {
          const p = movie.play && movie.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } catch (_) { /* ignore */ }
        if (typeof movie.addEventListener === "function") {
          movie.addEventListener("ended", () => {
            if (state.modal !== "video") return;
            state.modal = null;
            renderOverlay();
            if (state.options.music) startMusic();
          });
        }
      }
    }
    if (state.screen === "matchscr") {
      startMatchAnim();
      if (state.liveMatch && (state.liveMatch.phase === "live" || state.liveMatch.phase === "ft")) updateLiveDom();
    }
    if (state.screen === "ground") mountGroundView();
    if (state.screen === "news") {
      const paper = overlay.querySelector(".sports-page");
      if (paper) window.USM2Fonts?.classicLabels(paper);
    }
    if (state.screen === "start" && state.startStep === "credits") startCreditsTimer();
  }

  function renderToolbar() {
    const visible = !["title","start","matchscr","matchstats"].includes(state.screen);
    toolbar.style.display = visible ? "block" : "none";
    toolbar.replaceChildren();
    if (!visible) return;
    const initial = (state.managerName || MANAGER_DEFAULT).trim().charAt(0).toUpperCase();
    const game = state.game;
    const fixture = Engine.nextMatchDay(game) || game.fixtures.at(-1);
    const date = fixture?.date ? longEnglishDate(fixture.date).replace(/[A-Za-z]{4,}/g, word => word.slice(0,3)) : "";
    toolbar.innerHTML = `<div class="dos-status">
      <span class="dos-club">${esc(initial)}  -  ${esc(currentTeam().name)}</span>
      <span class="dos-date">${esc(date)}</span><span class="office-help"></span>
    </div>` + TOOLS.map((tool, i) => {
      const left = 24 + i * 78;
      return `<button type="button" class="hotspot" data-tool="${i}" aria-label="${esc(tool.label)}" style="--cell-end:${left / 3 + 26}px;left:${left}px;top:51px;width:78px;height:78px"><span class="dos-tip" aria-hidden="true">${esc(tool.label)}</span></button>`;
    }).join("");
    toolbar.querySelector('[data-tool="5"]').setAttribute("aria-disabled",String(!officeFaxes().length));
    window.USM2Fonts?.classicLabels(toolbar, "newfont8", 1);
  }

  function finishFax() {
    if (state.modal!=="faxViewer") return;
    if (!state.openFaxes?.size) return;
    state.game.readFaxes=[...new Set([...(state.game.readFaxes||[]),...state.openFaxes])];
    state.openFaxes.clear();
    renderToolbar();
  }

  function closeCurrentModal() {
    finishFax();
    const wasVideo = state.modal === "video";
    const returnToReports = state.modal === "playerDetailClassic" && state.playerDetailFromLiveReports;
    const returnToLoanList = state.modal === "playerDetailClassic" && state.playerDetailFromLoanList;
    const returnToModal = state.modal === "playerDetailClassic" ? (state.playerDetailReturnModal || null) : null;
    const genericReturn = state.modal === "playerDetailClassic" ? null : (state.modalReturn || null);
    stopSpeech();
    state.modal = returnToReports ? "liveReports" : (returnToLoanList ? "loanList" : (returnToModal || genericReturn));
    if (returnToModal!=="faxViewer") state.modalReturn=null;
    state.playerDetailFromLiveReports = false;
    state.playerDetailFromLoanList = false;
    state.playerDetailReturnModal = null;
    renderOverlay();
    if (wasVideo && state.options.music) startMusic();
    if (state.liveMatch && state.liveMatch.phase === "live" && !state.liveMatch.paused && !state.liveMatch.halfTime && !state.liveMatch.tacticsOverlay && !state.liveMatch.teamSelection && !state.liveMatch.replay && document.body.dataset.screen === "matchscr") startLiveTimer();
  }

  function dismissBankPrompt() {
    state.bankPrompt = null;
    state.bankTransferAmount = 0;
    state.bankStatus = "What Would You Like To Discuss?";
    renderOverlay();
  }

  const roomParents = {
    accounts: "bankscr", scouts: "benchscr", squad: "benchscr", training: "benchscr",
    tactics: "benchscr", physio: "benchscr", advertising: "chairscr",
    manascr: "ground", bankscr: "ground", benchscr: "ground", chairscr: "ground"
  };

  function boardPoint(field,e) {
    const rect=field.getBoundingClientRect();
    const relative=(v,start,size)=>Math.max(3,Math.min(97,Math.round((v-start)*100/size)));
    return {x:relative(e.clientX,rect.left,rect.width),y:relative(e.clientY,rect.top,rect.height)};
  }
  overlay.addEventListener("pointerdown",e=>{
    const token=e.target.closest(".strategy .field [data-slot]");
    if (!token || e.button!==0) return;
    const field=token.parentElement;
    token.setPointerCapture(e.pointerId);
    let point=null;
    token.onpointermove=event=>{
      if (Math.hypot(event.clientX-e.clientX,event.clientY-e.clientY)<4) return;
      point=boardPoint(field,event);
      token.style.left=point.x+"%";
      token.style.top=point.y+"%";
    };
    token.onlostpointercapture=event=>{
      token.onpointermove=token.onlostpointercapture=null;
      if (!point) return;
      const slot=state.tacticSlot=Number(token.dataset.slot);
      editBoard(boardPositions().map((p,i)=>i===slot?{...p,...point}:p));
    };
  });

  function followCarry(e) {
    const label=document.getElementById("carry-name");
    if (label) {
      label.style.left=Math.min(innerWidth-label.offsetWidth-1,e.clientX+10)+"px";
      label.style.top=(e.clientY+12)+"px";
    }
  }
  function startCarry(player,ev) {
    state.carryId=player.id;
    const label=document.createElement("span");
    label.id="carry-name";
    label.textContent=player.surname+", "+player.first;
    document.body.append(label);
    followCarry(ev);
  }
  function stopCarry() {
    state.matchSwapMode=false;
    state.carryId=null;
    document.getElementById("carry-name")?.remove();
  }
  document.addEventListener("pointermove",followCarry);
  overlay.addEventListener("contextmenu",e=>{
    const row=e.target.closest('[data-action="teamSelSelect"]');
    if (state.carryId!=null) {e.preventDefault();stopCarry();return;}
    if (!row || state.screen!=="squad" || state.modal) return;
    e.preventDefault();
    const id=Number(row.dataset.player);
    const player=Engine.getSquad(state.game.teamId,0,state.game).find(p=>p.id===id);
    if (!player) return;
    state.teamSelSelected=id;
    renderOverlay();
    startCarry(player,e);
  });
  function exitCurrentScreen() {
    if (["managerReview","resignConfirm","retireConfirm"].includes(state.modal)) {
      overlay.querySelector('[data-action="managerCancel"],[data-action="managerBack"]')?.click();
      return;
    }
    if (state.shirtStep) {state.shirtStep=null;renderOverlay();return;}
    if (state.carryId!=null) {stopCarry();renderOverlay();return;}
    if (state.modal==="teamTraining" && state.teamTrainingPrompt) {
      overlay.querySelector('[data-action=teamTrainingPromptNo]').click();return;
    }
    if (state.modal === "fileClub" && ["graph","history","teams"].includes(state.cabinetView)) {
      state.cabinetView = "records";
      renderOverlay();
    } else if (state.modal === "cabDetails") {
      state.modal = "filePlayer";
      renderOverlay();
    } else if (state.modal) {
      // Use the same cancellation path as the dialog's own button.
      const actions = {
        transferOffer: "transferOfferCancel", loanEnquiryClassic: "loanEnquiryClose",
        cabPlayerActionClassic: "cancelCabPlayerAction",
        contractOfferClassic: "contractOfferCancel"
      };
      const action = actions[state.modal];
      const cancel = action && overlay.querySelector(`.modal-backdrop [data-action="${action}"]`);
      if (cancel) { cancel.click(); return; }
      state.groundConfirm = null;
      closeCurrentModal();
    } else if (state.screen === "scouts" && state.scoutDraft) {
      state.scoutDraft = null;
      renderOverlay();
    } else if (state.screen === "ground") {
      if (state.groundPanel) (overlay.querySelector('[data-action="groundCancelBuild"]') ||
        overlay.querySelector('[data-action="groundClosePanel"]'))?.click();
    } else if (state.screen === "bankscr" && state.bankPrompt) {
      dismissBankPrompt();
    } else {
      setScreen(state.screen === "staff" && state.staffFromBench ? "benchscr" : roomParents[state.screen] || "manascr");
    }
  }

  function setScreen(name, toolLabel, opts) {
    if (name === "staff" && state.screen !== name) state.staffFromBench = state.screen === "benchscr";
    if (!SCREENS[name]) return;
    stopCarry();
    state.shirtStep=null;
    state.boardHistory=[];state.boardCopy=null;state.boardZone=3;state.boardMode="Attack Posn";state.boardStep=0;
    state.teamChart=null;
    state.staffChoice=null;
    state.scoutSelected = -1;
    state.scoutDraft = null;
    const previousScreen = state.screen;
    if (previousScreen !== name) toastEl.classList.remove("visible");
    state.playerDetailReturnModal = null;
    state.playerDetailFromLiveReports = false;
    state.playerDetailFromLoanList = false;
    state.transferOfferReturnModal = null;
    if (name === "bankscr" || name === "accounts") {
      state.bankPrompt = null;
      state.bankStatus = "";
      state.bankTransferAmount = 0;
    }
    if (name === "news") {
      state.newsIndex = 0;
      playSfx("PAPER.WAV");
    }
    stopOfficeEffects();
    if (name === "ground" && state.screen !== "ground") {
      state.groundPanel = null;
      state.groundSelectedStand = null;
      state.groundSelectedBuilding = null;
      state.groundTemplateInfo = null;
      state.groundBuildId = null;
      state.groundPlot = null;
      state.groundRotation = 0;
    }
    if (name === "ground" && opts && Object.prototype.hasOwnProperty.call(opts, "groundPanel")) {
      state.groundChange = null;
      state.groundPanel = opts.groundPanel || null;
      state.groundSelectedStand = null;
      state.groundSelectedBuilding = null;
      state.groundTemplateInfo = null;
      state.groundBuildId = null;
      state.groundPlot = null;
      if (!opts.groundPanel) state.groundRotation = 0;
    }
    if (state.liveMatch && name !== "matchscr") {
      const lv = state.liveMatch;
      stopLiveTimer();
      stopCutsceneTimer();
      stopReplayTicker();
      if ((lv.phase === "live" || lv.phase === "ft") && !lv.applied) {
        completeLiveMinutes(lv);
        Engine.applyRound(state.game, lv.computed);
      }
      state.liveMatch = null;
      state.matchSelectedPlayer = null;
      state.ttSelectMode = null;
      state.ttSelectRing = null;
      state.ttFormationDialog = null;
      state.matchSubSel = null;
      state.matchSwapMode = false;
      state.matchSubConfirm = null;
    }
    state.modal = null;
    state.modalReturn = null;
    if (name === "results" && previousScreen !== "results") state.resultsPage = null;
    if (name==="tv") { state.tvPage=opts?.tvPage||null; state.tvIndex=null; }
    state.screen = name;
    state.tool = toolLabel || "";
    syncMusicForScreen(name);
    bg.src = SCREENS[name==="staff" && state.staffFromBench ? "benchscr" : name].src;
    bg.alt = SCREENS[name].name;
    if (name === "matchscr" && state.liveMatch) applyMatchBackground();
    chromeTitle.textContent = "USM2 · " + SCREENS[name].name;
    renderOverlay();
    renderToolbar();
    document.body.dataset.screen = name;
    if (name === "chairscr" && previousScreen !== "chairscr" && !state.modal) playChairmanSpeech();
    if (name === "bankscr" && previousScreen !== "bankscr" && !state.modal) playBankSpeech();
  }

  function applyMatchBackground() {
    if (!state.liveMatch || !state.liveMatch.computed || !state.liveMatch.computed.selectedMatch) return;
    const m = state.liveMatch.computed.selectedMatch;
    const fixture = state.liveMatch.computed.fixture || {};
    const pitch = matchPitch(m, fixture);
    bg.src = "assets/classic/" + pitch.image + ".png";
    bg.alt = pitch.weather;
  }

  function fitStage() {
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const scale = Math.min(vw / 1920, vh / 1440);
    const x = (vw - 1920 * scale) / 2;
    const y = (vh - 1440 * scale) / 2;
    // CSS zoom re-rasterises text/UI at the actual viewport size instead of
    // scaling a 1920x1440 layer bilinearly (which made all lettering blurry).
    if ("zoom" in stage.style) {
      stage.style.transform = "none";
      stage.style.zoom = String(scale);
      stage.style.left = (x / scale) + "px";
      stage.style.top = (y / scale) + "px";
    } else {
      stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    }
  }

  function advanceGame() {
    if (state.liveMatch) {
      if (state.liveMatch.phase === "details" || state.liveMatch.phase === "pre" || state.liveMatch.phase === "setup") setScreen("matchscr");
      return;
    }
    if (Engine.localTurn(state.game)) {
      passTurn();
      return;
    }
    const computed = Engine.computeRound(state.game);
    if (computed.seasonOver) {
      state.modal = "seasonReview";
      renderOverlay();
      return;
    }
    if (computed.selectedMatch) {
      // Original match flow: Match Details dialog -> pre-kickoff action menu
      // (Setup / Instant / Kick Off / Cancel / Team Talk).
      beginMatchDay(computed);
    } else {
      const res = Engine.applyRound(state.game, computed);
      setScreen("matchscr");
      showToast(`Round ${res.round} played`);
    }
  }

  function finishMatchToResults() {
    stopLiveTimer();
    stopCutsceneTimer();
    stopReplayTicker();
    state.modal = null;
    state.liveMatch = null;
    state.matchSelectedPlayer = null;
    state.ttSelectMode = null;
    state.ttSelectRing = null;
    state.ttFormationDialog = null;
    state.matchSubSel = null;
    state.matchSwapMode = false;
    state.matchSubConfirm = null;
    state.modal = null;
    playSfx("WHISLONG.WAV");
    if (state.game.lastMatch?.competition==="Friendly") {
      state.fixtureClubId=state.game.teamId;
      const index=fixtureDisplayRows().rows.findIndex(r=>r.date===state.game.lastMatch.date && r.competition==="Friendly");
      state.fixtureScroll=Math.max(0,index-5);
      setScreen("fixtures");
    } else if(state.game.lastMatch?.cupKey) {
      setScreen("fixtures");
      showCup(state.game.lastMatch.cupKey,true);
    } else setScreen("results");
  }

  function startReplayTicker() {
    stopReplayTicker();
    if (typeof setInterval !== "function") return;
    replayTicker = setInterval(() => {
      if (hub?.open) return;
      const lv = state.liveMatch;
      if (!lv || !lv.replay || !lv.replay.playing) { stopReplayTicker(); return; }
      lv.replay.frame = Math.min(300, (Number(lv.replay.frame) || 0) + 3);
      const bar = overlay.querySelector(".u-replay-bar i");
      if (bar) bar.style.width = Math.round((lv.replay.frame / 300) * 100) + "%";
      if (lv.replay.frame >= 300) {
        lv.replay.playing = false;
        stopReplayTicker();
        renderOverlay();
      }
    }, 140);
  }

  function handleMatchPitchClick(ev) {
    const live = state.liveMatch;
    if (!live || !matchScene || !matchScene.players) return;
    const layer = ev.target && ev.target.closest ? ev.target.closest(".u-pitch-click") : null;
    if (!layer) return;
    const rect = layer.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 1920;
    const y = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * (358 * 3);
    const phase = live.phase;
    if (phase === "details" || phase === "ft") return;
    if (live.tacticsOverlay || live.teamSelection || live.replay) return;
    let best = null, bestD = Infinity;
    for (const q of matchScene.players) {
      const d = Math.hypot(q.baseX - x, (q.baseY - 46) - y);
      if (d < bestD) { bestD = d; best = q; }
    }
    if (!best || bestD > 105) {
      if (phase === "live" || phase === "setup") {
        if (live.markMode) { live.markMode = false; renderOverlay(); return; }
        state.matchSelectedPlayer = null;
        renderOverlay();
      }
      return;
    }
    const side = best.team === 0 ? "home" : "away";
    const index = best.n - 1;
    if (live.markMode && state.matchSelectedPlayer) {
      const sel = state.matchSelectedPlayer;
      if (sel.side !== side) {
        const marker=matchLineupPlayers(state.game.teamId)[sel.index];
        if (!marker || best.playerId==null) return;
        live.instructions[marker.id]="Man 2 Man";
        (live.marks ||= {})[marker.id]=best.playerId;
        live.markMode = false;
        renderOverlay();
        showToast("Man 2 Man: marking " + (best.playerName || "opponent"));
        return;
      }
      live.markMode = false;
      renderOverlay();
      return;
    }
    state.matchSelectedPlayer = { side, index };
    if (live.markMode) live.markMode = false;
    renderOverlay();
  }

  overlay.addEventListener("change",ev=>{
    if (ev.target.id!=="saveSlot" || slotBusy) return;
    const draft=overlay.querySelector("#saveName").value;
    state.saveSlot=Number(ev.target.value);
    renderOverlay();
    overlay.querySelector("#saveName").value=draft;
  });
  overlay.addEventListener("click", async (ev) => {
    if (slotBusy) return;
    const el = ev.target.closest("[data-action]");
    if (!el) return;
    startMusic();
    const action = el.dataset.action;
    if (action === "managerAskResign") {
      if (state.liveMatch) return;
      state.modal = "resignConfirm";
      renderOverlay(); return;
    }
    if (action === "managerCancel" || action === "managerBack") {
      state.modal = action==="managerBack" ? "seasonReview" :
        state.modal==="resignConfirm" ? "fileManager" : "managerReview";
      renderOverlay(); return;
    }
    if (action === "managerResign") {
      Engine.resignManager(state.game);
      state.modal = "managerReview";
      renderOverlay(); return;
    }
    if (action === "managerDecline") {
      state.modal = "retireConfirm";
      renderOverlay(); return;
    }
    if (action === "managerEnd") { setScreen("start"); return; }
    if (action === "managerRetire") { takeManagerJob("retire"); return; }
    if (action === "managerStay") { takeManagerJob("stay"); return; }
    if (action === "managerAccept") { takeManagerJob(Number(el.dataset.job)); return; }
    if (state.carryId!=null && !["teamSelSelect","teamSelSwap","teamSelRow"].includes(action)) stopCarry();
    const live = state.liveMatch;
    if (action === "matchDetailsOk") {
      if (live) { live.phase = "pre"; renderOverlay(); }
      return;
    }
    if (action === "matchDetailsTeamProfile") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "matchDetailsCancel" || action === "preCancel" || action === "cancelMatch" || action === "setupCancel") {
      leaveMatchToOffice();
      return;
    }
    if (action === "preSetup") {
      if (live) {
        live.phase = "setup";
        state.matchSelectedPlayer = { side: matchSideOf(live.computed.selectedMatch, state.game.teamId), index: 0 };
        renderOverlay();
      }
      return;
    }
    if (action === "instantSim" || action === "preInstant" || action === "setupInstant") {
      instantSim();
      return;
    }
    if (action === "preKickOff" || action === "setupKickOff" || action === "kickOff") {
      if (live && (live.phase === "pre" || live.phase === "setup")) startLiveMatchPhase();
      return;
    }
    if (action === "preMode") {
      if (live) {
        if (el.dataset.mode === "none") {
          live.preMode = "none";
          live.preTeamTalk = null;
          state.modal = null;
          renderOverlay();
        } else {
          live.preMode = "teamTalk";
          renderOverlay();
        }
      }
      return;
    }
    if (action === "preInstructions") {
      if (live) {
        const lineup = Engine.getLineup(state.game, currentTeam().id);
        const first = lineup[0] || null;
        const map = (state.game.tactics && state.game.tactics.individualInstructions) || {};
        state.preInstrIndex = 0;
        state.preInstrValue = first ? (map[first.id] || "Normal") : "Normal";
        state.modal = "preInstructionsClassic";
        playSfx("TURN.WAV");
        renderOverlay();
      }
      return;
    }
    if (action === "preInstrPlayer") {
      const lineup = Engine.getLineup(state.game, currentTeam().id);
      const idx = Math.max(0, Math.min(Math.max(0, lineup.length - 1), Number(el.dataset.index) || 0));
      const p = lineup[idx];
      const map = (state.game.tactics && state.game.tactics.individualInstructions) || {};
      state.preInstrIndex = idx;
      state.preInstrValue = p ? (map[p.id] || "Normal") : "Normal";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "preInstrSet") {
      state.preInstrValue = el.dataset.instruction || "Normal";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "preInstrApply") {
      const lineup = Engine.getLineup(state.game, currentTeam().id);
      const idx = Math.max(0, Math.min(Math.max(0, lineup.length - 1), Number(state.preInstrIndex) || 0));
      const p = lineup[idx];
      const value = state.preInstrValue || "Normal";
      if (p) {
        if (!state.game.tactics.individualInstructions) state.game.tactics.individualInstructions = {};
        state.game.tactics.individualInstructions[p.id] = value;
        showToast(`Instruction for ${p.first} ${p.surname}: ${value}`);
      }
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "preInstrCancel") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "preTeamTalkPick") {
      state.preTeamTalkDraft = ["encourage", "calm", "demand"].includes(el.dataset.choice) ? el.dataset.choice : "encourage";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "preTeamTalkConfirm") {
      const choice = ["encourage", "calm", "demand"].includes(state.preTeamTalkDraft) ? state.preTeamTalkDraft : "encourage";
      const labels = {
        encourage: "Encourage the team",
        calm: "Stay calm and keep the shape",
        demand: "Demand more in the next fixture"
      };
      if (live) {
        live.preMode = "teamTalk";
        live.preTeamTalk = choice;
      }
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      showToast(`Pre-match team talk: ${labels[choice] || choice}`);
      return;
    }
    if (action === "preTeamTalkCancel") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "matchPitchClick") {
      handleMatchPitchClick(ev);
      return;
    }
    if (action === "toggleLivePause") {
      if (live && live.phase === "live") {
        live.paused = !live.paused;
        renderOverlay();
        showToast(live.paused ? "Match paused" : "Match resumed");
      }
      return;
    }
    if (action === "toggleNumbers") {
      if (live) { live.numbers = !live.numbers; renderOverlay(); }
      return;
    }
    if (action === "speedUp") {
      if (live) {
        const sp = [1, 2, 4, 8];
        const i = sp.indexOf(Number(live.speed) || 1);
        live.speed = sp[Math.min(sp.length - 1, i + 1)];
        renderOverlay();
      }
      return;
    }
    if (action === "speedDown") {
      if (live) {
        const sp = [1, 2, 4, 8];
        const i = sp.indexOf(Number(live.speed) || 1);
        live.speed = sp[Math.max(0, i - 1)];
        renderOverlay();
      }
      return;
    }
    if (action === "requestSub") {
      if (!live || live.phase !== "live") {
        if (live && live.phase !== "ft") showToast("Substitutions are available during play");
        return;
      }
      if (live.subsUsed >= 3) { showToast("You have used all 3 substitutions"); return; }
      if (live.subsRequested) { showToast("Substitution already requested — waiting for the next stoppage"); return; }
      live.subsRequested = true;
      live.pendingStoppageMinute = Math.min(live.liveResult?.extraTime?119:89, live.minute + 2 + ((live.subsUsed || 0) % 2));
      renderOverlay();
      showToast("Substitution requested — Team Talk opens at the next stoppage");
      return;
    }
    if (action === "openReplay") {
      if (!live || (live.phase !== "live" && live.phase !== "ft")) { showToast("Replay is available during the match"); return; }
      if (live.replay) return;
      live.replay = { frame: 0, playing: false, wasPaused: !!live.paused };
      live.paused = true;
      stopLiveTimer();
      renderOverlay();
      return;
    }
    if (action === "replayStep") {
      if (!live || !live.replay) return;
      const step = Number(el.dataset.step) || 0;
      if (step === 0) {
        live.replay.playing = !live.replay.playing;
        startReplayTicker();
        renderOverlay();
        return;
      }
      if (step === 300) live.replay.frame = 300;
      else if (step === -300) live.replay.frame = 0;
      else live.replay.frame = Math.max(0, Math.min(300, (Number(live.replay.frame) || 0) + step));
      renderOverlay();
      return;
    }
    if (action === "replayExit") {
      if (live && live.replay) {
        stopReplayTicker();
        const was = live.replay.wasPaused;
        live.replay = null;
        live.paused = was;
        if (!live.paused && live.phase === "live") startLiveTimer();
        renderOverlay();
      }
      return;
    }
    if (action === "liveMore") {
      if (live && (live.phase === "live" || live.phase === "ft")) {
        state.modal = "liveMore";
        renderOverlay();
      }
      return;
    }
    if (action === "openTeamTalkOverlay") {
      if (live) {
        state.modal = null;
        live.tacticsOverlay = true;
        live.teamSelection = false;
        state.ttSelectMode = null;
        state.ttSelectRing = null;
        state.ttFormationDialog = null;
        renderOverlay();
      }
      return;
    }
    if (action === "setInstr") {
      const sel = state.matchSelectedPlayer;
      if (!live || !sel) return;
      if (sel.side!==matchSideOf(live.computed.selectedMatch,state.game.teamId)) return;
      const player=matchLineupPlayers(state.game.teamId)[sel.index];
      if (!player) return;
      const val = Number(el.dataset.instr);
      if (val === 5) { live.markMode = true; renderOverlay(); showToast("Select Player To Mark"); return; }
      live.instructions[player.id] = matchOrders[val] || "Normal";
      if (live.marks) delete live.marks[player.id];
      live.markMode = false;
      renderOverlay();
      return;
    }
    if (action === "ttMode") {
      if (!live) return;
      const mode = el.dataset.mode || null;
      state.ttSelectMode = state.ttSelectMode === mode ? null : mode;
      state.ttSelectRing = null;
      renderOverlay();
      return;
    }
    if (action === "ttSelectPlayer") {
      if (!live) return;
      const idx = Number(el.dataset.index);
      const t = currentTeam();
      const lineup = matchLineupPlayers(t.id);
      const p = lineup[idx];
      if (!p) return;
      if (state.ttSelectMode) {
        if (state.ttSelectMode === "captain") state.game.tactics.captainId = p.id;
        else if (state.ttSelectMode === "fk") state.game.tactics.fkTakerId = p.id;
        else if (state.ttSelectMode === "corner") state.game.tactics.cornerTakerId = p.id;
        else if (state.ttSelectMode === "penalty") state.game.tactics.penaltyTakerId = p.id;
        showToast(`${state.ttSelectMode === "captain" ? "Captain" : "Taker"}: ${playerDisplayName(p)}`);
        state.ttSelectMode = null;
        state.ttSelectRing = null;
      } else {
        state.ttSelectRing = idx;
        showToast(playerDisplayName(p));
      }
      renderOverlay();
      return;
    }
    if (action === "ttOffside") {
      if (!live) return;
      live.offsideTrap = !live.offsideTrap;
      state.game.tactics.offsideTrap = live.offsideTrap;
      renderOverlay();
      showToast(live.offsideTrap ? "Using Offside Trap" : "Not Using Offside Trap");
      return;
    }
    if (action === "ttCycleStyle" && state.modal !== "classicTeamTalk") {
      if (!live) return;
      const order = ["attacking", "balanced", "defensive"];
      const cur = state.game.tactics.mentality || "balanced";
      const next = order[(order.indexOf(cur) + 1) % order.length];
      Engine.setMentality(state.game, next);
      renderOverlay();
      showToast("Style: " + (next === "attacking" ? "Attacking" : next === "defensive" ? "Defensive" : "Normal"));
      return;
    }
    if (action === "ttTogglePassing") {
      if (!live) return;
      state.game.tactics.passing = state.game.tactics.passing === "long" ? "short" : "long";
      renderOverlay();
      showToast("Passing: " + (state.game.tactics.passing === "long" ? "Long Ball" : "Passing"));
      return;
    }
    if (action === "ttCycleTackling" && state.modal !== "classicTeamTalk") {
      if (!live) return;
      const order = ["normal", "soft", "hard"];
      const cur = state.game.tactics.tackling || "normal";
      const next = order[(order.indexOf(cur) + 1) % order.length];
      state.game.tactics.tackling = next;
      renderOverlay();
      showToast("Tackling: " + (next === "soft" ? "Soft Tackling" : next === "hard" ? "Hard Tackling" : "Normal Tackling"));
      return;
    }
    if (action === "ttOpenFormation") {
      if (!live) return;
      const cur = (state.game.tactics && state.game.tactics.formation) || "4 4 2";
      const idx = Math.max(0, TT_FORMATION_ORDER.indexOf(cur));
      state.ttFormationDialog = { open: true, selected: cur, scroll: Math.max(0, Math.min(TT_FORMATION_ORDER.length - 10, idx - 2)) };
      state.ttSelectMode = null;
      renderOverlay();
      return;
    }
    if (action === "ttFormationRow") {
      if (state.ttFormationDialog) {
        state.ttFormationDialog.selected = el.dataset.label || state.ttFormationDialog.selected;
        renderOverlay();
      }
      return;
    }
    if (action === "ttFormationScroll") {
      if (state.ttFormationDialog) {
        const dir = Number(el.dataset.dir) || 0;
        const max = Math.max(0, TT_FORMATION_ORDER.length - 10);
        state.ttFormationDialog.scroll = Math.max(0, Math.min(max, (Number(state.ttFormationDialog.scroll) || 0) + dir));
        renderOverlay();
      }
      return;
    }
    if (action === "ttFormationOk") {
      if (state.ttFormationDialog) {
        const label = state.ttFormationDialog.selected;
        Engine.setFormation(state.game, label);
        state.ttFormationDialog = null;
        state.matchSelectedPlayer = null;
        renderOverlay();
        showToast("Formation: " + label);
      }
      return;
    }
    if (action === "ttFormationCancel") {
      state.ttFormationDialog = null;
      renderOverlay();
      return;
    }
    if (action === "ttOpenTeamSel") {
      if (!live) return;
      live.tacticsOverlay = false;
      live.teamSelection = true;
      state.matchSubSel = null;
      state.matchSwapMode = false;
      state.matchSubConfirm = null;
      renderOverlay();
      return;
    }
    if (action === "ttExit") {
      if (live) {
        live.tacticsOverlay = false;
        live.teamSelection = false;
        state.ttSelectMode = null;
        state.ttFormationDialog = null;
        state.matchSelectedPlayer = null;
        renderOverlay();
      }
      return;
    }
    if (action === "ttIndividual") {
      if (live) {
        live.tacticsOverlay = false;
        state.matchSelectedPlayer = { side: matchSideOf(live.computed.selectedMatch, state.game.teamId), index: 0 };
        renderOverlay();
        showToast("Individual Tactics — click a player on the pitch");
      }
      return;
    }
    if (action === "ttNoMove" || action === "ttNoSetPiece") {
      showToast(action === "ttNoMove" ? "You have no moves to select." : "You have no set pieces to select.");
      return;
    }
    if (action === "teamSelRow") {
      if (!live) return;
      const row = Number(el.dataset.row);
      if (state.matchSwapMode && state.matchSubSel===row) {stopCarry();renderOverlay();return;}
      if (state.matchSwapMode && state.matchSubSel != null && state.matchSubSel !== row) {
        const first = Number(state.matchSubSel);
        const rows = matchSquadRows(currentTeam().id, 3);
        const r1 = rows[first], r2 = rows[row];
        if (r1 && r2) {
          if (r1.starter !== r2.starter) {
            const inIdx = r1.starter ? row : first;
            const outIdx = r1.starter ? first : row;
            state.matchSubConfirm = { inIdx, outIdx };
          } else if (r1.starter && r2.starter) {
            const lineup = matchLineupPlayers(currentTeam().id);
            const ids = lineup.map((p) => p.id);
            const tmp = ids[first]; ids[first] = ids[row]; ids[row] = tmp;
            if (Engine.setLineup(state.game, ids)) {
              const m = live.computed.selectedMatch;
              const side = matchSideOf(m, currentTeam().id);
              if (m.ratings && m.ratings[side]) {
                const tmpR = m.ratings[side][first];
                m.ratings[side][first] = m.ratings[side][row];
                m.ratings[side][row] = tmpR;
              }
              showToast("Positions swapped");
            }
          } else {
            state.matchSubSel = row;
          }
        }
        stopCarry();
        renderOverlay();
        return;
      }
      state.matchSubSel = row;
      renderOverlay();
      return;
    }
    if (action === "teamSelSwap" && state.screen==="matchscr" && live) {
      if (state.matchSubSel == null) {
        showToast("Select a player first, then Swap Position");
        return;
      }
      const row=matchSquadRows(currentTeam().id,3)[state.matchSubSel];
      if (state.matchSwapMode) stopCarry();
      else if (row) { startCarry(row.p,ev); state.matchSwapMode=true; }
      renderOverlay();
      return;
    }
    if (action === "teamSelConfirmNo") {
      state.matchSubConfirm = null;
      state.matchSwapMode = false;
      renderOverlay();
      return;
    }
    if (action === "teamSelConfirm") {
      const conf = state.matchSubConfirm;
      state.matchSubConfirm = null;
      state.matchSwapMode = false;
      if (conf && live) {
        const teamId = currentTeam().id;
        const rows = matchSquadRows(teamId, 3);
        const inRow = rows[conf.inIdx];
        const outRow = rows[conf.outIdx];
        if (inRow && outRow) {
          if (live.subsUsed >= 3) {
            showToast("You have used all 3 substitutions");
          } else if (outRow.starter && !inRow.starter) {
            const lineup = matchLineupPlayers(teamId);
            const ids = lineup.map((p) => p.id);
            const outSlot = conf.outIdx;
            const inId = inRow.p.id;
            ids[outSlot] = inId;
            if (applySubstitution(live,ids,outRow.p.id)) {
              showToast(`Substitution ${live.subsUsed}/3: ${playerDisplayName(inRow.p)} on for ${playerDisplayName(outRow.p)}`);
            } else {
              showToast("Substitution not allowed");
            }
          } else {
            showToast("Select one starter and one substitute");
          }
        }
      }
      state.matchSubSel = null;
      renderOverlay();
      return;
    }
    if (action === "teamSelExit") {
      if (live) {
        live.teamSelection = false;
        live.tacticsOverlay = true;
        state.matchSubConfirm = null;
        state.matchSwapMode = false;
        state.matchSubSel = null;
        renderOverlay();
      }
      return;
    }
    if (action === "finalViewStats") {
      if (live && live.phase === "ft") {
        state.modal = null;
        live.view = "stats";
        live.journalist = false;
        renderOverlay();
      }
      return;
    }
    if (action === "finalTeamProfile") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "finalResultPlayer") {
      const id = Number(el.dataset.player) || 0;
      const p = findPlayerAny(id);
      if (!p) return;
      state.playerDetailId = p.id;
      state.modal = "playerDetailClassic";

      renderOverlay();
      return;
    }
    if (action === "matchStatsTeamProfile") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "liveScoreTeamProfile") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "liveReportsTeamProfile") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = "liveReports";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "liveInfoTeamProfile") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = "liveInfo";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "finalStatsPlayer" || action === "matchStatsPlayer") {
      const id = Number(el.dataset.player) || 0;
      const p = findPlayerAny(id);
      if (!p) return;
      state.playerDetailId = id;
      state.modal = "playerDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "finalExit") {
      if (live && live.phase === "ft") {
        state.modal = null;
        if (live.livePlayed) {
          live.journalist = true;
          live.view = "final";
          renderOverlay();
        } else {
          finishMatchToResults();
        }
      }
      return;
    }
    if (action === "statsExit") {
      if (live && live.phase === "ft") {
        state.modal = null;
        if (live.livePlayed) {
          live.journalist = true;
          live.view = "stats";
          renderOverlay();
        } else {
          finishMatchToResults();
        }
      }
      return;
    }
    if (action === "journalistChoice") {
      const idx = Number(el.dataset.idx) || 0;
      const ans = JOURNALIST_ANSWERS[idx] || JOURNALIST_ANSWERS[0];
      const answer = ans.text;
      const date = state.game.lastMatch ? state.game.lastMatch.date : (state.game.fixtures[0] ? state.game.fixtures[0].date : "");
      state.game.news.unshift({ date, headline: "Journalist's question", body: `${state.managerName} answered: “${answer}”` });
      if (state.game.news.length > 12) state.game.news.length = 12;
      const conf = Engine.applyJournalistAnswer(state.game, answer);
      playSfx("PAPER.WAV");
      finishMatchToResults();
      showToast(`Answer published · Fan morale ${Math.round(conf.fanMorale)}%`);
      return;
    }
    if (action === "openTvPage") {
      setScreen("tv", "", { tvPage: el.dataset.page || "300" });
      return;
    }
    if (action === "resultsMenu") {
      state.resultsPage = null;
      renderOverlay();
      return;
    }
    if (action === "resultsPrint") {
      const t = currentTeam();
      const activePage = state.resultsPage || null;
      state.resultsPrintComp = activePage ? Math.max(0, Number(activePage) - 331) : Math.max(0, Number(t.division) || 0);
      state.resultsPrintPrinted = false;
      state.modal = "resultsPrintClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "resultsMatchStats") {
      state.modal = null;
      setScreen("matchstats");
      return;
    }
    if (action === "resultsPrintConfirm") {
      state.resultsPrintPrinted = true;
      playSfx("PAPER.WAV");
      renderOverlay();
      showToast("Results sent to printer");
      return;
    }
    if (action === "resultsBackOffice") {
      setScreen("manascr");
      return;
    }
    if (["liveTactics", "liveReports", "liveTeamTalk", "liveSubs", "liveHighlights", "liveInfo"].includes(action)) {
      if (live) {
        if (action==="liveTeamTalk" && (live.phase!=="live" || live.message)) {
          showToast(live.message?"Team talk already given":"Match finished");return;
        }
        if (action === "liveTactics") {
          state.liveTacticsFormation = state.game.tactics.formation;
          state.liveTacticsMentality = state.game.tactics.mentality;
        }
        state.modal = action;
        renderOverlay();
      }
      return;
    }
    if (action === "news" && !(state.game.news || []).length) return;
    if (SCREENS[action]) { setScreen(action); return; }
    if (action === "exitSetup") {
      state.modal = null;
      state.startStep = "menu";
      renderOverlay();
      document.getElementById("btnHub").click();
      return;
    }
    if (action === "selectSave") {
      state.selectedSlot=Number(el.dataset.slot);
      state.saveSelected = true;
      renderOverlay();
      return;
    }
    if (action === "names" || action === "useName") {
      const field = overlay.querySelector("#managerNameInput");
      const list = overlay.querySelector(".dos-names");
      if (action === "useName") field.value = el.textContent;
      list.hidden = action === "useName" || !list.hidden;
      overlay.querySelector('[data-action="names"]').setAttribute("aria-expanded", String(!list.hidden));
      state.nameDraft = field.value;
      field.focus();
      return;
    }
    if (action === "scrollTeam") {
      const teams = overlay.querySelector(".dos-teams");
      teams.scrollTop += Number(el.dataset.dir) * 14;
      state.teamScroll = teams.scrollTop;
      return;
    }
    if (action === "startStep") {
      const step = el.dataset.step || "menu";
      state.modal = null;
      if (step === "players") {
        if (state.screen !== "start") setScreen("start");
        state.playerCount = 1;
        state.localEntries=[];
        state.nameDraft = "";
      }
      if (step === "team") {
        const input = overlay.querySelector("#managerNameInput");
        state.nameDraft = input.value.trim();
        state.managerName = state.nameDraft || MANAGER_DEFAULT;
        state.teamScroll = 0;
        state.teamId = englishTeams().find(t=>!state.localEntries?.some(e=>e.teamId===t.id)).id;
        state.game = Engine.createGame(state.teamId);
        state.game.managerName = state.managerName;
      }
      state.startStep = step;
      renderOverlay();
      return;
    }
    if (action === "pickPlayerCount") {
      state.playerCount = Math.max(1, Math.min(8, Number(el.dataset.count) || 1));
      renderOverlay();
      return;
    }
    if (action === "pickStartCash") {
      const amount = Number(el.dataset.amount) || 500000;
      state.startCash = Math.max(50000, Math.min(10000000, amount));
      if (state.playerCount>1) {
        state.localEntries.push({name:state.managerName,teamId:state.teamId,cash:state.startCash});
        state.nameDraft="";
      }
      state.startStep = state.localEntries?.length<state.playerCount && state.playerCount>1 ? "manager" : "options";
      renderOverlay();
      return;
    }
    if (action === "chooseTeam") {
      state.teamId = Number(el.dataset.team);
      state.teamScroll = overlay.querySelector(".dos-teams").scrollTop;
      state.game = Engine.createGame(state.teamId);
      state.game.managerName = state.managerName;
      state.division = DIVISION_CODES[Number(currentTeam().division) || 0] || "341";
      state.resultsComp = state.division;
      for (const row of overlay.querySelectorAll(".dos-teams button")) {
        row.setAttribute("aria-pressed", String(row === el));
      }
      playSfx("TURN.WAV");
      return;
    }
    if (action === "teamEdit") {
      const {name,manager,stadium} = currentTeam();
      editDraft = {name, manager, stadium, players:{}};
      editingPlayer = null;
      state.modal = "teamEdit";
      renderOverlay();
      return;
    }
    if (action === "editPlayer") {
      const p = DATA.players.find(row=>row.id === Number(el.dataset.id));
      if (!p) return;
      const row = editDraft.players[p.id] || p;
      editingPlayer = {id:p.id, first:row.first, surname:row.surname, age:row.age, nationality:row.nationality||"", character:row.character||"", attrs:row.attrs.slice()};
      renderOverlay();
      return;
    }
    if (action === "adjustPlayer") {
      const input = el.parentElement.querySelector("input");
      if (el.dataset.delta === "1") input.stepUp(); else input.stepDown();
      return;
    }
    if (action === "acceptPlayer") {
      for (const input of overlay.querySelectorAll(".dos-player input[data-stat]")) {
        if (!input.value || !input.reportValidity()) {input.focus();return;}
        const key = input.dataset.stat;
        if (key === "age") editingPlayer.age = input.valueAsNumber;
        else editingPlayer.attrs[Number(key)] = input.valueAsNumber;
      }
      for (const input of overlay.querySelectorAll(".dos-player input[data-name]")) {
        const key = input.dataset.name;
        editingPlayer[key] = cleanLabel(input.value,["nationality","character"].includes(key)?"":editingPlayer[key],13);
      }
      editDraft.players[editingPlayer.id] = editingPlayer;
      editingPlayer = null;
      renderOverlay();
      return;
    }
    if (action === "teamFree") {
      state.modal = "customFiles";
      renderOverlay();
      return;
    }
    if (action === "toggleOption") {
      const key = el.dataset.key;
      if (key === "musicSound") {
        const modes = [[true, true], [true, false], [false, true], [false, false]];
        const cur = modes.findIndex(([m, s]) => m === state.options.music && s === state.options.sound);
        const nextMode = modes[(cur + 1 + modes.length) % modes.length] || modes[0];
        state.options.music = nextMode[0];
        state.options.sound = nextMode[1];
        if (state.options.music) startMusic(); else stopMusic();
        updateMusicButton();
        renderOverlay();
        return;
      }
      if (key && Object.prototype.hasOwnProperty.call(state.options, key)) {
        state.options[key] = !state.options[key];
        renderOverlay();
      }
      return;
    }
    if (action === "showCredits") {
      state.creditsPage = 0;
      state.startStep = "credits";
      setScreen("start");
      return;
    }
    if (action === "creditsPrev") {
      state.creditsPage = (state.creditsPage - 1 + CREDITS_PAGES.length) % CREDITS_PAGES.length;
      renderOverlay();
      return;
    }
    if (action === "creditsNext") {
      state.creditsPage = (state.creditsPage + 1) % CREDITS_PAGES.length;
      renderOverlay();
      return;
    }
    if (action === "creditsSkip") {
      state.startStep = "menu";
      renderOverlay();
      return;
    }
    if (action === "startGame") {
      state.saveSlot=slotNumbers.find(n=>!slotCache.has(n) && (n===1 || !slotError)) || 1;
      try {
        const previous = managerNames().filter(n => n !== state.managerName);
        localStorage.setItem(NAME_HISTORY, JSON.stringify([state.managerName, ...previous].slice(0,10)));
      } catch { /* Names are optional when browser storage is unavailable. */ }
      state.teamId = currentTeam().id;
      state.game = Engine.createGame(state.teamId);
      state.game.managerName = state.managerName;
      state.game.rigging=!!state.options.rigging;
      if (state.game && state.game.finances) {
        state.game.finances.balance = Number(state.startCash) || 500000;
      }
      if (state.localEntries?.length>1) {
        state.game=Engine.localCareer(state.localEntries.map(e=>({...e,rigging:state.options.rigging})));
        state.teamId=state.game.teamId;
        state.managerName=state.game.managerName;
      }
      state.localEntries=[];
      state.division = DIVISION_CODES[Number(currentTeam().division) || 0] || "341";
      state.resultsComp = state.division;
      state.startStep = "menu";
      playSfx("DOOROPEN.WAV");
      setScreen("ground", "Main screen");
      return;
    }
    if (action === "division" && el.dataset.div!=="346") {
      state.division = el.dataset.div || "341";
      renderOverlay();
      return;
    }
    if (action === "resultsPick") {
      state.resultsComp = el.dataset.comp || "341";
      state.resultsPage = el.dataset.comp || "341";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "resultRow") {
      state.resultDetailFromTv = false;
      const t = currentTeam();
      const activePage = state.resultsPage || "341";
      const compIdx = Math.max(0, Number(activePage) - 331);
      const rows = resultRowsForDivision(compIdx, t);
      const idx = Number(el.dataset.index) || 0;
      if (!rows[idx]) return;
      state.resultDetailIndex = idx;
      state.modal = "resultDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvResultRow") {
      const idx = Number(el.dataset.index) || 0;
      state.resultDetailIndex = idx;
      state.resultDetailFromTv = true;
      state.modal = "resultDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvTransferDetail") {
      const id = Number(el.dataset.player) || 0;
      const p = (DATA.players || []).concat((state.game && state.game.newPlayers) || []).find((x) => Number(x.id) === id);
      if (!p) return;
      state.playerDetailId = id;
      state.modal = "playerDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "staffProfile") {
      const id = Number(el.dataset.id) || 0;
      if (!Engine.staffById(id)) return;
      state.staffProfileId = id;
      state.modal = "staffProfileClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvTableRow") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.tvClubId = teamId;
      state.tvClubPage = el.dataset.page || state.tvPage || "341";
      state.tvClubReturnModal = null;
      state.modal = "tvClubClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvFormRow") {
      const teamId = Number(el.dataset.team) || 0;
      const page = el.dataset.page || state.tvPage || "351";
      if (!Engine.teamById(teamId)) return;
      state.tvClubId = teamId;
      state.tvClubPage = String(341 + Math.max(0, Number(page) - 351));
      state.tvClubReturnModal = null;
      state.modal = "tvClubClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvManagerRow") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvPlayerDetail") {
      const id = Number(el.dataset.player) || 0;
      const p = findPlayerAny(id);
      if (!p) return;
      state.playerDetailId = id;
      state.modal = "playerDetailClassic";

      renderOverlay();
      return;
    }
    if (action === "liveRatingPlayer") {
      const id = Number(el.dataset.player) || 0;
      const p = findPlayerAny(id);
      if (!p) return;
      state.playerDetailId = id;
      state.playerDetailFromLiveReports = true;
      state.modal = "playerDetailClassic";

      renderOverlay();
      return;
    }
    if (action === "overviewPlayer") {
      const id = Number(el.dataset.player) || 0;
      const p = findPlayerAny(id);
      if (!p) return;
      state.playerDetailId = id;
      state.modal = "playerDetailClassic";

      renderOverlay();
      return;
    }
    if (action === "overviewClubRecord") {
      const teamId = Number(el.dataset.team) || 0;
      const club = Engine.teamById(teamId);
      if (!club) return;
      state.tvClubId = teamId;
      state.tvClubPage = DIVISION_CODES[careerDivision(club.id) || 0] || "341";
      state.tvClubFromOverview = true;
      state.tvClubReturnModal = null;
      state.modal = "tvClubClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "overviewManagerProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "overviewManagerFile") {
      const t = currentTeam();
      state.cabinetTeamId = t.id;
      state.modalReturn = null;
      state.modal = "fileManager";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "officeManagerProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "overviewFixture") {
      const homeId = Number(el.dataset.home) || 0;
      const awayId = Number(el.dataset.away) || 0;
      const home = Engine.teamById(homeId);
      if (!home || !Engine.teamById(awayId)) return;
      state.tvFixtureHome = homeId;
      state.tvFixtureAway = awayId;
      state.tvFixtureRound = Number(el.dataset.round) || 1;
      state.tvFixtureDate = el.dataset.date || "";
      state.tvFixturePage = String(311 + Math.max(0, careerDivision(home.id) || 0));
      state.tvFixtureFromOverview = true;
      state.modal = "tvFixtureClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "overviewStadium") {
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modalReturn = null;
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "trainingPlayerDetail") {
      const id = Number(el.dataset.player) || 0;
      const p = findPlayerAny(id);
      if (!p) return;
      state.playerDetailId = id;
      state.modal = "playerDetailClassic";
      renderOverlay();
      return;
    }
    if (action === "tvFixture") {
      state.tvFixtureHome = Number(el.dataset.home) || 0;
      state.tvFixtureAway = Number(el.dataset.away) || 0;
      state.tvFixturePage = el.dataset.page || state.tvPage || "311";
      state.tvFixtureRound = Number(el.dataset.round)||null;
      state.tvFixtureDate = el.dataset.date||"";
      state.tvFixtureFromOverview = false;
      state.modal = "tvFixtureClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvFixtureClose") {
      state.tvFixtureFromOverview = false;
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvClubClose") {
      const back = state.tvClubReturnModal || null;
      state.tvClubReturnModal = null;
      state.tvClubFromOverview = false;
      state.modal = back;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvClubManager") {
      const teamId = Number(state.tvClubId) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = "tvClubClassic";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "managerProfileClose") {
      const back = state.managerProfileReturnModal || null;
      state.managerProfileReturnModal = null;
      state.stadiumReturnManagerProfile = false;
      state.modal = back;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "bankManagerProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = "bankManager";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "managerProfileLeagueRecord") {
      const t = (state.managerProfileTeamId != null && careerTeam(Number(state.managerProfileTeamId))) || currentTeam();
      if (![0, 1, 2, 3, 4].includes(Number(t.division))) return;
      state.tvClubId = t.id;
      state.tvClubPage = DIVISION_CODES[Number(t.division) || 0] || "341";
      state.tvClubFromOverview = false;
      state.tvClubReturnModal = "managerProfile";
      state.modal = "tvClubClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "clubFileLeagueRecord") {
      const team = (state.cabinetTeamId != null && Engine.teamById(Number(state.cabinetTeamId))) || currentTeam();
      state.tvClubId = team.id;
      state.tvClubPage = DIVISION_CODES[careerDivision(team.id) || 0] || "341";
      state.tvClubFromOverview = false;
      state.tvClubReturnModal = "fileClub";
      state.modal = "tvClubClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "clubFileProfile") {
      const team = (state.cabinetTeamId != null && Engine.teamById(Number(state.cabinetTeamId))) || currentTeam();
      state.managerProfileTeamId = team.id;
      state.managerProfileReturnModal = "fileClub";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "playersFileProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = "filePlayer";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "playersFileStadium") {
      const t = currentTeam();
      state.stadiumTeamId = t.id;
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modalReturn = "filePlayer";
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "clubFileStadium") {
      const team = (state.cabinetTeamId != null && Engine.teamById(Number(state.cabinetTeamId))) || currentTeam();
      state.stadiumTeamId = team.id;
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = true;
      state.stadiumReturnManagerProfile = false;
      state.stadiumReturnClubFile = true;
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "clubFileStadiumClose") {
      state.stadiumReturnClubFile = false;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modal = "fileClub";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "managerProfileStadium") {
      const t = (state.managerProfileTeamId != null && careerTeam(Number(state.managerProfileTeamId))) || currentTeam();
      state.stadiumTeamId = t.id;
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = true;
      state.stadiumReturnManagerProfile = true;
      state.modalReturn = "managerProfile";
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "managerProfileClubFile") {
      const t = (state.managerProfileTeamId != null && careerTeam(Number(state.managerProfileTeamId))) || currentTeam();
      state.cabinetTeamId = t.id;
      state.cabinetView = "records";
      state.modalReturn = "managerProfile";
      state.modal = "fileClub";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "managerProfileManagerFile") {
      const t = (state.managerProfileTeamId != null && careerTeam(Number(state.managerProfileTeamId))) || currentTeam();
      if (Number(t.id) !== Number(currentTeam().id)) return;
      state.modalReturn = "managerProfile";
      state.modal = "fileManager";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "managerProfileMiscFile") {
      const t = (state.managerProfileTeamId != null && careerTeam(Number(state.managerProfileTeamId))) || currentTeam();
      if (Number(t.id) !== Number(currentTeam().id)) return;
      state.modalReturn = "managerProfile";
      state.modal = "fileMisc";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "fileManagerProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = "fileManager";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "managerFileStadium") {
      const t = currentTeam();
      state.stadiumTeamId = t.id;
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modalReturn = "fileManager";
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "miscFileStadium") {
      const t = currentTeam();
      state.stadiumTeamId = t.id;
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modalReturn = "fileMisc";
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "miscFileProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = "fileMisc";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "trophyLeagueRecord") {
      const t = currentTeam();
      state.tvClubId = t.id;
      state.tvClubPage = DIVISION_CODES[Number(t.division) || 0] || "341";
      state.tvClubFromOverview = false;
      state.tvClubReturnModal = "trophies";
      state.modal = "tvClubClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "trophyStadium") {
      const t = currentTeam();
      state.stadiumTeamId = t.id;
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modalReturn = "trophies";
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "trophyProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = "trophies";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "staffProfileClose") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "staffManagerProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "trainingManagerProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "physioManagerProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "teamTrainingManagerProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = "teamTraining";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "scoutsManagerProfile") {
      const t = currentTeam();
      state.managerProfileTeamId = t.id;
      state.managerProfileReturnModal = null;
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "resultDetailClose") {
      state.resultDetailFromTv = false;
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "resultDetailStadium") {
      const t = currentTeam();
      const activePage = state.resultDetailFromTv ? (state.tvPage || "331") : (state.resultsPage || "341");
      const compIdx = Math.max(0, Number(activePage) - 331);
      const rows = resultRowsForDivision(compIdx, t);
      const r = rows[Number(state.resultDetailIndex) || 0] || rows[0];
      if (!r) return;
      state.stadiumTeamId = r.homeId != null ? r.homeId : t.id;
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = true;
      state.stadiumReturnManagerProfile = false;
      state.stadiumReturnResultDetail = true;
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "resultDetailStadiumClose") {
      state.stadiumReturnResultDetail = false;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modal = "resultDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "resultDetailTeamProfile") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = "resultDetailClassic";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "fixtureDetailTeamProfile") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = "fixtureDetailClassic";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvFixtureTeamProfile") {
      const teamId = Number(el.dataset.team) || 0;
      if (!Engine.teamById(teamId)) return;
      state.managerProfileTeamId = teamId;
      state.managerProfileReturnModal = "tvFixtureClassic";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "teletextPage" || action === "division") {
      const page=Number(el.dataset.page || el.dataset.div);
      if(page>=317 && page<=321 || page===346) {
        showCup(page===346?"ec":["fa","lc","ec","cw","ue"][page-317]);
        if(page===346 && state.modal==="cupBoard") {state.cupMode="groups";renderOverlay();}
        return;
      }
    }
    if (action==="tvScroll") {
      state.tvIndex=Number(el.dataset.index);
      renderOverlay();
      return;
    }
    if (action === "teletextPage") {
      state.tvIndex=null;
      state.tvPage = el.dataset.page || "341";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action.startsWith("shop") && state.modal==="shop") {
      const {ground,shop,all,current,outlets,items}=shopSelection();
      const direction=Number(el.dataset.dir), name=el.dataset.item;
      if (action==="shopFocus") shop.focus=name;
      if (action==="shopPrice") {
        const standard=Engine.PRODUCTS[name][1];
        const price=ground.prices?.[outlets.find(o=>Engine.OUTLETS[o.id].includes(name)).key]?.[name]??standard;
        ground.prices ||= {};
        for (const o of outlets) if (Engine.OUTLETS[o.id].includes(name)) {
          (ground.prices[o.key] ||= {})[name]=Math.max(5,Math.min(9995,price+direction*(standard>=500?50:5)));
        }
        shop.focus=name;
      }
      if (action==="shopScroll") shop.offset=Math.max(0,Math.min(items.length-6,shop.offset+direction));
      if (["shopScope","shopAll","shopCycle"].includes(action)) {
        shop.offset=0;
        if (action==="shopScope") shop.scope=shop.scope==="one"?"type":"one";
        if (action==="shopAll") shop.scope="all";
        if (action==="shopCycle") {
          const list=shop.scope==="one"?all:[null,...all.filter((o,i)=>all.findIndex(x=>o.id===x.id)===i)];
          const index=shop.scope==="all"?0:list.findIndex(o=>o && (shop.scope==="one"?current.key===o.key:current.id===o.id));
          const next=list[(index+direction+list.length)%list.length];
          if (next) shop.key=next.key;
          if (shop.scope!=="one") shop.scope=next?"type":"all";
        }
      }
      renderOverlay();return;
    }
    if (action === "groundStats" || action === "closeGroundStats") {
      state.modal = action === "groundStats" ? "groundStats" : null;
      renderOverlay();
      return;
    }
    if (action === "groundChoice") {
      const dir = Number(el.dataset.dir), index = state.groundSelectedStand ?? 0;
      if (el.dataset.key === "stand") {
        const n = Engine.GROUND_STANDS.length;
        state.groundSelectedStand = (index+n+dir)%n;
        state.groundChange = null;
      } else {
        const kind = el.dataset.key === "cover" ? "cover" : dir>0 ? "upgrade" : "demolish";
        state.groundChange = state.groundChange === kind || !Engine.standOptions(state.game,index)[kind] ? null : kind;
      }
      renderOverlay();
      return;
    }
    if (action === "groundRemove") {
      if (!state.game.ground.buildings?.length) { showToast("There are no new buildings to demolish"); return; }
      state.groundPanel = "remove";
      renderOverlay();
      showToast("Select a building you placed to demolish it");
      return;
    }
    if (action === "groundStand") {
      const index = Number(el.dataset.stand);
      const kind = el.dataset.kind;
      const info = Engine.standOptions(state.game, index);
      if (!info) return;
      const plan = kind === "upgrade" ? info.upgrade : kind === "cover" ? info.cover : kind === "demolish" ? info.demolish : null;
      if (!plan) {
        if (info.def.corner && !info.unlocked) {
          const reqs = info.def.requires.map((k) => Engine.GROUND_STANDS[k].name).join(" + ");
          showToast(`Corners require ${reqs} to be covered 10,000 all-seaters first`);
        } else {
          showToast("No further improvement available for this section");
        }
        return;
      }
      const currentCap = Engine.groundCapacity(state.game.ground);
      const newCapDuring = plan.weeks > 0 ? currentCap - (info.cap || 0) : currentCap + ((plan.cap || 0) - (info.cap || 0));
      let warning = "";
      if (plan.weeks > 0 && newCapDuring < currentCap) {
        warning = `Capacity will be reduced to ${newCapDuring.toLocaleString("en-GB")} while construction takes place (${plan.weeks} week${plan.weeks === 1 ? "" : "s"}).`;
      } else if (plan.weeks > 0 && info.cap === 0) {
        warning = `New capacity of ${(plan.cap || 0).toLocaleString("en-GB")} will come into use after ${plan.weeks} week${plan.weeks === 1 ? "" : "s"}.`;
      }
      state.groundConfirm = {
        kind: "stand",
        standIndex: index,
        action: kind,
        label: `${info.def.name}: ${plan.label}`,
        cost: plan.cost || 0,
        weeks: plan.weeks || 0,
        warning
      };
      state.modal = "groundConfirm";
      renderOverlay();
      return;
    }
    if (action === "groundFacility") {
      const facId = el.dataset.facility;
      const def = (Engine.GROUND_FACILITIES || []).find((f) => f.id === facId);
      if (!def) return;
      const ground = Engine.ensureGround(state.game);
      const count = Number(ground.facilities[facId]) || 0;
      if (Number.isFinite(def.limit) && count >= def.limit) {
        showToast(`You cannot build any more ${def.id === "carParks" ? "car parks" : def.name.toLowerCase()}`);
        return;
      }
      if ((state.game.finances.balance || 0) < def.cost) {
        showToast(def.id === "road" ? "You cannot afford to lay a road" : "You cannot afford this building");
        return;
      }
      if (state.groundPanel === "plot" && state.groundPlot) {
        const info = groundPlacementInfo(facId, state.groundPlot.row, state.groundPlot.col, state.groundRotation);
        if (!info.ok) {
          showToast(info.error || "You cannot build there");
          return;
        }
        state.groundConfirm = {
          kind: "facility",
          facilityId: facId,
          placement: { row: state.groundPlot.row, col: state.groundPlot.col, rotation: state.groundRotation },
          label: `Build ${def.name} (${def.cells} tile${def.cells === 1 ? "" : "s"} at ${money(def.perTile)} per tile)`,
          cost: def.cost,
          weeks: Engine.facilityWeeks(def),
          warning: ""
        };
        state.groundBuildId = null;
        state.groundPlot = null;
        state.modal = "groundConfirm";
        renderOverlay();
        return;
      }
      state.groundBuildId = facId;
      state.groundPanel = "build";
      state.groundSelectedStand = null;
      state.groundSelectedBuilding = null;
      state.groundTemplateInfo = null;
      state.groundPlot = null;
      renderOverlay();
      showToast(`${def.name} selected — click a free patch of grass to place it`);
      return;
    }
    if (action === "groundPanel") {
      const panel = el.dataset.panel === "stands" ? "stands" : "build";
      state.groundChange = null;
      state.groundPanel = state.groundPanel === panel ? null : panel;
      state.groundBuildId = null;
      state.groundPlot = null;
      state.groundSelectedStand = null;
      state.groundSelectedBuilding = null;
      state.groundTemplateInfo = null;
      renderOverlay();
      return;
    }
    if (action === "groundClosePanel") {
      state.groundChange = null;
      state.groundPanel = null;
      state.groundBuildId = null;
      state.groundPlot = null;
      state.groundSelectedStand = null;
      state.groundSelectedBuilding = null;
      state.groundTemplateInfo = null;
      renderOverlay();
      return;
    }
    if (action === "groundSelectStand") {
      state.groundSelectedStand = Number(el.dataset.stand);
      state.groundSelectedBuilding = null;
      state.groundTemplateInfo = null;
      state.groundPlot = null;
      state.groundBuildId = null;
      state.groundPanel = "stand";
      renderOverlay();
      return;
    }
    if (action === "groundRotate") {
      state.groundRotation = (((Number(state.groundRotation) || 0) + 1) % 4);
      renderOverlay();
      showToast(`Orientation ${state.groundRotation * 90}°`);
      return;
    }
    if (action === "groundCancelBuild") {
      state.groundBuildId = null;
      state.groundPlot = null;
      state.groundPanel = "build";
      renderOverlay();
      showToast("Building placement cancelled");
      return;
    }
    if (action === "groundDemolishBuilding") {
      askGroundDemolition(el.dataset.building);
      return;
    }
    if (action === "cancelGroundConfirm") {
      state.modal = null;
      state.groundConfirm = null;
      renderOverlay();
      return;
    }
    if (action === "confirmGround") {
      const c = state.groundConfirm;
      if (!c) { state.modal = null; renderOverlay(); return; }
      let res;
      if (c.kind === "stand") res = Engine.applyStandChange(state.game, c.standIndex, c.action);
      else if (c.kind === "remove") res = Engine.demolishFacility(state.game,c.id);
      else res = Engine.applyFacilityBuild(state.game, c.facilityId, c.placement || null);
      state.modal = null;
      state.groundConfirm = null;
      if (!res.ok) {
        renderOverlay();
        showToast(res.error || "Unable to complete the work");
        return;
      }
      playSfx("TURN.WAV");
      state.groundChange = null;
      if (c.kind === "remove") {
        state.groundSelectedBuilding = null;
        state.groundPanel = "build";
        renderOverlay();
        showToast("Building demolished");
        return;
      }
      if (c.kind === "facility") {
        state.groundBuildId = null;
        state.groundPlot = null;
        state.groundSelectedBuilding = res.placement ? res.placement.id : null;
        state.groundSelectedStand = null;
        state.groundPanel = res.placement ? "building" : "build";
      }
      renderOverlay();
      showToast(c.kind === "facility"
        ? res.placement?.weeks ? siteLabel(res.placement) : `${res.facility.name} built (${res.count}${Number.isFinite(res.facility.limit) ? " / " + res.facility.limit : ""})`
        : `${c.label} started`);
      return;
    }
    if (action === "slot") {
      state.tacticSlot = Number(el.dataset.slot);
      renderOverlay();
      return;
    }
    if (action === "autoLineup") {
      state.modal = "autoLineupClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "autoLineupApply") {
      Engine.autoLineup(state.game);
      state.tacticSlot = 0;
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      showToast("Best XI selected");
      return;
    }
    if (action === "autoLineupCancel") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "pickPlayer") {
      const ids = Engine.getLineup(state.game, currentTeam().id).map((p) => p.id);
      const slot = Math.max(0, Math.min(10, Number(state.tacticSlot) || 0));
      const playerId = Number(el.dataset.player);
      const pst = state.game.playerState ? state.game.playerState[playerId] : null;
      if (pst && Number(pst.injuredWeeks) > 0) { showToast("Player is injured"); return; }
      if (pst && Number(pst.suspendedWeeks) > 0) { showToast("Player is suspended"); return; }
      const existing = ids.indexOf(playerId);
      if (existing >= 0) {
        if (existing !== slot) {
          const tmp = ids[existing]; ids[existing] = ids[slot]; ids[slot] = tmp;
        }
      } else {
        ids[slot] = playerId;
      }
      if (Engine.setLineup(state.game, ids)) {
        renderOverlay();
        showToast("Lineup updated");
      } else {
        showToast("Invalid lineup");
      }
      return;
    }
    if (action === "saveTeamEdit") {
      const {players, ...team} = editDraft;
      custom.teams[state.teamId] = team;
      Object.assign(custom.players,players);
      applyCustomData(custom);
      state.game = Engine.createGame(state.teamId);
      state.game.managerName = state.managerName;
      state.modal = null;
      renderOverlay();
      return;
    }
    if (action === "saveTacticNamed") {
      const input = overlay.querySelector("#tacticSaveName");
      const name = ((input && input.value) || "").trim().slice(0, 24) || `Tactics ${Object.keys(state.game.tactics.saved || {}).length + 1}`;
      if (!state.game.tactics.saved) state.game.tactics.saved = {};
      state.game.tactics.saved[name] = {
        boards: structuredClone(state.game.tactics.boards||{}),
        formation: state.game.tactics.formation,
        mentality: state.game.tactics.mentality,
        lineup: Array.isArray(state.game.tactics.lineup) ? state.game.tactics.lineup.slice() : null
      };
      renderOverlay();
      showToast("Tactics saved: " + name);
      return;
    }
    if (action === "loadTacticNamed") {
      const name = el.dataset.name || "";
      const entry = state.game.tactics && state.game.tactics.saved ? state.game.tactics.saved[name] : null;
      if (!entry) { showToast("Saved tactics not found"); return; }
      state.tacticLoadName = name;
      state.modal = "tacticLoadClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "loadTacticConfirm") {
      const name = state.tacticLoadName || "";
      const entry = state.game.tactics && state.game.tactics.saved ? state.game.tactics.saved[name] : null;
      if (!entry) { showToast("Saved tactics not found"); return; }
      state.game.tactics.boards=structuredClone(entry.boards||{});
      state.boardHistory=[];
      if (entry.formation) Engine.setFormation(state.game, entry.formation);
      if (entry.mentality) Engine.setMentality(state.game, entry.mentality);
      if (Array.isArray(entry.lineup)) Engine.setLineup(state.game, entry.lineup);
      state.tacticLoadName = null;
      state.modal = null;
      renderOverlay();
      showToast("Tactics loaded: " + name);
      return;
    }
    if (action === "loadTacticCancel") {
      state.tacticLoadName = null;
      state.modal = "saveTactics";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "deleteTacticNamed") {
      const name = el.dataset.name || "";
      if (!(state.game.tactics && state.game.tactics.saved && state.game.tactics.saved[name])) return;
      state.tacticDeleteName = name;
      state.modal = "tacticDeleteClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "deleteTacticConfirm") {
      const name = state.tacticDeleteName || "";
      if (state.game.tactics && state.game.tactics.saved && state.game.tactics.saved[name]) {
        delete state.game.tactics.saved[name];
        state.modal = "saveTactics";
        state.tacticDeleteName = null;
        playSfx("PAPER.WAV");
        renderOverlay();
        showToast("Tactics deleted: " + name);
      }
      return;
    }
    if (action === "deleteTacticCancel") {
      state.tacticDeleteName = null;
      state.modal = "saveTactics";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "bankBorrow") {
      const amount = Number(el.dataset.amount) || 50000;
      const result = Engine.borrowLoan(state.game, amount);
      if (!result.ok) {
        showToast(result.error || "Loan request refused");
        return;
      }
      playSfx("TILL.WAV");
      state.modal = "bankLoan";
      renderOverlay();
      showToast("Borrowed " + money(amount));
      return;
    }
    if (action === "bankRepay") {
      const amount = Number(el.dataset.amount) || 50000;
      const result = Engine.repayLoan(state.game, amount);
      if (!result.ok) {
        showToast(result.error || "Repayment refused");
        return;
      }
      playSfx("TILL.WAV");
      state.modal = "bankLoan";
      renderOverlay();
      showToast("Repaid " + money(amount));
      return;
    }
    if (action === "bankODDelta") {
      const fin = Engine.normalizeFinance(state.game);
      const delta = Number(el.dataset.delta) || 0;
      const result = Engine.setOverdraftLimit(state.game, (Number(fin.overdraftLimit) || 0) + delta);
      if (!result.ok) {
        showToast(result.error || "Overdraft request refused");
        return;
      }
      playSfx("TURN.WAV");
      state.modal = "bankOverdraft";
      renderOverlay();
      showToast(result.message || "Overdraft limit updated");
      return;
    }
    if (action === "bankTransfer") {
      const dir = el.dataset.dir;
      const amount = Number(el.dataset.amount) || 10000;
      const result = Engine.transferDeposit(state.game, dir, amount);
      if (!result.ok) {
        showToast(result.error || "Transfer refused");
        return;
      }
      playSfx("TURN.WAV");
      state.modal = "bankDeposit";
      renderOverlay();
      showToast(result.message || "Transfer made today");
      return;
    }
    if (action === "openAccounts") {
      state.accountsPeriod = el.dataset.period === "season" ? "season" : "week";
      state.modal = null;
      setScreen("accounts", state.accountsPeriod === "season" ? "Yearly Accounts" : "Weekly Accounts");
      return;
    }
    if (action === "cupOpen" || action === "cupPick") {
      showCup(el.dataset.value);
      return;
    }
    if (action === "cupMode" || action === "cupStep") {
      state.cupMode=action==="cupStep"?"round":el.dataset.value;
      if(action==="cupStep") state.cupIndex+=Number(el.dataset.value);
      renderOverlay();
      return;
    }
    if (action === "fixtureRow") {
      const { rows } = fixtureDisplayRows();
      const idx = Number(el.dataset.index) || 0;
      if (!rows[idx]) return;
      if (rows[idx].pending) {showToast("Draw pending");return;}
      state.fixtureDetailIndex = idx;
      state.modal = "fixtureDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "fixtureDetailClose") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "fixtureDetailStadium") {
      const { rows } = fixtureDisplayRows();
      const r = rows[Number(state.fixtureDetailIndex) || 0] || rows[0];
      if (!r) return;
      state.stadiumTeamId = r.homeId != null ? r.homeId : currentTeam().id;
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = true;
      state.stadiumReturnManagerProfile = false;
      state.stadiumReturnFixtureDetail = true;
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "fixtureDetailStadiumClose") {
      state.stadiumReturnFixtureDetail = false;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modal = "fixtureDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "accountRow") {
      const period = state.accountsPeriod === "season" ? "season" : "week";
      const ledger = Engine.getAccountsLedger(state.game, period);
      const idx = Number(el.dataset.index) || 0;
      if (!ledger.rows[idx]) return;
      state.accountEntryIndex = idx;
      state.modal = "accountEntryClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "accountEntryClose") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "nextNotice") {
      const notices = officeNotices();
      state.noticeIndex = notices.length ? ((Number(state.noticeIndex) || 0) + 1) % notices.length : 0;
      playSfx("PAPER.WAV");
      renderOverlay();
      return;
    }
    if (action === "prevNotice") {
      const notices = officeNotices();
      state.noticeIndex = notices.length ? ((Number(state.noticeIndex) || 0) - 1 + notices.length) % notices.length : 0;
      playSfx("PAPER.WAV");
      renderOverlay();
      return;
    }
    if (action==="viewSaleOffers") {
      const index=officeFaxes().findIndex(f=>f.bid?.playerId===Number(el.dataset.player));
      if (index<0) return;
      state.modalReturn="transferSellClassic";
      state.modal="faxViewer";
      state.faxIndex=index;
      renderOverlay();
      return;
    }
    if (action==="saleReply") {
      const {bid:id,choice}=el.dataset;
      const bid=state.game.transferOffers.find(o=>o.id===id);
      if (!bid || state.modal!=="faxViewer") return;
      if (choice==="view") {
        state.playerDetailId=bid.playerId;
        state.playerDetailReturnModal="faxViewer";
        state.modal="playerDetailClassic";
        renderOverlay();
        return;
      }
      const result=Engine.replyToOffer(state.game,id,choice);
      if (result.ok) {
        if (choice==="accept" || result.tribunal) state.faxIndex=0;
        if (!officeFaxes().length) closeCurrentModal();
        else renderOverlay();
        renderToolbar();
      }
      showToast(result.message || result.error);
      return;
    }
    if (action === "nextFax") {
      const faxes = officeFaxes();
      state.faxIndex = faxes.length ? ((Number(state.faxIndex) || 0) + 1) % faxes.length : 0;
      playSfx("FAX.WAV");
      renderOverlay();
      return;
    }
    if (action === "prevFax") {
      const faxes = officeFaxes();
      state.faxIndex = faxes.length ? ((Number(state.faxIndex) || 0) - 1 + faxes.length) % faxes.length : 0;
      playSfx("FAX.WAV");
      renderOverlay();
      return;
    }
    if (action === "faxMenuGo") {
      const target = el.dataset.target || "";
      if (target === "viewFaxes") {
        state.faxIndex = 0;
        state.modalReturn = "fax";
        state.modal = "faxViewer";
        if (officeFaxes().length) playSfx("FAX.WAV");
        renderOverlay();
        return;
      }
      if (target === "exit") {
        state.modal = null;
        renderOverlay();
        return;
      }
      if (target === "transferList") {
        setScreen("transfers", "Transfer list");
        return;
      }
      if (target === "approachPlayer") {
        setScreen("transfers", "Approach player / transfers");
        return;
      }
      if (target === "arrangeFriendlies") {
        state.modal = "arrangeFriendlies";
        state.friendlyScroll = 0;
        state.friendlySelected = null;
        state.friendlyVenue = state.friendlyVenue === "A" ? "A" : "H";
        renderOverlay();
        return;
      }
      if (target === "loanList") {
        state.modal = "loanList";
        state.loanListScroll = 0;
        state.loanListSelected = null;
        renderOverlay();
        return;
      }
      return;
    }
    if (action==="phoneMenuGo" || (state.modal==="bungClub" && action==="cabChoose")) {
      if (action==="phoneMenuGo") {
        state.phoneKind=el.dataset.target;
        state.phoneClub=null;
        if (state.phoneKind==="bung") {
          state.cabGroup=careerDivision(state.game.teamId);
          state.modal="bungClub";
          renderOverlay();
          return;
        }
      } else state.phoneClub=Number(el.dataset.team);
      state.phoneQuote=Engine.phoneQuote(state.game,state.phoneKind,state.phoneClub);
      state.phoneReply=state.phoneQuote.error;
      state.modal=state.phoneReply?"phoneReply":"bet";
      state.betStake=state.betType=0;
      renderOverlay();
      return;
    }
    if (["betStake","betType","betPlace"].includes(action) && state.modal==="bet") {
      const field=overlay.querySelector(".dos-bet input");
      const stake=/^[0-9]{1,8}$/.test(field.value)?Number(field.value):0;
      state.betStake=Math.min(99999999,Math.max(0,stake+Number(el.dataset.delta||0)));
      if (action==="betType") state.betType=Number(el.dataset.type);
      if (action==="betPlace") {
        if (!stake) {field.focus();return;}
        const result=Engine.phoneOffer(state.game,state.phoneKind,stake,state.betType,state.phoneClub);
        if (result.ok && state.phoneKind==="bet") {
          state.modal=null;
          showToast("Bet placed: "+money(stake));
        } else {
          state.phoneReply=result.error || result.message;
          state.modal="phoneReply";
        }
      }
      renderOverlay();
      return;
    }
    if (action === "loanListSelect") {
      state.loanListSelected = Number(el.dataset.player) || 0;
      renderOverlay();
      return;
    }
    if (action === "loanListScroll") {
      const dir = Number(el.dataset.dir) || 0;
      state.loanListScroll = Math.max(0, (Number(state.loanListScroll) || 0) + dir * 18);
      renderOverlay();
      return;
    }
    if (action === "loanSign") {
      const result = Engine.borrowPlayer(state.game,state.loanEnquiryId,state.loanRounds);
      if (!result.ok) { showToast(result.error); return; }
      state.modal = "loanList";
      renderOverlay();
      showToast("Loan agreed for "+result.remaining+" league rounds");
      return;
    }
    if (action === "loanListView") {
      const p = findPlayerAny(state.loanListSelected);
      if (!p) {
        showToast("Select a player first");
        return;
      }
      state.playerDetailId = p.id;
      state.playerDetailFromLoanList = true;
      state.modal = "playerDetailClassic";

      renderOverlay();
      return;
    }
    if (action === "loanListEnquire" || action === "loanListApproach") {
      const p = findPlayerAny(state.loanListSelected);
      if (!p) {
        showToast("Select a player first");
        return;
      }
      state.loanRounds = 4;
      state.loanEnquiryId = p.id;
      state.modal = "loanEnquiryClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "loanEnquiryClose") {
      state.modal = "loanList";
      state.loanEnquiryId = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "loanEnquiryViewPlayer") {
      const id = Number(state.loanEnquiryId) || 0;
      if (!findPlayerAny(id)) return;
      state.playerDetailId = id;
      state.playerDetailReturnModal = "loanEnquiryClassic";
      state.modal = "playerDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "friendlySelect") {
      state.friendlySelected = Number(el.dataset.team) || 0;
      renderOverlay();
      return;
    }
    if (action === "friendlyScroll") {
      const dir = Number(el.dataset.dir) || 0;
      state.friendlyScroll = Math.max(0, (Number(state.friendlyScroll) || 0) + dir * 18);
      renderOverlay();
      return;
    }
    if (action === "friendlyVenue") {
      state.friendlyVenue = el.dataset.venue === "A" ? "A" : "H";
      renderOverlay();
      return;
    }
    if (action === "friendlyStadium") {
      const opp = state.friendlySelected==null?null:Engine.teamById(state.friendlySelected);
      if (!opp) {
        showToast("Select an opponent first");
        return;
      }
      state.stadiumTeamId = opp.id;
      state.stadiumFromFriendly = true;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "friendlyStadiumClose") {
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = false;
      state.stadiumReturnManagerProfile = false;
      state.modal = "arrangeFriendlies";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tvClubStadium") {
      const teamId = Number(state.tvClubId) || 0;
      if (!Engine.teamById(teamId)) return;
      state.stadiumTeamId = teamId;
      state.stadiumFromFriendly = false;
      state.stadiumFromClubRecord = true;
      state.stadiumReturnManagerProfile = false;
      state.modal = "stadiumInfo";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "clubRecordStadiumClose") {
      state.stadiumFromClubRecord = false;
      state.stadiumFromFriendly = false;
      state.stadiumReturnManagerProfile = false;
      state.modal = "tvClubClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "friendlyArrange") {
      const {fixture,error}=Engine.arrangeFriendly(state.game,state.friendlySelected,state.friendlyVenue);
      if (error) showToast(error);
      else {
        renderToolbar();
        renderOverlay();
        showToast("Friendly arranged: "+Engine.formatDate(fixture.date));
      }
      return;
    }
    if (action === "setPieceSelect") {
      state.setPieceSel = Number(el.dataset.index) || 0;
      renderOverlay();
      return;
    }
    if (action === "setPieceRoutine") {
      const tactics = state.game.tactics || {};
      if (!tactics.setPieces) tactics.setPieces = {};
      const keys = ["fkLeft", "fkCentre", "fkRight", "cornerLeft", "cornerRight", "penalty", "throwIn"];
      const sel = Math.max(0, Math.min(keys.length - 1, Number(state.setPieceSel) || 0));
      tactics.setPieces[keys[sel]] = el.dataset.routine || "";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "setPieceReset") {
      state.game.tactics.setPieces = {
        fkLeft: "Far Post", fkCentre: "Direct Shot", fkRight: "Cross",
        cornerLeft: "Near Post", cornerRight: "Far Post", penalty: "Right", throwIn: "Short"
      };
      playSfx("TURN.WAV");
      renderOverlay();
      showToast("Set-piece routines reset");
      return;
    }
    if (action === "setPieceSave") {
      playSfx("TURN.WAV");
      state.modal = null;
      renderOverlay();
      showToast("Set-piece routines saved");
      return;
    }
    if (action === "chooseFile") {
      overlay.querySelector("#customDataName").value = el.textContent;
      return;
    }
    if (action === "customFileAction") {
      const field = overlay.querySelector("#customDataName");
      const name = cleanLabel(field.value,"",24);
      const op = el.dataset.op;
      if (!name) {field.focus();showToast("Enter or select a file name");return;}
      const files = customFiles();
      const index = files.findIndex(f=>f.name.toLowerCase()===name.toLowerCase());
      const original = name.toLowerCase() === "default";
      if (op === "load") {
        if (!original && index<0) {showToast("Select a saved file");return;}
        applyCustomData(original ? null : files[index].data);
        state.game = Engine.createGame(state.teamId);
        state.game.managerName = state.managerName;
        state.modal = null;
      } else {
        if (original) {showToast("Default is read-only");return;}
        if (op === "delete") {
          if (index<0 || !window.confirm("Delete "+name+"?")) return;
          files.splice(index,1);
        } else {
          if (index>=0 && !window.confirm("Replace "+name+"?")) return;
          files[index<0 ? files.length : index] = {name,data:custom};
        }
        try { localStorage.setItem(CUSTOM_KEY,JSON.stringify(files)); }
        catch {showToast("Browser storage unavailable. No changes saved.");return;}
      }
      renderOverlay();
      playSfx("FILING.WAV");
      showToast(({load:"Loaded ",delete:"Deleted ",save:"Saved "})[op] + name);
      return;
    }
    if (action === "cabView") {
      state.cabView = el.dataset.view;
      renderOverlay();
      return;
    }
    if (action === "cabSelectPlayer") {
      state.modal = "cabDetails";
      state.cabinetPlayerId = Number(el.dataset.player);
      renderOverlay();
      return;
    }
    if (action === "cabPlayerAction") {
      const { states, selected } = cabinetPlayerData();
      if (!selected) return;
      const what = el.dataset.do;
      state.cabPlayerAction = { playerId: selected.id, do: what };
      state.cabPlayerReturnModal = "cabDetails";
      state.modal = "cabPlayerActionClassic";
      renderOverlay();
      return;
    }
    if (action === "playerDetailAction") {
      const allPlayers = (DATA.players || []).concat((state.game && state.game.newPlayers) || []);
      const p = allPlayers.find((x) => Number(x.id) === Number(state.playerDetailId ?? state.transferSelected));
      if (!p) return;
      state.cabinetPlayerId = p.id;
      state.cabPlayerAction = { playerId: p.id, do: el.dataset.do || "contract" };
      state.cabPlayerReturnModal = "playerDetailClassic";
      state.modal = "cabPlayerActionClassic";
      playSfx("FILING.WAV");
      renderOverlay();
      return;
    }
    if (action === "playerDetailManager") {
      const allPlayers = (DATA.players || []).concat((state.game && state.game.newPlayers) || []);
      const p = allPlayers.find((x) => Number(x.id) === Number(state.playerDetailId ?? state.transferSelected));
      if (!p || !Engine.teamById(p.club)) return;
      state.managerProfileTeamId = Number(p.club);
      state.managerProfileReturnModal = "playerDetailClassic";
      state.modal = "managerProfile";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "cancelCabPlayerAction") {
      state.modal = state.cabPlayerReturnModal || "filePlayer";
      state.cabPlayerReturnModal = null;
      state.cabPlayerAction = null;
      renderOverlay();
      return;
    }
    if (action === "confirmCabPlayerAction") {
      const { states, selected } = cabinetPlayerData();
      if (!selected) return;
      const st = states[selected.id] || (states[selected.id] = {});
      const what = (state.cabPlayerAction && state.cabPlayerAction.do) || "contract";
      if (st.loan && ["contract","list"].includes(what)) { showToast("Player on loan"); return; }
      if (what === "contract") {
        const baseWage = st.wage ?? playerWage(selected);
        state.contractOffer = {
          playerId: selected.id,
          baseWage,
          wage: wageDemand(selected),
          years: 3
        };
        state.modal = "contractOfferClassic";
        playSfx("TURN.WAV");
        renderOverlay();
        return;
      } else if (what === "list") {
        if (!Engine.setTransferListed(state.game,selected.id,!st.listed)) { showToast("Player unavailable"); return; }
        renderToolbar();
        showToast(st.listed ? `${selected.surname} placed on the transfer list` : `${selected.surname} removed from the transfer list`);
      } else if (what === "insurance") {
        st.insured = !st.insured;
        showToast(st.insured ? `${selected.surname} insured` : `${selected.surname} uninsured`);
      } else if (what === "approach") {
        state.cabPlayerAction = null;
        state.modal = null;
        setScreen("transfers", "Approach player / transfers");
        return;
      }
      state.cabPlayerAction = null;
      state.modal = state.cabPlayerReturnModal || "filePlayer";
      state.cabPlayerReturnModal = null;
      playSfx("FILING.WAV");
      renderOverlay();
      return;
    }
    if (action === "contractOfferWage") {
      if (state.contractOffer) {
        const dir = Number(el.dataset.dir) < 0 ? -1 : 1;
        const minWage = 10;
        const maxWage = Math.max(200000,state.contractOffer.baseWage*4);
        state.contractOffer.wage = Math.max(minWage, Math.min(maxWage, (Number(state.contractOffer.wage) || minWage) + dir * (state.contractOffer.baseWage<1000 ? 10 : 500)));
        playSfx("TURN.WAV");
        renderOverlay();
      }
      return;
    }
    if (action === "contractOfferYears") {
      if (state.contractOffer) {
        state.contractOffer.years = Math.max(1, Math.min(5, Number(el.dataset.years) || 1));
        playSfx("TURN.WAV");
        renderOverlay();
      }
      return;
    }
    if (action === "contractOfferConfirm") {
      const offer = state.contractOffer || {};
      const result = Engine.renewContract(state.game,offer.playerId,offer.wage,offer.years);
      if (!result.ok) {
        if (result.counter) offer.wage = result.counter;
        renderOverlay();
        showToast(result.error);
        return;
      }
      renderToolbar();
      showToast("Contract signed");
      state.contractOffer = null;
      state.cabPlayerAction = null;
      state.modal = state.cabPlayerReturnModal || "playerDetailClassic";
      state.cabPlayerReturnModal = null;
      playSfx("FILING.WAV");
      renderOverlay();
      return;
    }
    if (action === "contractOfferCancel") {
      state.contractOffer = null;
      state.cabPlayerAction = null;
      state.modal = state.cabPlayerReturnModal || "playerDetailClassic";
      state.cabPlayerReturnModal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "cabinetView") {
      state.cabinetView = el.dataset.view || "records";
      renderOverlay();
      return;
    }
    if (action === "cabinetSelectTeam" || action === "cabGroup" || action === "cabChoose") {
      if (action === "cabChoose") {
        state.cabinetTeamId = Number(el.dataset.team);
        state.cabinetView = "records";
      } else {
        if (action === "cabinetSelectTeam") {
          const team = careerTeam(state.cabinetTeamId) || currentTeam();
          state.cabGroup = DIVISION_NAMES[team.division] ? team.division :
            5 + Math.floor(DATA.teams.filter(t=>!DIVISION_NAMES[t.division]).findIndex(t=>t.id===team.id)/24);
        } else state.cabGroup += Number(el.dataset.dir);
        state.cabinetView = "teams";
      }
      renderOverlay();
      return;
    }
    if (action === "playVideo") {
      const key = el.dataset.movie || "intro";
      if (!ORIGINAL_MOVIES.some((m) => m.key === key)) return;
      stopSpeech();
      stopMusic();
      state.movieKey = key;
      state.modalReturn = state.modal && state.modal !== "video" ? state.modal : null;
      state.modal = "video";
      renderOverlay();
      return;
    }
    if (action === "playMusicTrack") {
      const track = Number(el.dataset.track) || 0;
      stopMusic();
      musicIndex = ((track % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
      try { loadMusicTrack(); } catch (_) { /* ignore */ }
      state.options.music = true;
      updateMusicButton();
      startMusic();
      showToast("Playing " + MUSIC_TRACK_LABELS[musicIndex]);
      return;
    }
    if (action === "nextMusicTrack") {
      stopMusic();
      musicIndex = (musicIndex + 1) % MUSIC_TRACKS.length;
      try { loadMusicTrack(); } catch (_) { /* ignore */ }
      state.options.music = true;
      updateMusicButton();
      startMusic();
      showToast("Playing " + MUSIC_TRACK_LABELS[musicIndex]);
      return;
    }
    if (action === "playSpeechSample") {
      const group = el.dataset.group || "D";
      const arr = (SPEECH_DATA.groups && SPEECH_DATA.groups[group]) || [];
      if (arr.length) {
        const idx = ((Number(speechSamplePos[group]) || 0) % arr.length + arr.length) % arr.length;
        speechSamplePos[group] = idx + 1;
        if (!state.options.speech) state.options.speech = true;
        playSpeechFile(arr[idx]);
        showToast(`${group} speech sample ${idx + 1}/${arr.length}`);
      }
      return;
    }
    if (action === "nextChairmanSpeech") {
      const lines = SPEECH_DATA.chairman || [];
      if (lines.length) state.speechIndex = ((Number(state.speechIndex) || 0) + 1) % lines.length;
      playChairmanSpeech();
      renderOverlay();
      return;
    }
    if (action === "playChairmanSpeech") {
      playChairmanSpeech();
      return;
    }
    if (action === "nextBankSpeech") {
      const lines = SPEECH_DATA.bank || [];
      if (lines.length) state.bankIndex = ((Number(state.bankIndex) || 0) + 1) % lines.length;
      playBankSpeech();
      renderOverlay();
      return;
    }
    if (action === "playBankSpeech") {
      playBankSpeech();
      return;
    }
    if (action === "liveMenu") {
      stopLiveTimer();
      state.modal = el.dataset.menu || null;
      renderOverlay();
      return;
    }
    if (action === "liveTactic") {
      if (el.dataset.label) Engine.setFormation(state.game, el.dataset.label);
      state.game.tactics.mentality = state.game.tactics.mentality || "balanced";
      renderOverlay();
      showToast("Formation: " + state.game.tactics.formation);
      return;
    }
    if (action === "liveTacticPick") {
      state.liveTacticsFormation = ["4 4 2", "4 3 3", "3 5 2", "5 3 2", "4 5 1", "3 4 3"].includes(el.dataset.label) ? el.dataset.label : state.game.tactics.formation;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "liveTacticMentalityPick") {
      state.liveTacticsMentality = ["defensive", "balanced", "attacking"].includes(el.dataset.label) ? el.dataset.label : state.game.tactics.mentality;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "liveTacticsApply") {
      const formation = ["4 4 2", "4 3 3", "3 5 2", "5 3 2", "4 5 1", "3 4 3"].includes(state.liveTacticsFormation) ? state.liveTacticsFormation : state.game.tactics.formation;
      const mentality = ["defensive", "balanced", "attacking"].includes(state.liveTacticsMentality) ? state.liveTacticsMentality : state.game.tactics.mentality;
      Engine.setFormation(state.game, formation);
      Engine.setMentality(state.game, mentality);
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      if (state.liveMatch && state.liveMatch.phase === "live" && !state.liveMatch.paused && !state.liveMatch.halfTime && document.body.dataset.screen === "matchscr") startLiveTimer();
      showToast(`Tactics updated: ${formation} · ${mentality}`);
      return;
    }
    if (action === "liveMentality") {
      if (el.dataset.label) Engine.setMentality(state.game, el.dataset.label);
      renderOverlay();
      showToast("Mentality: " + state.game.tactics.mentality);
      return;
    }
    if (action === "liveSubOut") {
      state.liveSubOutId = Number(el.dataset.player) || null;
      renderOverlay();
      if (state.liveMatch && state.liveMatch.phase === "live" && !state.liveMatch.paused) stopLiveTimer();
      showToast("Player selected to come off");
      return;
    }
    if (action === "liveSub") {
      const inId = Number(el.dataset.player);
      const lineup = Engine.getLineup(state.game, currentTeam().id);
      const benchCheck = inId ? Engine.getSquad(currentTeam().id, 30, state.game).find((p) => p.id === inId) : null;
      if (!benchCheck) return;
      const benchState = state.game.playerState ? state.game.playerState[inId] : null;
      if (benchState && (Number(benchState.injuredWeeks) > 0 || Number(benchState.suspendedWeeks) > 0)) {
        showToast("Substitute is unavailable");
        return;
      }
      if (lineup.length === 11 && inId) {
        let outIdx = Number(state.liveSubOutId) ? lineup.findIndex((p) => p.id === Number(state.liveSubOutId)) : -1;
        if (outIdx < 0) {
          outIdx = 10;
          let worst = Infinity;
          lineup.forEach((p, i) => {
            const a = (p.attrs || []).reduce((x, y) => x + y, 0);
            if (a < worst) { worst = a; outIdx = i; }
          });
        }
        const ids = lineup.map((p) => p.id);
        ids[outIdx] = inId;
        if (!live || live.phase!=="live" || live.subsUsed>=3) {showToast("No substitutions available");return;}
        if (applySubstitution(live,ids,lineup[outIdx].id)) {
          state.liveSubOutId = null;
          showToast("Substitution made");
        }
        else showToast("Substitution not allowed");
      }
      renderOverlay();
      return;
    }
    if (action === "finalContinue") {
      state.modal = "journalist";
      renderOverlay();
      return;
    }
    if (action === "nextBill") {
      const lines = SPEECH_DATA.bill || [];
      if (lines.length) state.billIndex = ((Number(state.billIndex) || 0) + 1) % lines.length;
      playBillSpeech();
      renderOverlay();
      return;
    }
    if (action === "openModal") {
      stopOfficeEffects();
      const nextModal = el.dataset.modal || null;
      const keepReturn = /^file(Club|Manager|Misc|Player)$/.test(state.modal) && /^file(Club|Manager|Misc|Player)$/.test(nextModal || "") ? state.modalReturn : null;
      state.modal = nextModal;
      state.modalReturn = el.dataset.return || keepReturn || null;
      if (state.modal === "managerProfile") {
        state.managerProfileTeamId = null;
        state.managerProfileReturnModal = null;
      }
      if (state.modal === "filePlayer") state.cabView = "Wages";
      if (state.modal === "noticeBoard") state.noticeIndex = 0;
      if (state.modal === "faxViewer") state.faxIndex = 0;
      if (state.modal === "stadiumInfo") {
        state.stadiumFromFriendly = false;
        state.stadiumFromClubRecord = false;
        state.stadiumReturnManagerProfile = false;
      }
      if (state.modal === "fileClub") { state.cabinetTeamId = currentTeam().id; state.cabinetView = "records"; }
      if (state.modal === "chairman") {
        state.speechIndex = (state.game.currentRound || 0) === 0 ? 4 : Math.min((SPEECH_DATA.chairman || []).length - 1, Math.max(0, Math.round((100 - boardConfidence()) / 4)));
      }
      renderOverlay();
      if (state.modal === "chairman") playChairmanSpeech();
      if (state.modal === "phone" && state.game.rigging) playBillSpeech();
      if (state.modal === "bankManager") playBankSpeech();
      return;
    }
    if (action === "closeModal") {
      closeCurrentModal();
      return;
    }
    if (action === "doSave") {
      const exitsAfterSave = state.modal === "exit";
      try {
        slotBusy=true;
        const saveName=cleanLabel(overlay.querySelector("#saveName")?.value,state.managerName);
        const raw=Engine.serializeGame({...state.game, saveName, managerName:state.managerName,customData:custom});
        await writeSlot(state.saveSlot,raw);
        state.game.saveName=saveName;
        state.savedGame=Engine.deserializeGame(raw);
      } catch {
        showToast("Save failed. Check browser storage or choose another slot.");
        return;
      } finally {slotBusy=false;}
      state.modal = null;
      playSfx("FILING.WAV");
      if (exitsAfterSave) {
        setScreen("start");
        showToast("Game saved — returned to main menu");
        return;
      }
      renderOverlay();
      showToast("Game saved locally");
      return;
    }
    if (action === "deleteSavePrompt") {
      state.deleteSlot=state.modal==="loadGameClassic" ? state.selectedSlot : state.saveSlot;
      if (!slotCache.has(state.deleteSlot)) return;
      state.deleteOrigin = state.modal;
      state.modal = "deleteSaveClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "deleteSaveCancel") {
      state.modal = state.deleteOrigin || "save";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "deleteSaveConfirm") {
      slotBusy=true;
      try { await writeSlot(state.deleteSlot,null); }
      catch {showToast("Could not delete the save");return;}
      finally {slotBusy=false;}
      if (state.saveSlot===state.deleteSlot) state.savedGame=null;
      state.saveSelected = false;
      state.modal = state.deleteOrigin === "loadGameClassic" ? "loadGameClassic" : null;
      playSfx("FILING.WAV");
      renderOverlay();
      showToast("Saved game deleted");
      return;
    }
    if (action === "confirmExit") {
      state.modal = null;
      playSfx("DOORCLSE.WAV");
      setScreen("start");
      showToast("Exited to main menu");
      return;
    }
    if (action === "teamTalkChoice") {
      const choice = el.dataset.choice || "encourage";
      const labels = {
        encourage: "Encourage the team",
        calm: "Stay calm and keep the shape",
        demand: "Demand more in the next fixture"
      };
      const conf = Engine.applyTeamTalk(state.game, choice);
      state.modal = null;
      renderOverlay();
      if (state.liveMatch && state.liveMatch.phase === "live" && !state.liveMatch.paused && !state.liveMatch.halfTime && document.body.dataset.screen === "matchscr") startLiveTimer();
      showToast(`Team talk: ${labels[choice] || choice} · Staff morale ${Math.round(conf.staffMorale)}%`);
      return;
    }
    if (action === "liveTeamTalkPick") {
      state.liveTeamTalkChoice = ["encourage", "calm", "demand"].includes(el.dataset.choice) ? el.dataset.choice : "encourage";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "liveTeamTalkSend") {
      if (!live || live.phase!=="live" || live.message) return;
      const choice = ["encourage", "calm", "demand"].includes(state.liveTeamTalkChoice) ? state.liveTeamTalkChoice : "encourage";
      const labels = {
        encourage: "Encourage the team",
        calm: "Stay calm and keep the shape",
        demand: "Demand more for the rest of the match"
      };
      live.message=choice;
      const conf = Engine.applyTeamTalk(state.game, choice);
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      if (state.liveMatch && state.liveMatch.phase === "live" && !state.liveMatch.paused && !state.liveMatch.halfTime && document.body.dataset.screen === "matchscr") startLiveTimer();
      showToast(`Team talk: ${labels[choice] || choice} · Staff morale ${Math.round(conf.staffMorale)}%`);
      return;
    }
    if (action === "journalistAnswer") {
      const answer = el.dataset.answer || "";
      const date = state.game.lastMatch ? state.game.lastMatch.date : (state.game.fixtures[0] ? state.game.fixtures[0].date : state.game.fixtures[0] && state.game.fixtures[0].date);
      state.game.news.unshift({
        date,
        headline: "Journalist's question",
        body: `${state.managerName} answered: “${answer}”`
      });
      if (state.game.news.length > 12) state.game.news.length = 12;
      const conf = Engine.applyJournalistAnswer(state.game, answer);
      state.modal = null;
      playSfx("PAPER.WAV");
      setScreen("results");
      showToast(`Answer published · Fan morale ${Math.round(conf.fanMorale)}%`);
      return;
    }
    if (action==="shirtSponsor" || action==="shirtNext") {
      stopSpeech();
      state.shirtStep=action==="shirtSponsor" ? "current" :
        state.shirtStep==="current" && !state.game.shirtDeal ? "offers" : null;
      renderOverlay();
      return;
    }
    if (action==="shirtAccept" || action==="shirtDecline") {
      const offer=state.game.shirtOffer;
      if (offer && action==="shirtAccept") {
        state.game.shirtDeal={name:offer.name,weekly:offer.weekly,weeks:offer.weeks};
      }
      delete state.game.shirtOffer;
      state.shirtStep=action==="shirtAccept"?"current":null;
      renderOverlay();
      return;
    }
    if (action==="signSponsor") {
      if (!Engine.signBoards(state.game,Number(el.dataset.id))) showToast("Not enough empty spaces");
      renderOverlay();
      return;
    }
    if (action === "bankSummary") {
      state.modal = "bankSummaryClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "bankSummaryClose") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action==="advertScroll") {
      const key=el.dataset.list==="current"?"currentBoardScroll":"advertScroll";
      state[key]=Math.max(0,(state[key]||0)+Number(el.dataset.dir));
      renderOverlay();
      return;
    }
    if (action==="toggleAdvertAssistant") {
      state.game.advertAssistant=!state.game.advertAssistant;
      renderOverlay();
      return;
    }
    if (action === "fixtureScroll") {
      const dir = Number(el.dataset.dir) < 0 ? -1 : 1;
      const cur = Number(state.fixtureScroll) || 0;
      const {rows:fixtureRows} = fixtureDisplayRows();
      state.fixtureScroll = Math.max(0, Math.min(Math.max(0, fixtureRows.length - 22), cur + dir));
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "openFixtureClub") {
      const t = currentTeam();
      state.fixtureClubDiv = Math.max(0, Math.min(4, Number(t && t.division) || 0));
      state.modal = "fixtureClub";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "fixtureClubDiv") {
      const dir = Number(el.dataset.dir) < 0 ? -1 : 1;
      state.fixtureClubDiv = Math.max(0, Math.min(4, (Number(state.fixtureClubDiv) || 0) + dir));
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "fixtureSelectClub") {
      state.fixtureClubId = Number(el.dataset.team);
      state.fixtureScroll = 0;
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "printFixtures") {
      state.modal = "fixturePrintClassic";
      state.fixturePrintPrinted = false;
      playSfx("PAPER.WAV");
      renderOverlay();
      return;
    }
    if (action === "fixturePrintConfirm") {
      state.fixturePrintPrinted = true;
      playSfx("PAPER.WAV");
      renderOverlay();
      showToast("Fixtures sent to printer");
      return;
    }
    if (action === "bankDiscuss") {
      dismissBankPrompt();
      return;
    }
    if (action === "bankBook") {
      const fin = Engine.normalizeFinance(state.game);
      const book = el.dataset.book || "";
      state.bankPrompt = null;
      if (book === "red") {
        if ((Number(fin.overdraftLimit) || 0) > 0) state.modal = "bankOverdraft";
        else state.bankStatus = "I'm sorry. I cannot allow an overdraft on your account at present.";
      } else if (book === "green") {
        if ((Number(fin.loan) || 0) > 0) state.modal = "bankLoan";
        else state.bankStatus = "I'm afraid I cannot sanction a loan application on your current income.";
      } else if (book === "brown") {
        state.accountsPeriod = "week";
        setScreen("accounts", "Weekly accounts");
        return;
      } else if (book === "blue") {
        state.bankPrompt = "transfer";
        state.bankTransferAmount = 0;
        state.bankStatus = "What would you like to transfer?";
      }
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "bankTransferAmount") {
      const delta = Number(el.dataset.delta) || 0;
      state.bankStatus = "What would you like to transfer?";
      state.bankTransferAmount = Math.max(0, (Number(state.bankTransferAmount) || 0) + delta);
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "bankDoTransfer") {
      const dir = el.dataset.dir || "toDeposit";
      const amount = Math.max(0, Number(state.bankTransferAmount) || 0);
      const result = Engine.transferDeposit(state.game, dir, amount);
      if (result && result.ok) {
        state.bankStatus = result.message || (dir === "toCurrent" ? "The cash is now in your Current Account." : "The cash is now in your Deposit Account.");
        state.bankTransferAmount = 0;
        state.bankPrompt = null;
        playSfx("TILL.WAV");
        showToast(state.bankStatus);
      } else {
        state.bankStatus = (result && result.error) || "There isn't enough cash in your account to make the transfer.";
        playSfx("TURN.WAV");
      }
      renderOverlay();
      return;
    }
    if (action==="nextCoach") {
      const g=state.game, ids=g.staff.coaches;
      const p=Engine.getSquad(g.teamId,0,g).find(x=>x.id===state.trainingSelected) || Engine.getLineup(g,g.teamId)[0];
      if (p && ids.length) (g.coachAssignments ||= {})[p.id]=ids[(ids.indexOf(Engine.trainingCoach(g,p).id)+1)%ids.length];
      renderOverlay(); return;
    }
    if (action === "cycleTraining") {
      const id = Number(el.dataset.player);
      state.trainingSelected = id;
      state.trainingFocusPlayer = id;
      state.trainingFocusDraft = (state.game.training && state.game.training[id]) || (state.training && state.training[id]) || "General";
      state.modal = "trainingFocusClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "openTacticsSetup") {
      state.tacticsSetupFormation = state.game.tactics.formation;
      state.tacticsSetupMentality = state.game.tactics.mentality;
      state.modal = "tacticsSetupClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tacticsSetupFormationPick") {
      const valid = Engine.FORMATIONS.map((f) => f.label);
      state.tacticsSetupFormation = valid.includes(el.dataset.value) ? el.dataset.value : state.game.tactics.formation;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tacticsSetupMentalityPick") {
      state.tacticsSetupMentality = Engine.MENTALITIES.includes(el.dataset.value) ? el.dataset.value : state.game.tactics.mentality;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tacticsSetupApply") {
      const formation = Engine.FORMATIONS.map((f) => f.label).includes(state.tacticsSetupFormation) ? state.tacticsSetupFormation : state.game.tactics.formation;
      const mentality = Engine.MENTALITIES.includes(state.tacticsSetupMentality) ? state.tacticsSetupMentality : state.game.tactics.mentality;
      Engine.setFormation(state.game, formation);
      Engine.setMentality(state.game, mentality);
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      showToast(`Tactics updated: ${formation} · ${mentality}`);
      return;
    }
    if (action === "tacticsSetupCancel") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "trainingFocusPick") {
      state.trainingFocusDraft = ["General", "Fitness", "Tactics", "Attack", "Defence"].includes(el.dataset.value) ? el.dataset.value : "General";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "trainingFocusConfirm") {
      const squad = Engine.getSquad(currentTeam().id, 30, state.game);
      const p = squad.find((x) => Number(x.id) === Number(state.trainingFocusPlayer));
      const focus = ["General", "Fitness", "Tactics", "Attack", "Defence"].includes(state.trainingFocusDraft) ? state.trainingFocusDraft : "General";
      if (p) {
        if (!state.game.training) state.game.training = {};
        if (!state.training) state.training = {};
        state.game.training[p.id] = focus;
        state.training[p.id] = focus;
        state.trainingSelected = p.id;
        showToast(`Training focus: ${p.first} ${p.surname} — ${focus}`);
      }
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "trainingFocusCancel") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "trainingSelect") {
      state.trainingSelected = Number(el.dataset.player);
      renderOverlay();
      return;
    }
    if (action === "openTeamTraining") {
      if (state.screen === "benchscr") setScreen("training");
      state.modal = "teamTraining";
      state.teamTrainingPrompt = false;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "teamTrainingSelectDrill") {
      state.teamTrainingSelectedDrill = el.dataset.drill || "Fitness/Physical";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action==="scheduleDrill") {
      const plan=state.game.teamTrainingPlan ||= defaultWeek();
      plan[el.dataset.key]=state.teamTrainingSelectedDrill || "Fitness/Physical";
      renderOverlay();
      return;
    }
    if (action==="teamTrainingAssistant") {
      if (!Engine.getStaff(state.game).coaches?.length) {
        state.modal="noCoach";
      } else {
        state.modal="teamTraining";
        state.teamSuggestion=defaultWeek(true);
        state.teamTrainingPrompt=true;
      }
      renderOverlay();
      return;
    }
    if (action==="teamTrainingPromptYes" || action==="teamTrainingPromptNo") {
      if (action==="teamTrainingPromptYes") state.game.teamTrainingPlan=state.teamSuggestion;
      state.teamTrainingPrompt=false;
      state.teamSuggestion=null;
      renderOverlay();
      return;
    }
    if (action === "teamTrainingIndividuals") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "teamTrainingCamp") {
      state.modal = "trainingCamp";
      state.campVenue = 0;
      state.campIntensity = "Medium";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "campSelectVenue") {
      state.campVenue = Number(el.dataset.index) || 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "campIntensity") {
      state.campIntensity = ["Light", "Medium", "Intense"].includes(el.dataset.intensity) ? el.dataset.intensity : "Medium";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "campReset") {
      state.campVenue = 0;
      state.campIntensity = "Medium";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "campBook") {
      const camp=Engine.bookCamp(state.game,state.campVenue,state.campIntensity);
      if (camp.error) {showToast(camp.error);return;}
      playSfx("TILL.WAV");
      renderOverlay();
      showToast("Training camp booked at "+camp.venue+" for "+money(camp.cost));
      return;
    }
    if (action === "classicTeamTalk") {
      state.modal = "classicTeamTalk";
      state.ttRoles = state.ttRoles || { captain: 0, freekick: 0, corner: 0, penalty: 0 };
      state.ttPickMode = null;
      state.ttInstrOpen = false;
      state.ttRolePick = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action==="teamChart") {
      const col=Number(el.dataset.index);
      state.teamChart=state.teamChart===col?null:col;
      renderOverlay();
      return;
    }
    if (action === "teamSelSelect") {
      if (state.carryId==null && ev?.target) {
        const col=Array.from(el.children).findIndex(cell=>cell.contains(ev.target))-2;
        if (col>=0 && col<11) state.teamChart=state.teamChart==null?col:null;
      }
      const target=Number(el.dataset.player);
      if (state.carryId!=null) {
        const g=state.game, from=state.carryId;
        stopCarry();
        const ids=Engine.getLineup(g,g.teamId).map(p=>p.id);
        const order=[...ids,...reserves(g,new Set(ids)).map(p=>p.id)];
        const a=order.indexOf(from), b=order.indexOf(target);
        if (a<0 || b<0 || a===b) return;
        [order[a],order[b]]=[order[b],order[a]];
        if (!Engine.setLineup(g,order.slice(0,11))) return;
        g.reserveOrder=order.slice(11);
        state.teamSortMode="number";
      }
      state.teamSelSelected = target;
      renderOverlay();
      return;
    }
    if (action === "teamSelSort") {
      state.teamSortDraft = state.teamSortMode || "number";
      state.modal = "teamSortClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "teamSortPick") {
      state.teamSortDraft = ["number", "name", "rating", "position"].includes(el.dataset.value) ? el.dataset.value : "number";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "teamSortConfirm") {
      state.teamSortMode = ["number", "name", "rating", "position"].includes(state.teamSortDraft) ? state.teamSortDraft : "number";
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      showToast("Sorted by " + state.teamSortMode);
      return;
    }
    if (action === "teamSortCancel") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "teamSelPrint") {
      state.modal = "teamPrintClassic";
      state.teamPrintPrinted = false;
      playSfx("PAPER.WAV");
      renderOverlay();
      return;
    }
    if (action === "teamPrintConfirm") {
      state.teamPrintPrinted = true;
      playSfx("PAPER.WAV");
      renderOverlay();
      showToast("Team sheet sent to printer");
      return;
    }
    if (action === "teamSelSwap") {
      const id=state.teamSelSelected;
      const player=Engine.getSquad(state.game.teamId,0,state.game).find(p=>p.id===id);
      if (state.carryId!=null) { stopCarry(); return; }
      if (!player) return;
      startCarry(player,ev);
      return;
    }
    if (action === "teamSelView") {
      const p = Engine.getSquad(currentTeam().id, 30, state.game).find(x => x.id === state.teamSelSelected)
        || Engine.getLineup(state.game,currentTeam().id)[0];
      if (!p) { showToast("Select a player row first"); return; }
      state.playerDetailId = p.id;
      state.modal = "playerDetailClassic";

      renderOverlay();
      return;
    }
    if (action === "scoutExit") {
      setScreen("benchscr");
      return;
    }
    if (["scoutSearch","scoutField","scoutRun","scoutCancel","scoutWatch"].includes(action)) {
      const scout = clubScouts()[state.scoutSelected];
      if (!scout) return;
      const jobs = state.game.scouting ||= {};
      const d = state.scoutDraft;
      if (action === "scoutSearch") {
        state.scoutDraft = {position:0,skills:[0,2,5],min:16,max:38,low:0,high:9,contract:0,divisions:scoutDivisions.map(()=>true)};
      } else if (action === "scoutField" && d) {
        const key = el.dataset.key;
        if (key === "position") {
          d.position = (d.position+1)%4;
          d.skills = [[0,2,5],[1,2,6],[2,8,6],[3,4,8]][d.position];
        } else if (key.startsWith("skill")) {
          const i = Number(key.slice(-1));
          let k = d.skills[i];
          do { k = (k+1)%scoutSkills.length; } while (d.skills.includes(k));
          d.skills[i] = k;
        } else if (key.startsWith("div")) {
          const i = Number(key.slice(-1));
          d.divisions[i] = !d.divisions[i];
        } else if (key === "contract") d.contract = (d.contract+1)%4;
        else if (key === "min") d.min = d.min >= d.max ? 16 : d.min+1;
        else if (key === "max") d.max = d.max <= d.min ? 38 : d.max-1;
        else if (key === "low") d.low = d.low+1 >= d.high ? 0 : d.low+1;
        else if (key === "high") d.high = d.high-1 <= d.low ? scoutValues.length-1 : d.high-1;
      } else if (action === "scoutRun" && d) {
        const report = findScoutReport(scout,d);
        if (!report) { showToast("No players match these criteria"); return; }
        jobs[scout.id] = report;
        state.scoutDraft = null;
      } else if (action === "scoutCancel") {
        if (d) state.scoutDraft = null;
        else delete jobs[scout.id];
      } else if (action === "scoutWatch" && jobs[scout.id]) jobs[scout.id].watch = scoutRound();
      renderOverlay();
      return;
    }

    if (action === "scoutSelect") {
      state.scoutSelected = Number(el.dataset.index) || 0;
      renderOverlay();
      return;
    }
    if (action === "scoutReportDetail") {
      const reports = state.scoutReports || [];
      const idx = Number(el.dataset.index) || 0;
      if (!reports[idx]) return;
      state.scoutSelected = idx;
      state.scoutReportIndex = idx;
      state.modal = "scoutReportClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "physioSquad") {
      state.modal = "physioSquadClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "physioSquadClose") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "fitnessPlayer") {
      const id = Number(el.dataset.player) || 0;
      const p = findPlayerAny(id);
      if (!p) return;
      state.playerDetailId = id;
      state.playerDetailReturnModal = "physioSquadClassic";
      state.modal = "playerDetailClassic";
      renderOverlay();
      return;
    }
    if (action === "liveHighlightPlayer") {
      const id = Number(el.dataset.player) || 0;
      const p = findPlayerAny(id);
      if (!p) return;
      state.playerDetailId = id;
      state.playerDetailReturnModal = "liveHighlights";
      state.modal = "playerDetailClassic";

      renderOverlay();
      return;
    }
    if (action === "scoutReportClose") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "scoutReportView") {
      const reports = state.scoutReports || [];
      const idx = Math.max(0, Math.min(reports.length - 1, Number(state.scoutReportIndex) || 0));
      const rep = reports[idx];
      const p = rep ? findPlayerAny(rep.playerId) : null;
      if (!p) {
        showToast("No player available for this report");
        return;
      }
      state.playerDetailId = p.id;
      state.playerDetailReturnModal = "scoutReportClassic";
      state.modal = "playerDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "scoutReportApproach") {
      const reports = state.scoutReports || [];
      const idx = Math.max(0, Math.min(reports.length - 1, Number(state.scoutReportIndex) || 0));
      const rep = reports[idx];
      const p = rep ? findPlayerAny(rep.playerId) : null;
      if (!p) {
        showToast("No player available for this report");
        return;
      }
      state.transferSelected = p.id;
      const fee = playerValue(p);
      const wage = playerWage(p);
      state.transferOffer = {
        playerId: p.id,
        contract: 2,
        wages: wage,
        signingFee: playerEvaluation(p).signingFee,
        clubFee: Engine.askingFee(state.game,p,fee),
        games: 0,
        extra: 0
      };
      state.transferOfferReturnModal = "scoutReportClassic";
      state.modal = "transferOffer";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "scoutReportPrev" || action === "scoutReportNext") {
      const reports = state.scoutReports || [];
      if (!reports.length) return;
      const cur = Math.max(0, Math.min(reports.length - 1, Number(state.scoutReportIndex) || 0));
      let next = cur;
      do { next = (next + (action === "scoutReportNext" ? 1 : -1) + reports.length) % reports.length; }
      while (!reports[next] && next !== cur);
      state.scoutReportIndex = next;
      state.scoutSelected = next;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "scoutView") {
      const reports = state.scoutReports || [];
      const rep = reports[Math.max(0, Math.min(reports.length - 1, Number(state.scoutSelected) || 0))];
      if (!rep) { showToast("Run New Search to create a scout report first"); return; }
      state.playerDetailId = rep.playerId;
      state.modal = "playerDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "scoutApproach") {
      const reports = state.scoutReports || [];
      const rep = reports[Math.max(0, Math.min(reports.length - 1, Number(state.scoutSelected) || 0))];
      const p = rep ? findPlayerAny(rep.playerId) : null;
      if (!p) { showToast("Run New Search to create a scout report first"); return; }
      state.transferSelected = p.id;
      const fee = playerValue(p);
      const wage = playerWage(p);
      state.transferOffer = {
        playerId: p.id,
        contract: 2,
        wages: wage,
        signingFee: playerEvaluation(p).signingFee,
        clubFee: Engine.askingFee(state.game,p,fee),
        games: 0,
        extra: 0
      };
      state.modal = "transferOffer";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferSelect") {
      state.transferSelected = Number(el.dataset.player);
      renderOverlay();
      return;
    }
    if (action === "transferStatsToggle") {
      state.transferStats = !state.transferStats;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferSort") {
      const modes = ["value", "name", "age", "rating"];
      state.transferSort = modes[(modes.indexOf(state.transferSort || "value") + 1) % modes.length];
      state.transferScroll = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      showToast("Transfer list sorted by " + state.transferSort);
      return;
    }
    if (action === "openTransferFilter") {
      if (!state.transferFilter) state.transferFilter = defaultTransferFilter();
      state.modal = "transferFilter";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferFilterSort") {
      if (!state.transferFilter) state.transferFilter = defaultTransferFilter();
      state.transferFilter.sortBy = el.dataset.value || "Value";
      state.transferScroll = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferFilterLocation") {
      if (!state.transferFilter) state.transferFilter = defaultTransferFilter();
      const v = el.dataset.value || "domestic";
      state.transferFilter.location = state.transferFilter.location === v ? "all" : v;
      state.transferScroll = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferFilterPos") {
      if (!state.transferFilter) state.transferFilter = defaultTransferFilter();
      const v = el.dataset.value || "GK";
      state.transferFilter.pos = state.transferFilter.pos === v ? "all" : v;
      state.transferScroll = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferFilterStep") {
      if (!state.transferFilter) state.transferFilter = defaultTransferFilter();
      const f = state.transferFilter;
      const delta = Number(el.dataset.delta) || 0;
      const attr = el.dataset.attr;
      if (attr) {
        if (!f.attrs[attr]) f.attrs[attr] = { min: 0, max: 100 };
        const bound = el.dataset.bound === "max" ? "max" : "min";
        const cap = 100;
        f.attrs[attr][bound] = Math.max(0, Math.min(cap, Number(f.attrs[attr][bound] || 0) + delta));
      } else {
        const key = el.dataset.key === "maxValue" ? "maxValue" : "minValue";
        f[key] = Math.max(0, Math.min(20000000, Number(f[key] || 0) + delta));
      }
      state.transferScroll = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferFilterReset") {
      state.transferFilter = defaultTransferFilter();
      state.transferScroll = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      showToast("Transfer filters reset");
      return;
    }
    if (action === "transferFilterOk") {
      state.modal = null;
      state.transferScroll = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferScroll") {
      const dir = Number(el.dataset.dir) < 0 ? -1 : 1;
      state.transferScroll = Math.max(0, state.transferScroll + dir);
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferPrint") {
      state.modal = "transferPrintClassic";
      state.transferPrintPrinted = false;
      playSfx("PAPER.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferPrintConfirm") {
      state.transferPrintPrinted = true;
      playSfx("PAPER.WAV");
      renderOverlay();
      showToast("Transfer list sent to printer");
      return;
    }
    if (action === "playersSelect") {
      state.playersSelected = Number(el.dataset.player) || 0;
      renderOverlay();
      return;
    }
    if (action === "playersDetail") {
      const squad = Engine.getSquad(currentTeam().id, 30, state.game);
      const p = squad.find((x) => Number(x.id) === Number(state.playersSelected || 0)) || squad[0];
      if (!p) {
        showToast("No squad player selected");
      } else {
        state.playerDetailId = p.id;
        state.modal = "playerDetailClassic";

        renderOverlay();
      }
      return;
    }
    if (action === "transferView") {
      if (state.transferSelected == null) return;
      const p = findPlayerAny(Number(state.transferSelected));
      if (!p) { showToast("Select a player row first"); return; }
      state.playerDetailId = p.id;
      state.modal = "playerDetailClassic";

      renderOverlay();
      return;
    }
    if (action === "transferApproach") {
      if (state.modal==="playerDetailClassic" && overlay.querySelector(".dos-view")) {
        if (state.playerDetailReturnModal==="transferOffer") { closeCurrentModal();return; }
        state.transferSelected=state.playerDetailId;
        state.transferOfferReturnModal="playerDetailClassic";
      }
      if (state.transferSelected == null) return;
      const p = findPlayerAny(Number(state.transferSelected));
      if (!p) { showToast("Select a player row first"); return; }
      const club = Engine.teamById(p.club);
      if (club) {
        const fee = playerValue(p);
        const wage = playerWage(p);
        state.transferOffer = {
          playerId: p.id,
          contract: 2,
          wages: wage,
          signingFee: playerEvaluation(p).signingFee,
          clubFee: Engine.askingFee(state.game,p,fee),
          games: 0,
          extra: 0
        };
        state.modal = "transferOffer";
        playSfx("TURN.WAV");
        renderOverlay();
      }
      return;
    }
    if (action === "meetTerms" && state.transferOffer?.counter) {
      Object.assign(state.transferOffer,state.transferOffer.counter);
      delete state.transferOffer.counter;
      renderOverlay();
      return;
    }
    if (action === "transferOfferStep") {
      if (!state.transferOffer) return;
      const offer = state.transferOffer;
      const key = el.dataset.key;
      const delta = Number(el.dataset.delta) || 0;
      const p = findPlayerAny(Number(offer.playerId ?? state.transferSelected));
      const fee = p ? playerValue(p) : 20000000;
      const limits = {
        contract: [1, 5],
        wages: [0, Math.max(200000, Math.round(fee * 0.05))],
        signingFee: [0, Math.max(2000000, Math.round(fee * 0.5))],
        clubFee: [0, Math.max(20000000, Math.round(fee * 2))],
        games: [0, 38],
        extra: [0, Math.max(5000000, fee)]
      };
      if (!limits[key]) return;
      const [lo, hi] = limits[key];
      delete offer.counter;
      offer[key] = Math.max(lo, Math.min(hi, (Number(offer[key]) || 0) + delta));
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferOfferCancel") {
      const returnModal = state.transferOfferReturnModal || null;
      state.transferOfferReturnModal = null;
      state.modal = returnModal;
      state.transferOffer = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferOfferView") {
      const offer = state.transferOffer || {};
      state.playerDetailId = Number(offer.playerId ?? state.transferSelected);
      state.playerDetailReturnModal = "transferOffer";
      state.modal = "playerDetailClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferOfferOk") {
      const offer = state.transferOffer || {};
      const p = findPlayerAny(Number(offer.playerId ?? state.transferSelected));
      if (!p) { state.modal = null; renderOverlay(); return; }
      const club = Engine.teamById(p.club);
      const result = Engine.signPlayer(state.game, p.id, offer.clubFee, offer);
      if (result.ok) {
        playSfx("PAPER.WAV");
        showToast(`${p.first} ${p.surname} signed from ${club ? club.name : "club"} for ${money(result.fee)}`);
        state.modal = null;
        state.transferOfferReturnModal = null;
        state.transferOffer = null;
        renderOverlay();
      } else {
        offer.counter = result.counter;
        renderOverlay();
        showToast(result.error || "Transfer could not be completed");
      }
      return;
    }
    if (action === "transferSell") {
      const squad = Engine.getSquad(currentTeam().id, 30, state.game);
      const selectedId = Number(state.transferSelected || 0);
      state.transferSellId = squad.some((p) => Number(p.id) === selectedId) ? selectedId : (squad[0] ? squad[0].id : 0);
      state.modal = "transferSellClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "transferSellRow") {
      state.transferSellId = Number(el.dataset.player) || 0;

      renderOverlay();
      return;
    }
    if (action === "transferSellToggle") {
      const squad = Engine.getSquad(currentTeam().id, 30, state.game);
      const p = squad.find((x) => Number(x.id) === Number(state.transferSellId));
      if (!p) {
        showToast("Select a player first");
        return;
      }
      if (!state.game.playerState) state.game.playerState = {};
      if (!state.game.playerState[p.id]) state.game.playerState[p.id] = {};
      const st = state.game.playerState[p.id];
      if (st.loan) { showToast("Player on loan"); return; }
      if (!Engine.setTransferListed(state.game,p.id,!st.listed)) { showToast("Player unavailable"); return; }
      playSfx("TURN.WAV");
      renderToolbar();
      renderOverlay();
      showToast(st.listed ? `${p.first} ${p.surname} placed on the transfer list` : `${p.first} ${p.surname} removed from the transfer list`);
      return;
    }
    if (action === "ttCycleRole") {
      const role = el.dataset.role || "captain";
      const lineup = Engine.getLineup(state.game, currentTeam().id);
      const players = (lineup.length ? lineup : Engine.getSquad(currentTeam().id, 18, state.game)).slice(0, 18);
      const idKey = { captain: "captainId", freekick: "fkTakerId", corner: "cornerTakerId", penalty: "penaltyTakerId" }[role] || "captainId";
      const currentId = Number(state.game.tactics[idKey] || 0);
      const idx = players.findIndex((p) => Number(p.id) === currentId);
      state.ttRolePick = role;
      state.ttRolePlayer = idx >= 0 ? idx : 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttRolePickRow") {
      state.ttRolePlayer = Math.max(0, Number(el.dataset.index) || 0);

      renderOverlay();
      return;
    }
    if (action === "ttRolePickConfirm") {
      const role = state.ttRolePick || "captain";
      const lineup = Engine.getLineup(state.game, currentTeam().id);
      const players = (lineup.length ? lineup : Engine.getSquad(currentTeam().id, 18, state.game)).slice(0, 18);
      const idx = Math.max(0, Math.min(Math.max(0, players.length - 1), Number(state.ttRolePlayer) || 0));
      const p = players[idx];
      if (p) {
        const idKey = { captain: "captainId", freekick: "fkTakerId", corner: "cornerTakerId", penalty: "penaltyTakerId" }[role] || "captainId";
        state.game.tactics[idKey] = p.id;
        if (!state.ttRoles) state.ttRoles = { captain: 0, freekick: 0, corner: 0, penalty: 0 };
        const squad = Engine.getSquad(currentTeam().id, 18, state.game);
        const squadIdx = squad.findIndex((x) => Number(x.id) === Number(p.id));
        if (squadIdx >= 0) state.ttRoles[role] = squadIdx;
        const labels = { captain: "Captain", freekick: "Free Kick Taker", corner: "Corner Taker", penalty: "Penalty Taker" };
        showToast(`${labels[role] || "Role"}: ${p.first} ${p.surname}`);
      }
      state.ttRolePick = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttRolePickCancel") {
      state.ttRolePick = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttBonus") {
      state.ttBonusDraft = Number(el.dataset.value);
      state.modal = "ttBonusClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttBonusPick") {
      state.ttBonusDraft = [0, 10, 30, 50].includes(Number(el.dataset.value)) ? Number(el.dataset.value) : 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttBonusApply") {
      const bonus = [10, 30, 50].includes(Number(state.ttBonusDraft)) ? Number(state.ttBonusDraft) : 0;
      state.game.tactics.winBonus = bonus;
      state.modal = "classicTeamTalk";
      playSfx("TURN.WAV");
      renderOverlay();
      showToast(`Win bonus: ${bonus}%`);
      return;
    }
    if (action === "ttBonusCancel") {
      state.modal = "classicTeamTalk";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttToggle") {
      const offsideOn = !!state.game.tactics.offsideTrap;
      state.ttInstrDraftOffside = offsideOn;
      state.ttInstrDraftLongBall = state.game.tactics.passing === "long";
      state.modal = "ttInstructionsClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttMatchInstrOffside") {
      state.ttInstrDraftOffside = el.dataset.value === "on";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttMatchInstrPassing") {
      state.ttInstrDraftLongBall = el.dataset.value === "long";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttMatchInstrApply") {
      const offsideOn = !!state.ttInstrDraftOffside;
      const longBallOn = !!state.ttInstrDraftLongBall;

      state.game.tactics.offsideTrap = offsideOn;
      state.game.tactics.passing = longBallOn ? "long" : "short";
      state.modal = "classicTeamTalk";
      playSfx("TURN.WAV");
      renderOverlay();
      showToast(`Team instructions: ${offsideOn ? "Offside Trap On" : "Offside Trap Off"} · ${longBallOn ? "Long Ball" : "Short Passing"}`);
      return;
    }
    if (action === "ttMatchInstrCancel") {
      state.modal = "classicTeamTalk";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttCycleStyle") {
      const mind = state.game.tactics.mentality || "balanced";
      state.ttStyleDraft = mind === "attacking" ? "Attacking" : mind === "defensive" ? "Defensive" : "Normal";
      const tackle = state.game.tactics.tackling || "normal";
      state.ttTackleDraft = tackle === "soft" ? "Soft" : tackle === "hard" ? "Hard" : "Normal";
      state.modal = "ttTacticsClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttCycleTackling") {
      const mind = state.game.tactics.mentality || "balanced";
      state.ttStyleDraft = mind === "attacking" ? "Attacking" : mind === "defensive" ? "Defensive" : "Normal";
      const tackle = state.game.tactics.tackling || "normal";
      state.ttTackleDraft = tackle === "soft" ? "Soft" : tackle === "hard" ? "Hard" : "Normal";
      state.modal = "ttTacticsClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttTacticsStylePick") {
      state.ttStyleDraft = ["Defensive", "Normal", "Attacking"].includes(el.dataset.value) ? el.dataset.value : "Normal";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttTacticsTacklePick") {
      state.ttTackleDraft = ["Soft", "Normal", "Hard"].includes(el.dataset.value) ? el.dataset.value : "Normal";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttTacticsApply") {
      const style = ["Defensive", "Normal", "Attacking"].includes(state.ttStyleDraft) ? state.ttStyleDraft : "Normal";
      const tackle = ["Soft", "Normal", "Hard"].includes(state.ttTackleDraft) ? state.ttTackleDraft : "Normal";
      const mentality = style === "Attacking" ? "attacking" : style === "Defensive" ? "defensive" : "balanced";
      Engine.setMentality(state.game, mentality);
      state.game.tactics.tackling = tackle === "Soft" ? "soft" : tackle === "Hard" ? "hard" : "normal";
      state.ttStyle = style;
      state.ttTackling = tackle;
      state.modal = "classicTeamTalk";
      playSfx("TURN.WAV");
      renderOverlay();
      showToast(`Team talk tactics: ${style} · ${tackle} tackling`);
      return;
    }
    if (action === "ttTacticsCancel") {
      state.modal = "classicTeamTalk";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttCycleFormation") {
      state.ttFormationClassicSelected = state.game.tactics.formation;
      state.modal = "ttFormationClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttFormationClassicPick") {
      const forms = Engine.FORMATIONS.map((f) => f.label);
      state.ttFormationClassicSelected = forms.includes(el.dataset.value) ? el.dataset.value : state.game.tactics.formation;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttFormationClassicApply") {
      const forms = Engine.FORMATIONS.map((f) => f.label);
      const formation = forms.includes(state.ttFormationClassicSelected) ? state.ttFormationClassicSelected : state.game.tactics.formation;
      if (Engine.setFormation(state.game, formation)) showToast("Formation: " + formation);
      state.modal = "classicTeamTalk";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttFormationClassicCancel") {
      state.modal = "classicTeamTalk";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttSelectMove") {
      state.ttPickMode = "move";
      state.ttPickIndex = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttSelectSetPiece") {
      state.ttPickMode = "setPiece";
      state.ttPickIndex = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttPickRow") {
      state.ttPickIndex = Number(el.dataset.index) || 0;

      renderOverlay();
      return;
    }
    if (action === "ttPickConfirm") {
      const mode = state.ttPickMode;
      if (!mode) return;
      const defaults = {
        fkLeft: "Far Post", fkCentre: "Direct Shot", fkRight: "Cross",
        cornerLeft: "Near Post", cornerRight: "Far Post", penalty: "Right", throwIn: "Short"
      };
      const spMap = Object.assign({}, defaults, (state.game.tactics && state.game.tactics.setPieces) || {});
      const options = mode === "move"
        ? ["Pass & Move", "Overlap", "Through Ball", "One-Two", "Run With Ball", "Cross Over"]
        : [
            `Free Kick — Left (${spMap.fkLeft})`,
            `Free Kick — Centre (${spMap.fkCentre})`,
            `Free Kick — Right (${spMap.fkRight})`,
            `Corner — Left (${spMap.cornerLeft})`,
            `Corner — Right (${spMap.cornerRight})`,
            `Penalty (${spMap.penalty})`,
            `Throw-In (${spMap.throwIn})`
          ];
      const selectedOption = options[Math.max(0, Math.min(options.length - 1, Number(state.ttPickIndex) || 0))];
      if (mode === "move") {
        state.ttMoves = [selectedOption];
        state.game.tactics.selectedMoves = state.ttMoves.slice();
      } else {
        state.ttSetPieces = [selectedOption];
        state.game.tactics.selectedSetPieces = state.ttSetPieces.slice();
      }
      state.ttPickMode = null;
      playSfx("TURN.WAV");
      renderOverlay();
      showToast(mode === "move" ? `Move selected: ${selectedOption}` : `Set piece selected: ${selectedOption}`);
      return;
    }
    if (action === "ttPickCancel") {
      state.ttPickMode = null;
      state.ttPickIndex = 0;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttIndividualTactics") {
      const lineup = Engine.getLineup(state.game, currentTeam().id);
      const first = lineup[0] || null;
      const map = (state.game.tactics && state.game.tactics.individualInstructions) || {};
      state.ttInstrOpen = true;
      state.ttInstrPlayer = 0;
      state.ttInstr = first ? (map[first.id] || "Normal") : "Normal";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttInstrPlayer") {
      const lineup = Engine.getLineup(state.game, currentTeam().id);
      const idx = Math.max(0, Math.min(Math.max(0, lineup.length - 1), Number(el.dataset.index) || 0));
      const p = lineup[idx];
      const map = (state.game.tactics && state.game.tactics.individualInstructions) || {};
      state.ttInstrPlayer = idx;
      state.ttInstr = p ? (map[p.id] || "Normal") : "Normal";
      renderOverlay();
      return;
    }
    if (action === "ttInstrSet") {
      state.ttInstr = el.dataset.instruction || "Normal";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttInstrApply") {
      const lineup = Engine.getLineup(state.game, currentTeam().id);
      const idx = Math.max(0, Math.min(Math.max(0, lineup.length - 1), Number(state.ttInstrPlayer) || 0));
      const p = lineup[idx];
      if (p) {
        if (!state.game.tactics.individualInstructions) state.game.tactics.individualInstructions = {};
        state.game.tactics.individualInstructions[p.id] = state.ttInstr || "Normal";
        showToast(`Instruction for ${p.first} ${p.surname}: ${state.game.tactics.individualInstructions[p.id]}`);
      }
      state.ttInstrOpen = false;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttInstrCancel") {
      state.ttInstrOpen = false;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttSelectTeam") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ttStartMatch") {
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      advanceGame();
      return;
    }
    if (action==="assistantAdvice" && state.screen==="squad") {
      state.modal="autoLineupClassic";
      renderOverlay();
      return;
    }
    if (action === "assistantAdvice") {
      state.modal = "assistantTraining";
      renderOverlay();
      const clips = (SPEECH_DATA.groups && SPEECH_DATA.groups.E) || [];
      if (clips.length) {
        state.speechIndex = ((Number(state.speechIndex) || 0) + 1) % clips.length;
        playSpeechFile(clips[state.speechIndex]);
      }
      return;
    }
    if (action === "assistantSpeech") {
      const clips = (SPEECH_DATA.groups && SPEECH_DATA.groups.E) || [];
      if (clips.length) {
        state.speechIndex = ((Number(state.speechIndex) || 0) + 1) % clips.length;
        playSpeechFile(clips[state.speechIndex]);
        showToast("Assistant's Training Programme — original English speech clip");
      }
      return;
    }
    if (action === "assistantApply") {
      const t = currentTeam();
      const squad = Engine.getSquad(t.id, 30, state.game);
      const attrLabels = ["Keeping", "Tackling", "Passing", "Shooting", "Pace", "Throwing", "Stamina", "Inspiration", "Ball Control", "Fitness"];
      const attrAverages = attrLabels.map((label, idx) => {
        const total = squad.reduce((sum, p) => sum + (Number((p.attrs || [])[idx]) || 0), 0);
        return { idx, avg: squad.length ? total / squad.length : 0 };
      }).sort((a, b) => a.avg - b.avg || a.idx - b.idx);
      const idx = attrAverages[0] ? attrAverages[0].idx : 9;
      const focus = [1, 6, 9].includes(idx) ? "Fitness" : [2, 8].includes(idx) ? "Tactics" : idx === 3 ? "Attack" : "General";
      if (!state.game.training) state.game.training = {};
      if (!state.training) state.training = {};
      squad.forEach((p) => {
        state.game.training[p.id] = focus;
        state.training[p.id] = focus;
      });
      state.trainingSelected = squad[0] ? squad[0].id : null;
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      showToast(`Training focus set to ${focus} for the squad`);
      return;
    }
    if (action==="staffChoose") {
      const area=overlay.querySelector(".bench-staff article");
      const scroll=area.scrollTop;
      state.staffChoice=Number(el.dataset.id);
      renderOverlay();
      overlay.querySelector(".bench-staff article").scrollTop=scroll;
      return;
    }
    if (action==="staffTerms") {
      state.staffField=el.dataset.field;
      const wage=staffPay(Engine.staffById(state.staffChoice));
      state.staffWanted=Math.round(wage*(state.staffField==="contract"?1.06:1.04));
      state.staffOffer=state.staffWanted;
      state.modal="staffTerms";
      renderOverlay();
      return;
    }
    if (action==="staffAdjust" || action==="staffAgree") {
      const field=overlay.querySelector(".staff-terms input");
      const newPay=field ? Number(field.value) : state.staffWanted;
      if (!Number.isSafeInteger(newPay) || newPay<0 || newPay>999999) return;
      if (action==="staffAdjust") {
        state.staffOffer=Math.min(999999,Math.max(0,newPay+Number(el.dataset.delta)));
      } else {
        if (newPay<state.staffWanted) {showToast("Wage offer rejected");return;}
        const terms=(state.game.staffTerms ||= {})[state.staffChoice] ||= {};
        terms.wage=newPay;
        if (state.staffField==="contract") Object.assign(terms,staffExpiry());
        state.modal=null;
      }
      renderOverlay();
      return;
    }
    if (action === "hireStaff") {
      const id = Number(el.dataset.id);
      state.staffConfirm = { mode: "hire", id };
      state.modal = "staffConfirmClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "fireStaff") {
      const id = Number(el.dataset.id);
      state.staffConfirm = { mode: "fire", id };
      state.modal = "staffConfirmClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "confirmStaffAction") {
      const info = state.staffConfirm || {};
      const result = info.mode === "hire" ? Engine.hireStaff(state.game, info.id) : Engine.fireStaff(state.game, info.id);
      state.staffConfirm = null;
      state.modal = null;
      if (result.ok) {
        const terms=state.game.staffTerms ||= {};
        if (info.mode==="hire") terms[info.id]=staffExpiry();
        else {
          delete terms[info.id];
          if (state.game.scouting) delete state.game.scouting[info.id];
        }
        state.staffChoice=null;
        playSfx(info.mode === "hire" ? "PAPER.WAV" : "TURN.WAV");
        renderOverlay();
        showToast(info.mode === "hire" ? `${result.coach.name} hired as ${result.coach.role}` : `${result.coach.name} leaves the club`);
      } else {
        renderOverlay();
        showToast(result.reason || (info.mode === "hire" ? "Cannot hire this staff member" : "Cannot fire this staff member"));
      }
      return;
    }
    if (action === "cancelStaffAction") {
      state.staffConfirm = null;
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "pickFormation") {
      const label = el.dataset.label || "4 4 2";
      if (Engine.setFormation(state.game, label)) {
        renderOverlay();
        showToast("Formation: " + label);
      }
      return;
    }
    if (action==="tacticsMode" || action==="boardZone") {
      if (action==="boardZone") {
        state.boardZone=Number(el.dataset.zone);
        state.boardMode=state.boardZone<5?"Attack Posn":"Defend Posn";
      } else {
        state.boardMode=el.dataset.mode;
        if (state.boardMode.endsWith("Posn")) state.boardZone=(state.boardZone??3)%5+(state.boardMode==="Defend Posn"?5:0);
      }
      state.boardStep=0;
      renderOverlay();
      return;
    }
    if (action==="setPlay") {state.modal="setPieces";state.setPieceSel=0;renderOverlay();return;}
    if (action.startsWith("board") && state.screen==="tactics") {
      const t=state.game.tactics, slot=state.tacticSlot||0;
      if (action==="boardPlace") {
        editBoard(boardPositions().map((p,i)=>i===slot?{...p,...boardPoint(el,ev)}:p));
        return;
      }
      if (action==="boardMove") {
        editBoard(boardPositions().map((p,i)=>i===slot?{...p,move:el.dataset.move}:p));
        return;
      }
      if (action==="boardStep") state.boardStep=Math.min(10,Math.max(0,(state.boardStep||0)+Number(el.dataset.dir)));
      if (action==="boardNames") state.boardNames=!state.boardNames;
      if (action==="boardTrails") state.boardTrails=!state.boardTrails;
      if (action==="boardCopy") state.boardCopy=boardPositions();
      if (action==="boardPaste" && state.boardCopy) {editBoard(state.boardCopy.map((p,i)=>({...p,role:boardPositions()[i].role})));return;}
      if (action==="boardReset") {editBoard(null);return;}
      if (action==="boardUndo" || action==="boardClear") {
        while (state.boardHistory?.length) {
          const [key,previous]=state.boardHistory.pop();
          if (previous) t.boards[key]=previous; else delete t.boards[key];
          if (action==="boardUndo") break;
        }
      }
      if (action==="boardSave") state.modal="saveTactics";
      renderOverlay();
      return;
    }
    if (action === "tacticModeSlot") {
      const rawMode = state.tacticModeName || "Attack Posn";
      const defaults = rawMode === "Move" ? ["Run Forward", "Hold Position", "Drop Deep"] : ["Deep", "Normal", "High"];
      const saved = state.game.tactics && state.game.tactics.modeSettings && state.game.tactics.modeSettings[rawMode];
      const idx = Number(el.dataset.index) || 0;
      state.tacticModeSlot = idx;
      state.tacticModeValue = (saved && saved[idx]) || (rawMode === "Move" ? "Hold Position" : "Normal");
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tacticModeSet") {
      state.tacticModeValue = el.dataset.value || "Normal";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "tacticModeReset") {
      const rawMode = state.tacticModeName || "Attack Posn";
      const defaultOption = rawMode === "Move" ? "Hold Position" : "Normal";
      state.tacticModeValue = defaultOption;
      if (state.game.tactics.modeSettings && state.game.tactics.modeSettings[rawMode]) {
        delete state.game.tactics.modeSettings[rawMode][Number(state.tacticModeSlot) || 0];
      }
      playSfx("TURN.WAV");
      renderOverlay();
      showToast("Setting reset to " + defaultOption);
      return;
    }
    if (action === "tacticModeApply") {
      const rawMode = state.tacticModeName || "Attack Posn";
      const title = rawMode === "Attack Posn" ? "Attack Position" : rawMode === "Defend Posn" ? "Defend Position" : "Player Moves";
      if (!state.game.tactics.modeSettings) state.game.tactics.modeSettings = {};
      if (!state.game.tactics.modeSettings[rawMode]) state.game.tactics.modeSettings[rawMode] = {};
      const slot = Number(state.tacticModeSlot) || 0;
      const value = state.tacticModeValue || (rawMode === "Move" ? "Hold Position" : "Normal");
      state.game.tactics.modeSettings[rawMode][slot] = value;
      state.modal = null;
      playSfx("TURN.WAV");
      renderOverlay();
      showToast(`${title} updated for slot ${slot + 1}: ${value}`);
      return;
    }
    if (action === "transfers") {
      const mode = el.dataset.mode || "approach";
      setScreen("transfers", mode === "list" ? "Transfer list" : "Approach player / transfers");
      return;
    }
    if (action === "approachPlayer") {
      const p = findPlayerAny(Number(el.dataset.player));
      const club = p ? Engine.teamById(p.club) : null;
      if (p && club) {
        const fee = playerValue(p);
        const result = Engine.signPlayer(state.game, p.id, fee);
        if (result.ok) {
          playSfx("PAPER.WAV");
          showToast(`${p.first} ${p.surname} signed from ${club.name} for ${money(result.fee)}`);
        } else {
          showToast(result.error || "Transfer could not be completed");
        }
      }
      return;
    }
    if (action === "enter") {
      state.teamId = DATA.defaultTeam;
      state.game = Engine.createGame(state.teamId);
      state.game.managerName = state.managerName;
      state.division = DIVISION_CODES[Number(currentTeam().division) || 0] || "341";
      state.resultsComp = state.division;
      state.tool = "";
      state.startStep = "menu";
      setScreen("start");
      return;
    }
    if (action === "main") { setScreen("manascr"); return; }
    if (action === "groundView") { setScreen("ground", "Main screen", { groundPanel: null }); return; }
    if (action === "title") { setScreen("title"); return; }
    if (action === "compare") { window.location.href = "compare.html"; return; }
    if (action === "continueSave") {
      state.selectedSlot=state.saveSlot;
      state.saveSelected = false;
      state.modal = "loadGameClassic";
      renderOverlay();
      return;
    }
    if (action === "confirmLoadGame") {
      if (!state.saveSelected || !slotCache.has(state.selectedSlot)) return;
      try {
        state.savedGame=Engine.deserializeGame(slotCache.get(state.selectedSlot).raw);
        state.saveSlot=state.selectedSlot;
      } catch {showToast("This career could not be loaded");return;}
      if (state.savedGame) {
        applyCustomData(state.savedGame.customData);
        state.game = Engine.deserializeGame(Engine.serializeGame(state.savedGame));
        state.managerName = state.game.managerName || MANAGER_DEFAULT;
        state.teamId = state.game.teamId;
        state.fixtureClubId=null;
        state.fixtureScroll=0;
        state.division = DIVISION_CODES[currentTeam().division] || "341";
        state.resultsComp = state.division;
      } else {
        state.game = Engine.createGame(state.teamId);
        state.game.managerName = state.managerName;
      }
      state.modal = null;
      setScreen("manascr");
      showToast("Saved game loaded");
      return;
    }
    if (action === "advance") { advanceGame(); return; }
    if (action === "ticketPrice") {
      const fin = Engine.normalizeFinance(state.game);
      const dir = el.dataset.dir === "down" ? -1 : 1;
      const book = ticketPriceBook();
      for (const a of TICKET_AREAS) {
        for (const comp of TICKET_COMPS) book[a.key][comp] = Math.max(0, Math.min(500, Number(book[a.key][comp]) + dir));
      }
      renderOverlay();
      showToast(`Ticket price set to ${money(fin.ticketPrice)}`);
      return;
    }
    if (action === "ticketSelectArea") {
      state.ticketSelectedArea = el.dataset.area || "terraces";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ticketSummary") {
      state.modal = "ticketSummaryClassic";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ticketSummaryClose") {
      state.modal = "tickets";
      playSfx("TURN.WAV");
      renderOverlay();
      return;
    }
    if (action === "ticketAdjust") {
      const book = ticketPriceBook();
      const area = el.dataset.area;
      const comp = el.dataset.comp;
      const dir = Number(el.dataset.dir) < 0 ? -1 : 1;
      if (book[area] && Object.prototype.hasOwnProperty.call(book[area], comp)) {
        book[area][comp] = Math.max(0, Math.min(500, Number(book[area][comp]) + dir));
        ticketPriceBook();
        playSfx("TURN.WAV");
        renderOverlay();
      }
      return;
    }
    if (action === "ticketAllAdjust") {
      const book = ticketPriceBook();
      const dir = Number(el.dataset.dir) < 0 ? -1 : 1;
      for (const a of TICKET_AREAS) {
        for (const comp of TICKET_COMPS) book[a.key][comp] = Math.max(0, Math.min(500, Number(book[a.key][comp]) + dir));
      }
      ticketPriceBook();
      playSfx("TURN.WAV");
      renderOverlay();
      showToast("All ticket prices adjusted by " + (dir > 0 ? "+" : "") + dir);
      return;
    }
    if (action === "skipLive") { finishLiveMatch(); return; }
    if (action === "kickOff") {
      if (state.liveMatch && state.liveMatch.phase === "pre") {
        state.liveMatch.phase = "live";
        state.liveMatch.minute = 0;
        state.liveMatch.halfTime = false;
        state.liveMatch.paused = false;
        renderOverlay();
        playSfx("WHISLONG.WAV");
        startLiveTimer();
        showToast("Kick-off!");
      }
      return;
    }
    if (action === "startSecondHalf") {
      if (state.liveMatch) {
        state.liveMatch.halfTime = false;
        state.liveMatch.minute = 46;
        state.liveMatch.paused = false;
        renderOverlay();
        playSfx("WHISLONG.WAV");
        startLiveTimer();
        showToast("Second half under way");
      }
      return;
    }
    if (action === "toggleLivePause") {
      if (state.liveMatch) {
        state.liveMatch.paused = !state.liveMatch.paused;
        if (state.liveMatch.paused) stopLiveTimer(); else startLiveTimer();
        renderOverlay();
        showToast(state.liveMatch.paused ? "Match paused" : "Match resumed");
      }
      return;
    }
    if (action === "cycleLiveSpeed") {
      if (state.liveMatch) {
        const speeds = [1, 2, 4];
        const cur = speeds.indexOf(Number(state.liveMatch.speed) || 1);
        state.liveMatch.speed = speeds[(cur + 1) % speeds.length];
        if (!state.liveMatch.paused) startLiveTimer();
        renderOverlay();
        showToast("Match speed ×" + state.liveMatch.speed);
      }
      return;
    }
    if (action === "newSeason") {
      if (state.game.currentRound!==state.game.fixtures.length) return;
      if (state.modal!=="seasonReview") {
        state.modal="seasonReview";
        renderOverlay();
        return;
      }
      const review = Engine.managerReview(state.game);
      if (review.reason==="approach" && !review.offers.length) takeManagerJob("stay");
      else { state.modal = "managerReview"; renderOverlay(); }
    }
  });

  overlay.addEventListener("mouseover", (ev) => {
    if (!ROOM_SCREEN_SET.has(state.screen) || state.modal) return;
    const target = ev.target;
    const spot = target && target.closest ? target.closest(".office-spot[data-hover]") : null;
    if (!spot) return;
    setOfficeHover(spot.dataset.hover);
  });

  overlay.addEventListener("mouseout", (ev) => {
    if (!ROOM_SCREEN_SET.has(state.screen)) return;
    const target = ev.target;
    const spot = target && target.closest ? target.closest(".office-spot[data-hover]") : null;
    if (!spot) return;
    const related = ev.relatedTarget;
    const to = related && related.closest ? related.closest(".office-spot[data-hover]") : null;
    if (to === spot) return;
    if (to && spot && to.dataset && spot.dataset && to.dataset.hover === spot.dataset.hover) return;
    setOfficeHover(null);
  });

  overlay.addEventListener("input", ev => {
    if (ev.target.dataset.clubField && editDraft) editDraft[ev.target.dataset.clubField] = ev.target.value;
    if (ev.target.id === "managerNameInput") state.nameDraft = ev.target.value;
  });

  overlay.addEventListener("change", (ev) => {
    const nameInput = ev.target.closest('input[data-role="managerName"]');
    if (nameInput) {
      state.managerName = (nameInput.value || "").trim() || MANAGER_DEFAULT;
      return;
    }
    const formSel = ev.target.closest('select[data-role="formation"]');
    if (formSel) {
      Engine.setFormation(state.game, formSel.value);
      renderOverlay();
      showToast("Formation: " + formSel.value);
      return;
    }
    const mentSel = ev.target.closest('select[data-role="mentality"]');
    if (mentSel) {
      Engine.setMentality(state.game, mentSel.value);
      renderOverlay();
      showToast("Mentality: " + mentSel.value);
      return;
    }
    const sel = ev.target.closest('select[data-role="team"]');
    if (!sel) return;
    state.teamId = Number(sel.value);
    state.game = Engine.createGame(state.teamId);
    state.game.managerName = state.managerName;
    state.division = DIVISION_CODES[Number(currentTeam().division) || 0] || "341";
    state.resultsComp = state.division;
    state.tool = "";
    state.tacticSlot = 0;
    renderOverlay();
    showToast("New career: " + currentTeam().name);
  });

  toolbar.addEventListener("click", (ev) => {
    if(slotBusy) return;
    if (["managerReview","resignConfirm","retireConfirm"].includes(state.modal)) return;
    const btn = ev.target.closest("button[data-tool]");
    if (!btn) return;
    const tool = TOOLS[Number(btn.dataset.tool)];
    if (!tool) return;
    if (tool.modal==="faxViewer" && (!officeFaxes().length || state.modal==="faxViewer")) return;
    if (tool.action!=="exitScreen") finishFax();
    if (tool.action === "playMatch") {
      if (state.liveMatch) {
        if (state.liveMatch.phase !== "live" && state.liveMatch.phase !== "ft") setScreen("matchscr");
        return;
      }
      advanceGame();
      return;
    }
    if (tool.action === "exitScreen") {
      exitCurrentScreen();
      return;
    }
    if (tool.action === "exit") {
      state.modal = "exit";
      renderOverlay();
      return;
    }
    if (tool.action === "save") {
      state.modalReturn = null;
      state.modal = "save";
      renderOverlay();
      return;
    }
    if (tool.modal === "noticeBoard" && !officeNotices().length) return; // no-op when empty
    if (tool.screen === "news" && !(state.game.news || []).length) return; // no newspaper yet
    if (tool.modal === "filePlayer") state.cabView = "Wages";
    if (tool.modal === "faxViewer") state.faxIndex = 0;
    if (tool.screen === "accounts") state.accountsPeriod = "week";
    setScreen(tool.screen, tool.label, tool.screen === "ground" ? { groundPanel: tool.groundPanel || null } : undefined);
    if (tool.modal) {
      if (tool.modal==="faxViewer") { state.modalReturn="fax"; playSfx("FAX.WAV"); }
      state.modal = tool.modal;
      renderOverlay();
    }

  });

  const btnCompare = document.getElementById("btnCompare");
  const btnTitle = document.getElementById("btnTitle");
  const btnMusic = document.getElementById("btnMusic");
  const btnFullscreen = document.getElementById("btnFullscreen");
  if (btnCompare) btnCompare.addEventListener("click", () => { window.location.href = "compare.html"; });
  if (btnTitle) btnTitle.addEventListener("click", () => setScreen("title"));
  if (btnMusic) {
    btnMusic.addEventListener("click", () => {
      state.options.music = !state.options.music;
      if (state.options.music) startMusic(); else stopMusic();
      updateMusicButton();
      if (state.screen === "start" && state.startStep === "options") renderOverlay();
      showToast("Music is " + (state.options.music ? "On" : "Off"));
    });
  }
  if (btnFullscreen) {
    btnFullscreen.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
  }

  window.addEventListener("resize", fitStage);
  document.addEventListener("fullscreenchange", fitStage);
  document.addEventListener("keydown", (ev) => {
    if (state.screen === "start" && !state.modal && ev.target.id === "managerNameInput") {
      if (ev.key === "Enter" && !ev.isComposing) {
        ev.preventDefault();
        overlay.querySelector('[data-step="team"]').click();
        return;
      }
      if (ev.key === "Escape" && !overlay.querySelector(".dos-names").hidden) {
        ev.preventDefault();
        overlay.querySelector('[data-action="names"]').click();
        return;
      }
    }
    if (state.screen === "news" && !state.modal && !ev.altKey && !ev.metaKey && ["ArrowLeft","ArrowRight"].includes(ev.key)) {
      ev.preventDefault();
      const count = state.game.news.length;
      if (count > 1) {
        state.newsIndex = (state.newsIndex + (ev.key === "ArrowRight" ? 1 : -1) + count) % count;
        playSfx("TURN.WAV");
        renderOverlay();
      }
      return;
    }
    if (ev.key !== "Escape") return;
    if (state.modal === "teamEdit" && editingPlayer) {
      editingPlayer = null;
      renderOverlay();
      return;
    }
    if (state.modal === "deleteSaveClassic") {
      overlay.querySelector('[data-action="deleteSaveCancel"]').click();
      return;
    }
    ev.preventDefault();
    if (!state.modal && (state.screen === "start" ||
        (state.screen === "ground" && !state.groundPanel))) {
      state.modal = "exit";
      renderOverlay();
      return;
    }
    if (!state.modal && ["title","matchscr"].includes(state.screen)) return;
    exitCurrentScreen();
  });

  loadSlots();
  Object.values(SCREENS).forEach((s) => { const img = new Image(); img.src = s.src; });

  hub?.addEventListener("graphicschange", () => syncMusicForScreen(state.screen, true));
  hub?.addEventListener("menuopen", () => {
    stopMusic();
    stopSpeech();
    activeEffects.forEach(effect => effect.pause());
    activeEffects.clear();
    overlay.querySelectorAll("video,audio").forEach(player => player.pause());
  });
  hub?.addEventListener("menustart", () => {
    fitStage();
    if (!overlay.querySelector("video")) startMusic();
  });

  initAudio();
  renderToolbar();
  setScreen("start");
  fitStage();
})();
