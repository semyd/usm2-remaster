// Generated from src/engine.js by npm run build. Edit the source modules.
"use strict";
(() => {
  // src/core/random.ts
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function() {
      a = a + 1831565813 >>> 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function createOriginalRng(seed) {
    let state = Number(seed) >>> 0 || 1831565813;
    function nextRange(range) {
      const n = Math.trunc(Number(range) || 0);
      if (n <= 0) return 0;
      const start = n < 256 ? 7 : 15;
      for (let i = start; i < 32; i++) {
        if ((state & 1) === 0) {
          state = state >>> 1;
        } else {
          state = (state >>> 1 | 1073741824) >>> 0;
        }
        if ((state & 8) !== 0) state = (state ^ 1073741824) >>> 0;
      }
      const signed = state | 0;
      return (signed % n + n) % n;
    }
    const rng = () => nextRange(65536) / 65536;
    rng.int = nextRange;
    rng.getState = () => state >>> 0;
    rng.setState = (value) => {
      state = Number(value) >>> 0 || 1;
    };
    return rng;
  }
  function hashSeed(teamId, seed) {
    return ((seed == null ? 19960817 : seed) >>> 0 ^ Math.imul(teamId + 1, 2654435761)) >>> 0;
  }

  // src/engine/competitions/calendar.ts
  var DAY = 864e5;
  var LEAGUE_MIDWEEKS = [3, 11, 19, 27, 35];
  function leagueDays(count) {
    const weeks = count === 46 ? LEAGUE_MIDWEEKS : count === 42 ? [19] : [];
    const days = [];
    for (let i = 0; i < 41; i++) {
      if (count !== 38 || ![10, 20, 30].includes(i)) days.push(i * 7);
      if (weeks.includes(i)) days.push(i * 7 + 4);
    }
    return days;
  }
  var DAYS_BY_ROUNDS = new Map([38, 42, 46].map((count) => [count, leagueDays(count)]));
  var SATURDAYS = leagueDays(0);
  function seasonDate(season, index, count) {
    const first = new Date(Date.UTC(1995 + season, 7, 15));
    const saturday = first.getTime() + (6 - first.getUTCDay()) * DAY;
    const days = DAYS_BY_ROUNDS.get(count) ?? SATURDAYS;
    return new Date(saturday + days[index] * DAY).toISOString();
  }
  var CUP_WEEKS = Array.from({ length: 40 }, (_, i) => i).filter((i) => !LEAGUE_MIDWEEKS.includes(i));
  var CUP_SLOTS = {
    fa: [8, 9, 12, 13, 16, 17, 19, 20, 23, 24, 27, 28, 31, 34],
    lc: [0, 1, 3, 4, 7, 10, 14, 18, 21, 25],
    ec: [2, 5, 6, 11, 15, 22, 26, 29, 30, 32, 33],
    cw: [2, 5, 6, 11, 15, 22, 26, 29, 32],
    ue: [2, 5, 6, 11, 15, 22, 26, 29, 33]
  };
  var SUFFIX = { first: " 1st Leg", second: " 2nd Leg", replay: " Replay" };
  function shuffleTeams(ids, rng) {
    const pool = ids.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool;
  }
  function cupSeed(game, cup) {
    return hashSeed(cup.key.charCodeAt(0) * 256 + cup.key.charCodeAt(1), game.seed ^ Math.imul(cup.slot + 1, 7919));
  }
  function pendingCupDates(game, id) {
    const rows = [];
    for (const cup of game.cups || []) {
      if (!cup.next) continue;
      const add = (slot, label) => {
        const week = CUP_WEEKS[CUP_SLOTS[cup.key][slot]];
        if (week == null) return;
        const date = new Date(Date.parse(game.fixtures[0].date) + (week * 7 + 4) * DAY).toISOString();
        rows.push({ pending: true, date, competition: cup.name + label, opposition: "", score: "", round: "" });
      };
      const premier = game.divisions[0].includes(id);
      if (cup.key === "fa" && cup.slot < 4 && (premier || game.divisions[1].includes(id))) add(4, "");
      if (cup.key === "lc" && cup.slot < 2 && premier) {
        add(2, "");
        add(3, " 2nd Leg");
      }
      if (cup.next.mode === "first" && cup.next.pairs.some((p) => p.home === id || p.away === id)) add(cup.slot + 1, " 2nd Leg");
    }
    return rows;
  }
  function scheduleCup(game, cup, pairs, mode, round) {
    const week = CUP_WEEKS[CUP_SLOTS[cup.key][cup.slot]];
    const date = new Date(Date.parse(game.fixtures[0].date) + (week * 7 + 4) * DAY).toISOString();
    const suffix = SUFFIX[mode] || "";
    cup.next = { date, mode, round, competition: cup.name + " " + round + suffix, pairs };
  }
  function buildFixtures(leagueIds, rng, season) {
    const list = shuffleTeams(leagueIds, rng);
    const n = list.length;
    const firstHalf = [];
    let rotate = list;
    for (let r = 0; r < n - 1; r++) {
      const pairs = [];
      for (let i = 0; i < n / 2; i++) {
        const a = rotate[i];
        const b = rotate[n - 1 - i];
        pairs.push((i === 0 ? r : i) % 2 === 0 ? { home: a, away: b } : { home: b, away: a });
      }
      firstHalf.push(pairs);
      rotate = [rotate[0], rotate[n - 1], ...rotate.slice(1, n - 1)];
    }
    const rounds = firstHalf.map((pairs, i) => ({ round: i + 1, pairs }));
    firstHalf.forEach((pairs, i) => {
      rounds.push({
        round: firstHalf.length + i + 1,
        pairs: pairs.map((p) => ({ home: p.away, away: p.home }))
      });
    });
    return rounds.map((rd, idx) => ({
      round: rd.round,
      date: seasonDate(season, idx, rounds.length),
      pairs: rd.pairs,
      results: null
    }));
  }

  // src/core/math.ts
  var clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function truncDiv(a, b) {
    return Math.trunc(a / b);
  }

  // src/engine/career/manager.ts
  function createManagerReviews({ teamById, managed, getSquad }) {
    function managerTerms(teamId) {
      const rating = clamp(Number(teamById(teamId).ratingA) || 1, 1, 20);
      return {
        teamId,
        years: rating >= 18 ? 5 : rating >= 12 ? 4 : 3,
        salary: 5e3 + rating * 3500
      };
    }
    function ensureManager(game) {
      if (!game.manager) {
        const terms = managerTerms(game.teamId);
        game.manager = {
          joined: 1,
          joinedDate: "1996-08-03",
          years: Math.max(1, terms.years - game.season + 1),
          salary: game.managerSalary ?? terms.salary,
          history: [],
          status: "active"
        };
      }
      game.managerSalary = game.manager.salary;
      return game.manager;
    }
    function managerReview(game) {
      const manager = ensureManager(game);
      const end = game.currentRound === game.fixtures.length;
      const reason = manager.status !== "active" ? manager.status : !end ? "active" : manager.years === 1 ? "expiry" : "approach";
      const offers = [];
      if (reason === "active" || reason === "retired") return { reason, offers };
      const c = game.confidence;
      const mean = Math.trunc((c.chairmanOpinion + c.staffMorale + c.fanMorale + c.financialStability) / 4);
      const rating = teamById(game.teamId).ratingA || 1;
      const score = Math.min(127, 70 + 3 * rating) - 50 + mean;
      const rng = mulberry32(hashSeed(game.teamId, game.seed ^ 529328 ^ game.currentRound));
      if (reason === "approach" && (score < 150 || Math.floor(rng() * 50) < 20))
        return { reason, offers };
      if (reason === "expiry" && c.jobSecurity >= 40)
        offers.push({ ...managerTerms(game.teamId), renewal: true });
      const reputation = Math.floor((mean + c.jobSecurity) / 2);
      if (reputation >= 35) {
        const reserved = new Set(Object.values(game.local?.decisions ?? {}).map((o) => o?.teamId));
        const maxRating = rating + Math.floor((reputation - 60) / 8);
        const pool = (end ? game.divisions.flat() : game.leagueIds).filter((id) => !managed(game, id) && !reserved.has(id) && teamById(id).ratingA <= maxRating && getSquad(id, 0, game).length >= 16).map((id) => ({ id, rank: rng() + teamById(id).ratingA / 12 })).sort((a, b) => b.rank - a.rank);
        for (const { id } of pool.slice(0, reason === "approach" ? 1 : 3))
          offers.push(managerTerms(id));
      }
      return { reason, offers };
    }
    return { ensureManager, managerReview };
  }

  // src/engine/career/history.ts
  function seasonRecord(st) {
    if (st.record) return st.record;
    const apps = st.apps || 0;
    return [
      apps,
      st.subs || 0,
      st.goals || 0,
      st.assists || 0,
      st.mom || 0,
      (st.form || 0) * apps,
      st.yellow || 0,
      st.red || 0
    ];
  }
  function addRecord(a, b) {
    return a.map((n, i) => n + (b?.[i] || 0));
  }
  function recordRatings(ratings, stateFor) {
    if (!ratings) return;
    const rows = [...ratings.home, ...ratings.away];
    if (!rows.length) return;
    const best = rows.reduce((a, b) => a.rating >= b.rating ? a : b);
    for (const row of rows) {
      const st = stateFor(row.id);
      st.record = addRecord(seasonRecord(st), [
        1,
        Number(!!row.substitute),
        row.goals,
        row.assists,
        Number(row === best),
        row.rating,
        row.yellow,
        row.red
      ]);
    }
  }
  function archivePlayer(st, season) {
    const current = seasonRecord(st);
    if (!current[0] || st.leftClub) return;
    st.previousTotals = addRecord(current, st.previousTotals);
    st.recent = [[season, ...current], ...(st.recent || []).slice(0, 2)];
    st.record = current.map(() => 0);
  }
  function playerHistory(game, id) {
    const st = game.playerState[id] || {};
    const current = seasonRecord(st);
    function summary([apps, subs, goals, assists, mom, ratings, yellow, red]) {
      return { apps, subs, goals, assists, mom, performance: apps ? Math.round(ratings / apps) : null, yellow, red };
    }
    return {
      current: summary(current),
      career: summary(addRecord(current, st.previousTotals)),
      recent: (st.recent || []).map(([season, ...row]) => ({ season, ...summary(row) }))
    };
  }

  // src/models/player.ts
  function avgAttrs(attrs) {
    if (!attrs || !attrs.length) return 0;
    let sum = 0;
    for (let i = 0; i < attrs.length; i++) sum += attrs[i];
    return Math.round(sum / attrs.length);
  }
  function playerAttr(player, index, fallback, state) {
    const attrs = player && player.attrs;
    const base = attrs && attrs[index];
    const boost = state && Array.isArray(state.attrBoosts) ? Number(state.attrBoosts[index]) || 0 : 0;
    const v = Number.isFinite(base) ? base + boost : Number.isFinite(fallback) ? fallback : 0;
    return Number.isFinite(v) ? v : fallback;
  }

  // src/engine/match/ratings.ts
  function roleRatingFor(player, role, state) {
    const cond = clamp(Number(state && state.condition != null ? state.condition : 100), 10, 100);
    const form = clamp(Number(state && state.form != null ? state.form : 50), 0, 100);
    const attrs = [];
    for (let i = 0; i < 11; i++) attrs.push(playerAttr(player, i, 0, state));
    const a0 = attrs[0], a1 = attrs[1], a2 = attrs[2], a3 = attrs[3];
    const a4 = attrs[4], a6 = attrs[6], a7 = attrs[7], a8 = attrs[8], a9 = attrs[9];
    const conditionScaled = truncDiv(Math.round(cond) + 1900, 20);
    let level = truncDiv((a7 + 100) * (conditionScaled - (10 - truncDiv(Math.round(form), 10))), 200);
    const temperament = attrs[10];
    if (temperament === 15) level -= 5;
    else if (temperament === 16) level -= 2;
    else if (temperament === 18) level += 2;
    else if (temperament === 19) level += 5;
    level = Math.max(0, level);
    const local54 = truncDiv(a4 * level, 100);
    const local24 = truncDiv(a0 * level, 100);
    const defBase = truncDiv(a1 * level, 100);
    const level2 = level + 100;
    const midBase = truncDiv(a2 * level2, 200);
    const fwdBase = truncDiv(a3 * level2, 200);
    const pace = truncDiv(a6 * level2, 200);
    const tech = truncDiv(a9 * level2, 200);
    const strength = a8;
    const x5 = truncDiv(midBase, 5);
    const gkRaw = local24 >= Math.max(defBase, midBase, fwdBase) ? truncDiv(local24 * 6, 5) : local24;
    const defRaw = defBase >= Math.max(local24, midBase, fwdBase) ? truncDiv(defBase * 6, 5) : defBase;
    const midRaw = midBase >= Math.max(local24, defBase, fwdBase) ? truncDiv(midBase * 6, 5) : midBase;
    const fwdRaw = fwdBase >= Math.max(local24, defBase, midBase) ? truncDiv(fwdBase * 6, 5) : fwdBase;
    const scores = [
      truncDiv((gkRaw + x5 + truncDiv(tech, 8) + truncDiv(pace, 4) + truncDiv(strength, 15)) * 100, 163),
      truncDiv((truncDiv(tech, 10) + defRaw + x5 + truncDiv(local54, 15) + truncDiv(pace, 15) + truncDiv(strength, 15)) * 100, 148),
      truncDiv((truncDiv(strength, 10) + midRaw + truncDiv(fwdBase, 4) + truncDiv(local54, 8) + truncDiv(defBase, 6) + truncDiv(tech, 4)) * 100, 188),
      truncDiv((truncDiv(strength, 6) + truncDiv(tech, 4) + truncDiv(local54, 7) + fwdRaw + x5) * 100, 175)
    ];
    const idx = role === "GK" ? 0 : role === "DEF" ? 1 : role === "MID" ? 2 : 3;
    return clamp(scores[idx], 10, 99);
  }
  function scaleMatchRatings(home, away, homeGoals, awayGoals) {
    if (homeGoals === awayGoals) return;
    const [winners, losers] = homeGoals > awayGoals ? [home, away] : [away, home];
    for (const r of winners) r.rating = Math.round(r.rating * 1.1);
    if (Math.min(homeGoals, awayGoals) < 2 && Math.abs(homeGoals - awayGoals) > 1)
      for (const r of losers) r.rating = Math.round(r.rating * 0.95);
  }

  // src/engine/match/formations.ts
  var FORMATIONS = [
    { label: "4 4 2", def: 4, mid: 4, fwd: 2 },
    { label: "4 1 5", def: 4, mid: 1, fwd: 5 },
    { label: "4 2 4", def: 4, mid: 2, fwd: 4 },
    { label: "4 3 3", def: 4, mid: 3, fwd: 3 },
    { label: "4 5 1", def: 4, mid: 5, fwd: 1 },
    { label: "5 1 4", def: 5, mid: 1, fwd: 4 },
    { label: "5 2 3", def: 5, mid: 2, fwd: 3 },
    { label: "5 3 2", def: 5, mid: 3, fwd: 2 },
    { label: "5 4 1", def: 5, mid: 4, fwd: 1 },
    { label: "6 1 3", def: 6, mid: 1, fwd: 3 },
    { label: "6 2 2", def: 6, mid: 2, fwd: 2 },
    { label: "6 3 1", def: 6, mid: 3, fwd: 1 },
    { label: "3 1 6", def: 3, mid: 1, fwd: 6 },
    { label: "3 2 5", def: 3, mid: 2, fwd: 5 },
    { label: "3 3 4", def: 3, mid: 3, fwd: 4 },
    { label: "3 4 3", def: 3, mid: 4, fwd: 3 },
    { label: "3 5 2", def: 3, mid: 5, fwd: 2 },
    { label: "3 6 1", def: 3, mid: 6, fwd: 1 }
  ];
  var MENTALITIES = ["defensive", "balanced", "attacking"];
  var DEFAULT_FORMATION = "4 4 2";
  function formationDef(label) {
    return FORMATIONS.find((f) => f.label === label) || FORMATIONS[0];
  }
  function formationEffect(formationLabel, mentality) {
    const f = formationDef(formationLabel);
    let attack = clamp(0.94 + (f.fwd - 3) * 0.03 + (f.mid - 4) * 0.012, 0.86, 1.22);
    let defense = clamp(0.94 + (f.def - 4) * 0.03 + (f.mid - 4) * 0.012, 0.86, 1.22);
    if (mentality === "attacking") {
      attack *= 1.08;
      defense *= 0.94;
    } else if (mentality === "defensive") {
      attack *= 0.94;
      defense *= 1.08;
    }
    return {
      attack: Math.round(attack * 100) / 100,
      defense: Math.round(defense * 100) / 100
    };
  }
  function formationSlots(label) {
    const f = formationDef(label);
    const table = typeof window !== "undefined" && window.USM2_FORMATIONS || {};
    const norm = (s) => String(s || "").replace(/\x00.*$/, "").trim();
    const entry = Object.keys(table).map((k) => table[k]).find((e) => e && norm(e.label) === norm(label));
    if (!entry || !Array.isArray(entry.slots) || entry.slots.length < 11) {
      const positions = [{ role: "GK", x: 21, y: 98 }];
      const lines = [
        { role: "DEF", count: f.def, y0: 28, y1: 185 },
        { role: "MID", count: f.mid, y0: 16, y1: 200 },
        { role: "FWD", count: f.fwd, y0: 55, y1: 150 }
      ];
      const xstep = { DEF: 143, MID: 197, FWD: 251 };
      for (const line of lines) {
        for (let i = 0; i < line.count; i++) {
          const y = line.count === 1 ? 98 : line.y0 + i * (line.y1 - line.y0) / (line.count - 1);
          positions.push({ role: line.role, x: xstep[line.role], y: Math.round(y) });
        }
      }
      return positions.map((p) => ({ role: p.role, fx: p.x / 400, fy: p.y / 212 }));
    }
    return entry.slots.slice(0, 11).map(([x, y]) => ({ role: "F", fx: x / 400, fy: y / 212 }));
  }
  function formationPositions(label) {
    const slots = formationSlots(label);
    const f = formationDef(label);
    const roles = [];
    roles.push("GK");
    for (let i = 0; i < f.def; i++) roles.push("DEF");
    for (let i = 0; i < f.mid; i++) roles.push("MID");
    for (let i = 0; i < f.fwd; i++) roles.push("FWD");
    return slots.map((s, i) => ({ role: roles[i] || "F", x: Math.round(s.fx * 100), y: Math.round(s.fy * 100) }));
  }

  // src/engine/match/board.ts
  function boardPlan(tactics, zone, away = false, restart = true) {
    if (!tactics?.boards) return null;
    const prefix = tactics.formation + "/";
    const boards = tactics.boards;
    const read = (mode, step) => boards[prefix + mode + "/" + zone + "/" + step];
    const valid = (rows) => Array.isArray(rows) && rows.length === 11 && rows.every((p) => Number.isFinite(p?.x) && Number.isFinite(p.y));
    const point = (p) => ({
      u: clamp(away ? 100 - p.x : p.x, 2, 98) / 100,
      v: clamp(away ? 100 - p.y : p.y, 4, 96) / 100,
      move: p.move
    });
    const base = read(zone < 5 ? "Attack Posn" : "Defend Posn", 0);
    const shape = valid(base) ? base.map(point) : null;
    const frames = [];
    for (const mode of restart ? ["Set Piece", "Move"] : ["Move"]) {
      for (let step = 0; step <= 10; step++) {
        const rows = read(mode, step);
        if (valid(rows)) frames.push({ mode, step, players: rows.map(point) });
      }
    }
    return shape || frames.length ? { shape, frames } : null;
  }
  function boardInfluence(game, homeId, awayId, homeRows, awayRows) {
    const normal = { attack: 0, defense: 0, weights: null };
    if (!game?.tactics || game.teamId !== homeId && game.teamId !== awayId) return normal;
    const orders = game.tactics.individualInstructions;
    if (!orders && !game.tactics.boards) return normal;
    const attack = boardPlan(game.tactics, 3, false, false);
    const defense = boardPlan(game.tactics, 8, false, false);
    if (!attack && !defense && !orders) return normal;
    const defaults = formationPositions(game.tactics.formation);
    const own = game.teamId === homeId ? homeRows : awayRows;
    const weights = /* @__PURE__ */ new Map();
    let depth = 0, cover = 0;
    for (let i = 1; i < own.length; i++) {
      const initial = defaults[i].x / 100;
      const runs = attack?.frames.map((f) => f.players[i]) || [];
      const position = attack?.shape?.[i];
      const advance = (runs.at(-1)?.u ?? position?.u ?? initial) - initial;
      const retreat = initial - (defense?.frames.at(-1)?.players[i].u ?? defense?.shape?.[i].u ?? initial);
      const order = orders?.[own[i].id];
      const push = order === "Up" ? 1 : order === "Back" ? -1 : 0;
      const wide = order === "Left" || order === "Right";
      depth += advance + push * 0.12;
      cover += retreat - push * 0.12;
      const shot = runs.some((p) => p.move === "Shoot");
      const pass = runs.some((p) => p.move === "Pass");
      weights.set(own[i], {
        shot: clamp(1 + advance * 1.6 + push * 0.3 - (wide ? 0.12 : 0) + (shot ? 0.65 : 0) - (pass ? 0.25 : 0), 0.25, 2.4),
        pass: (pass ? 1.8 : shot ? 0.8 : 1) * (wide ? 1.35 : 1)
      });
    }
    return {
      attack: clamp(depth * 0.06 - cover * 0.025, -0.1, 0.1),
      defense: clamp(cover * 0.06 - depth * 0.025, -0.1, 0.1),
      weights
    };
  }
  function matchWeights(game, homeId, awayId, homeRows, awayRows) {
    const influence = boardInfluence(game, homeId, awayId, homeRows, awayRows);
    const scorerWeight = (r) => (r.role === "FWD" ? 4 : r.role === "MID" ? 2 : r.role === "DEF" ? 1 : 0.05) * (influence.weights?.get(r)?.shot ?? 1);
    const assistWeight = (r) => (r.role === "MID" ? 4 : r.role === "FWD" ? 3 : r.role === "DEF" ? 1.5 : 0.1) * (influence.weights?.get(r)?.pass ?? 1);
    return { scorerWeight, assistWeight, influence };
  }

  // src/engine/match/shootout.ts
  function shootout(rng) {
    let home = 0, away = 0;
    const kicks = [];
    function kick() {
      const scored = rng() < 0.75;
      kicks.push(scored);
      return Number(scored);
    }
    for (let i = 0; i < 5; i++) {
      home += kick();
      if (home > away + 5 - i || away > home + 4 - i) break;
      away += kick();
      if (Math.abs(home - away) > 4 - i) break;
    }
    while (home === away) {
      home += kick();
      away += kick();
    }
    return { home, away, kicks };
  }

  // src/engine/match/shared.ts
  function commentary() {
    const local = typeof window !== "undefined" && window.USM2_COMMENTARY_PLAIN;
    if (Array.isArray(local)) return local;
    return Array.isArray(globalThis.USM2_COMMENTARY_PLAIN) ? globalThis.USM2_COMMENTARY_PLAIN : [];
  }
  function matchTeam(teams, id) {
    const team = teams.get(id);
    if (!team) throw new RangeError("Unknown match team " + id);
    return team;
  }

  // src/engine/match/tables.ts
  var SCORE_TABLE = [
    [0, 11, 22, 10, 1, 0, 0, 11, 21, 12],
    [1, 0, 11, 1, 12, 10, 11, 22, 2, 10],
    [1, 2, 12, 0, 1, 1, 10, 11, 1, 13],
    [1, 1, 2, 12, 13, 3, 11, 10, 1, 1],
    [1, 2, 12, 13, 3, 14, 4, 0, 10, 1],
    [10, 0, 11, 10, 21, 1, 10, 22, 20, 1],
    [0, 11, 22, 10, 1, 21, 12, 20, 2, 11],
    [1, 0, 11, 2, 12, 10, 11, 12, 13, 10],
    [0, 11, 2, 10, 12, 13, 3, 1, 1, 2],
    [10, 1, 1, 2, 11, 2, 12, 3, 13, 1],
    [10, 20, 21, 0, 10, 10, 1, 11, 10, 31],
    [10, 0, 11, 20, 21, 1, 10, 22, 31, 1],
    [11, 22, 10, 1, 0, 33, 21, 12, 0, 11],
    [1, 12, 10, 21, 1, 11, 0, 1, 2, 13],
    [2, 1, 12, 0, 11, 11, 10, 21, 1, 2],
    [10, 0, 20, 21, 31, 30, 10, 1, 10, 10],
    [0, 11, 20, 1, 21, 31, 30, 10, 10, 20],
    [10, 21, 1, 12, 10, 11, 0, 10, 20, 31],
    [10, 1, 11, 11, 21, 12, 0, 0, 10, 1],
    [10, 1, 11, 11, 21, 12, 1, 2, 0, 1],
    [10, 20, 21, 31, 30, 41, 40, 0, 1, 10],
    [1, 10, 10, 20, 11, 20, 21, 30, 31, 10],
    [20, 10, 21, 0, 11, 10, 1, 12, 10, 20],
    [1, 10, 11, 11, 12, 21, 0, 20, 0, 10],
    [0, 11, 0, 11, 10, 1, 10, 1, 22, 11]
  ];
  var REFEREE_NAMES = [
    "M Riley",
    "P Danson",
    "S Dunn",
    "G Barber",
    "P Jones",
    "D Elleray",
    "P Alcock",
    "M Bodenham",
    "M Reed",
    "S Lodge",
    "J Winter",
    "G Poll",
    "K Burge",
    "G Willard",
    "R Dilkes",
    "P Durkin",
    "A Wilkie"
  ];
  var REFEREE_RATINGS = [16, 13, 11, 10, 8, 6, 5, 2, 0, -1, -3, -5, -6, -8, -10, -11, -13];
  var INCIDENT_TABLE = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4];

  // src/engine/match/instant.ts
  function createInstantSimulator({ teamPower, TEAM_BY_ID, ensureTeamState, riggedSide }) {
    function simulateMatch(homeId, awayId, rng, game) {
      const hp = teamPower(homeId, game);
      const ap = teamPower(awayId, game);
      const homeTeam = matchTeam(TEAM_BY_ID, homeId);
      const awayTeam = matchTeam(TEAM_BY_ID, awayId);
      const refereeIdx = Math.floor(rng() * REFEREE_NAMES.length);
      const referee = { name: REFEREE_NAMES[refereeIdx], rating: REFEREE_RATINGS[refereeIdx] };
      const homeAggression = clamp(ensureTeamState(game, homeId).aggression, 0, 2);
      const awayAggression = clamp(ensureTeamState(game, awayId).aggression, 0, 2);
      const formationFor = (teamId) => {
        if (game.local?.clubs[teamId]) return formationDef(game.local.clubs[teamId].tactics.formation);
        if (game && Number(teamId) === game.teamId && game.tactics) return formationDef(game.tactics.formation);
        return formationDef(DEFAULT_FORMATION);
      };
      const factorsFor = (f) => {
        if (f.def > 4) return { atk: 3, def: 5 };
        if (f.fwd > 2) return { atk: 5, def: 3 };
        return { atk: 4, def: 4 };
      };
      const hf = formationFor(homeId);
      const af = formationFor(awayId);
      const hFac = factorsFor(hf);
      const aFac = factorsFor(af);
      const hAttack = hFac.atk * (Math.floor(hp.totals.mid / 2) + hp.totals.gk + hp.totals.def);
      const aAttack = aFac.atk * (Math.floor(ap.totals.mid / 2) + ap.totals.gk + ap.totals.def);
      const hDefence = hFac.def * (Math.floor(hp.totals.mid / (hf.def * 2)) + Math.floor((hf.def + 2) * hp.totals.fwd / 2));
      const aDefence = aFac.def * (Math.floor(ap.totals.mid / (af.def * 2)) + Math.floor((af.def + 2) * ap.totals.fwd / 2));
      let homeTotal = hp.totals.total + Math.trunc((hAttack - aDefence) / 4);
      let awayTotal = ap.totals.total + Math.trunc((aAttack - hDefence) / 4);
      homeTotal = Math.trunc(homeTotal * 110 / 100);
      if (homeTotal > 1100) {
        awayTotal -= homeTotal - 1100;
        homeTotal = 1100;
      }
      if (awayTotal > 1100) {
        homeTotal -= awayTotal - 1100;
        awayTotal = 1100;
      }
      let hBucket = clamp(Math.trunc(homeTotal / 221), 0, 4);
      let aBucket = clamp(Math.trunc(awayTotal / 221), 0, 4);
      const rig = riggedSide(game, homeId, awayId);
      if (rig === homeId) {
        if (hBucket) hBucket--;
        else aBucket = Math.min(4, aBucket + 1);
      } else if (rig === awayId) {
        if (aBucket) aBucket--;
        else hBucket = Math.min(4, hBucket + 1);
      }
      if (hBucket === aBucket && Math.floor(rng() * 3) === 1) {
        if (homeTotal >= awayTotal) {
          if (hBucket < 4) hBucket++;
          else if (aBucket > 0) aBucket--;
        } else if (aBucket < 4) aBucket++;
        else if (hBucket > 0) hBucket--;
      }
      const slot = SCORE_TABLE[hBucket * 5 + aBucket];
      const rint = (n) => rng.int ? rng.int(n) : Math.floor(rng() * n);
      const picked = slot[rint(slot.length)] || 0;
      let homeGoals = Math.floor(picked / 10);
      let awayGoals = picked % 10;
      if (rint(30) > 22) {
        if (homeGoals === 3 && awayGoals < 3) {
          homeGoals += rint(3);
          if (awayGoals !== 0 && homeGoals !== 3) awayGoals += rint(2);
        }
        if (awayGoals === 3 && homeGoals < awayGoals) {
          awayGoals += rint(3);
          if (homeGoals !== 0 && awayGoals !== 3) homeGoals += rint(2);
        }
      }
      let sumH = 0;
      let sumA = 0;
      for (const v of slot) {
        sumH += Math.floor(v / 10);
        sumA += v % 10;
      }
      const homeXg = sumH / slot.length;
      const awayXg = sumA / slot.length;
      const makeRows = (roles) => roles.map((r) => {
        const st = r.state || { condition: 100, form: 50 };
        const startCondition = clamp(Math.round(st.condition != null ? st.condition : 100), 10, 100);
        const drainRange = Math.max(1, 17 - Math.floor(startCondition / 7));
        return {
          id: r.player.id,
          name: `${r.player.first || "?"} ${r.player.surname || ""}`.trim(),
          role: r.role,
          rating: 50,
          goals: 0,
          assists: 0,
          yellow: 0,
          red: 0,
          injured: 0,
          condition: clamp(startCondition - Math.floor(rng() * drainRange), 10, 100)
        };
      });
      const homeRows = makeRows(hp.roles);
      const awayRows = makeRows(ap.roles);
      const pickFrom = (rows, weightFn, excludeId) => {
        let total = 0;
        for (const r of rows) {
          if (excludeId != null && r.id === excludeId) continue;
          total += Math.max(0.01, weightFn(r));
        }
        if (total <= 0) return null;
        let roll = rng() * total;
        for (const r of rows) {
          if (excludeId != null && r.id === excludeId) continue;
          roll -= Math.max(0.01, weightFn(r));
          if (roll <= 0) return r;
        }
        return rows[rows.length - 1] || null;
      };
      const { scorerWeight, assistWeight } = matchWeights(game, homeId, awayId, homeRows, awayRows);
      const homeStats = {
        shotsOn: Math.max(homeGoals, Math.round(hp.totals.total / 170 + rng() * 2)),
        shotsOff: 0,
        freeKicks: 0,
        corners: 0,
        possession: 50,
        fouls: 0,
        yellow: 0,
        red: 0,
        injuries: 0
      };
      const awayStats = {
        shotsOn: Math.max(awayGoals, Math.round(ap.totals.total / 170 + rng() * 2)),
        shotsOff: 0,
        freeKicks: 0,
        corners: 0,
        possession: 50,
        fouls: 0,
        yellow: 0,
        red: 0,
        injuries: 0
      };
      homeStats.shotsOff = Math.max(0, Math.round(homeStats.shotsOn * (0.45 + rng() * 0.55) + rng() * 2));
      awayStats.shotsOff = Math.max(0, Math.round(awayStats.shotsOn * (0.45 + rng() * 0.55) + rng() * 2));
      homeStats.fouls = clamp(8 + Math.floor(rng() * 8), 5, 24);
      awayStats.fouls = clamp(8 + Math.floor(rng() * 8), 5, 24);
      homeStats.corners = clamp(Math.floor(rng.int ? rng.int(100) / 25 : rng() * 4) + Math.round(hp.totals.total / 250), 0, 12);
      awayStats.corners = clamp(Math.floor(rng.int ? rng.int(100) / 25 : rng() * 4) + Math.round(ap.totals.total / 250), 0, 12);
      const possHome = clamp(Math.round(50 + (hp.totals.total - ap.totals.total) / 44 + (rng() * 6 - 3)), 25, 75);
      homeStats.possession = possHome;
      awayStats.possession = 100 - possHome;
      const events = [];
      const addGoals = (rows, goals, team, teamId, opponentRows) => {
        for (let i = 0; i < goals; i++) {
          const scorer = pickFrom(rows, (r) => scorerWeight(r) * (1 + r.rating / 100));
          if (!scorer) continue;
          scorer.goals++;
          scorer.rating += 4;
          if (opponentRows && opponentRows.length) {
            const beaten = opponentRows[rint(opponentRows.length)];
            if (beaten) beaten.rating -= 2;
          }
          let assist = null;
          if (rng() < 0.78) {
            assist = pickFrom(rows, (r) => assistWeight(r) * (1 + r.rating / 100), scorer.id);
            if (assist) {
              assist.assists++;
              assist.rating += 2;
            }
          }
          events.push({
            minute: 1 + Math.floor(rng() * 90),
            type: "goal",
            teamId,
            playerId: scorer.id,
            assistId: assist ? assist.id : null,
            text: `Goal for ${team.name}! ${scorer.name} finds the net.` + (assist ? ` (assist: ${assist.name})` : "")
          });
        }
      };
      const addDiscipline = (rows, team, teamId, stats, aggression) => {
        const si = 2 - clamp(Number(aggression) || 0, 0, 2);
        const threshold = 40 + si * 8 + referee.rating;
        if (Math.floor(rng() * 100) < threshold) {
          const count = INCIDENT_TABLE[Math.floor(rng() * 9) + si] || 0;
          for (let i = 0; i < count; i++) {
            const p = rows[Math.floor(rng() * rows.length)];
            if (!p || p.red) continue;
            if (p.yellow >= 1) {
              p.red = 1;
              p.rating -= 3;
              stats.red++;
              events.push({
                minute: 1 + Math.floor(rng() * 90),
                type: "red",
                teamId,
                playerId: p.id,
                text: `RED CARD! ${p.name} (${team.name}) is sent off.`
              });
            } else {
              p.yellow++;
              p.rating -= 1;
              stats.yellow++;
              events.push({
                minute: 1 + Math.floor(rng() * 90),
                type: "yellow",
                teamId,
                playerId: p.id,
                text: `Yellow card for ${p.name} (${team.name}).`
              });
            }
          }
        }
        if (Math.floor(rng() * 100) < threshold) {
          const count = INCIDENT_TABLE[Math.floor(rng() * 9) + si] || 0;
          for (let i = 0; i < count; i++) {
            const p = rows[Math.floor(rng() * rows.length)];
            if (!p || p.injured) continue;
            p.injured = 1;
            p.rating -= 2;
            p.condition = clamp(p.condition - 10, 10, 100);
            stats.injuries++;
            events.push({
              minute: 1 + Math.floor(rng() * 90),
              type: "injury",
              teamId,
              playerId: p.id,
              text: `${p.name} picks up an injury and leaves the field.`
            });
          }
        }
      };
      addGoals(homeRows, homeGoals, homeTeam, homeId, awayRows);
      addGoals(awayRows, awayGoals, awayTeam, awayId, homeRows);
      addDiscipline(homeRows, homeTeam, homeId, homeStats, homeAggression);
      addDiscipline(awayRows, awayTeam, awayId, awayStats, awayAggression);
      homeStats.freeKicks = clamp(10 + 3 * (awayStats.yellow + awayStats.red + awayStats.injuries) + rint(4), 4, 40);
      awayStats.freeKicks = clamp(10 + 3 * (homeStats.yellow + homeStats.red + homeStats.injuries) + rint(4), 4, 40);
      scaleMatchRatings(homeRows, awayRows, homeGoals, awayGoals);
      const finalizeRows = (rows) => rows.map((r) => ({
        ...r,
        rating: clamp(Math.round(r.rating), 1, 99),
        condition: clamp(Math.round(r.condition), 10, 100)
      }));
      const savesLeft = /* @__PURE__ */ new Map([[homeId, homeStats.shotsOn - homeGoals], [awayId, awayStats.shotsOn - awayGoals]]);
      const chances = clamp(Math.round((homeStats.shotsOff + awayStats.shotsOff) / 3), 2, 8);
      for (let i = 0; i < chances; i++) {
        const isHome = rng() < 0.55;
        const teamId = isHome ? homeId : awayId;
        const team = isHome ? homeTeam : awayTeam;
        const rows = isHome ? homeRows : awayRows;
        const shooter = pickFrom(rows, scorerWeight);
        const oppRows = isHome ? awayRows : homeRows;
        const oppKeeper = oppRows.find((r) => r.role === "GK");
        const lines = [
          `Chance for ${team.name} from a corner, cleared by the defence.`,
          `${shooter ? shooter.name : team.name} shoots from distance \u2014 just wide.`,
          `Good save! ${(isHome ? awayTeam : homeTeam).name}\u2019s goalkeeper keeps the shot out.`,
          `Free kick for ${team.name} on the edge of the box.`
        ];
        let lineIdx = Math.floor(rng() * lines.length);
        if (lineIdx === 2) {
          if (!oppKeeper || !savesLeft.get(teamId)) lineIdx = 3;
          else savesLeft.set(teamId, (savesLeft.get(teamId) ?? 0) - 1);
        }
        const origPool = commentary();
        const originalLine = lineIdx === 0 ? origPool[Math.floor(rng() * origPool.length)] : null;
        if (lineIdx === 1 && shooter) shooter.rating += 1;
        if (lineIdx === 2 && oppKeeper) oppKeeper.rating += 1;
        events.push({
          minute: 1 + Math.floor(rng() * 90),
          type: "chance",
          teamId,
          ...lineIdx === 2 ? { kind: "save", stat: "shotOn", keeperId: oppKeeper?.id, playerId: shooter?.id } : {},
          text: originalLine || lines[lineIdx]
        });
      }
      const offsides = clamp(rint(5), 1, 4);
      for (let i = 0; i < offsides; i++) {
        const isHome = rng() < 0.5;
        const teamId = isHome ? homeId : awayId;
        const team = isHome ? homeTeam : awayTeam;
        const rows = isHome ? homeRows : awayRows;
        const caught = pickFrom(rows, scorerWeight);
        events.push({
          minute: 1 + Math.floor(rng() * 90),
          type: "chance",
          teamId,
          text: `Caught Offside \u2014 ${caught ? caught.name : team.name} (${team.name}) is flagged by the assistant referee.`
        });
      }
      if (rint(4) === 0) {
        const isHome = rng() < 0.5;
        const teamId = isHome ? homeId : awayId;
        const taker = teamId === game.teamId ? game.tactics?.penaltyTakerId : null;
        const attempts = events.filter((e) => e.teamId === teamId && e.playerId != null && (taker == null || e.playerId === taker) && (e.type === "goal" && e.assistId == null || e.kind === "save") && !events.some((other) => other.playerId === e.playerId && other.minute <= e.minute && (other.type === "red" || other.type === "injury")));
        const attempt = attempts[Math.floor(rng() * attempts.length)];
        if (attempt) {
          attempt.penalty = true;
          const player = (isHome ? homeRows : awayRows).find((r) => r.id === attempt.playerId);
          const team = isHome ? homeTeam : awayTeam;
          if (!player) throw new Error("Missing penalty taker");
          attempt.text = attempt.type === "goal" ? `Goal for ${team.name}! ${player.name} scores from the spot.` : `Penalty saved! ${(isHome ? awayTeam : homeTeam).name}\u2019s goalkeeper denies ${player.name}.`;
        }
      }
      const priority = { goal: 0, red: 1, yellow: 2, injury: 3, chance: 4 };
      events.sort((a, b) => a.minute - b.minute || (priority[a.type] ?? 9) - (priority[b.type] ?? 9));
      return {
        homeId,
        awayId,
        homeName: homeTeam.name,
        awayName: awayTeam.name,
        homeGoals,
        awayGoals,
        xgHome: Math.round(homeXg * 100) / 100,
        xgAway: Math.round(awayXg * 100) / 100,
        referee,
        events,
        stats: { home: homeStats, away: awayStats },
        ratings: { home: finalizeRows(homeRows), away: finalizeRows(awayRows) }
      };
    }
    return simulateMatch;
  }

  // src/engine/match/passing.ts
  function passingShape(roles, rows, formation, orders, home) {
    const slots = formationPositions(formation);
    return roles.map(({ player, state }, i) => {
      const order = orders?.[player.id];
      const slot = slots[i];
      const x = slot.x / 100 + (order === "Up" ? 0.09 : order === "Back" ? -0.09 : 0);
      const y = slot.y / 100 + (order === "Left" ? -0.12 : order === "Right" ? 0.12 : 0);
      const skill = (index) => clamp(playerAttr(player, index, 40, state), 0, 100);
      return {
        row: rows[i],
        u: home ? x : 1 - x,
        v: home ? y : 1 - y,
        passing: skill(2),
        throwing: skill(5),
        control: skill(8),
        tackle: skill(1),
        keeping: skill(0)
      };
    });
  }
  function playPass(side, opposition, carrier, direct, pressure, random, dir) {
    const from = side.find((p) => p.row.id === carrier) || side.find((p) => p.row.role === "MID") || side[0];
    if (!from || !opposition.length || side.length < 2) return null;
    let receiver, blocker, best = -1, challenge = 0;
    for (const to of side) {
      if (to === from || to.row.role === "GK") continue;
      const dx = to.u - from.u, dy = (to.v - from.v) * 0.66;
      const length2 = Math.max(1e-3, dx * dx + dy * dy);
      const distance = Math.sqrt(length2);
      let nearest = null, danger = 0;
      for (const rival of opposition) {
        const rx = rival.u - from.u, ry = (rival.v - from.v) * 0.66;
        const t = clamp((rx * dx + ry * dy) / length2, 0.12, 1);
        const gap = (rx - t * dx) ** 2 + (ry - t * dy) ** 2;
        const threat = (0.5 + rival.tackle / 100) / (1 + gap * 180);
        if (threat > danger) {
          danger = threat;
          nearest = rival;
        }
      }
      const weight = (direct ? 0.35 + distance * 2 : 1 / (0.35 + distance * 2)) * (1 + clamp(dir * dx * 1.6, -0.65, 0.9)) * (0.6 + to.control / 100) / (1 + danger * 2);
      const score = Math.pow(random(), 1 / weight);
      if (score > best) {
        best = score;
        receiver = to;
        blocker = nearest;
        challenge = 0.14 + distance * 0.2 + danger * 0.15 + pressure - (from.passing + to.control) * 7e-4;
      }
    }
    if (!receiver) return null;
    const roll = random();
    const cut = blocker && roll < clamp(challenge, 0.12, 0.5);
    const width = Math.abs(receiver.v - 0.5) * 2;
    const outRisk = 0.012 + width * 0.055 + Math.abs(from.v - receiver.v) * 0.024 + (direct ? 8e-3 : 0);
    if (cut && roll < outRisk) {
      const v = receiver.v < 0.5 ? 0 : 1;
      const u = clamp(receiver.u + (receiver.u - from.u) * 0.25, 0.04, 0.96);
      return { from: from.row.id, to: receiver.row.id, interceptor: null, out: { u, v } };
    }
    return { from: from.row.id, to: receiver.row.id, interceptor: cut && blocker ? blocker.row.id : null };
  }
  function throwInPlan(players, spot, long, dir) {
    const field = players.filter((p) => p.row.role !== "GK");
    const distance = (p) => Math.hypot(p.u - spot.u, (p.v - spot.v) * 0.66);
    const taker = field.reduce((best2, p) => !best2 || distance(p) < distance(best2) ? p : best2, null);
    if (!taker) return null;
    const range = long ? 0.19 + taker.throwing * 2e-3 : 0.105;
    let receiver = null, best = Infinity;
    for (const p of players) {
      if (p === taker) continue;
      const cost = Math.abs(distance(p) - range) - (p.u - spot.u) * dir * (long ? 0.6 : 0.1) + (p.row.role === "GK" ? 1 : 0) - p.control * 4e-4;
      if (cost < best) {
        receiver = p;
        best = cost;
      }
    }
    if (!receiver) return null;
    const depth = clamp((receiver.u - spot.u) * dir, -range * 0.65, range * 0.8);
    const targetU = clamp(spot.u + dir * depth, 0.03, 0.97);
    const inset = Math.sqrt(range * range - depth * depth) / 0.66;
    return {
      playerId: taker.row.id,
      receiverId: receiver.row.id,
      long,
      u: spot.u,
      v: spot.v,
      targetU,
      targetV: spot.v === 0 ? inset : 1 - inset
    };
  }

  // src/engine/match/live.ts
  function createLiveSimulator({ teamPower, TEAM_BY_ID, ensureTeamState, riggedSide }) {
    function simulateLiveMatch(homeId, awayId, rng, game) {
      return createLiveMatch(homeId, awayId, rng, game).advance(90);
    }
    function createLiveMatch(homeId, awayId, rng, game, assignedReferee, cupFixture) {
      const tie = cupFixture?.pairs.find((pair) => pair.home === homeId && pair.away === awayId);
      const decisive = tie && cupFixture && ["knockout", "replay", "second"].includes(cupFixture.mode);
      let endMinute = 90;
      const hp = teamPower(homeId, game);
      const ap = teamPower(awayId, game);
      const homeTeam = matchTeam(TEAM_BY_ID, homeId);
      const awayTeam = matchTeam(TEAM_BY_ID, awayId);
      const refereeIdx = Math.floor(rng() * REFEREE_NAMES.length);
      const referee = assignedReferee || { name: REFEREE_NAMES[refereeIdx], rating: REFEREE_RATINGS[refereeIdx] };
      const rint = (n) => rng.int ? rng.int(n) : Math.floor(rng() * n);
      const homeAggression = clamp(ensureTeamState(game, homeId).aggression, 0, 2);
      const awayAggression = clamp(ensureTeamState(game, awayId).aggression, 0, 2);
      const makeRows = (roles) => roles.map((r) => {
        const st = r.state || { condition: 100, form: 50 };
        const startCondition = clamp(Math.round(st.condition != null ? st.condition : 100), 10, 100);
        const drainRange = Math.max(1, 17 - Math.floor(startCondition / 7));
        return {
          id: r.player.id,
          name: `${r.player.first || "?"} ${r.player.surname || ""}`.trim(),
          role: r.role,
          // Live XI ratings start at 45 (0x2d), unlike the 50 (0x32) used by
          // the CPU/Instant simulator FUN_00021088.
          rating: 45,
          goals: 0,
          assists: 0,
          yellow: 0,
          red: 0,
          injured: 0,
          minutes: 0,
          drain: Math.floor(rng() * drainRange),
          condition: startCondition
        };
      });
      let homeRows = makeRows(hp.roles);
      let awayRows = makeRows(ap.roles);
      const retired = [];
      const homeManager = homeId === game.teamId;
      let elapsed = 0, expectedHome = 0, expectedAway = 0;
      let finished;
      const available = (r) => !r.red && !r.injured;
      function syncPlayers(rows, roles) {
        const current = new Map(rows.map((r) => [r.id, r]));
        const next = roles.map(({ player }) => player.id);
        const leaving = rows.filter((r) => !next.includes(r.id));
        if (retired.length + leaving.length > 3 || leaving.some((r) => r.red) || next.some((id) => retired.some((r) => r.id === id)))
          throw new Error("Invalid substitution");
        retired.push(...leaving);
        return roles.map((role) => {
          const row = current.get(role.player.id) || { ...makeRows([role])[0], substitute: true };
          row.role = role.role;
          return row;
        });
      }
      const emptyStats = () => ({
        shotsOn: 0,
        shotsOff: 0,
        freeKicks: 0,
        corners: 0,
        possession: 50,
        fouls: 0,
        yellow: 0,
        red: 0,
        injuries: 0,
        passes: 0,
        completed: 0,
        interceptions: 0,
        passesOut: 0,
        throwIns: 0,
        saves: 0
      });
      const homeStats = emptyStats(), awayStats = emptyStats();
      const events = [];
      const possessionFrames = [];
      const passes = [];
      const result = { passes };
      Object.defineProperty(result, "passes", { enumerable: false, writable: false, configurable: false });
      const passingRng = mulberry32(rng.getState?.() ?? Math.floor(rng() * 4294967295));
      let homeBall = true, carrier = null;
      const restart = (home, id = null) => {
        homeBall = home;
        carrier = id;
      };
      const origPool = commentary();
      const origLine = () => {
        const slots = 583;
        const slot = rint(slots);
        return origPool[Math.floor(slot * origPool.length / slots)];
      };
      const pickRow = (rows, weightFn, excludeId) => {
        let total = 0;
        for (const r of rows) {
          if (!available(r) || r.id === excludeId) continue;
          total += Math.max(0.01, weightFn(r));
        }
        if (total <= 0) return null;
        let roll = rng() * total;
        for (const r of rows) {
          if (!available(r) || r.id === excludeId) continue;
          roll -= Math.max(0.01, weightFn(r));
          if (roll <= 0) return r;
        }
        return null;
      };
      function advance(target, current = game, message) {
        if (!Number.isInteger(target) || target < elapsed || target > endMinute) throw new RangeError("Invalid match minute");
        if (finished) return finished;
        const hpNow = homeManager ? teamPower(homeId, current) : hp;
        const apNow = homeManager ? ap : teamPower(awayId, current);
        if (homeManager) homeRows = syncPlayers(homeRows, hpNow.roles);
        else awayRows = syncPlayers(awayRows, apNow.roles);
        const tactics = current.tactics;
        const intensity = tactics.tackling === "hard" ? 1 : tactics.tackling === "soft" ? -1 : 0;
        const tempo = message === "demand" ? 1.12 : message === "calm" ? 0.94 : message === "encourage" ? 1.04 : 1;
        const risk = message === "demand" ? 1.06 : message === "calm" ? 0.9 : 1;
        const direct = tactics.passing === "long";
        const possessionShift = (homeManager ? 1 : -1) * (direct ? -0.025 : 0);
        const { scorerWeight: baseShot, assistWeight: basePass, influence } = matchWeights(current, homeId, awayId, homeRows, awayRows);
        const marked = /* @__PURE__ */ new Set();
        const own = homeManager ? homeRows : awayRows, opponents = homeManager ? awayRows : homeRows;
        own.forEach((row, i) => {
          if (available(row) && tactics.individualInstructions?.[row.id] === "Man 2 Man")
            marked.add(tactics.marks?.[row.id] ?? opponents[11 - i]?.id);
        });
        const scorerWeight = (r) => baseShot(r) * (marked.has(r.id) ? 0.65 : 1);
        const assistWeight = (r) => basePass(r) * (marked.has(r.id) ? 0.8 : 1);
        const anyWeight = () => 1;
        const homeRatingDiff = ((Number(homeTeam.ratingA) || 10) - (Number(awayTeam.ratingB) || 10)) * 0.022;
        const awayRatingDiff = ((Number(awayTeam.ratingA) || 10) - (Number(homeTeam.ratingB) || 10)) * 0.022;
        const homeRate = clamp(1.32 + (hpNow.attack - apNow.defense) * 0.08 + homeRatingDiff, 0.3, 3.4) * 1.08;
        const awayRate = clamp(1.02 + (apNow.attack - hpNow.defense) * 0.08 + awayRatingDiff, 0.22, 3);
        const rig = riggedSide(game, homeId, awayId);
        const homeChanceP = (homeManager ? tempo * (direct ? 1.04 : 1) : risk) * (rig === homeId ? 0.65 : 1) * (homeRate / 0.22) / 90 * (1 + (homeId === game.teamId ? influence.attack : -influence.defense));
        const awayChanceP = (homeManager ? risk : tempo * (direct ? 1.04 : 1)) * (rig === awayId ? 0.65 : 1) * (awayRate / 0.22) / 90 * (1 + (awayId === game.teamId ? influence.attack : -influence.defense));
        const pBias = clamp(0.5 + (hpNow.totals.total - apNow.totals.total) / 700 + possessionShift + 0.035, 0.28, 0.72);
        const shape = (home, power, rows) => passingShape(
          power.roles,
          rows,
          home === homeManager ? tactics.formation : DEFAULT_FORMATION,
          home === homeManager ? tactics.individualInstructions : null,
          home
        );
        const homeShape = shape(true, hpNow, homeRows), awayShape = shape(false, apNow, awayRows);
        function goalChance(defenders) {
          const keeper = defenders.find((p) => p.row.role === "GK");
          return keeper ? clamp(0.22 + (50 - keeper.keeping) * 14e-4, 0.15, 0.29) : 0.36;
        }
        function setPieceTaker(isHome, key, weight) {
          const rows = isHome ? homeRows : awayRows;
          const chosen = isHome === homeManager && rows.find((r) => r.id === tactics[key] && available(r));
          const fallback = pickRow(rows.filter((r) => r.role !== "GK"), weight);
          return chosen || fallback || rows.find(available);
        }
        const pushShotOff = (minute, isHome) => {
          const teamId = isHome ? homeId : awayId;
          const team = isHome ? homeTeam : awayTeam;
          const rows = isHome ? homeRows : awayRows;
          const stats = isHome ? homeStats : awayStats;
          const shooter = pickRow(rows, scorerWeight);
          stats.shotsOff++;
          restart(!isHome);
          const custom = rint(2) === 0 ? origLine() : null;
          events.push({
            minute,
            type: "chance",
            teamId,
            playerId: shooter ? shooter.id : null,
            stat: "shotOff",
            kind: "shotoff",
            text: custom || `${shooter ? shooter.name : team.name} shoots from distance \u2014 just wide.`
          });
        };
        const pushShotOn = (minute, isHome, penaltyTaker = null) => {
          const teamId = isHome ? homeId : awayId;
          const team = isHome ? homeTeam : awayTeam;
          const oppTeam = isHome ? awayTeam : homeTeam;
          const rows = isHome ? homeRows : awayRows;
          const oppRows = isHome ? awayRows : homeRows;
          const stats = isHome ? homeStats : awayStats;
          const shooter = penaltyTaker || pickRow(rows, scorerWeight);
          const keeper = oppRows.find((r) => r.role === "GK" && available(r));
          stats.shotsOn++;
          const stopper = keeper || oppRows.find(available);
          if (stopper) stopper.rating += 1;
          if (stopper) (isHome ? awayStats : homeStats).saves++;
          restart(!isHome, stopper?.id);
          const custom = rint(2) === 0 ? origLine() : null;
          events.push({
            minute,
            type: "chance",
            teamId,
            playerId: shooter ? shooter.id : null,
            stat: "shotOn",
            kind: "save",
            keeperId: stopper?.id,
            penalty: !!penaltyTaker,
            text: penaltyTaker ? "Penalty saved! " + penaltyTaker.name + " is denied." : custom || `Good save! ${oppTeam.name}'s keeper keeps out ${shooter ? shooter.name : team.name}.`
          });
        };
        const pushGoal = (minute, isHome, penalty) => {
          const teamId = isHome ? homeId : awayId;
          const team = isHome ? homeTeam : awayTeam;
          const rows = isHome ? homeRows : awayRows;
          const oppRows = isHome ? awayRows : homeRows;
          const stats = isHome ? homeStats : awayStats;
          const scorer = penalty || pickRow(rows, (r) => scorerWeight(r) * (1 + r.rating / 100));
          if (!scorer) return;
          let assist = null;
          if (!penalty && rng() < 0.78) {
            assist = pickRow(rows, (r) => assistWeight(r) * (1 + r.rating / 100), scorer.id);
            if (assist) {
              assist.assists++;
              assist.rating += 2;
            }
          }
          restart(!isHome);
          scorer.goals++;
          scorer.rating += 4;
          stats.shotsOn++;
          if (oppRows.length) {
            const beaten = pickRow(oppRows, anyWeight);
            if (beaten) beaten.rating -= 2;
          }
          events.push({
            minute,
            type: "goal",
            teamId,
            playerId: scorer.id,
            assistId: assist ? assist.id : null,
            stat: "goal",
            penalty: !!penalty,
            text: `Goal for ${team.name}! ${scorer.name} finds the net.` + (assist ? ` (assist: ${assist.name})` : "")
          });
        };
        const pushCorner = (minute, isHome) => {
          const teamId = isHome ? homeId : awayId;
          const team = isHome ? homeTeam : awayTeam;
          const stats = isHome ? homeStats : awayStats;
          const taker = setPieceTaker(isHome, "cornerTakerId", assistWeight);
          restart(isHome, taker?.id);
          stats.corners++;
          const custom = rint(2) === 0 ? origLine() : null;
          events.push({
            minute,
            type: "chance",
            teamId,
            playerId: taker?.id,
            stat: "corner",
            kind: "corner",
            text: custom || `Corner for ${team.name}.`
          });
        };
        for (let minute = elapsed + 1; minute <= target; minute++) {
          for (const r of homeRows) if (available(r)) r.minutes++;
          for (const r of awayRows) if (available(r)) r.minutes++;
          const h = homeShape.filter((p) => available(p.row)), a = awayShape.filter((p) => available(p.row));
          if (minute === 46 || minute === 106) restart(false);
          if (minute === 91) restart(true);
          let homeFrames = 0;
          for (let frame = 0; frame < 4; frame++) {
            const pass = playPass(
              homeBall ? h : a,
              homeBall ? a : h,
              carrier,
              direct && homeBall === homeManager,
              (homeBall ? 0.5 - pBias : pBias - 0.5) * 0.12,
              passingRng,
              homeBall ? 1 : -1
            );
            if (pass) {
              const stats = homeBall ? homeStats : awayStats;
              const plan = pass.out && throwInPlan(
                homeBall ? a : h,
                pass.out,
                homeBall !== homeManager && tactics.setPieces?.throwIn === "Long",
                homeBall ? -1 : 1
              );
              if (pass.out && !plan) delete pass.out;
              passes.push({ ...pass, minute, home: homeBall });
              stats.passes++;
              if (plan) {
                stats.passesOut++;
                restart(!homeBall, plan.receiverId);
                (homeBall ? homeStats : awayStats).throwIns++;
                const team = homeBall ? homeTeam : awayTeam;
                events.push({
                  minute,
                  type: "chance",
                  kind: "throwIn",
                  stat: "throwIn",
                  teamId: team.id,
                  passerId: pass.from,
                  passIndex: passes.length - 1,
                  ...plan,
                  text: (plan.long ? "Long throw-in for " : "Throw-in for ") + team.name + "."
                });
              } else if (pass.interceptor != null) {
                restart(!homeBall, pass.interceptor);
                (homeBall ? homeStats : awayStats).interceptions++;
              } else {
                carrier = pass.to;
                stats.completed++;
              }
            }
            if (homeBall) homeFrames++;
          }
          possessionFrames.push(homeFrames);
          const homeLoss = homeRows.length - h.length, awayLoss = awayRows.length - a.length;
          const homeP = homeChanceP * Math.pow(0.9, homeLoss) * Math.pow(1.07, awayLoss) * (0.5 + homeFrames / 4);
          const awayP = awayChanceP * Math.pow(0.9, awayLoss) * Math.pow(1.07, homeLoss) * (1.5 - homeFrames / 4);
          const homeFinish = goalChance(a), awayFinish = goalChance(h);
          expectedHome += homeP * homeFinish;
          expectedAway += awayP * awayFinish;
          const attempt = (home, finish) => {
            const roll = rng();
            if (roll < finish) pushGoal(minute, home, false);
            else if (roll < finish + 0.36) pushShotOff(minute, home);
            else if (roll < 0.88) pushShotOn(minute, home);
            else pushCorner(minute, home);
          };
          if (rng() < homeP) attempt(true, homeFinish);
          if (rng() < awayP) attempt(false, awayFinish);
          if (rng() < 0.014) pushCorner(minute, rng() < pBias);
          const offsideSide = rng() < pBias;
          const trap = tactics.offsideTrap && (offsideSide ? awayId : homeId) === game.teamId;
          if (rng() < (trap ? 0.025 : 0.015)) {
            const rows = offsideSide ? homeRows : awayRows;
            const team = offsideSide ? homeTeam : awayTeam;
            const caught = pickRow(rows, scorerWeight);
            restart(!offsideSide);
            if (caught) caught.rating -= 1;
            events.push({
              minute,
              type: "chance",
              teamId: offsideSide ? homeId : awayId,
              playerId: caught ? caught.id : null,
              stat: "offside",
              kind: "offside",
              text: `Caught Offside \u2014 ${caught ? caught.name : team.name} (${team.name}) is flagged by the assistant referee.`
            });
          }
          if (rng() < 12e-4) {
            const penSide = rng() < pBias;
            const team = penSide ? homeTeam : awayTeam;
            const taker = setPieceTaker(penSide, "penaltyTakerId", scorerWeight);
            if (taker) {
              events.push({
                minute,
                type: "chance",
                teamId: penSide ? homeId : awayId,
                stat: "penalty",
                kind: "penalty",
                playerId: taker.id,
                text: `PENALTY to ${team.name}! The referee points to the spot.`
              });
              if (rng() < 0.68) pushGoal(minute, penSide, taker);
              else pushShotOn(minute, penSide, taker);
            }
          }
          for (const isHome of [true, false]) {
            const aggr = clamp((isHome ? homeAggression : awayAggression) + (isHome === homeManager ? intensity : 0), 0, 2);
            const foulP = 0.015 + aggr * 4e-3 + Math.max(0, Number(referee.rating) || 0) * 4e-4;
            if (rng() >= foulP) continue;
            const teamId = isHome ? homeId : awayId;
            const team = isHome ? homeTeam : awayTeam;
            const oppTeam = isHome ? awayTeam : homeTeam;
            const rows = isHome ? homeRows : awayRows;
            const oppRows = isHome ? awayRows : homeRows;
            const stats = isHome ? homeStats : awayStats;
            const oppStats = isHome ? awayStats : homeStats;
            stats.fouls++;
            oppStats.freeKicks++;
            const offender = pickRow(rows, anyWeight);
            const victim = pickRow(oppRows, scorerWeight);
            const taker = setPieceTaker(!isHome, "fkTakerId", assistWeight);
            restart(!isHome, taker?.id);
            const foulWords = ["Trips", "Fouls", "Pushes", "Holds"];
            const foulWord = foulWords[rint(foulWords.length)];
            events.push({
              minute,
              type: "chance",
              teamId: isHome ? awayId : homeId,
              playerId: victim ? victim.id : null,
              takerId: taker?.id,
              stat: "freekick",
              kind: "foul",
              foulWord,
              offenderId: offender ? offender.id : null,
              offenderTeamId: teamId,
              text: `${foulWord} \u2014 ${offender ? offender.name : team.name}. Free kick to ${oppTeam.name}.`
            });
            const cardThreshold = 0.12 + (Number(referee.rating) || 0) * 6e-3 + aggr * 0.04;
            if (offender && rng() < cardThreshold) {
              if (offender.yellow >= 1) {
                offender.red = 1;
                offender.rating -= 3;
                stats.red++;
                events.push({
                  minute,
                  type: "red",
                  teamId,
                  playerId: offender.id,
                  stat: "red",
                  text: `RED CARD! ${offender.name} (${team.name}) is sent off.`
                });
              } else {
                offender.yellow++;
                offender.rating -= 1;
                stats.yellow++;
                events.push({
                  minute,
                  type: "yellow",
                  teamId,
                  playerId: offender.id,
                  stat: "yellow",
                  text: `Yellow card for ${offender.name} (${team.name}).`
                });
              }
            }
          }
          for (const isHome of [true, false]) {
            if (rng() >= 12e-4) continue;
            const rows = isHome ? homeRows : awayRows;
            const pool = rows.filter(available);
            if (!pool.length) continue;
            const p = pool[rint(pool.length)];
            p.injured = 1;
            p.rating -= 2;
            p.condition = clamp(p.condition - 10, 10, 100);
            const stats = isHome ? homeStats : awayStats;
            stats.injuries++;
            events.push({
              minute,
              type: "injury",
              teamId: isHome ? homeId : awayId,
              playerId: p.id,
              stat: "injury",
              text: `${p.name} picks up an injury and leaves the field.`
            });
          }
        }
        elapsed = target;
        const allHome = homeManager ? homeRows.concat(retired) : homeRows;
        const allAway = homeManager ? awayRows : awayRows.concat(retired);
        let homeFramesTotal = 0;
        for (const f of possessionFrames) homeFramesTotal += f;
        const possHome = elapsed ? Math.round(100 * homeFramesTotal / (elapsed * 4)) : 50;
        homeStats.possession = possHome;
        awayStats.possession = 100 - possHome;
        const homeGoals = allHome.reduce((s, r) => s + r.goals, 0);
        const awayGoals = allAway.reduce((s, r) => s + r.goals, 0);
        const tied = decisive && homeGoals - awayGoals + (tie.carry || 0) === 0;
        if (elapsed === 90 && tied) {
          endMinute = 120;
          result.extraTime = true;
          result.regulation = [homeGoals, awayGoals];
        }
        if (elapsed === endMinute) {
          scaleMatchRatings(allHome, allAway, homeGoals, awayGoals);
          if (tied) result.pens = shootout(rng);
        }
        const finalizeRows = (rows) => rows.map(({ drain, ...r }) => ({
          ...r,
          rating: clamp(Math.round(r.rating), 1, elapsed === endMinute ? 99 : 100),
          condition: clamp(Math.round(r.condition - drain * r.minutes / 90), 10, 100)
        }));
        const snapshot = Object.assign(result, {
          homeId,
          awayId,
          homeName: homeTeam.name,
          awayName: awayTeam.name,
          homeGoals,
          awayGoals,
          xgHome: Math.round(expectedHome * 100) / 100,
          xgAway: Math.round(expectedAway * 100) / 100,
          referee,
          events,
          stats: { home: homeStats, away: awayStats },
          ratings: { home: finalizeRows(allHome), away: finalizeRows(allAway) },
          live: true,
          possessionFrames
        });
        if (elapsed === endMinute) finished = snapshot;
        return snapshot;
      }
      return { advance };
    }
    return { simulateLiveMatch, createLiveMatch };
  }

  // src/engine.js
  (function(global) {
    "use strict";
    const DATA = global.USM2_DATA;
    if (!DATA) {
      global.USM2Engine = null;
      return;
    }
    const DAY2 = 864e5;
    const VERSION = 1;
    const TEAM_BY_ID = new Map(DATA.teams.map((t) => [t.id, t]));
    const PLAYER_BY_ID = new Map(DATA.players.map((p) => [p.id, p]));
    const COACHES = Array.isArray(DATA.coaches) ? DATA.coaches : [];
    const COACH_BY_ID = new Map(COACHES.map((c) => [c.id, c]));
    const STAFF_LIMITS = { physio: 1, scout: 3, coach: 5 };
    const STAFF_KEYS = { physio: "physios", scout: "scouts", coach: "coaches" };
    const STAND_FLAG = { TERRACE: 1, SEATED: 2, COVERED: 4, BUILDING: 8, BOXES: 16 };
    const STAND_UPGRADE_COSTS = [25e4, 4e5, 6e5, 4e5, 6e5, 1e6, 5e5];
    const STAND_UPGRADE_WEEKS = [10, 15, 20, 12, 18, 25, 12];
    const STAND_COVER_COST = 8e5;
    const STAND_COVER_WEEKS = 5;
    const GROUND_STANDS = [
      { id: "north", name: "North Stand", corner: false },
      { id: "south", name: "South Stand", corner: false },
      { id: "west", name: "West Stand", corner: false },
      { id: "east", name: "East Stand", corner: false },
      { id: "ne", name: "N/E Corner", corner: true, requires: [0, 3] },
      { id: "se", name: "S/E Corner", corner: true, requires: [1, 3] },
      { id: "sw", name: "S/W Corner", corner: true, requires: [1, 2] },
      { id: "nw", name: "N/W Corner", corner: true, requires: [0, 2] }
    ];
    const GROUND_FACILITIES = [
      { id: "smallShops", name: "Small Shops", typeId: 2, limit: 8, cells: 4, perTile: 1e4, cost: 4e4 },
      { id: "largeShops", name: "Large Shops", typeId: 4, limit: 8, cells: 5, perTile: 5e4, cost: 25e4 },
      { id: "bars", name: "Bars", typeId: 7, limit: 8, cells: 4, perTile: 3e4, cost: 12e4 },
      { id: "restaurants", name: "Restaurants", typeId: 8, limit: 8, cells: 5, perTile: 8e4, cost: 4e5 },
      { id: "road", name: "Road", typeId: 9, limit: Infinity, cells: 4, perTile: 250, cost: 1e3 },
      { id: "programmes", name: "Programmes", typeId: 0, limit: 8, cells: 1, perTile: 1e3, cost: 1e3 },
      { id: "stalls", name: "Stalls", typeId: 1, limit: 8, cells: 2, perTile: 3e3, cost: 6e3 },
      { id: "burgerBars", name: "Burger Bars", typeId: 5, limit: 8, cells: 2, perTile: 5e3, cost: 1e4 },
      { id: "cafes", name: "Cafes", typeId: 6, limit: 8, cells: 3, perTile: 3e4, cost: 9e4 },
      { id: "carParks", name: "Carpark", typeId: 10, limit: 10, cells: 3, perTile: 5e3, cost: 15e3 }
    ];
    const FACILITY_KEYS = ["programmes", "stalls", "smallShops", "largeShops", "burgerBars", "cafes", "bars", "restaurants", "carParks", "road"];
    const GROUND_FACILITY_SHAPES = {
      0: { w: 1, h: 1, grid: [0] },
      1: { w: 2, h: 1, grid: [2, 1] },
      2: { w: 4, h: 4, grid: [255, 6, 255, 5, 7, 255, 255, 255, 255, 255, 255, 255, 8, 255, 255, 255] },
      4: { w: 5, h: 5, grid: [11, 255, 10, 255, 9, 255, 255, 255, 255, 255, 12, 255, 255, 255, 255, 255, 255, 255, 255, 255, 13, 255, 255, 255, 255] },
      5: { w: 2, h: 1, grid: [4, 3] },
      6: { w: 4, h: 2, grid: [255, 19, 255, 18, 20, 255, 255, 255] },
      7: { w: 5, h: 3, grid: [16, 255, 15, 255, 14, 255, 255, 255, 255, 255, 17, 255, 255, 255, 255] },
      8: { w: 5, h: 5, grid: [23, 255, 22, 255, 21, 255, 255, 255, 255, 255, 24, 255, 255, 255, 255, 255, 255, 255, 255, 255, 25, 255, 255, 255, 255] },
      9: { w: 2, h: 2, grid: [79, 79, 79, 79] },
      10: { w: 3, h: 3, grid: [124, 255, 123, 255, 255, 255, 125, 255, 255] }
    };
    const GROUND_MAP_COLS = 42;
    const GROUND_MAP_ROWS = 111;
    const GROUND_MAP_EMPTY = 122;
    const LEDGER_ROWS = [
      { label: "Gate Receipts", income: ["gateReceipts"] },
      { label: "Season Ticket Sales", income: ["seasonTicketSales"] },
      { label: "Transfer Fees", income: ["transferFees"] },
      { label: "Player Wages", expenditure: ["playerWages"] },
      { label: "Player Bonus & Fines", expenditure: ["playerBonusFines"] },
      { label: "Other Wages", expenditure: ["otherWages"] },
      { label: "Sponsorship", income: ["sponsorship"] },
      { label: "Advertising", income: ["advertising"] },
      { label: "TV Appearances", income: ["tvAppearances"] },
      { label: "Ground Improvements", expenditure: ["groundImprovements"] },
      { label: "Merchandise & Catering", income: ["merchandiseCatering"] },
      { label: "Bank Loan", income: ["bankLoanReceived"], expenditure: ["bankLoanRepaid"] },
      { label: "Bank Interest", income: ["depositInterest"], expenditure: ["loanInterest"] },
      { label: "Miscellaneous", income: ["miscellaneousIncome"], expenditure: ["miscellaneousExpense"] }
    ];
    const LEDGER_KEYS = [
      "gateReceipts",
      "seasonTicketSales",
      "transferFees",
      "playerWages",
      "playerBonusFines",
      "otherWages",
      "sponsorship",
      "advertising",
      "tvAppearances",
      "groundImprovements",
      "merchandiseCatering",
      "bankLoanReceived",
      "bankLoanRepaid",
      "loanInterest",
      "depositInterest",
      "miscellaneousIncome",
      "miscellaneousExpense"
    ];
    const SQUAD_CACHE = /* @__PURE__ */ new Map();
    function defaultStaff(teamId) {
      const rng = mulberry32(hashSeed(Number(teamId), 359167));
      const pick = (role, count) => {
        const pool = COACHES.filter((c) => c.role === role).slice();
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        return pool.slice(0, count).map((c) => c.id);
      };
      return {
        physios: pick("physio", STAFF_LIMITS.physio),
        scouts: pick("scout", 2),
        coaches: pick("coach", 3)
      };
    }
    function normalizeStaff(game) {
      if (!game.staff || typeof game.staff !== "object") {
        game.staff = defaultStaff(game.teamId);
        return game.staff;
      }
      const used = /* @__PURE__ */ new Set();
      for (const role of Object.keys(STAFF_KEYS)) {
        const key = STAFF_KEYS[role];
        const ids = Array.isArray(game.staff[key]) ? game.staff[key] : [];
        game.staff[key] = ids.map(Number).filter((id) => {
          const c = COACH_BY_ID.get(id);
          if (!c || c.role !== role || used.has(id)) return false;
          used.add(id);
          return true;
        }).slice(0, STAFF_LIMITS[role]);
      }
      return game.staff;
    }
    function getStaff(game) {
      if (!game) return { physios: [], scouts: [], coaches: [] };
      return normalizeStaff(game);
    }
    function staffById(id) {
      return COACH_BY_ID.get(Number(id)) || null;
    }
    function staffWage(coach) {
      if (!coach) return 0;
      const mult = coach.role === "coach" ? 1.2 : coach.role === "scout" ? 1 : 1.1;
      return Math.round((350 + coach.ability * 16) * mult / 10) * 10;
    }
    function otherStaff(game) {
      return new Set(Object.values(game.local?.clubs || {}).flatMap((c) => Object.values(c.staff).flat()));
    }
    function separateStaff(game) {
      const used = otherStaff(game);
      for (const [role, key] of Object.entries(STAFF_KEYS)) {
        const current = game.staff[key];
        const pool = COACHES.filter((c) => c.role === role && !used.has(c.id) && !current.includes(c.id));
        game.staff[key] = current.map((id) => used.has(id) ? pool.shift()?.id : id).filter((id) => id != null);
      }
    }
    function availableStaff(game, role) {
      if (!game) return [];
      const staff = normalizeStaff(game);
      const used = /* @__PURE__ */ new Set([...staff.physios, ...staff.scouts, ...staff.coaches, ...otherStaff(game)]);
      return COACHES.filter((c) => (!role || c.role === role) && !used.has(c.id));
    }
    function hireStaff(game, coachId) {
      const coach = staffById(coachId);
      if (!game || !coach) return { ok: false, reason: "Unknown staff member" };
      const staff = normalizeStaff(game);
      const key = STAFF_KEYS[coach.role];
      const used = /* @__PURE__ */ new Set([...staff.physios, ...staff.scouts, ...staff.coaches, ...otherStaff(game)]);
      if (used.has(coach.id)) return { ok: false, reason: "Already on the staff" };
      if (staff[key].length >= STAFF_LIMITS[coach.role]) {
        return { ok: false, reason: `All ${coach.role} positions are filled` };
      }
      staff[key].push(coach.id);
      return { ok: true, coach };
    }
    function fireStaff(game, coachId) {
      const id = Number(coachId);
      if (!game) return { ok: false, reason: "No game" };
      const staff = normalizeStaff(game);
      for (const role of Object.keys(STAFF_KEYS)) {
        const key = STAFF_KEYS[role];
        const idx = staff[key].indexOf(id);
        if (idx >= 0) {
          staff[key].splice(idx, 1);
          delete game.staffTerms?.[id];
          delete game.scouting?.[id];
          for (const [pid, assigned] of Object.entries(game.coachAssignments || {}))
            if (assigned === id) delete game.coachAssignments[pid];
          return { ok: true, coach: staffById(id) };
        }
      }
      return { ok: false, reason: "Staff member not found" };
    }
    function ensurePlayerState(game, playerId) {
      if (!game.playerState) game.playerState = {};
      let st = game.playerState[playerId];
      if (!st) {
        st = { condition: 100, form: 50, lastRating: 50, apps: 0, goals: 0, assists: 0, yellow: 0, red: 0, injuries: 0, suspendedWeeks: 0, yellowSeason: 0 };
        game.playerState[playerId] = st;
      }
      if (!Array.isArray(st.attrBoosts)) st.attrBoosts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      return st;
    }
    function ensureTeamState(game, teamId) {
      if (!game.teamState) game.teamState = {};
      let st = game.teamState[teamId];
      if (!st) {
        const seed = game.seed == null ? 19960817 : Number(game.seed) >>> 0;
        const hash = (Math.imul(Number(teamId) + 1, 2654435761) ^ seed) >>> 0;
        st = { aggression: hash % 3 };
        game.teamState[teamId] = st;
      }
      return st;
    }
    const PLAYER_EVAL = {
      ageValue: [14, 14, 15, 16, 16, 17, 18, 18, 19, 20, 20, 20, 19, 18, 15, 12, 9, 7, 6, 5, 4, 3, 2, 2, 1, 1, 1],
      ageWage: [4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 10, 9, 9, 8, 8, 8, 7, 7, 7, 6, 5, 4, 3, 2, 1, 1],
      ageClass: [10, 9, 7, 6, 6, 4, 2, 2, 2, 4, 4, 4, 6, 8, 8, 8, 8, 8, 9, 10, 10, 10, 10, 10, 10, 10, 10],
      valueBase: [[5e4, 2e6], [3e4, 17e5], [1e4, 9e5], [1e3, 7e5], [1e3, 4e5]],
      wageBase: [[400, 5e3], [250, 2150], [200, 1200], [120, 850], [100, 550]],
      classThresholds: [
        [120, 200, 260, 280],
        [140, 220, 290, 280],
        [150, 230, 270, 280],
        [150, 235, 265, 280],
        [170, 250, 265, 280]
      ],
      threshold: [90, 80, 60, 50, 45],
      roleMult: [180, 180, 180, 180],
      ratingTable: [
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        20,
        22,
        26,
        30,
        30,
        30,
        30,
        30,
        30,
        30,
        30,
        34,
        38,
        40,
        42,
        44,
        46,
        48,
        50,
        52,
        56,
        60,
        64,
        68,
        72,
        74,
        76,
        78,
        80,
        80,
        82,
        84,
        86,
        88,
        90,
        90,
        90,
        90,
        90,
        92,
        94,
        96,
        98,
        99,
        100,
        100,
        100,
        100,
        100,
        101,
        102,
        103,
        103,
        104,
        105,
        105,
        105,
        105,
        105,
        106,
        107,
        108,
        110,
        120,
        130,
        140,
        150,
        160,
        170,
        180,
        190,
        200,
        210,
        210,
        220,
        220,
        230,
        230,
        240,
        240,
        240,
        240,
        240,
        240
      ]
    };
    function roundSignificant(value, digits) {
      let v = Math.trunc(Number(value) || 0);
      const threshold = Math.pow(10, digits);
      if (Math.abs(v) < threshold) return v;
      let count = 0;
      while (Math.abs(v) >= threshold) {
        v = Math.trunc(v / 10);
        count++;
      }
      for (let i = 0; i < count; i++) v *= 10;
      return v;
    }
    function evaluatePlayer(player, game, stateOverride) {
      if (!player) return null;
      const state = stateOverride || (game ? ensurePlayerState(game, player.id) : null);
      const attrs = [];
      for (let i = 0; i < 11; i++) attrs.push(playerAttr(player, i, 0, state));
      const a0 = attrs[0], a1 = attrs[1], a2 = attrs[2], a3 = attrs[3];
      const a4 = attrs[4], a6 = attrs[6], a7 = attrs[7], a8 = attrs[8], a9 = attrs[9];
      const condition = clamp(Math.round(state && state.condition != null ? state.condition : attrs[5] != null ? attrs[5] : 100), 0, 100);
      const form = clamp(Math.round(state && state.form != null ? state.form : 50), 0, 100);
      const ageDelta = state && Number.isFinite(Number(state.ageDelta)) ? Number(state.ageDelta) : 0;
      const age = Math.max(0, Math.round((Number(player.age) || 0) + ageDelta));
      const ageIdxRaw = age - 16;
      const ageIdx = clamp(ageIdxRaw, 0, PLAYER_EVAL.ageValue.length - 1);
      const club = Number(player.club);
      const team = club >= 0 ? teamById(club) : null;
      let tier;
      let teamRating;
      if (club < 0 || !team) {
        tier = 4;
        teamRating = 2;
      } else if (Number(team.division) === 255) {
        tier = 0;
        teamRating = Number(team.ratingA) || 20;
      } else {
        tier = clamp(Math.round(Number(divisionOf(game, club)) || 0), 0, 4);
        teamRating = Number(team.ratingA) || 20;
      }
      const contractWord = state && Number.isFinite(Number(state.contractWeeks)) ? Math.max(0, Math.round(Number(state.contractWeeks))) : 104;
      const conditionScaled = truncDiv(condition + 1900, 20);
      const level = truncDiv((a7 + 100) * (conditionScaled - (10 - truncDiv(form, 10))), 200);
      const local54 = truncDiv(a4 * level, 100);
      const local24 = truncDiv(a0 * level, 100);
      const defBase = truncDiv(a1 * level, 100);
      const level2 = level + 100;
      const midBase = truncDiv(a2 * level2, 200);
      const fwdBase = truncDiv(a3 * level2, 200);
      const pace = truncDiv(a6 * level2, 200);
      const tech = truncDiv(a9 * level2, 200);
      const strength = a8;
      const x5 = truncDiv(midBase, 5);
      const gkRaw = local24 >= Math.max(defBase, midBase, fwdBase) ? truncDiv(local24 * 6, 5) : local24;
      const defRaw = defBase >= Math.max(local24, midBase, fwdBase) ? truncDiv(defBase * 6, 5) : defBase;
      const midRaw = midBase >= Math.max(local24, defBase, fwdBase) ? truncDiv(midBase * 6, 5) : midBase;
      const fwdRaw = fwdBase >= Math.max(local24, defBase, midBase) ? truncDiv(fwdBase * 6, 5) : fwdBase;
      const roleRatings = [
        truncDiv((gkRaw + x5 + truncDiv(tech, 8) + truncDiv(pace, 4) + truncDiv(strength, 15)) * 100, 163),
        truncDiv((truncDiv(tech, 10) + defRaw + x5 + truncDiv(local54, 15) + truncDiv(pace, 15) + truncDiv(strength, 15)) * 100, 148),
        truncDiv((truncDiv(strength, 10) + midRaw + truncDiv(fwdBase, 4) + truncDiv(local54, 8) + truncDiv(defBase, 6) + truncDiv(tech, 4)) * 100, 188),
        truncDiv((truncDiv(strength, 6) + truncDiv(tech, 4) + truncDiv(local54, 7) + fwdRaw + x5) * 100, 175)
      ];
      let bestRating = roleRatings[0];
      let roleIndex = 0;
      for (let i = 1; i < 4; i++) {
        if (bestRating < roleRatings[i]) {
          bestRating = roleRatings[i];
          roleIndex = i;
        }
      }
      const cappedRating = Math.min(bestRating, 100);
      const ratingAdj = truncDiv(PLAYER_EVAL.ratingTable[cappedRating] * cappedRating, 180);
      const valueRange = PLAYER_EVAL.valueBase[tier];
      let esi = truncDiv(truncDiv(valueRange[1] - valueRange[0], 1e3) * (teamRating + 80), 100);
      esi = truncDiv(esi * PLAYER_EVAL.ageValue[ageIdx], 20);
      esi = truncDiv(esi * ratingAdj, 100);
      esi = truncDiv(esi * PLAYER_EVAL.roleMult[roleIndex], 100);
      const exceptional = [a0, a1, a2, a3].some((v) => v > PLAYER_EVAL.threshold[tier]);
      if (exceptional) esi = truncDiv(esi * 15, 10);
      const worldclass = [a0, a1, a2, a3, a8].some((v) => v > 95);
      if (worldclass) esi = truncDiv(esi * 19, 10);
      esi += truncDiv(valueRange[0], 1e3);
      esi = truncDiv(esi * (100 + truncDiv(contractWord - 104, 10)), 100);
      if (contractWord === 0) esi = truncDiv(esi * 9, 10);
      let value = truncDiv(4 * esi, 3) * 1e3;
      value = roundSignificant(value, 2);
      if (value === 0 && club >= 0) value = 1e3;
      const wageRange = PLAYER_EVAL.wageBase[tier];
      let wageCost = truncDiv(value, 100) * (truncDiv(bestRating, 20) + 4);
      if (wageCost < 100) wageCost = 100;
      let wageDemandRaw = truncDiv((wageRange[1] - wageRange[0]) * PLAYER_EVAL.ageWage[ageIdx] * ratingAdj, 1e3);
      if (exceptional) wageDemandRaw = truncDiv(wageDemandRaw * 13, 10);
      if (worldclass) wageDemandRaw = truncDiv(wageDemandRaw * 13, 10);
      wageDemandRaw += wageRange[0];
      const wageDemandRounded = roundSignificant(wageDemandRaw, 2);
      const currentWage = state && Number.isFinite(Number(state.wage)) ? Number(state.wage) : 0;
      let offeredRaw = wageDemandRaw;
      if (wageDemandRounded <= currentWage && age < 33) {
        offeredRaw = truncDiv(currentWage * (120 - truncDiv(ageIdxRaw, 2)), 100);
      }
      const wageDemand = roundSignificant(offeredRaw, 2);
      const signingFee = roundSignificant(truncDiv(offeredRaw * (truncDiv(bestRating, 7) + 90), 100), 2);
      const classScore = (a0 % 6 + PLAYER_EVAL.ageClass[ageIdx]) * 18;
      const row = PLAYER_EVAL.classThresholds[tier];
      let contractClass;
      if (classScore < row[0]) {
        contractClass = 1;
        wageCost = truncDiv(wageCost, 2);
      } else if (classScore < row[1]) {
        contractClass = 2;
      } else if (classScore < row[2]) {
        contractClass = 3;
        wageCost = truncDiv(wageCost * 3, 2);
      } else {
        contractClass = 4;
        wageCost *= 2;
      }
      wageCost = roundSignificant(wageCost, 2);
      const valuation = club < 0 || !team ? 0 : value;
      return {
        rating: bestRating,
        roleIndex,
        role: ["GK", "DEF", "MID", "FWD"][roleIndex],
        roleRatings,
        effectiveLevel: level,
        valuation,
        valueBeforeFree: value,
        wage: wageCost,
        wageDemand,
        signingFee,
        contractClass,
        weeklyWage: truncDiv(value, 5200),
        exceptional,
        worldclass,
        ageIndex: ageIdx,
        tier
      };
    }
    function getSquad(teamId, limit, game) {
      teamId = Number(teamId);
      if (game?.local?.clubs[teamId] && teamId !== game.teamId) game = localView(game, teamId);
      if (SQUAD_CACHE.has(teamId)) {
        const cached = SQUAD_CACHE.get(teamId);
        const list = game ? cached.concat(
          (game.newPlayers || []).filter((p) => p.club === teamId),
          teamId === game.teamId ? (game.loans || []).map((l) => playerById(l.id, game)) : []
        ).filter((p) => p && !game.playerState?.[p.id]?.leftClub && (teamId === game.teamId || !game.playerState?.[p.id]?.loan)).sort((a, b) => avgAttrs(b.attrs) - avgAttrs(a.attrs) || a.id - b.id) : cached;
        return limit ? list.slice(0, limit) : list.slice();
      }
      let arr = DATA.players.filter((p) => p.club === teamId);
      if (arr.length < 5) {
        const span = Math.max(1, DATA.players.length - 50);
        const start = 28 + Math.abs(teamId) * 37 % span;
        arr = DATA.players.slice(start, start + 24);
      }
      arr = arr.slice().sort((a, b) => avgAttrs(b.attrs) - avgAttrs(a.attrs) || a.id - b.id);
      SQUAD_CACHE.set(teamId, arr);
      if (game) return getSquad(teamId, limit, game);
      return limit ? arr.slice(0, limit) : arr.slice();
    }
    function playerById(id, game) {
      const numeric = Number(id);
      if (PLAYER_BY_ID.has(numeric)) {
        const p = PLAYER_BY_ID.get(numeric);
        return game?.playerState?.[numeric]?.loan ? { ...p, club: game.playerState[numeric].loan.club ?? game.teamId } : p;
      }
      if (game && Array.isArray(game.newPlayers)) {
        const found = game.newPlayers.find((p) => Number(p.id) === numeric);
        if (found) return game.playerState?.[numeric]?.loan ? { ...found, club: game.playerState[numeric].loan.club ?? game.teamId } : found;
      }
      return null;
    }
    function getLineup(game, teamId) {
      teamId = Number(teamId);
      if (game?.local?.clubs[teamId] && teamId !== game.teamId) game = localView(game, teamId);
      if (game && teamId === game.teamId && game.tactics && Array.isArray(game.tactics.lineup)) {
        const players = game.tactics.lineup.map((id) => playerById(id, game)).filter((p) => {
          if (!p) return false;
          const st = game.playerState ? game.playerState[p.id] : null;
          return !(st && (Number(st.injuredWeeks) > 0 || Number(st.suspendedWeeks) > 0));
        });
        if (players.length === 11) return players;
      }
      const formation = game && teamId === game.teamId && game.tactics ? game.tactics.formation : DEFAULT_FORMATION;
      return naturalLineup(game, teamId, formation).map((entry) => entry.player);
    }
    function naturalLineup(game, teamId, formationLabel) {
      const f = formationDef(formationLabel);
      const allSquad = getSquad(teamId, 0, game);
      const fitSquad = allSquad.filter((p) => {
        const st = game && game.playerState ? game.playerState[p.id] : null;
        return !(st && (Number(st.injuredWeeks) > 0 || Number(st.suspendedWeeks) > 0));
      });
      const squad = fitSquad.length >= 11 ? fitSquad : allSquad;
      if (!squad.length) return [];
      const selected = [];
      const used = /* @__PURE__ */ new Set();
      const scoreOf = (p, role) => roleRatingFor(p, role, game ? ensurePlayerState(game, p.id) : null);
      const byRole = (role, pool) => pool.map((p) => ({ player: p, score: scoreOf(p, role) })).sort((a, b) => b.score - a.score || avgAttrs(b.player.attrs) - avgAttrs(a.player.attrs) || a.player.id - b.player.id);
      const gk = byRole("GK", squad)[0];
      if (gk) {
        selected.push({ player: gk.player, role: "GK" });
        used.add(gk.player.id);
      }
      const buckets = { DEF: [], MID: [], FWD: [] };
      for (const p of squad) {
        if (used.has(p.id)) continue;
        let bestRole = "MID";
        let bestScore = -1;
        for (const role of ["DEF", "MID", "FWD"]) {
          const score = scoreOf(p, role);
          if (score > bestScore) {
            bestScore = score;
            bestRole = role;
          }
        }
        buckets[bestRole].push({ player: p, role: bestRole, score: bestScore });
      }
      for (const role of ["DEF", "MID", "FWD"]) {
        buckets[role].sort((a, b) => b.score - a.score || avgAttrs(b.player.attrs) - avgAttrs(a.player.attrs) || a.player.id - b.player.id);
      }
      const counts = { DEF: f.def, MID: f.mid, FWD: f.fwd };
      for (const role of ["DEF", "MID", "FWD"]) {
        for (const entry of buckets[role]) {
          if (counts[role] <= 0) break;
          if (used.has(entry.player.id)) continue;
          selected.push({ player: entry.player, role });
          used.add(entry.player.id);
          counts[role]--;
        }
      }
      for (const role of ["DEF", "MID", "FWD"]) {
        if (counts[role] <= 0) continue;
        const pool = squad.filter((p) => !used.has(p.id));
        for (const entry of byRole(role, pool)) {
          if (counts[role] <= 0) break;
          selected.push({ player: entry.player, role });
          used.add(entry.player.id);
          counts[role]--;
        }
      }
      return selected;
    }
    function setFormation(game, label) {
      ensureGame(game);
      if (!FORMATIONS.some((f) => f.label === label)) return false;
      game.tactics.formation = label;
      return true;
    }
    function setMentality(game, mentality) {
      ensureGame(game);
      if (!MENTALITIES.includes(mentality)) return false;
      game.tactics.mentality = mentality;
      return true;
    }
    function suggestTeamChange(game) {
      const xi = getLineup(game, game.teamId);
      const roles = formationPositions(game.tactics.formation);
      const starters = new Set(xi.map((p) => p.id));
      const rate = (p, i) => roleRatingFor(p, roles[i].role, game.playerState[p.id]);
      const scores = xi.map(rate);
      let best = null, gain = 0;
      for (const p of getSquad(game.teamId, 0, game)) {
        const st = game.playerState[p.id];
        if (starters.has(p.id) || st?.injuredWeeks || st?.suspendedWeeks) continue;
        for (let i = 0; i < xi.length; i++) {
          const delta = rate(p, i) - scores[i];
          if (delta > gain) {
            gain = delta;
            best = p;
          }
        }
      }
      return best;
    }
    function suggestFormation(game) {
      const day = nextMatchDay(game), id = game.teamId;
      const pair = day?.pairs?.find((p) => p.home === id || p.away === id);
      const home = pair?.home ?? day?.homeId, away = pair?.away ?? day?.awayId;
      if (home == null || away == null || home !== id && away !== id) return null;
      const opponent = teamById(home === id ? away : home);
      if (!opponent) return null;
      const strength = (club) => getLineup(game, club).reduce((n, p) => n + avgAttrs(p.attrs), 0) / 11;
      const gap = strength(id) - strength(opponent.id);
      const label = gap > 4 ? "4 3 3" : gap < -4 ? "5 3 2" : "4 4 2";
      return { opponent: opponent.name, label };
    }
    function autoLineup(game) {
      ensureGame(game);
      game.tactics.lineup = naturalLineup(game, game.teamId, game.tactics.formation).map((entry) => entry.player.id);
      return game.tactics.lineup.slice();
    }
    function setLineup(game, playerIds) {
      ensureGame(game);
      if (!Array.isArray(playerIds) || playerIds.length !== 11) return false;
      const ids = playerIds.map(Number);
      if (new Set(ids).size !== 11) return false;
      const squadIds = new Set(getSquad(game.teamId, 0, game).map((p) => p.id));
      if (ids.some((id) => !playerById(id, game) || !squadIds.has(id))) return false;
      game.tactics.lineup = ids;
      return true;
    }
    function teamPower(teamId, game) {
      if (game?.local?.clubs[teamId] && teamId !== game.teamId) game = localView(game, teamId);
      const t = TEAM_BY_ID.get(teamId) || DATA.teams[0];
      const squad = getLineup(game, teamId);
      const formation = game && Number(teamId) === game.teamId && game.tactics ? formationDef(game.tactics.formation) : formationDef(DEFAULT_FORMATION);
      const roles = squad.map((p, index) => {
        let role = "FWD";
        if (index === 0) role = "GK";
        else if (index <= formation.def) role = "DEF";
        else if (index <= formation.def + formation.mid) role = "MID";
        const state = game ? ensurePlayerState(game, p.id) : null;
        return { player: p, role, state, rating: roleRatingFor(p, role, state) };
      });
      const totals = { gk: 0, def: 0, mid: 0, fwd: 0, total: 0 };
      for (const r of roles) {
        if (r.role === "GK") totals.gk += r.rating;
        else if (r.role === "DEF") totals.def += r.rating;
        else if (r.role === "MID") totals.mid += r.rating;
        else totals.fwd += r.rating;
        totals.total += r.rating;
      }
      const av = roles.length ? totals.total / roles.length : 30;
      const ratingA = Number(t.ratingA) || 10;
      const ratingB = Number(t.ratingB) || 10;
      let attack = ratingA * 1.05 + (totals.fwd * 0.55 + totals.mid * 0.2) / 11 + 0.5;
      let defense = ratingB * 1 + (totals.def * 0.55 + totals.gk * 1.25 + totals.mid * 0.15) / 11 + 0.3;
      if (game && Number(teamId) === game.teamId && game.tactics) {
        const effect = formationEffect(game.tactics.formation, game.tactics.mentality);
        attack *= effect.attack;
        defense *= effect.defense;
      } else {
        const base = formationEffect(DEFAULT_FORMATION, "balanced");
        attack *= base.attack;
        defense *= base.defense;
      }
      return {
        attack,
        defense,
        rating: ratingA + ratingB,
        avg: av,
        totals,
        roles
      };
    }
    function samplePoisson(lambda, rng) {
      const L = Math.exp(-lambda);
      let k = 0;
      let p = 1;
      do {
        k++;
        p *= rng();
      } while (p > L && k < 12);
      return Math.min(7, k - 1);
    }
    function pickScorer(teamId, rng, game) {
      const squad = game && Number(teamId) === game.teamId ? getLineup(game, teamId) : getSquad(teamId, 14, game);
      if (!squad.length) return "Unknown";
      const total = squad.reduce((s, p) => s + Math.max(1, avgAttrs(p.attrs)), 0);
      let roll = rng() * total;
      for (const p of squad) {
        roll -= Math.max(1, avgAttrs(p.attrs));
        if (roll <= 0) return `${p.first || "?"} ${p.surname || ""}`.trim();
      }
      const last = squad[squad.length - 1];
      return `${last.first || "?"} ${last.surname || ""}`.trim();
    }
    const matchContext = { teamPower, TEAM_BY_ID, ensureTeamState, riggedSide };
    const simulateMatch = createInstantSimulator(matchContext);
    const { simulateLiveMatch, createLiveMatch } = createLiveSimulator(matchContext);
    function blankRow() {
      return { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
    }
    function applyResult(table, homeId, awayId, homeGoals, awayGoals) {
      const h = table[homeId] || (table[homeId] = blankRow());
      const a = table[awayId] || (table[awayId] = blankRow());
      h.p++;
      a.p++;
      h.gf += homeGoals;
      h.ga += awayGoals;
      a.gf += awayGoals;
      a.ga += homeGoals;
      if (homeGoals > awayGoals) {
        h.w++;
        h.pts += 3;
        a.l++;
      } else if (homeGoals < awayGoals) {
        a.w++;
        a.pts += 3;
        h.l++;
      } else {
        h.d++;
        a.d++;
        h.pts++;
        a.pts++;
      }
    }
    function buildLeagueIds(selectedId) {
      const selected = TEAM_BY_ID.get(selectedId) || DATA.teams[0];
      if (selected.id <= 113) {
        const div = Number(selected.division) || 0;
        const ids = DATA.teams.filter((t) => t.id <= 113 && (Number(t.division) || 0) === div).map((t) => t.id);
        if (ids.length >= 2 && ids.length % 2 === 0) return ids;
      }
      const pool = selected.id <= 113 ? DATA.teams.filter((t) => t.id <= 113) : DATA.teams.filter((t) => t.id >= 114);
      const others = pool.filter((t) => t.id !== selected.id).slice().sort((a, b) => b.ratingA * 100 + b.ratingB - (a.ratingA * 100 + a.ratingB) || a.id - b.id).slice(0, Math.min(19, Math.max(0, pool.length - 1)));
      return [selected.id, ...others.map((t) => t.id)];
    }
    function initialDivisions() {
      return [0, 1, 2, 3, 4].map((d) => DATA.teams.filter((t) => t.id <= 113 && Number(t.division) === d).map((t) => t.id));
    }
    function divisionOf(game, id) {
      const d = game?.divisions?.findIndex((ids) => ids.includes(Number(id))) ?? -1;
      return d < 0 ? teamById(id)?.division : d;
    }
    function drawCup(game, cup, entrants) {
      const pool = shuffleTeams(entrants, createOriginalRng(cupSeed(game, cup)));
      const byes = cup.slot === 0 ? { fa: 10, lc: 16 }[cup.key] || 0 : 0;
      cup.through = pool.splice(0, byes);
      const pairs = [];
      for (let i = 0; i < pool.length; i += 2) pairs.push({ home: pool[i], away: pool[i + 1] });
      const fa = cup.key === "fa", lc = cup.key === "lc";
      const mode = fa && cup.slot < 12 ? "replayable" : (lc ? [0, 2, 7].includes(cup.slot) : !fa && pool.length > 2) ? "first" : "knockout";
      const round = pool.length === 2 ? "Final" : pool.length === 4 ? "Semi-Final" : pool.length === 8 ? "Quarter-Final" : fa ? "Round " + (cup.slot / 2 + 1) : lc ? "Round " + ([0, 2, 4, 5].indexOf(cup.slot) + 1) : "Last " + pool.length;
      scheduleCup(game, cup, pairs, mode, round);
    }
    function groupDraw(game, cup) {
      const pairs = [];
      for (const [group, ids] of cup.groups.entries()) {
        const order = [[0, 1, 2, 3], [2, 0, 3, 1], [0, 3, 1, 2]][cup.slot % 3];
        for (let i = 0; i < 4; i += 2) {
          const [a, b] = order.slice(i, i + 2).map((j) => ids[j]);
          pairs.push({ home: cup.slot < 3 ? a : b, away: cup.slot < 3 ? b : a, group });
        }
      }
      scheduleCup(game, cup, pairs, "group", "Group " + (cup.slot + 1));
    }
    function initCups(game, previous) {
      game.trophies || (game.trophies = []);
      game.cups = [];
      if (game.teamId > 113) return;
      const [prem, one, two, three, conference] = game.divisions;
      const ranked = previous?.standings[0].map((r) => r.id) || prem.slice().sort((a, b) => teamById(b).ratingA - teamById(a).ratingA || a - b);
      const champion = ranked[0];
      const fa = previous?.cups?.find((c) => c.key === "fa");
      const holder = [fa?.winner, fa?.runnerUp, ...ranked].find((id) => id != null && id !== champion);
      const leagueWinner = previous?.cups?.find((c) => c.key === "lc")?.winner;
      const qualifiers = [.../* @__PURE__ */ new Set([leagueWinner, ...ranked])].filter((id) => id != null && id !== holder && id !== champion).slice(0, 3);
      const foreign = shuffleTeams(DATA.teams.filter((t) => t.division === 255).map((t) => t.id), createOriginalRng(hashSeed(517, game.seed)));
      for (const [key, name, ids] of [
        ["fa", "FA Cup", [...two, ...three, ...conference]],
        ["lc", "League Cup", [...one, ...two, ...three]],
        ["ec", "Champions Cup", [champion, ...foreign.splice(0, 15)]],
        ["cw", "Cup Winners Cup", [holder, ...foreign.splice(0, 31)]],
        ["ue", "UEFA Cup", [...qualifiers, ...foreign.splice(0, 29)]]
      ]) {
        const cup = { key, name, slot: 0, rounds: [], through: [], winner: null };
        game.cups.push(cup);
        if (key === "ec") {
          const pool = shuffleTeams(ids, createOriginalRng(cupSeed(game, cup)));
          cup.groups = [0, 4, 8, 12].map((i) => pool.slice(i, i + 4));
          cup.table = Object.fromEntries(ids.map((id) => [id, blankRow()]));
          groupDraw(game, cup);
        } else drawCup(game, cup, ids);
      }
    }
    function decideCupTie(pair, match, mode, rng) {
      const { home, away } = pair;
      const score = { home, away, homeGoals: match.homeGoals, awayGoals: match.awayGoals };
      if (mode === "group" || mode === "first") return score;
      let diff = score.homeGoals - score.awayGoals + (pair.carry || 0);
      if (!diff && mode === "replayable") return score;
      if (match.live && match.extraTime) {
        if (match.possessionFrames.length !== 120) throw new Error("Extra time is still in progress");
        score.extraTime = true;
      } else if (!diff) {
        score.extraTime = true;
        for (let minute = 91; minute <= 120; minute++) {
          const roll = rng();
          if (roll >= 0.028) continue;
          const isHome = roll < 0.014;
          const key = isHome ? "homeGoals" : "awayGoals";
          score[key]++;
          diff += isHome ? 1 : -1;
          const side = isHome ? "home" : "away";
          const candidates = match.ratings?.[side]?.filter((r) => r.role !== "GK" && !r.red && !r.injured) || [];
          const scorer = candidates[Math.floor(roll % 0.014 / 0.014 * candidates.length)];
          if (scorer) scorer.goals++;
          if (match.stats?.[side]) match.stats[side].shotsOn = (match.stats[side].shotsOn || 0) + 1;
          match.events?.push({ type: "goal", minute, teamId: isHome ? home : away, playerId: scorer?.id, text: "Extra time" });
        }
      }
      if (mode === "second") score.aggregate = [score.homeGoals + pair.previousAway, score.awayGoals + pair.previousHome];
      if (!diff) {
        score.pens = match.live && match.extraTime ? match.pens : shootout(rng);
        diff = score.pens.home - score.pens.away;
      }
      score.winner = diff > 0 ? home : away;
      return score;
    }
    function observePlayers(game, match, fixture, score = match) {
      if (!game.scouting) return;
      for (const id of game.staff.scouts) {
        const job = game.scouting[id];
        if (!job?.watch) continue;
        const player = playerById(job.playerId, game);
        if (!player || game.playerState[player.id]?.leftClub) continue;
        const home = match.homeId === player.club;
        if (!home && match.awayId !== player.club) continue;
        const row = match.ratings?.[home ? "home" : "away"]?.find((r) => r.id === player.id);
        if (!row) continue;
        const opponent = home ? match.awayId : match.homeId;
        const records = job.observations || (job.observations = []);
        if (records.some((r) => r.date === fixture.date && r.opponent === opponent)) continue;
        records.push({
          date: fixture.date,
          opponent,
          home,
          competition: fixture.competition || "League",
          score: home ? score.homeGoals + "-" + score.awayGoals : score.awayGoals + "-" + score.homeGoals,
          rating: row.rating,
          goals: row.goals,
          assists: row.assists,
          yellow: row.yellow,
          red: row.red,
          injured: row.injured
        });
        records.sort((a, b) => a.date.localeCompare(b.date));
        if (records.length > 12) records.shift();
        const average = records.reduce((sum, r) => sum + r.rating, 0) / records.length;
        job.note = "Average performance: " + average.toFixed(1) + " (" + records.length + " watched)";
      }
    }
    function playCupRound(game, cup, selected = null) {
      const fixture = cup.next, { pairs, mode, round } = fixture;
      const rng = createOriginalRng(cupSeed(game, cup) ^ 5931);
      const returns = [];
      fixture.scores = pairs.map((pair) => {
        const { home, away } = pair;
        const own = selected && (home === game.teamId || away === game.teamId);
        const m = own ? selected : simulateMatch(home, away, rng, game);
        const score = decideCupTie(pair, m, mode, rng);
        observePlayers(game, m, fixture, score);
        if (own || game.local) Object.assign(m, score);
        recordMatch(game, m);
        peerCup(game, m, cup, fixture, own);
        if (mode === "group") applyResult(cup.table, home, away, score.homeGoals, score.awayGoals);
        else if (score.winner != null) cup.through.push(score.winner);
        else returns.push(mode === "first" ? { home: away, away: home, carry: score.awayGoals - score.homeGoals, previousHome: score.homeGoals, previousAway: score.awayGoals } : { home: away, away: home });
        return score;
      });
      cup.rounds.push(fixture);
      cup.next = null;
      cup.slot++;
      if (mode === "group") {
        if (cup.slot < 6) return groupDraw(game, cup);
        cup.through = cup.groups.flatMap((leagueIds) => tableRows({ leagueIds, table: cup.table }).slice(0, 2).map((r) => r.team.id));
      }
      if (returns.length) return scheduleCup(game, cup, returns, mode === "first" ? "second" : "replay", round);
      if (mode === "replayable") cup.slot++;
      if (cup.through.length === 1) {
        cup.winner = cup.through[0];
        cup.runnerUp = pairs[0].home === cup.winner ? pairs[0].away : pairs[0].home;
        const other = game.local?.clubs[cup.winner];
        if (other) other.trophies.push({ season: game.season, title: cup.name, key: cup.key });
        if (cup.winner === game.teamId) game.trophies.push({ season: game.season, title: cup.name, key: cup.key });
        return;
      }
      if (cup.key === "fa" && cup.slot === 4) cup.through.push(...game.divisions[0], ...game.divisions[1]);
      if (cup.key === "lc" && cup.slot === 2) cup.through.push(...game.divisions[0]);
      drawCup(game, cup, cup.through);
    }
    function nextCup(game) {
      const deadline = earliestLeague(game);
      return (game.cups || []).filter((c) => c.next && (!deadline || c.next.date < deadline)).sort((a, b) => a.next.date.localeCompare(b.next.date))[0];
    }
    function progressCups(game) {
      for (let cup = nextCup(game); cup; cup = nextCup(game)) {
        if (cup.next.pairs.some((p) => managed(game, p.home) || managed(game, p.away))) break;
        playCupRound(game, cup);
      }
    }
    function cupScore(score) {
      if (!score) return "";
      let text = score.homeGoals + "-" + score.awayGoals;
      if (score.extraTime) text += " AET";
      if (score.aggregate) text += " Agg " + score.aggregate.join("-");
      if (score.pens) text += " Pens " + score.pens.home + "-" + score.pens.away;
      return text;
    }
    function cupMatchDay(game, cup) {
      const f = cup.next;
      const pair = f.pairs.find((p) => p.home === game.teamId || p.away === game.teamId);
      const m = simulateMatch(pair.home, pair.away, createOriginalRng(cupSeed(game, cup) ^ 32038), game);
      return { seasonOver: false, cupKey: cup.key, fixture: { ...f, round: cup.slot + 1 }, selectedMatch: m, results: [m] };
    }
    function applyCupMatch(game, computed) {
      const cup = nextCup(game), m = computed.selectedMatch;
      if (!cup || cup.key !== computed.cupKey || cup.next.date !== computed.fixture.date)
        throw new Error("Cup fixture is no longer pending");
      const { date, competition, round } = cup.next;
      playCupRound(game, cup, m);
      postCup(game, m, cup, computed.fixture, false);
      if (game.local) game.local.ready = [];
      progressCups(game);
      return { seasonOver: false, date, round, results: [m], selectedMatch: game.lastMatch };
    }
    function postCup(game, m, cup, { date, competition, round }, counted) {
      const bet = settlePhone(game, m, date);
      const isHome = m.homeId === game.teamId, fin = game.finances;
      const { attendance, receipts: gateReceipts } = isHome ? homeGate(game, "Cup") : { attendance: 0, receipts: 0 };
      if (gateReceipts) {
        fin.balance += gateReceipts;
        recordTransaction(game, "gateReceipts", gateReceipts);
        fin.seasonProfit = ledgerTotals(fin.ledger.season).profitLoss;
      }
      const winBonusPaid = winPayment(game, m);
      if (winBonusPaid) {
        fin.balance -= winBonusPaid;
        recordTransaction(game, "playerBonusFines", winBonusPaid);
        fin.seasonProfit = ledgerTotals(fin.ledger.season).profitLoss;
      }
      const result = outcomeFor(m, game.teamId);
      if (m.winner != null) result.outcome = m.winner === game.teamId ? "W" : "L";
      updateBoardConfidence(game, result, m, isHome);
      if (!counted) applyPlayerResults(game, [m], cup.key);
      game.lastMatch = {
        ...m,
        bet,
        date,
        competition,
        round,
        isHome,
        winBonusPaid,
        gateReceipts,
        attendance,
        outcome: result.outcome,
        scoreline: result.scoreline,
        livePlayed: !!m.live,
        cupKey: cup.key
      };
      const verdict = m.winner != null ? teamById(m.winner).name + (cup.winner != null ? " win the " + cup.name + "." : " advance.") : m.homeGoals === m.awayGoals && cup.next?.mode === "replay" ? "A replay is required." : "";
      game.news.unshift({
        date,
        headline: m.homeName + " " + cupScore(m) + " " + m.awayName,
        body: competition + ". " + verdict,
        cupResult: { homeId: m.homeId, awayId: m.awayId, homeGoals: m.homeGoals, awayGoals: m.awayGoals }
      });
      game.news = game.news.slice(0, 12);
    }
    function divisionSchedule(game, div) {
      return game.otherLeagues?.[div] || (divisionOf(game, game.teamId) === div ? game : null);
    }
    function syncDivisions(game) {
      const date = game.fixtures[game.currentRound - 1]?.date;
      if (!date) return;
      game.otherLeagues.forEach((league, division) => {
        if (!league) return;
        while (league.fixtures[league.currentRound]?.date <= date) {
          const fixture = league.fixtures[league.currentRound++];
          const rng = createOriginalRng(hashSeed(division + 200, game.seed ^ fixture.round));
          const full = [];
          fixture.results = fixture.pairs.map(({ home, away }) => {
            const match = simulateMatch(home, away, rng, game);
            recordMatch(game, match);
            if (game.local) full.push(match);
            observePlayers(game, match, fixture);
            const { homeGoals, awayGoals } = match;
            applyResult(game.table, home, away, homeGoals, awayGoals);
            return { homeId: home, awayId: away, homeGoals, awayGoals };
          });
          if (game.local) {
            const played = full.filter((m) => managed(game, m.homeId) || managed(game, m.awayId));
            if (played.length) {
              applyPlayerResults(game, played, false, division);
              peerLeague(game, fixture, full);
            }
          }
        }
      });
    }
    const WORLD = /* @__PURE__ */ new Set([
      "version",
      "seed",
      "season",
      "table",
      "divisions",
      "otherLeagues",
      "fixtures",
      "currentRound",
      "leagueIds",
      "archive",
      "seasonSummary",
      "cups",
      "playerState",
      "newPlayers",
      "teamState",
      "marketHistory",
      "marketBalances",
      "clubRecords",
      "local",
      "saveName",
      "customData"
    ]);
    function clubFields(game) {
      return Object.fromEntries(Object.entries(game).filter(([key]) => !WORLD.has(key)));
    }
    function localCareer(entries, seed) {
      if (!Array.isArray(entries) || entries.length < 2 || entries.length > 8 || entries.some((e) => !Number.isInteger(e.teamId) || e.teamId < 0 || e.teamId > 113) || new Set(entries.map((e) => e.teamId)).size !== entries.length) throw new Error("Choose different English clubs");
      const games = entries.map((e) => {
        const g = createGame(e.teamId, seed);
        g.managerName = e.name;
        if (Number.isFinite(e.cash)) g.finances.balance = e.cash;
        g.rigging = !!e.rigging;
        return g;
      });
      const main = games[0];
      main.local = { order: entries.map((e) => e.teamId), clubs: {}, ready: [], decisions: {} };
      for (const other of games.slice(1)) main.local.clubs[other.teamId] = clubFields(other);
      for (const id of main.local.order) separateStaff(switchManager(main, id));
      switchManager(main, entries[0].teamId);
      return main;
    }
    function managed(game, id) {
      return id === game.teamId || !!game.local?.order.includes(id);
    }
    function localView(game, id) {
      if (game.teamId === id) return game;
      const profile = game.local.clubs[id];
      if (!profile) throw new Error("Unknown manager");
      const div = divisionOf(game, id), schedule = divisionSchedule(game, div);
      const view = { ...profile };
      for (const key of WORLD) if (key in game) view[key] = game[key];
      view.fixtures = schedule.fixtures;
      view.currentRound = schedule.currentRound;
      view.leagueIds = game.divisions[div].slice();
      return view;
    }
    function switchManager(game, id) {
      if (id === game.teamId) return game;
      const view = localView(game, id);
      const from = divisionOf(game, game.teamId), to = divisionOf(game, id);
      const clubs = game.local.clubs;
      clubs[game.teamId] = clubFields(game);
      delete clubs[id];
      if (from !== to) {
        game.otherLeagues[from] = { fixtures: game.fixtures, currentRound: game.currentRound };
        game.otherLeagues[to] = null;
      }
      for (const key of Object.keys(game)) if (!WORLD.has(key)) delete game[key];
      Object.assign(game, view);
      return ensureGame(game);
    }
    function earliestLeague(game) {
      if (!game.local) return game.fixtures[game.currentRound]?.date;
      return game.local.order.map((id) => {
        const l = divisionSchedule(game, divisionOf(game, id));
        return l.fixtures[l.currentRound]?.date;
      }).filter(Boolean).sort()[0];
    }
    function localTurn(game) {
      const local = game.local;
      if (!local) return false;
      const active = game.teamId;
      const pending = local.order.find((id) => localView(game, id).manager.status !== "active");
      if (pending != null && !game.local.decisions[pending]) {
        switchManager(game, pending);
        return true;
      }
      const friendly = local.order.find((id) => localView(game, id).friendlies.some((f) => !f.score));
      if (friendly != null) {
        switchManager(game, friendly);
        return active !== friendly;
      }
      progressCups(game);
      const cup = nextCup(game);
      const date = earliestLeague(game);
      if (!cup && !date) return false;
      const due = local.order.filter((id) => {
        if (cup) return cup.next.pairs.some((p) => p.home === id || p.away === id);
        const l = divisionSchedule(game, divisionOf(game, id));
        return l.fixtures[l.currentRound]?.date === date;
      });
      if (due.includes(active) && !local.ready.includes(active)) local.ready.push(active);
      const start = local.order.indexOf(active) + 1;
      const rotation = local.order.slice(start).concat(local.order.slice(0, start));
      const next = rotation.find((id) => due.includes(id) && !local.ready.includes(id)) ?? (due.includes(active) ? active : due.at(-1));
      if (next === active) return false;
      switchManager(game, next);
      return true;
    }
    function peerLeague(game, fixture, results) {
      if (!game.local) return;
      for (const id of game.local.order) {
        if (id === game.teamId) continue;
        const match = results.find((m) => m.homeId === id || m.awayId === id);
        if (!match) continue;
        const peer = localView(game, id);
        peer.currentRound = fixture.round - 1;
        for (const m of results) observePlayers(peer, m, fixture);
        postClubWeek(peer, fixture, results, match, true);
        game.local.clubs[id] = clubFields(peer);
      }
    }
    function peerCup(game, m, cup, fixture, own) {
      if (!game.local) return;
      let counted = own;
      for (const id of [m.homeId, m.awayId]) {
        if (!game.local.clubs[id]) continue;
        const peer = localView(game, id);
        postCup(peer, m, cup, fixture, counted);
        counted = true;
        game.local.clubs[id] = clubFields(peer);
      }
    }
    function initDivisions(game) {
      if (!game.divisions && game.season > 1 && game.fixtures[0]?.date?.startsWith("1996-")) {
        const dates = /* @__PURE__ */ new Map();
        game.fixtures.forEach((f, i) => {
          const date = seasonDate(game.season, i, game.fixtures.length);
          dates.set(f.date, date);
          f.date = date;
        });
        for (const item of [...game.history, ...game.news, game.lastMatch]) {
          if (item && dates.has(item.date)) item.date = dates.get(item.date);
        }
      }
      game.divisions || (game.divisions = initialDivisions());
      game.archive || (game.archive = []);
      game.sponsors || (game.sponsors = []);
      if (game.otherLeagues) return;
      const own = divisionOf(game, game.teamId);
      game.otherLeagues = game.divisions.map((ids, d) => {
        if (d === own || own === 255) return null;
        for (const id of ids) game.table[id] = blankRow();
        const fixtures = buildFixtures(ids, mulberry32(hashSeed(200 + d, game.seed)), game.season);
        return { fixtures, currentRound: 0 };
      });
      syncDivisions(game);
    }
    function promotionPlayoff(game, ids, division) {
      const rng = createOriginalRng(hashSeed(300 + division, game.seed));
      const ties = [];
      function tie(a, b, final = false) {
        const legs = [];
        let margin = 0;
        for (const [home, away] of final ? [[a, b]] : [[b, a], [a, b]]) {
          const match = simulateMatch(home, away, rng, game);
          recordMatch(game, match);
          const { homeGoals, awayGoals } = match;
          legs.push({ home, away, homeGoals, awayGoals });
          margin += (home === a ? 1 : -1) * (homeGoals - awayGoals);
        }
        const penalties = margin === 0;
        const winner2 = penalties ? rng() < 0.5 ? a : b : margin > 0 ? a : b;
        ties.push({ legs, penalties, winner: winner2 });
        return winner2;
      }
      const winner = tie(tie(ids[0], ids[3]), tie(ids[1], ids[2]), true);
      return { division, winner, ties };
    }
    function cupRecord(cup, id) {
      if (!cup) return "";
      if (cup.winner === id) return "W";
      if (cup.runnerUp === id) return "RU";
      if (cup.records) return cup.records[id] || "";
      const round = [...cup.rounds || [], cup.next].reverse().find((r) => r?.pairs.some((p) => p.home === id || p.away === id))?.round;
      return round ? round.replace("Round ", "R").replace("Quarter-Final", "QF").replace("Semi-Final", "SF").replace("Final", "F") : "";
    }
    function finishLeagues(game) {
      if (game.seasonSummary) return game.seasonSummary;
      if (game.currentRound !== game.fixtures.length) throw new Error("The season is still in progress");
      const standings = game.divisions.map((ids, d) => tableRows(game, d).map(({ team, ...r }, i) => ({ id: team.id, position: i + 1, ...r })));
      const playoffs = [], next = game.divisions.map((ids) => ids.slice());
      const moves = [];
      if (game.teamId <= 113) [3, 3, 4, 1].forEach((count, d) => {
        const lower = standings[d + 1];
        const up = lower.slice(0, count === 1 ? 1 : count - 1).map((r) => r.id);
        if (count > 1) {
          const playoff = promotionPlayoff(game, lower.slice(count - 1, count + 3).map((r) => r.id), d + 1);
          playoffs.push(playoff);
          up.push(playoff.winner);
        }
        standings[d].slice(-count).forEach(({ id }, i) => {
          const promoted = up[i];
          next[d][next[d].indexOf(id)] = promoted;
          next[d + 1][next[d + 1].indexOf(promoted)] = id;
          moves.push({ id, from: d, to: d + 1 }, { id: promoted, from: d + 1, to: d });
        });
      });
      const cups = (game.cups || []).map((c) => ({
        key: c.key,
        name: c.name,
        winner: c.winner,
        runnerUp: c.runnerUp,
        records: ["fa", "lc"].includes(c.key) ? Object.fromEntries(game.divisions.flat().map((id) => [id, cupRecord(c, id)])) : null
      }));
      game.seasonSummary = { season: game.season, standings, playoffs, moves, next, cups };
      for (const rows of standings) {
        const id = rows[0].id;
        if (!managed(game, id)) continue;
        const winner = id === game.teamId ? game : game.local.clubs[id];
        winner.trophies || (winner.trophies = []);
        winner.trophies.push({ season: game.season, title: "League Champions", key: "league" });
      }
      return game.seasonSummary;
    }
    function roadAnchor(x, y) {
      const dy = 2 * (Math.floor(y) - 46);
      const right = Math.floor((dy + Math.floor(x) + 7) / 16);
      const left = Math.floor((dy - Math.floor(x) + 6) / 16);
      return { row: left + right - 1, col: Math.floor((right - left) / 2) };
    }
    function facilityShape(typeId, rotation, row = 0) {
      if (typeId === 9) return { w: 2, h: 3, grid: row & 1 ? [79, 255, 79, 79, 79, 255] : [255, 79, 79, 79, 255, 79] };
      const base = GROUND_FACILITY_SHAPES[typeId];
      if (!base) return null;
      const tiles = base.grid.filter((v) => v !== 255).sort((a, b) => a - b);
      const offsets = [
        [0],
        [0, 1],
        [0, 2, 2, 0],
        [0, 1],
        [0, 2, 4, 2, 0],
        [0, 1],
        [0, 2, 2],
        [0, 2, 4, 2],
        [0, 2, 4, 2, 0],
        null,
        [0, 2, 0]
      ][typeId];
      if (!offsets) return base;
      const w = tiles.length === 2 ? 1 + (row & 1) : tiles.length;
      const grid = Array(w * (1 + Math.max(...offsets))).fill(255);
      tiles.forEach((v, i) => {
        grid[offsets[i] * w + (tiles.length === 2 ? i * (row & 1) : i)] = v;
      });
      return { w, h: grid.length / w, grid };
    }
    function decodeBase64Bytes(text) {
      if (typeof atob === "function") {
        const bin = atob(text);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
      }
      if (global.Buffer && typeof global.Buffer.from === "function") {
        return Uint8Array.from(global.Buffer.from(text, "base64"));
      }
      return new Uint8Array(0);
    }
    function decodeTemplateMap(index) {
      const G = global.USM2_GROUND;
      const idx = Math.max(0, Math.min(20, Number(index) || 0));
      if (G && Array.isArray(G.templates) && G.templates[idx]) {
        try {
          const bytes = decodeBase64Bytes(G.templates[idx]);
          if (bytes.length === GROUND_MAP_COLS * GROUND_MAP_ROWS) return Array.from(bytes);
        } catch (_) {
        }
      }
      return new Array(GROUND_MAP_COLS * GROUND_MAP_ROWS).fill(GROUND_MAP_EMPTY);
    }
    function stadiumTemplateIndex(team) {
      const ratingA = Number(team && team.ratingA) || 10;
      return Math.max(0, Math.min(20, Math.round((ratingA - 1) / 19 * 20)));
    }
    function templateFacilityCounts(map) {
      const counts = {};
      FACILITY_KEYS.forEach((key) => {
        counts[key] = 0;
      });
      for (const fac of GROUND_FACILITIES) {
        if (fac.id === "road") continue;
        const shape = facilityShape(fac.typeId, 0);
        if (!shape) continue;
        const cells = shape.grid.filter((c) => c !== 255);
        const codes = Array.from(new Set(cells));
        let found = Infinity;
        for (const code of codes) {
          const shapeOcc = cells.filter((c) => c === code).length;
          let mapOcc = 0;
          for (let i = 0; i < map.length; i++) if (map[i] === code) mapOcc++;
          found = Math.min(found, Math.floor(mapOcc / shapeOcc));
        }
        counts[fac.id] = Number.isFinite(found) && found > 0 ? found : 0;
      }
      return counts;
    }
    function createGround(team) {
      const ratingA = Number(team && team.ratingA) || 10;
      const templateIndex = stadiumTemplateIndex(team);
      const map = decodeTemplateMap(templateIndex);
      const stands = GROUND_STANDS.map((def) => ({ cap: 0, flags: 0, weeks: 0 }));
      if (team.id === 1) {
        [1e4, 1e4, 1e4, 4e3, 0, 0, 3e3, 0].forEach((cap, i) => {
          stands[i] = { cap, flags: i < 4 ? 22 : i === 6 ? 6 : 0, weeks: 0 };
        });
      } else if (ratingA <= 4) {
        stands[0] = { cap: 2e3, flags: STAND_FLAG.TERRACE, weeks: 0 };
        stands[1] = { cap: 2e3, flags: STAND_FLAG.TERRACE, weeks: 0 };
      } else if (ratingA <= 9) {
        for (let i = 0; i < 4; i++) stands[i] = { cap: 2e3, flags: STAND_FLAG.TERRACE, weeks: 0 };
      } else if (ratingA <= 15) {
        stands[0] = { cap: 4e3, flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED, weeks: 0 };
        stands[1] = { cap: 4e3, flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED, weeks: 0 };
        stands[2] = { cap: 4e3, flags: STAND_FLAG.TERRACE | STAND_FLAG.COVERED, weeks: 0 };
        stands[3] = { cap: 4e3, flags: STAND_FLAG.TERRACE | STAND_FLAG.COVERED, weeks: 0 };
      } else {
        for (let i = 0; i < 4; i++) stands[i] = { cap: 1e4, flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED, weeks: 0 };
        for (let i = 4; i < 8; i++) stands[i] = { cap: 3e3, flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED, weeks: 0 };
      }
      const facilities = templateFacilityCounts(map);
      return { stands, facilities, map, buildings: [], templateIndex };
    }
    function ensureGround(game) {
      const team = teamById(game.teamId);
      if (!game.ground) game.ground = createGround(team);
      if (!Array.isArray(game.ground.stands) || game.ground.stands.length !== 8) {
        game.ground.stands = createGround(team).stands;
      }
      game.ground.stands = game.ground.stands.map((st) => ({
        cap: Number(st && st.cap) || 0,
        flags: Number(st && st.flags) || 0,
        weeks: Math.max(0, Number(st && st.weeks) || 0)
      }));
      if (!game.ground.facilities) game.ground.facilities = {};
      FACILITY_KEYS.forEach((key) => {
        const n = Number(game.ground.facilities[key]);
        game.ground.facilities[key] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      });
      if (!Number.isFinite(Number(game.ground.templateIndex))) {
        game.ground.templateIndex = stadiumTemplateIndex(team);
      }
      if (!Array.isArray(game.ground.map) || game.ground.map.length !== GROUND_MAP_COLS * GROUND_MAP_ROWS) {
        game.ground.map = decodeTemplateMap(game.ground.templateIndex);
        const hasCounts = FACILITY_KEYS.some((key) => (Number(game.ground.facilities[key]) || 0) > 0);
        if (!hasCounts) game.ground.facilities = templateFacilityCounts(game.ground.map);
      } else {
        game.ground.map = game.ground.map.map((v) => Number(v) & 255);
      }
      if (!Array.isArray(game.ground.buildings)) game.ground.buildings = [];
      if (!game.finances) game.finances = createGame(game.teamId, game.seed).finances;
      game.finances.stadiumCapacity = groundCapacity(game.ground);
      return game.ground;
    }
    function boxCapacity(stand) {
      return stand.flags & STAND_FLAG.BOXES ? Math.ceil(stand.cap / 5e3) * 100 : 0;
    }
    function groundCapacity(ground) {
      if (!ground || !Array.isArray(ground.stands)) return 0;
      return ground.stands.reduce((sum, st) => {
        if (!st || st.flags & STAND_FLAG.BUILDING) return sum;
        return sum + (Number(st.cap) || 0) + boxCapacity(st);
      }, 0);
    }
    function standMode(st) {
      if (!st || !st.cap) return "none";
      if (st.flags & STAND_FLAG.SEATED) return "seating";
      if (st.flags & STAND_FLAG.TERRACE) return "terrace";
      return "seating";
    }
    function cornerUnlocked(game, index) {
      const def = GROUND_STANDS[index];
      if (!def || !def.corner) return true;
      return def.requires.every((mainIndex) => {
        const st = game.ground.stands[mainIndex];
        return st && st.flags & STAND_FLAG.SEATED && st.flags & STAND_FLAG.COVERED && st.cap === 1e4 && !(st.flags & STAND_FLAG.BUILDING);
      });
    }
    function standUpgradeOption(game, index) {
      const def = GROUND_STANDS[index];
      const st = game.ground.stands[index];
      if (!def || !st || st.flags & STAND_FLAG.BUILDING) return null;
      if (st.weeks > 0) return null;
      const flags = st.flags;
      if (def.corner) {
        if (!cornerUnlocked(game, index)) return null;
        if (st.cap === 0) {
          return {
            kind: "upgrade",
            label: "Build corner seating (3,000)",
            short: "+3,000 seats",
            cap: 3e3,
            flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED,
            cost: STAND_UPGRADE_COSTS[6],
            weeks: STAND_UPGRADE_WEEKS[6]
          };
        }
        return null;
      }
      if (st.cap === 0) {
        return {
          kind: "upgrade",
          label: "Build terraces \xB7 2,000",
          short: "Terraces 2,000",
          cap: 2e3,
          flags: flags & ~(STAND_FLAG.SEATED | STAND_FLAG.TERRACE) | STAND_FLAG.TERRACE,
          cost: STAND_UPGRADE_COSTS[0],
          weeks: STAND_UPGRADE_WEEKS[0]
        };
      }
      if (st.cap === 2e3 && !(flags & STAND_FLAG.SEATED)) {
        return {
          kind: "upgrade",
          label: "Expand terraces \xB7 4,000",
          short: "Terraces 4,000",
          cap: 4e3,
          flags,
          cost: STAND_UPGRADE_COSTS[1],
          weeks: STAND_UPGRADE_WEEKS[1]
        };
      }
      if (st.cap === 4e3 && !(flags & STAND_FLAG.SEATED)) {
        return {
          kind: "upgrade",
          label: "Expand terraces \xB7 10,000",
          short: "Terraces 10,000",
          cap: 1e4,
          flags,
          cost: STAND_UPGRADE_COSTS[2],
          weeks: STAND_UPGRADE_WEEKS[2]
        };
      }
      if (st.cap === 1e4 && !(flags & STAND_FLAG.SEATED) && flags & STAND_FLAG.TERRACE) {
        return {
          kind: "upgrade",
          label: "Convert to all-seater \xB7 2,000",
          short: "Seating 2,000",
          cap: 2e3,
          flags: flags & ~STAND_FLAG.TERRACE | STAND_FLAG.SEATED,
          cost: STAND_UPGRADE_COSTS[3],
          weeks: STAND_UPGRADE_WEEKS[3]
        };
      }
      if (st.cap === 2e3 && flags & STAND_FLAG.SEATED) {
        return {
          kind: "upgrade",
          label: "Extend all-seater \xB7 4,000",
          short: "Seating 4,000",
          cap: 4e3,
          flags,
          cost: STAND_UPGRADE_COSTS[4],
          weeks: STAND_UPGRADE_WEEKS[4]
        };
      }
      if (st.cap === 4e3 && flags & STAND_FLAG.SEATED) {
        return {
          kind: "upgrade",
          label: "Extend all-seater \xB7 10,000",
          short: "Seating 10,000",
          cap: 1e4,
          flags,
          cost: STAND_UPGRADE_COSTS[5],
          weeks: STAND_UPGRADE_WEEKS[5]
        };
      }
      return null;
    }
    function standCoverOption(game, index) {
      const def = GROUND_STANDS[index];
      const st = game.ground.stands[index];
      if (!def || !st || !st.cap || st.flags & STAND_FLAG.BUILDING || st.weeks > 0) return null;
      if (st.flags & STAND_FLAG.COVERED) {
        return {
          kind: "cover",
          label: "Remove cover",
          short: "No cover",
          flags: st.flags & ~STAND_FLAG.COVERED,
          cost: 0,
          weeks: 0,
          removesCover: true
        };
      }
      let cost;
      if (def.corner) cost = Math.round(STAND_COVER_COST / 2);
      else if (st.cap === 2e3) cost = Math.round(STAND_COVER_COST / 4);
      else if (st.cap === 4e3) cost = Math.round(STAND_COVER_COST / 2);
      else cost = STAND_COVER_COST;
      const weeks = def.corner ? Math.floor(STAND_COVER_WEEKS / 2) : STAND_COVER_WEEKS;
      return {
        kind: "cover",
        label: "Add cover",
        short: "Covered",
        flags: st.flags | STAND_FLAG.COVERED,
        cost,
        weeks
      };
    }
    function standDemolishOption(game, index) {
      const def = GROUND_STANDS[index];
      const st = game.ground.stands[index];
      if (!def || !st || !st.cap || st.flags & STAND_FLAG.BUILDING || st.weeks > 0) return null;
      const flags = st.flags;
      if (def.corner) {
        return { kind: "demolish", label: "Demolish corner", short: "No stand", cap: 0, flags: flags & ~3, cost: 0, weeks: 0 };
      }
      if (st.cap === 1e4) {
        return { kind: "demolish", label: "Reduce to 4,000 terraces", short: "4,000", cap: 4e3, flags, cost: 0, weeks: 0 };
      }
      if (st.cap === 4e3) {
        return { kind: "demolish", label: "Reduce to 2,000 terraces", short: "2,000", cap: 2e3, flags, cost: 0, weeks: 0 };
      }
      if (st.cap === 2e3) {
        if (flags & STAND_FLAG.SEATED) {
          return {
            kind: "demolish",
            label: "Remove seats (back to 10,000 terraces)",
            short: "10,000 terraces",
            cap: 1e4,
            flags: flags & ~STAND_FLAG.SEATED | STAND_FLAG.TERRACE,
            cost: 0,
            weeks: 0
          };
        }
        return {
          kind: "demolish",
          label: "Demolish stand",
          short: "No stand",
          cap: 0,
          flags: flags & ~(STAND_FLAG.TERRACE | STAND_FLAG.SEATED | STAND_FLAG.COVERED),
          cost: 0,
          weeks: 0
        };
      }
      return null;
    }
    function standOptions(game, index) {
      ensureGame(game);
      const st = game.ground.stands[index];
      const def = GROUND_STANDS[index];
      if (!def || !st) return null;
      return {
        index,
        def,
        cap: st.cap,
        flags: st.flags,
        weeks: st.weeks,
        building: !!(st.flags & STAND_FLAG.BUILDING),
        mode: standMode(st),
        covered: !!(st.flags & STAND_FLAG.COVERED),
        unlocked: cornerUnlocked(game, index),
        upgrade: standUpgradeOption(game, index),
        cover: standCoverOption(game, index),
        demolish: standDemolishOption(game, index)
      };
    }
    function applyStandChange(game, index, action) {
      ensureGame(game);
      const def = GROUND_STANDS[index];
      const st = game.ground.stands[index];
      if (!def || !st) return { ok: false, error: "Unknown stand section" };
      if (st.flags & STAND_FLAG.BUILDING || st.weeks > 0) {
        return { ok: false, error: "This section is already under construction" };
      }
      let opt = null;
      if (action === "upgrade") opt = standUpgradeOption(game, index);
      else if (action === "cover") opt = standCoverOption(game, index);
      else if (action === "demolish") opt = standDemolishOption(game, index);
      if (!opt) {
        if (def.corner && !cornerUnlocked(game, index)) {
          return { ok: false, error: "Corners require both adjacent main stands to be covered 10,000-seater stands first" };
        }
        return { ok: false, error: "No further improvement available" };
      }
      const fin = game.finances;
      if ((opt.cost || 0) > (fin.balance || 0)) {
        return { ok: false, error: "You cannot afford these improvements" };
      }
      fin.balance = Math.round((fin.balance || 0) - (opt.cost || 0));
      if (opt.cost) recordTransaction(game, "groundImprovements", opt.cost);
      if (action === "demolish" || opt.weeks === 0) {
        st.cap = opt.cap != null ? opt.cap : st.cap;
        st.flags = opt.flags != null ? opt.flags : st.flags;
        st.weeks = 0;
        if (st.cap === 0) st.flags &= ~(STAND_FLAG.TERRACE | STAND_FLAG.SEATED | STAND_FLAG.COVERED | STAND_FLAG.BOXES);
      } else {
        st.cap = opt.cap != null ? opt.cap : st.cap;
        st.flags = opt.flags | STAND_FLAG.BUILDING;
        st.weeks = opt.weeks;
      }
      fin.stadiumCapacity = groundCapacity(game.ground);
      return { ok: true, option: opt };
    }
    function facilityType(facilityId) {
      return GROUND_FACILITIES.find((f) => f.id === facilityId) || null;
    }
    function nextBuildingId(ground) {
      let max = 0;
      (ground.buildings || []).forEach((b) => {
        const m = /^b(\d+)$/.exec(String(b && b.id || ""));
        if (m) max = Math.max(max, Number(m[1]));
      });
      return `b${max + 1}`;
    }
    function facilityWeeks(def) {
      return def.id === "road" ? 0 : Math.max(1, def.cells - 1);
    }
    function facilityFootprint(def, row, col) {
      if (def.id === "road") return [];
      const result = [], last = def.cells - 1;
      for (let depth = 0; depth <= 2 * last; depth++) {
        for (let left = Math.max(0, depth - last); left <= Math.min(depth, last); left++) {
          const right = depth - left;
          result.push({ row: row + depth - last, col: col + Math.floor(((row & 1) + last + right - left) / 2), left, right });
        }
      }
      return result;
    }
    function facilitySpaceFree(ground, def, row, col, cells) {
      const occupied = /* @__PURE__ */ new Set();
      for (const b of ground.buildings) {
        const type = facilityType(b.facilityId);
        if (!type) continue;
        for (const c of facilityFootprint(type, b.row, b.col)) occupied.add(c.row * GROUND_MAP_COLS + c.col);
      }
      if (def.id === "road" && !cells.some((c) => ground.map[c.row * GROUND_MAP_COLS + c.col] === GROUND_MAP_EMPTY)) return false;
      return [...cells, ...facilityFootprint(def, row, col)].every((c) => {
        const i = c.row * GROUND_MAP_COLS + c.col;
        return c.row >= 0 && c.row < GROUND_MAP_ROWS && c.col >= 0 && c.col < GROUND_MAP_COLS && !occupied.has(i) && (ground.map[i] === GROUND_MAP_EMPTY || (def.id === "road" ? ground.map[i] === 79 : ground.map[i] === 255));
      });
    }
    function applyFacilityBuild(game, facilityId, placement) {
      ensureGame(game);
      const def = facilityType(facilityId);
      if (!def) return { ok: false, error: "Unknown facility" };
      const ground = game.ground;
      const count = Number(ground.facilities[facilityId]) || 0;
      if (Number.isFinite(def.limit) && count >= def.limit) {
        const errorName = def.id === "carParks" ? "car parks" : def.name.toLowerCase();
        return { ok: false, error: `You cannot build any more ${errorName}` };
      }
      const fin = game.finances;
      let cost = def.cost;
      if ((!placement || def.id !== "road") && (fin.balance || 0) < def.cost) {
        return { ok: false, error: def.id === "road" ? "You cannot afford to lay a road" : "You cannot afford this building" };
      }
      let placed = null;
      if (placement) {
        const row = Math.floor(Number(placement.row));
        const col = Math.floor(Number(placement.col));
        const rotation = ((Number(placement.rotation) || 0) % 4 + 4) % 4;
        const shape = facilityShape(def.typeId, rotation, row);
        if (!shape) return { ok: false, error: "This facility cannot be placed" };
        if (!Number.isFinite(row) || !Number.isFinite(col) || row < 0 || col < 0 || row + shape.h > GROUND_MAP_ROWS || col + shape.w > GROUND_MAP_COLS) {
          return { ok: false, error: "You cannot build that close to the edge of the ground" };
        }
        let cells = [];
        for (let y = 0; y < shape.h; y++) {
          for (let x = 0; x < shape.w; x++) {
            const code = shape.grid[y * shape.w + x];
            if (code === 255) continue;
            const rr = row + y;
            const cc = col + x;
            cells.push({ row: rr, col: cc, code });
          }
        }
        if (!facilitySpaceFree(ground, def, row, col, cells)) return { ok: false, error: "That space is already occupied" };
        if (def.id === "road") {
          cells = cells.filter((c) => ground.map[c.row * GROUND_MAP_COLS + c.col] === GROUND_MAP_EMPTY);
          cost = cells.length * def.perTile;
          if ((fin.balance || 0) < cost) return { ok: false, error: "You cannot afford to lay a road" };
        }
        placed = {
          id: nextBuildingId(ground),
          weeks: facilityWeeks(def),
          facilityId: def.id,
          typeId: def.typeId,
          row,
          col,
          rotation,
          cells
        };
      }
      fin.balance = Math.round((fin.balance || 0) - cost);
      recordTransaction(game, "groundImprovements", cost);
      ground.facilities[facilityId] = count + 1;
      if (placed) {
        placed.cells.forEach((cell) => {
          ground.map[cell.row * GROUND_MAP_COLS + cell.col] = placed.weeks ? 133 : cell.code;
        });
        ground.buildings.push(placed);
      }
      return { ok: true, facility: def, count: count + 1, placement: placed };
    }
    function buildingAtCell(game, row, col) {
      if (!game || !game.ground) return null;
      ensureGround(game);
      const r = Math.floor(Number(row));
      const c = Math.floor(Number(col));
      for (const b of game.ground.buildings) {
        if (!b || !Array.isArray(b.cells)) continue;
        if (b.cells.some((cell) => cell.row === r && cell.col === c)) return b;
      }
      return null;
    }
    function demolishFacility(game, buildingId) {
      ensureGame(game);
      const ground = game.ground;
      const idx = (ground.buildings || []).findIndex((b2) => b2 && b2.id === buildingId);
      if (idx < 0) return { ok: false, error: "Building not found" };
      const b = ground.buildings[idx];
      (b.cells || []).forEach((cell) => {
        if (cell.row >= 0 && cell.row < GROUND_MAP_ROWS && cell.col >= 0 && cell.col < GROUND_MAP_COLS) {
          ground.map[cell.row * GROUND_MAP_COLS + cell.col] = GROUND_MAP_EMPTY;
        }
      });
      ground.buildings.splice(idx, 1);
      const key = b.facilityId;
      const count = Number(ground.facilities[key]) || 0;
      ground.facilities[key] = Math.max(0, count - 1);
      return { ok: true, facilityId: key, count: ground.facilities[key] };
    }
    function progressGround(game) {
      if (!game || !game.ground) return [];
      ensureGround(game);
      const completed = [];
      game.ground.stands.forEach((st, i) => {
        if (!(st.flags & STAND_FLAG.BUILDING)) return;
        st.weeks = Math.max(0, (st.weeks || 1) - 1);
        if (st.weeks === 0) {
          st.flags &= ~STAND_FLAG.BUILDING;
          completed.push(GROUND_STANDS[i].name);
        }
      });
      for (const building of game.ground.buildings) {
        if (!(building.weeks > 0) || --building.weeks > 0) continue;
        for (const cell of building.cells) {
          game.ground.map[cell.row * GROUND_MAP_COLS + cell.col] = cell.code;
        }
        completed.push(facilityType(building.facilityId).name);
      }
      game.finances.stadiumCapacity = groundCapacity(game.ground);
      return completed;
    }
    const PRODUCTS = {
      Programmes: [134, 200],
      Badges: [67, 100],
      Pens: [100, 150],
      Hats: [300, 500],
      Scarves: [480, 800],
      Gloves: [360, 600],
      Balls: [960, 1500],
      "Sports Bags": [1320, 2e3],
      Shorts: [960, 1500],
      "Soft Drinks": [100, 150],
      Burgers: [134, 200],
      "Hot Dogs": [134, 200],
      Pies: [100, 150],
      "Hot Drinks": [100, 150],
      Beer: [134, 200],
      Lager: [134, 200],
      Spirits: [120, 180],
      Meals: [1320, 2e3]
    };
    const OUTLETS = {
      programmes: ["Programmes"],
      stalls: ["Badges", "Pens", "Hats", "Scarves", "Gloves"],
      smallShops: ["Badges", "Pens", "Hats", "Scarves", "Gloves", "Balls"],
      largeShops: ["Pens", "Scarves", "Gloves", "Balls", "Sports Bags", "Shorts"],
      burgerBars: ["Soft Drinks", "Burgers", "Hot Dogs"],
      cafes: ["Soft Drinks", "Burgers", "Hot Dogs", "Pies", "Hot Drinks"],
      bars: ["Beer", "Lager", "Spirits", "Soft Drinks"],
      restaurants: ["Meals"]
    };
    function outletList(ground) {
      const outlets = [];
      for (const id of Object.keys(OUTLETS)) {
        const type = facilityType(id).typeId;
        const codes = facilityShape(type, 0).grid.filter((v) => v !== 255).sort((a, b) => a - b);
        let number = 0;
        ground.map.forEach((v, index) => {
          if (v !== codes[0]) return;
          const row = Math.floor(index / GROUND_MAP_COLS), col = index % GROUND_MAP_COLS;
          const shape = facilityShape(type, 0, row);
          const cells = [];
          shape.grid.forEach((c, i) => {
            if (c !== 255) cells.push(index + Math.floor(i / shape.w) * GROUND_MAP_COLS + i % shape.w);
          });
          outlets.push({ key: id + "-" + index, id, cells, number: ++number, row, col });
        });
      }
      return outlets;
    }
    function groundMatchdayIncome(ground, attendance, record = false) {
      if (!ground || !ground.facilities || !attendance) return { total: 0, lines: [] };
      const lines = [], totals = {}, sales = {};
      const demand = { programmes: 0.1, stalls: 0.1, smallShops: 0.09, largeShops: 0.12, burgerBars: 0.09, cafes: 0.08, bars: 0.09, restaurants: 0.07 };
      const limits = { programmes: 0.45, stalls: 0.4, smallShops: 0.5, largeShops: 0.65, burgerBars: 0.35, cafes: 0.3, bars: 0.4, restaurants: 0.25 };
      const active = { ...ground.facilities };
      for (const b of ground.buildings || []) {
        if (b.weeks > 0) active[b.facilityId] = Math.max(0, active[b.facilityId] - 1);
      }
      for (const { id, key } of outletList(ground)) {
        const products = OUTLETS[id], count = Math.max(1, active[id]);
        const base = attendance * Math.min(demand[id], limits[id] / count) / products.length;
        const order = sales[key] = {};
        for (const name of products) {
          const [cost, standard] = PRODUCTS[name];
          const price = ground.prices?.[key]?.[name] ?? standard;
          const sold = Math.round(base * Math.max(0, 2 - price / standard));
          order[name] = [sold, price];
          totals[id] = (totals[id] || 0) + sold * (price - cost);
        }
      }
      if (record) {
        ground.sales || (ground.sales = []);
        ground.sales.push(sales);
        if (ground.sales.length > 40) ground.sales.shift();
      }
      for (const [id, pence] of Object.entries(totals))
        lines.push({ id, name: facilityType(id).name, amount: Math.round(pence / 100) });
      const parking = Math.round(Math.min(attendance * 0.35, active.carParks * 150) * 2);
      if (parking) lines.push({ id: "carParks", name: "Car park income", amount: parking });
      return { total: lines.reduce((n, line) => n + line.amount, 0), lines };
    }
    function emptyLedger() {
      const out = {};
      LEDGER_KEYS.forEach((key) => {
        out[key] = 0;
      });
      return out;
    }
    function mergeLedgers(a, b) {
      const out = emptyLedger();
      LEDGER_KEYS.forEach((key) => {
        out[key] = Math.round((Number(a && a[key]) || 0) + (Number(b && b[key]) || 0));
      });
      return out;
    }
    function addLedgerInto(target, source) {
      LEDGER_KEYS.forEach((key) => {
        target[key] = Math.round((Number(target[key]) || 0) + (Number(source && source[key]) || 0));
      });
      return target;
    }
    function normalizeFinance(game) {
      if (!game) return null;
      if (!game.finances) game.finances = createGame(game.teamId, game.seed).finances;
      const f = game.finances;
      const team = teamById(game.teamId);
      const seed = Number(game.seed) || 19960817;
      const ratingA = Number(team && team.ratingA) || 10;
      if (!Number.isFinite(Number(f.deposit))) f.deposit = 0;
      if (!Number.isFinite(Number(f.overdraftLimit))) f.overdraftLimit = 0;
      if (!Number.isFinite(Number(f.baseInterestRate))) {
        f.baseInterestRate = 9 + Math.abs(seed) % 7;
      }
      if (!Number.isFinite(Number(f.weekProfit))) f.weekProfit = 0;
      if (!Number.isFinite(Number(f.seasonProfit))) f.seasonProfit = 0;
      if (!Number.isFinite(Number(f.loanMonths))) f.loanMonths = 48;
      const hadLedger = !!(f.ledger && typeof f.ledger === "object");
      if (!hadLedger) f.ledger = {};
      ["week", "pending", "season"].forEach((period) => {
        if (!f.ledger[period] || typeof f.ledger[period] !== "object") f.ledger[period] = emptyLedger();
        LEDGER_KEYS.forEach((key) => {
          const v = Number(f.ledger[period][key]);
          f.ledger[period][key] = Number.isFinite(v) ? Math.round(v) : 0;
        });
      });
      if (!hadLedger && Number(f.ticketIncome) > 0) {
        f.ledger.season.seasonTicketSales = Math.round(Number(f.ticketIncome) || 0);
      }
      if (!Number.isFinite(Number(f.stadiumCapacity))) f.stadiumCapacity = ratingA;
      return f;
    }
    function recordTransaction(game, key, amount) {
      if (!LEDGER_KEYS.includes(key)) return;
      const f = normalizeFinance(game);
      const value = Math.round(Number(amount) || 0);
      if (!value) return;
      f.ledger.pending[key] += value;
      f.ledger.season[key] += value;
    }
    function ledgerTotals(ledger) {
      let income = 0;
      let expenditure = 0;
      const rows = LEDGER_ROWS.map((row) => {
        const inc = (row.income || []).reduce((sum, key) => sum + (Number(ledger && ledger[key]) || 0), 0);
        const exp = (row.expenditure || []).reduce((sum, key) => sum + (Number(ledger && ledger[key]) || 0), 0);
        income += inc;
        expenditure += exp;
        return { label: row.label, income: Math.round(inc), expenditure: Math.round(exp) };
      });
      return {
        rows,
        totalIncome: Math.round(income),
        totalExpenditure: Math.round(expenditure),
        profitLoss: Math.round(income - expenditure)
      };
    }
    function getAccountsLedger(game, period) {
      const f = normalizeFinance(game);
      const requested = period === "season" ? "season" : "week";
      if (requested === "season") {
        const report2 = ledgerTotals(f.ledger.season);
        return Object.assign({ period: "season", weekLabel: "Season Accounts" }, report2);
      }
      const week = mergeLedgers(f.ledger.week, f.ledger.pending);
      const report = ledgerTotals(week);
      return Object.assign({ period: "week", weekLabel: f.ledger.weekLabel || "Week From Monday" }, report);
    }
    function interestRates(game) {
      const f = normalizeFinance(game);
      const base = Number(f.baseInterestRate) || 10;
      return {
        base,
        overdraft: base + 2,
        loan: base,
        deposit: Math.max(0, base - 5)
      };
    }
    function cashAvailable(game) {
      const f = normalizeFinance(game);
      return Math.round((Number(f.balance) || 0) + (Number(f.deposit) || 0) + (Number(f.overdraftLimit) || 0));
    }
    function maxOverdraftLimit(game) {
      const f = normalizeFinance(game);
      const team = teamById(game.teamId);
      const ratingA = Number(team && team.ratingA) || 10;
      const base = Math.max(0, Number(f.ticketIncome) || 0) * 0.35 + ratingA * 25e3 + Math.max(0, Number(f.balance) + Number(f.deposit)) * 0.25;
      const rounded = Math.round(base / 1e4) * 1e4;
      return Math.max(rounded, Number(f.overdraftLimit) || 0);
    }
    function borrowLoan(game, amount) {
      const f = normalizeFinance(game);
      const amt = Math.round(Number(amount) || 0);
      if (amt <= 0) return { ok: false, error: "Enter a positive loan amount" };
      if (!f.loan || !f.loanMonths) f.loanMonths = 48;
      f.loan = Math.round((Number(f.loan) || 0) + amt);
      f.balance = Math.round((Number(f.balance) || 0) + amt);
      recordTransaction(game, "bankLoanReceived", amt);
      return { ok: true, amount: amt };
    }
    function repayLoan(game, amount) {
      const f = normalizeFinance(game);
      const amt = Math.round(Number(amount) || 0);
      if (amt <= 0) return { ok: false, error: "Enter a positive repayment" };
      if ((Number(f.loan) || 0) < amt) return { ok: false, error: "You cannot repay more than the outstanding loan" };
      if ((Number(f.balance) || 0) < amt) return { ok: false, error: "You don't have the cash available to repay the loan." };
      f.loan = Math.round((Number(f.loan) || 0) - amt);
      f.balance = Math.round((Number(f.balance) || 0) - amt);
      recordTransaction(game, "bankLoanRepaid", amt);
      return { ok: true, amount: amt };
    }
    function transferDeposit(game, direction, amount) {
      const f = normalizeFinance(game);
      const amt = Math.round(Number(amount) || 0);
      if (amt <= 0) return { ok: false, error: "Please enter an amount to transfer" };
      if (direction === "toDeposit") {
        if ((Number(f.balance) || 0) < amt) return { ok: false, error: "There isn't enough cash in your account to make the transfer." };
        f.balance = Math.round((Number(f.balance) || 0) - amt);
        f.deposit = Math.round((Number(f.deposit) || 0) + amt);
        return { ok: true, message: "The cash is now in your Deposit Account." };
      }
      if (direction === "toCurrent") {
        if ((Number(f.deposit) || 0) < amt) return { ok: false, error: "There isn't enough cash in your Deposit Account to make the transfer." };
        f.deposit = Math.round((Number(f.deposit) || 0) - amt);
        f.balance = Math.round((Number(f.balance) || 0) + amt);
        return { ok: true, message: "The cash is now in your Current Account." };
      }
      return { ok: false, error: "Unknown transfer direction" };
    }
    function setOverdraftLimit(game, newLimit) {
      const f = normalizeFinance(game);
      const limit = Math.round(Number(newLimit) || 0);
      if (!Number.isFinite(limit) || limit < 0) return { ok: false, error: "Invalid overdraft limit" };
      const currentUse = Math.max(0, -(Number(f.balance) || 0));
      if (limit < currentUse && limit < (Number(f.overdraftLimit) || 0)) {
        return { ok: false, error: "You cannot reduce your limit below the level of your existing overdraft." };
      }
      const max = maxOverdraftLimit(game);
      if (limit > max) {
        return { ok: false, error: `I will sanction a maximum overdraft of ${formatMoney(max)}` };
      }
      f.overdraftLimit = limit;
      return { ok: true, limit, message: "That's fine, the new limit applies from today." };
    }
    function createGame(teamId, seed, season = 1, divisions = initialDivisions()) {
      const selected = TEAM_BY_ID.get(Number(teamId)) || DATA.teams[0];
      const seasonSeed = seed == null ? 19960817 : Number(seed) >>> 0;
      const rng = mulberry32(hashSeed(selected.id, seasonSeed));
      const leagueIds = (divisions.find((ids) => ids.includes(selected.id)) || buildLeagueIds(selected.id)).slice();
      const fixtures = buildFixtures(leagueIds, rng, season);
      const table = {};
      leagueIds.forEach((id) => {
        table[id] = blankRow();
      });
      const ratingA = Number(selected.ratingA) || 10;
      const ratingB = Number(selected.ratingB) || 10;
      const b244 = Number(selected.byte244) || 0;
      const ground = createGround(selected);
      const finance = {
        balance: Math.round(12e5 + ratingA * 11e4 + b244 * 1700),
        transferBudget: Math.round(35e4 + ratingA * 45e3),
        loan: Math.round(5e5 + b244 % 9 * 25e3),
        deposit: Math.round(1e5 + b244 % 7 * 15e3),
        overdraftLimit: 0,
        baseInterestRate: 9 + (seasonSeed >>> 0) % 7,
        loanMonths: 48,
        weeklyWages: Math.round(18e4 + ratingA * 9e3 + b244 % 20 * 500),
        ticketIncome: Math.round(42e4 + ratingA * 25e3),
        stadiumCapacity: groundCapacity(ground),
        ticketPrice: 18,
        maintenance: Math.round(45e3 + b244 * 400),
        weekProfit: 0,
        seasonProfit: 0,
        ledger: { week: emptyLedger(), pending: emptyLedger(), season: emptyLedger() }
      };
      let openingWageBill = 0;
      for (const p of getSquad(selected.id, 30)) {
        const ev = evaluatePlayer(p, null);
        if (ev) openingWageBill += ev.wageDemand;
      }
      finance.weeklyWages = Math.round(openingWageBill);
      const game = {
        version: VERSION,
        seed: seasonSeed,
        teamId: selected.id,
        leagueIds,
        fixtures,
        currentRound: 0,
        table,
        finances: finance,
        ground,
        friendlies: [],
        lastMatch: null,
        lastRoundResults: [],
        tactics: {
          formation: DEFAULT_FORMATION,
          mentality: "balanced",
          lineup: null
        },
        staff: defaultStaff(selected.id),
        training: {},
        transferHistory: [],
        transferOffers: [],
        newPlayers: [],
        confidence: {
          chairmanOpinion: 75,
          staffMorale: 75,
          financialStability: 100,
          fanMorale: 75,
          jobSecurity: 75
        },
        playerState: {},
        teamState: {},
        news: [],
        history: [],
        season,
        divisions
      };
      ensureManager(game);
      initDivisions(game);
      if (season === 1) initCups(game);
      if (selected.id === 1) game.ticketPrices = { school: { League: 1e3 } };
      return game;
    }
    function ensureGame(game) {
      if (!game || game.version !== VERSION) throw new Error("Unsupported or invalid game state");
      if (!Array.isArray(game.fixtures) || !Array.isArray(game.leagueIds) || !game.table) {
        throw new Error("Incomplete game state");
      }
      game.leagueIds.forEach((id) => {
        if (!game.table[id]) game.table[id] = blankRow();
      });
      if (!game.finances) game.finances = createGame(game.teamId, game.seed).finances;
      ensureGround(game);
      normalizeFinance(game);
      if (!Array.isArray(game.friendlies)) game.friendlies = [];
      if (!Array.isArray(game.news)) game.news = [];
      if (!Array.isArray(game.history)) game.history = [];
      if (!game.playerState || typeof game.playerState !== "object") game.playerState = {};
      if (!game.teamState || typeof game.teamState !== "object") game.teamState = {};
      normalizeStaff(game);
      game.season || (game.season = 1);
      ensureManager(game);
      initDivisions(game);
      if (!game.training || typeof game.training !== "object") game.training = {};
      if (!Array.isArray(game.transferOffers)) game.transferOffers = [];
      if (!Array.isArray(game.transferHistory)) game.transferHistory = [];
      if (!Array.isArray(game.newPlayers)) game.newPlayers = [];
      if (!game.confidence || typeof game.confidence !== "object") {
        game.confidence = { chairmanOpinion: 75, staffMorale: 75, financialStability: 100, fanMorale: 75, jobSecurity: 75 };
      }
      for (const [key, value] of Object.entries({ chairmanOpinion: 75, staffMorale: 75, financialStability: 100, fanMorale: 75, jobSecurity: 75 })) {
        if (!Number.isFinite(Number(game.confidence[key]))) game.confidence[key] = value;
        else game.confidence[key] = clamp(Number(game.confidence[key]), 0, 100);
      }
      if (!game.tactics) {
        game.tactics = { formation: DEFAULT_FORMATION, mentality: "balanced", lineup: null };
      }
      if (!FORMATIONS.some((f) => f.label === game.tactics.formation)) {
        game.tactics.formation = DEFAULT_FORMATION;
      }
      if (!MENTALITIES.includes(game.tactics.mentality)) {
        game.tactics.mentality = "balanced";
      }
      if (Array.isArray(game.tactics.lineup)) {
        const squadIds = new Set(getSquad(game.teamId, 0, game).map((p) => p.id));
        const ids = game.tactics.lineup.map(Number);
        if (ids.length !== 11 || new Set(ids).size !== 11 || ids.some((id) => !playerById(id, game) || !squadIds.has(id))) {
          game.tactics.lineup = null;
        } else {
          game.tactics.lineup = ids;
        }
      } else {
        game.tactics.lineup = null;
      }
      return game;
    }
    function tableRows(game, division) {
      return (game.divisions?.[division] || game.leagueIds).map((id) => {
        const row = game.table[id] || blankRow();
        return {
          team: TEAM_BY_ID.get(id) || { id, name: `Club ${id}`, nickname: "", stadium: "" },
          p: row.p,
          w: row.w,
          d: row.d,
          l: row.l,
          gf: row.gf,
          ga: row.ga,
          gd: row.gf - row.ga,
          pts: row.pts
        };
      }).sort(
        (a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.team.name.localeCompare(b.team.name)
      );
    }
    function formatDate(iso) {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso || "");
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return `${days[d.getUTCDay()]} ${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
    }
    function formatMoney(amount) {
      return "\xA3" + Math.round(Number(amount) || 0).toLocaleString("en-GB");
    }
    function nextMatchDay(game) {
      return game.friendlies?.find((f) => !f.score) || nextCup(game)?.next || game.fixtures[game.currentRound];
    }
    function friendlyDate(game, opponentId) {
      if (!teamById(opponentId) || managed(game, opponentId)) return null;
      const official = nextCup(game)?.next || game.fixtures[game.currentRound];
      if (!official) return null;
      const queued = game.friendlies.filter((f) => !f.score);
      if (queued.some((f) => f.homeId === opponentId || f.awayId === opponentId)) return null;
      const previous = queued.at(-1)?.date || game.lastMatch?.date || game.fixtures[game.currentRound - 1]?.date;
      const start = previous ? Date.parse(previous) + 3 * DAY2 : Date.parse(game.fixtures[0].date) - 7 * DAY2;
      const end = Date.parse(official.date) - 3 * DAY2;
      const league = divisionSchedule(game, divisionOf(game, opponentId));
      const busy = /* @__PURE__ */ new Set();
      for (const fx of [...league?.fixtures || [], ...(game.cups || []).flatMap((c) => [...c.rounds, c.next])]) {
        if (fx?.pairs.some((p) => p.home === opponentId || p.away === opponentId)) busy.add(fx.date);
      }
      for (let time = start; time <= end; time += DAY2) {
        const date = new Date(time).toISOString();
        if (!busy.has(date)) return date;
      }
      return null;
    }
    function arrangeFriendly(game, opponentId, venue) {
      if (!["H", "A"].includes(venue) || !Number.isInteger(opponentId) || opponentId === game.teamId || !teamById(opponentId))
        return { error: "Select an opponent first" };
      if (game.friendlies.some((f) => !f.score && (f.homeId === opponentId || f.awayId === opponentId))) return { error: "Friendly already arranged" };
      const date = friendlyDate(game, opponentId);
      if (!date) return { error: "No free date for this opponent before your next competitive match" };
      const homeId = venue === "H" ? game.teamId : opponentId;
      const awayId = venue === "H" ? opponentId : game.teamId;
      const fixture = { competition: "Friendly", round: game.friendlies.length + 1, date, homeId, awayId, score: null };
      game.friendlies.push(fixture);
      return { fixture };
    }
    function applyFriendly(game, computed) {
      const f = nextMatchDay(game), m = computed.selectedMatch;
      if (f?.competition !== "Friendly" || f.date !== computed.fixture.date || f.homeId !== m.homeId || f.awayId !== m.awayId)
        throw new Error("Friendly is no longer pending");
      const isHome = f.homeId === game.teamId;
      const capacity = groundCapacity(isHome ? game.ground : createGround(teamById(f.homeId)));
      const price = clamp(Number(game.finances.ticketPrice) || 18, 5, 60);
      const attendance = Math.round(capacity * clamp(0.45 + (game.confidence.fanMorale - 75) / 500 - (price - 18) * 0.012, 0.1, 0.9));
      const gateReceipts = isHome ? attendance * price : 0;
      if (gateReceipts) {
        game.finances.balance += gateReceipts;
        recordTransaction(game, "gateReceipts", gateReceipts);
        game.finances.seasonProfit = ledgerTotals(game.finances.ledger.season).profitLoss;
      }
      for (const row of m.ratings?.[isHome ? "home" : "away"] || []) {
        const st = ensurePlayerState(game, row.id);
        if (Number.isFinite(row.condition)) st.condition = clamp(row.condition + 5, 10, 100);
      }
      f.score = { homeGoals: m.homeGoals, awayGoals: m.awayGoals };
      const { outcome, scoreline } = outcomeFor(m, game.teamId);
      const { date, round, competition } = f;
      game.lastMatch = { ...m, date, round, competition, isHome, attendance, gateReceipts, outcome, scoreline, livePlayed: !!m.live };
      game.news.unshift({ date, headline: m.homeName + " " + cupScore(m) + " " + m.awayName, body: "Friendly at " + teamById(m.homeId).stadium + "." });
      game.news = game.news.slice(0, 12);
      return { seasonOver: false, date, round, results: [m], selectedMatch: game.lastMatch };
    }
    function getFixturesForTeam(game, teamId, limit) {
      const out = [];
      const league = divisionSchedule(game, divisionOf(game, teamId)) || game;
      for (let r = league.currentRound; r < league.fixtures.length; r++) {
        const fx = league.fixtures[r];
        if (!fx || !Array.isArray(fx.pairs)) continue;
        const pair = fx.pairs.find((p) => p.home === teamId || p.away === teamId);
        if (pair) {
          out.push({
            round: fx.round,
            date: fx.date,
            homeId: pair.home,
            awayId: pair.away,
            homeName: (TEAM_BY_ID.get(pair.home) || {}).name || "?",
            awayName: (TEAM_BY_ID.get(pair.away) || {}).name || "?",
            venue: (TEAM_BY_ID.get(pair.home) || {}).stadium || "",
            isHome: pair.home === teamId
          });
          if (limit && out.length >= limit) break;
        }
      }
      for (const cup of game.cups || []) {
        const fx = cup.next;
        const pair = fx?.pairs.find((p) => p.home === teamId || p.away === teamId);
        if (pair) out.push({
          round: cup.slot + 1,
          date: fx.date,
          competition: fx.competition,
          homeId: pair.home,
          awayId: pair.away,
          homeName: teamById(pair.home).name,
          awayName: teamById(pair.away).name,
          venue: teamById(pair.home).stadium,
          isHome: pair.home === teamId
        });
      }
      for (const f of game.friendlies || []) {
        if (f.score || teamId !== f.homeId && teamId !== f.awayId) continue;
        out.push({
          ...f,
          homeName: teamById(f.homeId).name,
          awayName: teamById(f.awayId).name,
          venue: teamById(f.homeId).stadium,
          isHome: f.homeId === teamId
        });
      }
      out.sort((a, b) => a.date.localeCompare(b.date));
      return limit ? out.slice(0, limit) : out;
    }
    function getNextFixture(game, teamId) {
      return getFixturesForTeam(game, teamId, 1)[0] || null;
    }
    function outcomeFor(match, teamId) {
      if (!match) return null;
      const isHome = match.homeId === teamId;
      const gf = isHome ? match.homeGoals : match.awayGoals;
      const ga = isHome ? match.awayGoals : match.homeGoals;
      const outcome = gf > ga ? "W" : gf < ga ? "L" : "D";
      return { outcome, gf, ga, scoreline: `${gf}-${ga}` };
    }
    function applyYouthDevelopment(game, rng, round = game.currentRound) {
      if (![12, 24, 36].includes(round)) return;
      const clubs = new Set(game.divisions.flat());
      for (const id of game.local?.order || [game.teamId]) clubs.delete(id);
      for (const p of DATA.players.concat(game.newPlayers || [])) {
        const st = game.playerState[p.id];
        if (!clubs.has(p.club) || st?.leftClub || st?.loan || playerAge(p, game) >= 33) continue;
        const idx = Math.floor(rng() * 5);
        const current = playerAttr(p, idx, 0, st);
        const gain = Math.floor(rng() * (current > 50 || playerAge(p, game) > 27 ? 2 : 3));
        if (gain && current < 99) {
          const boosts = ensurePlayerState(game, p.id).attrBoosts;
          boosts[idx] = (boosts[idx] || 0) + Math.min(99 - current, gain);
        }
      }
    }
    function playerAge(player, game) {
      if (!player) return 0;
      const st = game && game.playerState ? game.playerState[player.id] : null;
      const delta = st && Number.isFinite(Number(st.ageDelta)) ? Number(st.ageDelta) : 0;
      return Math.max(0, Math.round((Number(player.age) || 0) + delta));
    }
    function applySeasonAging(player, state, rng) {
      const base = player.attrs || [];
      if (!Array.isArray(state.attrBoosts)) state.attrBoosts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      const age = playerAge(player, { playerState: { [player.id]: state } });
      const get = (i) => Math.max(0, Math.round((Number(base[i]) || 0) + (Number(state.attrBoosts[i]) || 0)));
      const set = (i, value) => {
        const b = Number(base[i]) || 0;
        state.attrBoosts[i] = Math.round(value) - b;
      };
      if (age < 21) {
        const r4 = Math.floor((100 - get(4)) / 10);
        if (r4 > 0) set(4, Math.min(99, get(4) + Math.floor(rng() * r4)));
        for (const i of [0, 1, 2, 3, 6, 7]) {
          const range = Math.floor((100 - get(i)) / 5);
          let value = get(i);
          if (range > 0) value += Math.floor(rng() * range);
          if (Math.floor(rng() * 10) === 5) value += Math.floor(rng() * 10);
          if (value > 99) value = 95 + Math.floor(rng() * 5);
          set(i, value);
        }
      } else if (age > 33) {
        set(4, Math.max(10, get(4) - (Math.floor(rng() * 6) + 1)));
        for (const i of [0, 1, 2, 3, 6, 7]) {
          set(i, Math.max(10, get(i) - (Math.floor(rng() * 4) + 1)));
        }
      }
      state.ageDelta = (Number(state.ageDelta) || 0) + 1;
      state.apps = 0;
      state.goals = 0;
      delete state.goalBreakdown;
      state.assists = 0;
      state.subs = 0;
      state.yellowSeason = 0;
      state.yellow = 0;
      state.red = 0;
      state.injuries = 0;
      state.injuredWeeks = 0;
      state.injuryPhase = 0;
      state.lastRating = 50;
      state.form = 50;
      state.condition = 100;
      if (Number.isFinite(Number(state.contractWeeks))) {
        state.contractWeeks = Math.max(0, Number(state.contractWeeks) - 52 + (state.contractRounds || 0));
        if (state.contractRounds != null) state.contractRounds = 0;
      }
      return state;
    }
    const { ensureManager, managerReview } = createManagerReviews({ teamById, managed, getSquad });
    function resignManager(game) {
      const manager = ensureManager(game);
      if (manager.status !== "active") throw new Error("No active contract");
      manager.status = "resigned";
      return managerReview(game);
    }
    function moveManager(game, teamId) {
      const old = game.teamId;
      const defaults = createGame(teamId, game.seed, game.season, game.divisions);
      const clubs = game.clubRecords || (game.clubRecords = {});
      const target = clubs[teamId] || defaults;
      const former = clubs[old] = {};
      for (const key of [
        "finances",
        "ground",
        "staff",
        "staffTerms",
        "training",
        "coachAssignments",
        "trainingCamp",
        "lastTraining",
        "tactics",
        "ticketPrices",
        "scouting",
        "sponsors",
        "boardWeeks",
        "advertAssistant",
        "shirtDeal",
        "shirtOffer",
        "unsponsoredRounds",
        "teamTrainingPlan",
        "transferHistory",
        "trophies"
      ]) {
        if (game[key] != null) former[key] = game[key];
        if (target[key] != null) game[key] = target[key];
        else delete game[key];
      }
      delete clubs[teamId];
      for (const { id } of game.loans || []) delete game.playerState[id].loan;
      for (const key of ["loans", "bets", "rigging", "transferOffers", "friendlies", "news", "lastMatch", "confidence"]) {
        if (defaults[key] !== void 0) game[key] = defaults[key];
        else delete game[key];
      }
      const from = divisionOf(game, old), to = divisionOf(game, teamId);
      if (from !== to) {
        game.otherLeagues[from] = { fixtures: game.fixtures, currentRound: game.currentRound };
        const schedule = game.otherLeagues[to];
        game.fixtures = schedule.fixtures;
        game.currentRound = schedule.currentRound;
        game.otherLeagues[to] = null;
        game.leagueIds = game.divisions[to].slice();
      }
      if (game.local) {
        separateStaff(game);
        game.local.order[game.local.order.indexOf(old)] = teamId;
        game.local.ready = game.local.ready.filter((id) => id !== old);
      }
      game.teamId = teamId;
      if (game.marketBalances?.[teamId]) {
        const net = game.marketBalances[teamId];
        game.finances.balance += net;
        game.finances.transferBudget += net;
        delete game.marketBalances[teamId];
      }
      progressCups(game);
      game.finances.weeklyWages = Math.round(wageBillFor(game));
      ensureGame(game);
    }
    function decideManager(game, choice) {
      const { reason, offers } = managerReview(game);
      if (reason === "active" || reason === "retired") throw new Error("No manager decision due");
      if (choice === "retire") {
        if (reason === "approach") throw new Error("Active contract");
        if (game.local) {
          const { local, teamId } = game;
          for (const { id } of game.loans || []) delete game.playerState[id].loan;
          local.order = local.order.filter((id) => id !== teamId);
          local.ready = local.ready.filter((id) => id !== teamId);
          const pending = local.order.find((id) => !local.decisions[id]);
          switchManager(game, pending ?? local.order[0]);
          (game.clubRecords || (game.clubRecords = {}))[teamId] = local.clubs[teamId];
          delete local.clubs[teamId];
          if (pending == null) return startLocalSeason(game);
          if (local.order.length === 1) delete game.local;
          return game;
        }
        game.manager.status = "retired";
        game.manager.years = 0;
        return game;
      }
      const stay = reason === "approach" && choice === "stay";
      const offer = offers.find((o) => o.teamId === choice);
      if (!stay && !offer) throw new Error("Invalid job offer");
      const end = game.currentRound === game.fixtures.length;
      if (end && game.local) {
        const { order, decisions } = game.local;
        decisions[game.teamId] = { teamId: offer?.teamId ?? game.teamId, offer, reason };
        const pending = order.find((id) => !decisions[id]);
        return pending == null ? startLocalSeason(game) : switchManager(game, pending);
      }
      return acceptPosition(end ? startNextSeason(game) : game, offer, reason, game.season);
    }
    function startLocalSeason(previous) {
      const { order, decisions } = previous.local;
      const game = startNextSeason(previous);
      game.local = { order: order.slice(), clubs: {}, ready: [], decisions: {} };
      for (const id of order) {
        if (id === game.teamId) continue;
        const club = createGame(id, game.seed, game.season, game.divisions);
        carryClub(club, localView(previous, id));
        club.finances.weeklyWages = Math.round(wageBillFor({ ...club, playerState: game.playerState, newPlayers: game.newPlayers }));
        game.local.clubs[id] = clubFields(club);
      }
      for (const id of order) {
        switchManager(game, id);
        const { offer, reason } = decisions[id];
        acceptPosition(game, offer, reason, previous.season);
      }
      if (order.length === 1) delete game.local;
      return game;
    }
    function acceptPosition(next, offer, reason, season) {
      const manager = next.manager;
      if (!offer) {
        manager.years--;
        return next;
      }
      const old = next.teamId;
      manager.history.push({ teamId: old, season, reason, next: offer.teamId });
      if (offer.teamId !== old) {
        moveManager(next, offer.teamId);
        manager.joined = next.season;
        manager.joinedDate = next.fixtures[next.currentRound - 1]?.date || next.fixtures[0].date;
      }
      manager.status = "active";
      manager.years = offer.years;
      manager.salary = next.managerSalary = offer.salary;
      next.news.unshift({
        date: next.fixtures[next.currentRound].date,
        headline: teamById(next.teamId).name + (offer.renewal ? " renew manager contract" : " appoint new manager"),
        body: offer.years + " years at " + formatMoney(offer.salary) + " per year."
      });
      return next;
    }
    function rolloverSeason(game) {
      if (game.currentRound !== game.fixtures.length) throw new Error("The season is still in progress");
      const { reason } = managerReview(game);
      return decideManager(game, reason === "approach" ? "stay" : game.teamId);
    }
    function carryClub(game, oldGame) {
      const copy = (value) => JSON.parse(JSON.stringify(value));
      game.manager = copy(oldGame.manager);
      game.trophies = copy(oldGame.trophies || []);
      for (const key of ["coachAssignments", "shirtOffer", "rigging", "managerName", "customData", "ticketPrices", "scouting", "sponsors", "boardWeeks", "advertAssistant", "shirtDeal", "unsponsoredRounds", "teamTrainingPlan", "managerSalary"]) {
        if (oldGame[key] != null) game[key] = copy(oldGame[key]);
      }
      if (oldGame.ground) game.ground = JSON.parse(JSON.stringify(oldGame.ground));
      if (oldGame.staff) game.staff = JSON.parse(JSON.stringify(oldGame.staff));
      if (oldGame.staffTerms) game.staffTerms = copy(oldGame.staffTerms);
      if (oldGame.training) game.training = JSON.parse(JSON.stringify(oldGame.training));
      if (oldGame.transferHistory) game.transferHistory = JSON.parse(JSON.stringify(oldGame.transferHistory));
      if (oldGame.confidence) game.confidence = JSON.parse(JSON.stringify(oldGame.confidence));
      if (oldGame.tactics) {
        game.tactics.boards = copy(oldGame.tactics.boards || {});
        game.tactics.saved = copy(oldGame.tactics.saved || {});
        for (const key of ["winBonus", "individualInstructions", "offsideTrap", "passing"]) {
          if (oldGame.tactics[key] != null) game.tactics[key] = copy(oldGame.tactics[key]);
        }
        game.tactics.formation = oldGame.tactics.formation || game.tactics.formation;
        game.tactics.mentality = oldGame.tactics.mentality || game.tactics.mentality;
      }
      if (oldGame.finances) {
        const f = oldGame.finances;
        for (const key of [
          "balance",
          "transferBudget",
          "loan",
          "deposit",
          "overdraftLimit",
          "baseInterestRate",
          "loanMonths",
          "ticketPrice",
          "ticketIncome",
          "maintenance",
          "stadiumCapacity"
        ]) {
          if (Number.isFinite(f[key])) game.finances[key] = f[key];
        }
        game.finances.ledger.pending = copy(f.ledger.pending);
      }
    }
    function startNextSeason(oldGame) {
      ensureGame(oldGame);
      const nextSeed = (Number(oldGame.seed) || 19960817) + 1 >>> 0;
      const summary = finishLeagues(oldGame);
      const copy = (value) => JSON.parse(JSON.stringify(value));
      const game = createGame(oldGame.teamId, nextSeed, oldGame.season + 1, copy(summary.next));
      carryClub(game, oldGame);
      if (oldGame.saveName) game.saveName = oldGame.saveName;
      game.marketBalances = copy(oldGame.marketBalances || {});
      if (oldGame.clubRecords) game.clubRecords = copy(oldGame.clubRecords);
      game.archive = copy([...oldGame.archive, summary]);
      initCups(game, summary);
      const carriedState = {};
      for (const [id, st] of Object.entries(oldGame.playerState || {})) {
        carriedState[id] = JSON.parse(JSON.stringify(st));
        archivePlayer(carriedState[id], oldGame.season);
      }
      game.playerState = carriedState;
      if (oldGame.teamState) game.teamState = JSON.parse(JSON.stringify(oldGame.teamState));
      const rng = mulberry32((Math.imul(nextSeed, 2654435761) ^ hashSeed(oldGame.teamId, nextSeed)) >>> 0);
      const leagueTeams = /* @__PURE__ */ new Set([...game.divisions.flat(), ...game.leagueIds]);
      const priorYouth = Array.isArray(oldGame.newPlayers) ? JSON.parse(JSON.stringify(oldGame.newPlayers)) : [];
      game.newPlayers = [];
      const activeCount = /* @__PURE__ */ new Map();
      for (const p of DATA.players.concat(priorYouth)) {
        if (!p || p.club < 0 || !leagueTeams.has(p.club) && p.club !== game.teamId) continue;
        const oldSt = oldGame.playerState ? oldGame.playerState[p.id] : null;
        if (oldSt && oldSt.leftClub) continue;
        activeCount.set(p.club, (activeCount.get(p.club) || 0) + 1);
      }
      let aged = 0;
      let left = 0;
      for (const p of DATA.players.concat(priorYouth)) {
        if (!p || p.club < 0) continue;
        if (!leagueTeams.has(p.club) && p.club !== game.teamId) continue;
        const st = ensurePlayerState(game, p.id);
        if (st.leftClub) continue;
        if (!Number.isFinite(Number(st.contractWeeks))) st.contractWeeks = 104 + 52 * Math.floor(rng() * 3);
        applySeasonAging(p, st, rng);
        if (st.contractWeeks < 4) {
          const count = activeCount.get(p.club) || 0;
          if (count <= 16) {
            st.contractWeeks = 104 + 52 * Math.floor(rng() * 3);
          } else {
            st.leftClub = true;
            activeCount.set(p.club, count - 1);
            left++;
          }
        }
        if (Number(p.id) >= 8e5 && !st.leftClub) game.newPlayers.push(p);
        aged++;
      }
      let nextYouthId = 9e5 + game.season * 1e3;
      let youthCount = 0;
      for (const teamId of leagueTeams) {
        const squad = getSquad(teamId, 0, game);
        if (!squad.length || squad.length >= 20) continue;
        if (squad.length >= 17 && Math.floor(rng() * 3) !== 1) continue;
        const donor = squad[Math.floor(rng() * squad.length)];
        const id = nextYouthId++;
        const attrs = donor.attrs.map((v, i) => i === 5 ? 100 : clamp(Math.round(v * (0.55 + rng() * 0.3) + rng() * 8), 10, 99));
        if (Math.floor(rng() * 7) === 3) {
          let idx = Math.floor(rng() * 8);
          if (idx >= 4) idx += 2;
          attrs[idx] = Math.min(99, attrs[idx] + 10);
        }
        if (Math.floor(rng() * 7) === 6) {
          let idx = Math.floor(rng() * 8);
          if (idx >= 4) idx += 2;
          attrs[idx] = Math.min(99, attrs[idx] + 5);
        }
        const youth = { id, first: donor.first, surname: donor.surname, age: 20 + Math.floor(rng() * 3), club: teamId, attrs };
        game.newPlayers.push(youth);
        const st = ensurePlayerState(game, id);
        st.contractWeeks = (Math.floor(rng() * 3) + 1) * 52 - 10 + Math.floor(rng() * 20);
        st.ageDelta = 0;
        st.youthIntake = game.season;
        youthCount++;
      }
      for (const p of priorYouth) {
        if (game.playerState[p.id]?.leftClub) delete game.playerState[p.id];
      }
      const wageBill = wageBillFor(game);
      game.finances.weeklyWages = Math.round(wageBill);
      game.news.unshift({
        date: game.fixtures[0].date,
        headline: `Season ${game.season} begins at ${TEAM_BY_ID.get(game.teamId).name}`,
        body: `${aged} players aged and developed in the full-release end-of-season rollover: under-21s improved, over-33s declined, ${youthCount} youth player${youthCount === 1 ? "" : "s"} joined league clubs, ${left} player${left === 1 ? "" : "s"} left on contract expiry, and season statistics were reset.`
      });
      return game;
    }
    function boardConfidenceMetrics(game) {
      ensureGame(game);
      return game.confidence;
    }
    function getBoardConfidence(game) {
      const c = boardConfidenceMetrics(game);
      return Math.round((c.chairmanOpinion + c.staffMorale + c.financialStability + c.fanMorale + c.jobSecurity) / 5);
    }
    function updateBoardConfidence(game, outcome, selectedMatch, isHome) {
      ensureGame(game);
      const c = game.confidence;
      const result = outcome ? outcome.outcome : "D";
      const gf = outcome ? outcome.gf : 0;
      const ga = outcome ? outcome.ga : 0;
      const margin = gf - ga;
      const chairDelta = result === "W" ? 2 : result === "L" ? -2 : 0;
      const fanDelta = result === "W" ? 1.5 + Math.min(1, Math.max(0, margin) * 0.25) : result === "L" ? -1.5 - Math.min(1, Math.max(0, -margin) * 0.25) : 0;
      c.chairmanOpinion = clamp(Math.round((c.chairmanOpinion + chairDelta) * 10) / 10, 0, 100);
      c.fanMorale = clamp(Math.round((c.fanMorale + fanDelta) * 10) / 10, 0, 100);
      c.staffMorale = clamp(Math.round((c.staffMorale + (result === "W" ? 0.8 : result === "L" ? -0.8 : 0.2)) * 10) / 10, 0, 100);
      const balance = Number(game.finances && game.finances.balance) || 0;
      const target = clamp(50 + balance / 2e4, 0, 100);
      c.financialStability = clamp(Math.round((c.financialStability * 0.95 + target * 0.05) * 10) / 10, 0, 100);
      c.jobSecurity = clamp(Math.round((c.chairmanOpinion * 0.6 + c.fanMorale * 0.2 + c.financialStability * 0.2) * 10) / 10, 0, 100);
    }
    function applyTeamTalk(game, choice) {
      ensureGame(game);
      const c = game.confidence;
      const squad = getSquad(game.teamId, 30, game);
      if (choice === "encourage") {
        c.staffMorale = clamp(Math.round((c.staffMorale + 3) * 10) / 10, 0, 100);
        c.fanMorale = clamp(Math.round((c.fanMorale + 1) * 10) / 10, 0, 100);
        for (const p of squad) {
          const st = ensurePlayerState(game, p.id);
          st.form = clamp(Math.round((Number(st.form != null ? st.form : 50) + 1.5) * 10) / 10, 0, 100);
        }
      } else if (choice === "calm") {
        c.staffMorale = clamp(Math.round((c.staffMorale + 1) * 10) / 10, 0, 100);
        for (const p of squad) {
          const st = ensurePlayerState(game, p.id);
          st.condition = clamp(Math.round((Number(st.condition) || 100) + 2), 10, 100);
        }
      } else {
        c.staffMorale = clamp(Math.round((c.staffMorale - 1) * 10) / 10, 0, 100);
        c.chairmanOpinion = clamp(Math.round((c.chairmanOpinion + 0.5) * 10) / 10, 0, 100);
        for (const p of squad) {
          const st = ensurePlayerState(game, p.id);
          st.form = clamp(Math.round((Number(st.form != null ? st.form : 50) - 1) * 10) / 10, 0, 100);
        }
      }
      return c;
    }
    function applyJournalistAnswer(game, answer) {
      ensureGame(game);
      const c = game.confidence;
      const text = String(answer || "").toLowerCase();
      let fanDelta = 1;
      let chairDelta = 0;
      if (/no comment|none|stupid|don't know|crap|outta/.test(text)) {
        fanDelta = -2;
        chairDelta = -1;
      } else if (/great|character|deserved|best|proud|delighted|confident|support/.test(text)) {
        fanDelta = 2;
        chairDelta = 1;
      }
      c.fanMorale = clamp(Math.round((c.fanMorale + fanDelta) * 10) / 10, 0, 100);
      c.chairmanOpinion = clamp(Math.round((c.chairmanOpinion + chairDelta) * 10) / 10, 0, 100);
      return c;
    }
    const DRILLS = {
      Corners: [2, 8],
      "Free Kicks": [2, 3],
      "5-A-Side": [2, 8, 9],
      "Fitness/Physical": [4, 6, 9],
      Penalties: [3],
      "Ball Skills": [8],
      Offside: [1, 7],
      "Solo Runs": [4, 8],
      Passing: [2],
      "Long Ball": [2],
      Defending: [1, 6],
      Attacking: [3, 4],
      Moves: [2, 7],
      "Set Pieces": [2, 3]
    };
    const FOCUS = { General: [7], Fitness: [4, 6], Tactics: [2, 7], Attack: [3, 2], Defence: [1, 8] };
    const CAMP_VENUES = [
      { name: "Largs", country: "Scotland", cost: 25e3, climate: "Cool" },
      { name: "St George's Park", country: "England", cost: 3e4, climate: "Mild" },
      { name: "La Manga", country: "Spain", cost: 4e4, climate: "Warm" },
      { name: "Toulon", country: "France", cost: 35e3, climate: "Sunny" },
      { name: "Davos", country: "Switzerland", cost: 45e3, climate: "Alpine" }
    ];
    function bookCamp(game, index, intensity) {
      const venue = CAMP_VENUES[index], level = ["Light", "Medium", "Intense"].indexOf(intensity);
      if (!venue || level < 0) return { error: "Choose a training camp" };
      if (game.trainingCamp) return { error: "A camp is already booked for next week" };
      if (game.currentRound >= game.fixtures.length) return { error: "The season is over" };
      const cost = venue.cost * (1 + level / 2);
      if (cost > cashAvailable(game)) return { error: "Insufficient funds for this camp" };
      game.finances.balance -= cost;
      recordTransaction(game, "miscellaneousExpense", cost);
      game.finances.seasonProfit = ledgerTotals(game.finances.ledger.season).profitLoss;
      game.trainingCamp = { venue: venue.name, intensity, cost };
      return game.trainingCamp;
    }
    function trainingCoach(game, p) {
      const ids = game.staff.coaches;
      if (!ids.length) return null;
      const id = game.coachAssignments?.[p.id];
      return staffById(ids.includes(id) ? id : ids[p.id % ids.length]);
    }
    function drillRating(game, name) {
      const skills = DRILLS[name];
      const squad = getSquad(game.teamId, 0, game);
      if (!skills || !squad.length) return 0;
      let total = 0;
      for (const p of squad) for (const i of skills)
        total += playerAttr(p, i, 0, game.playerState[p.id]);
      return Math.round(total / (skills.length * squad.length));
    }
    function applyTrainingDevelopment(game, rng) {
      const sessions = Object.values(game.teamTrainingPlan || {}).filter((d) => DRILLS[d] || d === "Individual");
      const load = game.teamTrainingPlan ? sessions.length : 18;
      const camp = game.trainingCamp;
      const gains = [];
      for (const p of getSquad(game.teamId, 0, game)) {
        const st = ensurePlayerState(game, p.id);
        if (st.injuredWeeks > 0) continue;
        const coach = trainingCoach(game, p);
        const focus = game.training[p.id] || "General";
        const rest = load === 0 ? 4 : -Math.max(0, Math.floor((load - 18) / 5));
        st.condition = clamp(st.condition + rest + ({ Light: 6, Medium: 0, Intense: -4 }[camp?.intensity] || 0), 10, 100);
        if (playerAge(p, game) > 32) continue;
        const chance = (0.03 + (coach?.ability || 0) * 55e-5) * Math.min(load / 18, 1.5) + ({ Light: 0.01, Medium: 0.1, Intense: 0.16 }[camp?.intensity] || 0);
        if (rng() >= chance) continue;
        const drill = sessions[Math.floor(rng() * sessions.length)];
        const pool = camp ? FOCUS[{ Light: "General", Medium: "Tactics", Intense: "Fitness" }[camp.intensity]] : focus === "General" && DRILLS[drill] ? DRILLS[drill] : FOCUS[focus] || FOCUS.General;
        const idx = pool[Math.floor(rng() * pool.length)];
        if (playerAttr(p, idx, 0, st) >= 99) continue;
        st.attrBoosts[idx] = (st.attrBoosts[idx] || 0) + 1;
        gains.push({ id: p.id, idx });
      }
      game.lastTraining = { round: game.currentRound, gains, camp };
      delete game.trainingCamp;
      return gains;
    }
    const BUYER_LIMITS = [
      46664,
      8e4,
      93332,
      266664,
      333332,
      4e5,
      466664,
      533332,
      666664,
      733332,
      933332,
      1266664,
      1333332,
      16e5,
      1666664,
      2e6,
      4e6,
      5333332,
      6666664,
      8e6,
      1e7
    ];
    const RETRY_LIMITS = [90, 70, 50, 20];
    function buyerLimit(game, buyer) {
      let limit = BUYER_LIMITS[buyer.ratingA];
      for (let season = 1; season < game.season; season++) limit = truncDiv(limit, 100) * 108;
      return limit;
    }
    function openingBid(value, ticks, rng) {
      const base = truncDiv(value, 100) * (90 + rng.int(8)) + truncDiv(value, 1e3) * rng.int(3);
      return truncDiv(base, 100) * (100 - truncDiv(clamp(ticks, 0, 200), 10));
    }
    function revisedBid(bid, value, limit, rng) {
      const attempt = bid.attempts || 0;
      if (bid.final || attempt >= RETRY_LIMITS.length) return 0;
      const raw = truncDiv(bid.rawFee ?? bid.fee, 100) * (102 + rng.int(10));
      if (raw > value && rng.int(4) !== 0) return 0;
      if (rng.int(100) > RETRY_LIMITS[attempt] || raw > limit || roundSignificant(raw, 3) <= bid.fee) return 0;
      return raw;
    }
    function tribunalFee(value, state, rng) {
      if (state.contractWeeks !== 0 || rng.int(100) >= (state.form < 40 ? 80 : 50)) return 0;
      return roundSignificant(truncDiv(value, 100) * (60 + rng.int(20)), 3);
    }
    function cpuFunds(game, id) {
      const budget = game.clubRecords?.[id]?.finances.transferBudget ?? 35e4 + (teamById(id).ratingA || 10) * 45e3;
      return budget + (game.marketBalances?.[id] || 0);
    }
    function cpuPayment(game, id, amount) {
      if (!game.divisions.some((ids) => ids.includes(id))) return;
      const balances = game.marketBalances || (game.marketBalances = {});
      balances[id] = (balances[id] || 0) + amount;
    }
    function processCpuTransfers(game) {
      const ids = game.divisions.flat().filter((id) => !managed(game, id));
      const rng = createOriginalRng(hashSeed(game.currentRound, game.seed ^ 178336));
      for (let attempt = 0; attempt < 3; attempt++) {
        if (rng.int(10) >= 4 || ids.length < 2) continue;
        const buyer = ids[rng.int(ids.length)];
        const squad = getSquad(buyer, 0, game);
        if (squad.length >= 26) continue;
        const limit = Math.min(cpuFunds(game, buyer), buyerLimit(game, teamById(buyer)));
        if (!(limit > 0)) continue;
        const roles = [0, 0, 0, 0];
        for (const p2 of squad) roles[evaluatePlayer(p2, game).roleIndex]++;
        const need = roles.map((count, i) => count / [2, 7, 7, 4][i]);
        const target = need.indexOf(Math.min(...need));
        const candidates = [];
        for (let search = 0; search < 4; search++) {
          const seller = ids[rng.int(ids.length)];
          if (seller === buyer) continue;
          const available = getSquad(seller, 0, game);
          if (available.length <= 16) continue;
          const p2 = available[rng.int(available.length)];
          const st2 = game.playerState[p2.id];
          if (st2?.loan || st2?.injuredWeeks || st2?.movedSeason === game.season) continue;
          const ev2 = evaluatePlayer(p2, game);
          if (!ev2.valuation || ev2.valuation > truncDiv(limit, 100) * 115) continue;
          const score = ev2.rating + (ev2.roleIndex === target ? 30 : 0) + (st2?.listed ? 10 : 0);
          candidates.push({ p: p2, ev: ev2, score });
        }
        if (!candidates.length) continue;
        const { p, ev } = candidates.sort((a, b) => b.score - a.score)[0];
        const st = game.playerState[p.id];
        const fee = roundSignificant(openingBid(ev.valuation, st.listingTicks || 0, rng), 3);
        if (!fee || fee > limit) continue;
        const moved = transferToCpu(game, p, buyer, ev.wageDemand, rng);
        const observers = [game, ...Object.values(game.local?.clubs || {})];
        for (const job of observers.flatMap((c) => Object.values(c.scouting || {}))) {
          if (job?.playerId !== p.id) continue;
          job.playerId = moved.player.id;
          job.clubName = teamById(buyer).name;
          job.division = ["Prem", "Div1", "Div2", "Div3", "Conf"][divisionOf(game, buyer)];
        }
        cpuPayment(game, p.club, fee);
        cpuPayment(game, buyer, -fee);
        const log = game.marketHistory || (game.marketHistory = []);
        log.unshift({
          date: game.lastMatch?.date || game.fixtures[game.currentRound - 1].date,
          season: game.season,
          round: game.currentRound,
          fromId: p.club,
          toId: buyer,
          playerId: moved.player.id,
          previousId: p.id,
          fee
        });
        if (log.length > 100) log.length = 100;
      }
    }
    function transferToCpu(game, p, buyer, wage, rng) {
      const moved = movePlayer(game, p, buyer);
      delete moved.state.appearanceFee;
      delete moved.state.insured;
      moved.state.movedSeason = game.season;
      moved.state.listingTicks = 0;
      setContract(game, moved.state, wage, 1 + rng.int(3));
      return moved;
    }
    function processTransferMarket(game, rng) {
      const squad = getSquad(game.teamId, 0, game);
      for (const p of squad) {
        const st = ensurePlayerState(game, p.id);
        if (st.loan || st.leftClub) continue;
        if (st.listed) {
          st.listingTicks = Math.min(200, (st.listingTicks || 0) + 1);
          continue;
        }
        if (game.currentRound >= 6 && (Number(st.apps) || 0) <= 2 && rng() < 0.08) {
          setTransferListed(game, p.id, true);
          game.news.unshift({
            date: game.lastMatch && game.lastMatch.date || game.fixtures[Math.min(game.currentRound, game.fixtures.length - 1)].date,
            headline: `${p.first} ${p.surname} requests a move`,
            body: `${p.first} ${p.surname} is unhappy with limited first-team opportunities and has asked to be placed on the transfer list.`
          });
        }
      }
      const round = game.currentRound;
      const date = game.fixtures[round]?.date || game.lastMatch?.date || "";
      const expired = game.transferOffers.filter((o) => o.expires <= round);
      game.transferOffers = game.transferOffers.filter((o) => o.expires > round);
      for (const o of expired) {
        const p = playerById(o.playerId, game);
        game.news.unshift({
          date,
          headline: "Transfer offer expired",
          body: `${teamById(o.buyerId).name} have withdrawn their offer for ${p.first} ${p.surname}.`
        });
      }
      if (round >= game.fixtures.length || permanentSquadSize(game) <= 16) return;
      const buyers = game.leagueIds.filter((id) => !managed(game, id) && getSquad(id, 0, game).length < 30);
      for (const p of squad) {
        const st = game.playerState[p.id];
        if (!st.listed || st.loan || p.club !== game.teamId || rng() >= 0.12) continue;
        const bids = game.transferOffers.filter((o) => o.playerId === p.id);
        if (bids.length >= 2) continue;
        const value = st.listPrice || evaluatePlayer(p, game).valuation;
        const pool = buyers.filter((id) => !bids.some((o) => o.buyerId === id) && value <= truncDiv(buyerLimit(game, teamById(id)), 100) * 115);
        const count = !bids.length && rng() < 0.25 ? 2 : 1;
        for (let i = 0; i < count && pool.length; i++) {
          const [buyerId] = pool.splice(Math.floor(rng() * pool.length), 1);
          const random = createOriginalRng(Math.floor(rng() * 2147483647));
          const rawFee = openingBid(value, st.listingTicks, random);
          const fee = roundSignificant(rawFee, 3);
          if (!fee) continue;
          game.transferOffers.push({
            id: [game.season, round, p.id, buyerId].join("-"),
            playerId: p.id,
            buyerId,
            fee,
            rawFee,
            value,
            attempts: 0,
            randomState: random.getState(),
            date,
            expires: Math.min(round + 3, game.fixtures.length)
          });
          game.news.unshift({
            date,
            headline: "Transfer offer for " + p.surname,
            body: `${teamById(buyerId).name} offer ${formatMoney(fee)} for ${p.first} ${p.surname}. Check your fax machine.`
          });
        }
      }
    }
    function permanentSquadSize(game) {
      return getSquad(game.teamId, 0, game).filter((p) => !game.playerState[p.id]?.loan).length;
    }
    function setTransferListed(game, id, listed, price = null) {
      const p = playerById(id, game);
      if (!p || p.club !== game.teamId || game.playerState[id]?.loan || game.playerState[id]?.leftClub) return false;
      const st = ensurePlayerState(game, id);
      if (!listed || !st.listed) st.listingTicks = 0;
      st.listed = listed;
      if (listed && Number.isSafeInteger(price) && price > 0) st.listPrice = price;
      else delete st.listPrice;
      if (!listed) game.transferOffers = game.transferOffers.filter((o) => o.playerId !== p.id);
      return true;
    }
    function replyToOffer(game, id, action) {
      const bid = game.transferOffers.find((o) => o.id === id);
      if (!bid || bid.expires <= game.currentRound) return { ok: false, error: "Offer expired" };
      if (action === "end" && (game.playerState[bid.playerId]?.contractWeeks !== 0 || permanentSquadSize(game) <= 16 || getSquad(bid.buyerId, 0, game).length >= 30)) {
        game.transferOffers = game.transferOffers.filter((o) => o.id !== id);
        return { ok: true, message: "Negotiations ended" };
      }
      const p = playerById(bid.playerId, game);
      const st = game.playerState[bid.playerId];
      const buyer = teamById(bid.buyerId);
      if (!p || p.club !== game.teamId || !st?.listed || st.leftClub || st.loan || !buyer || managed(game, buyer.id) || getSquad(buyer.id, 0, game).length >= 30)
        return { ok: false, error: "Transfer unavailable" };
      if (permanentSquadSize(game) <= 16) return { ok: false, error: "The board requires at least 16 permanent players" };
      if (!Number.isSafeInteger(bid.fee) || bid.fee <= 0) return { ok: false, error: "Invalid offer" };
      const rng = createOriginalRng(bid.randomState ?? hashSeed(p.id, game.seed ^ buyer.id));
      if (action === "reject") {
        const raw = revisedBid(bid, bid.value ?? evaluatePlayer(p, game).valuation, buyerLimit(game, buyer), rng);
        if (!raw) {
          game.transferOffers = game.transferOffers.filter((o) => o.id !== id);
          return { ok: true, message: buyer.name + " have withdrawn their bid" };
        }
        bid.rawFee = raw;
        bid.fee = roundSignificant(raw, 3);
        bid.randomState = rng.getState();
        bid.attempts = (bid.attempts || 0) + 1;
        bid.final = bid.attempts === RETRY_LIMITS.length;
        return { ok: true, message: buyer.name + " now offer " + formatMoney(bid.fee) };
      }
      if (action !== "accept" && action !== "end") return { ok: false, error: "Invalid offer action" };
      const tribunal = action === "end";
      const fee = tribunal ? tribunalFee(bid.value ?? evaluatePlayer(p, game).valuation, st, rng) : bid.fee;
      if (!fee) {
        game.transferOffers = game.transferOffers.filter((o) => o.id !== id);
        return { ok: true, message: "Negotiations ended" };
      }
      return completeSale(game, p, buyer, fee, rng, tribunal);
    }
    function fastSell(game, id) {
      const p = playerById(id, game), st = game.playerState[id];
      if (!p || p.club !== game.teamId || st?.loan || st?.leftClub || permanentSquadSize(game) <= 16)
        return { ok: false, error: "The club cannot sell this player" };
      const rng = createOriginalRng(hashSeed(id, game.seed ^ game.currentRound));
      const target = Math.max(1, roundSignificant(evaluatePlayer(p, game).valuation * 0.4, 2));
      const buyers = game.divisions.flat().filter((club) => !managed(game, club) && cpuFunds(game, club) > 0 && getSquad(club, 0, game).length < 30);
      if (!buyers.length) return { ok: false, error: "No buyer available" };
      const funded = buyers.filter((club) => cpuFunds(game, club) >= target);
      const buyer = funded.length ? funded[rng.int(funded.length)] : buyers.sort((a, b) => cpuFunds(game, b) - cpuFunds(game, a))[0];
      return completeSale(game, p, teamById(buyer), Math.min(target, cpuFunds(game, buyer)), rng, false);
    }
    function completeSale(game, p, buyer, fee, rng, tribunal) {
      const st = ensurePlayerState(game, p.id);
      setTransferListed(game, p.id, false);
      const moved = transferToCpu(game, p, buyer.id, st.wage || evaluatePlayer(p, game).wageDemand, rng);
      cpuPayment(game, buyer.id, -fee);
      if (game.tactics.lineup?.includes(p.id)) {
        const replacement = getSquad(game.teamId, 0, game).find((x) => {
          const state = game.playerState[x.id];
          return !game.tactics.lineup.includes(x.id) && !state?.injuredWeeks && !state?.suspendedWeeks;
        });
        game.tactics.lineup = replacement ? game.tactics.lineup.map((id) => id === p.id ? replacement.id : id) : null;
      }
      for (const key of ["captainId", "fkTakerId", "cornerTakerId", "penaltyTakerId"]) {
        if (game.tactics[key] === p.id) delete game.tactics[key];
      }
      delete game.training[p.id];
      delete game.coachAssignments?.[p.id];
      for (const table of [game.tactics.individualInstructions, game.tactics.marks]) {
        if (table) delete table[p.id];
      }
      game.finances.balance += fee;
      game.finances.transferBudget += fee;
      recordTransaction(game, "transferFees", fee);
      const message = (tribunal ? "Tribunal: " : "") + `${p.first} ${p.surname} sold to ${buyer.name} for ${formatMoney(fee)}`;
      dealNews(game, p, message, { fromId: game.teamId, toId: buyer.id, fee, tribunal, newId: moved.player.id });
      return { ok: true, message, player: moved.player, fee, tribunal };
    }
    function movePlayer(game, p, club) {
      const old = ensurePlayerState(game, p.id);
      let id = 8e5 + game.season * 1e3 + game.newPlayers.length + 1;
      while (game.playerState[id] || playerById(id, game)) id++;
      const player = { ...p, id, club, attrs: p.attrs.slice() };
      game.newPlayers.push(player);
      const state = game.playerState[id] = { ...old, attrBoosts: old.attrBoosts.slice() };
      old.leftClub = true;
      return { player, state };
    }
    function boardDeals(game) {
      return (game.sponsors || []).map((id) => DATA.adverts.find((a) => a.id === id)).filter(Boolean).map((a) => ({
        id: a.id,
        name: a.name,
        count: a.groupB[0],
        amount: a.values[0],
        weeks: game.boardWeeks?.[a.id] ?? a.groupA[0],
        weekly: a.groupB[0] * a.values[0]
      }));
    }
    function signBoards(game, id) {
      const a = DATA.adverts.find((a2) => a2.id === id);
      if (!a || game.sponsors.includes(id)) return false;
      const occupied = boardDeals(game).reduce((sum, d) => sum + d.count, 0);
      if (occupied + a.groupB[0] > 24) return false;
      game.sponsors.push(id);
      (game.boardWeeks || (game.boardWeeks = {}))[id] = a.groupA[0];
      return true;
    }
    const TICKET_DEFAULTS = {
      terraces: { League: 12, Cup: 16, Season: 180 },
      coveredTerraces: { League: 14, Cup: 18, Season: 210 },
      seating: { League: 16, Cup: 21, Season: 240 },
      coveredSeating: { League: 18, Cup: 24, Season: 270 },
      boxes: { League: 50, Cup: 66, Season: 750 },
      school: { League: 10 }
    };
    function ticketBook(game) {
      const book = game.ticketPrices || (game.ticketPrices = {});
      for (const [area, defaults] of Object.entries(TICKET_DEFAULTS)) {
        const row = book[area] || (book[area] = {});
        for (const [comp, base] of Object.entries(defaults)) {
          const price = Number(row[comp]);
          row[comp] = Number.isFinite(price) ? clamp(Math.round(price), 0, ticketLimit(area, comp)) : base;
        }
      }
      return book;
    }
    function dosTickets(buffer, source) {
      if (buffer.byteLength !== 1347636) throw new Error("Expected an English v1.07 .SVE file");
      const view = new DataView(buffer);
      const read = (pos) => view.getUint32(pos, true);
      if (read(1347632) !== 305419896 || view.getUint16(11, true) !== 28261 || view.getUint8(13) !== 0)
        throw new Error("Invalid English v1.07 save");
      if (read(648048) !== 1 || read(648052) !== 0)
        throw new Error("Choose a single-manager DOS career");
      const copy = source ? buffer.slice(0) : null;
      const target = copy && new DataView(copy);
      const result = {};
      const areas = ["terraces", "coveredTerraces", "seating", "coveredSeating", "boxes", "school"];
      areas.forEach((area, i) => {
        const row = result[area] = {};
        const columns = area === "school" ? ["League"] : ["League", "Cup", "Season"];
        columns.forEach((comp, j) => {
          const offset = 648056 + (i === 5 ? 2355 : 63 + 420 * i + 4 * j);
          const value = row[comp] = read(offset);
          const price = source ? source[area]?.[comp] : value;
          const max = ticketLimit(area, comp);
          if (value > max || !Number.isInteger(price) || price < 0 || price > max)
            throw new Error("Unsupported ticket value");
          if (target) target.setUint32(offset, price, true);
        });
      });
      return copy || result;
    }
    function ticketLimit(area, comp) {
      return area === "school" ? 99999 : comp === "Season" ? 9999 : 500;
    }
    function ticketCapacity(ground) {
      const capacity = { terraces: 0, coveredTerraces: 0, seating: 0, coveredSeating: 0, boxes: 0 };
      for (const stand of ground.stands) {
        if (!stand?.cap || stand.flags & STAND_FLAG.BUILDING) continue;
        const covered = stand.flags & STAND_FLAG.COVERED;
        const area = standMode(stand) === "terrace" ? covered ? "coveredTerraces" : "terraces" : covered ? "coveredSeating" : "seating";
        capacity[area] += stand.cap;
        capacity.boxes += boxCapacity(stand);
      }
      return capacity;
    }
    function adjustTickets(game, area, comp, dir) {
      const book = ticketBook(game), capacity = ticketCapacity(game.ground);
      if (!Object.hasOwn(TICKET_DEFAULTS, area) || !Object.hasOwn(TICKET_DEFAULTS[area], comp)) return;
      if (area !== "school" && !capacity[area]) return;
      const step = area === "school" ? 100 : (area === "boxes" ? 10 : 1) * (comp === "Season" ? 10 : 1);
      book[area][comp] = clamp(book[area][comp] + (dir < 0 ? -step : step), 0, ticketLimit(area, comp));
    }
    function homeGate(game, competition) {
      const f = game.finances, league = competition === "League";
      const prices = game.ticketPrices || {};
      const price = (area, comp) => clamp(Math.round(prices[area]?.[comp] ?? TICKET_DEFAULTS[area][comp]), 0, ticketLimit(area, comp));
      const capacity = ticketCapacity(game.ground);
      const first = league && !f.seasonTickets;
      if (first) f.seasonTickets = {};
      const morale = (game.confidence.fanMorale - 75) / 500;
      const demand = (league ? 0.65 + teamById(game.teamId).ratingA * 0.015 : 0.86) + morale;
      const areas = {};
      let attendance = 0, receipts = 0, passes = 0, free = price("school", "League");
      for (const [area, cap] of Object.entries(capacity)) {
        if (first) {
          const rate2 = price(area, "Season");
          const count = rate2 ? Math.floor(cap * clamp(0.15 + morale - (rate2 - TICKET_DEFAULTS[area].Season) * 2e-3, 0, 0.4)) : 0;
          f.seasonTickets[area] = count;
          passes += count * rate2;
        }
        const reserved = league ? Math.min(f.seasonTickets[area] || 0, cap) : 0;
        const tickets = area === "boxes" ? 0 : Math.min(free, cap - reserved);
        free -= tickets;
        const rate = price(area, competition);
        const fill = clamp(demand - (rate - TICKET_DEFAULTS[area][competition]) * 0.012, 0, 1);
        const paying = clamp(Math.round(cap * fill) - reserved - tickets, 0, cap - reserved - tickets);
        if (cap) areas[area] = { attendance: reserved + tickets + paying, receipts: paying * rate };
        attendance += reserved + tickets + paying;
        receipts += paying * rate;
      }
      f.lastAttendance = attendance;
      f.ticketIncome = receipts;
      f.lastTicketPrice = attendance ? Math.round(receipts / attendance) : 0;
      (f.gates || (f.gates = [])).push({ attendance, receipts, competition, areas });
      return { attendance, receipts, passes };
    }
    function staffPayroll(game, date) {
      let wages = 0;
      for (const id of Object.values(game.staff).flat()) {
        const terms = game.staffTerms?.[id];
        const member = staffById(id);
        if (!member) continue;
        if (terms?.expires && terms.expires <= date) {
          fireStaff(game, id);
          game.news.unshift({ date, headline: member.name + " leaves the club", body: "Staff contract expired." });
          continue;
        }
        wages += terms?.wage ?? staffWage(member);
      }
      return wages;
    }
    function sponsorComment(game) {
      if (game.shirtDeal || (game.unsponsoredRounds ?? game.currentRound) < 6) return null;
      const opinion = game.confidence?.chairmanOpinion ?? 75;
      return opinion < 45 ? "D72" : opinion < 65 ? "D71" : "D70";
    }
    function weeklySponsors(game, ledger) {
      game.unsponsoredRounds = game.shirtDeal ? 0 : (game.unsponsoredRounds ?? game.currentRound) + 1;
      if (game.advertAssistant) {
        const offers = DATA.adverts.slice().sort((a, b) => b.values[0] - a.values[0]);
        for (const a of offers) if (signBoards(game, a.id)) break;
      }
      for (const d of boardDeals(game)) {
        if (game.boardWeeks?.[d.id] == null) continue;
        ledger.advertising += d.weekly;
        if (--game.boardWeeks[d.id] === 0) {
          delete game.boardWeeks[d.id];
          game.sponsors = game.sponsors.filter((id) => id !== d.id);
        }
      }
      if (game.shirtDeal) {
        ledger.sponsorship += game.shirtDeal.weekly;
        if (--game.shirtDeal.weeks === 0) delete game.shirtDeal;
      }
      if (game.shirtOffer && --game.shirtOffer.valid === 0) delete game.shirtOffer;
      if (!game.shirtDeal && !game.shirtOffer && (game.currentRound + 1) % 6 === 0) {
        const a = DATA.adverts[(game.teamId + game.season + game.currentRound) % DATA.adverts.length];
        game.shirtOffer = { name: a.name, weekly: a.values[0] * 5, weeks: 26, valid: 3 };
        game.news.unshift({
          date: game.fixtures[game.currentRound].date,
          headline: "Shirt sponsorship offer",
          body: a.name + " has offered a shirt deal. Visit the chairman and select the shirt."
        });
      }
    }
    function weeklyPay(game, p) {
      const st = game.playerState[p.id];
      return st?.loan?.wage ?? st?.wage ?? evaluatePlayer(p, game)?.wageDemand ?? 0;
    }
    function wageBillFor(game) {
      return getSquad(game.teamId, 0, game).reduce((sum, p) => sum + weeklyPay(game, p), 0);
    }
    function bonusAmount(game, ids, percent) {
      if (![10, 30, 50].includes(percent)) return 0;
      const played = new Set(ids);
      return getSquad(game.teamId, 0, game).reduce((sum, p) => sum + (played.has(p.id) ? Math.round(weeklyPay(game, p) * percent / 100) : 0), 0);
    }
    function winPayment(game, match) {
      const rate = game.tactics.winBonus;
      if (!match || !rate) return 0;
      const result = outcomeFor(match, game.teamId);
      if (result.outcome !== "W" && !(result.outcome === "D" && match.pens && match.winner === game.teamId)) return 0;
      const side = match.homeId === game.teamId ? "home" : "away";
      const ids = (match.ratings?.[side] || []).map((row) => row.id);
      return bonusAmount(game, ids.concat(match.participants || []), rate);
    }
    function dealNews(game, p, text, terms = {}) {
      const date = game.fixtures[game.currentRound]?.date || game.lastMatch?.date || "";
      game.transferHistory.unshift({ date, season: game.season, round: game.currentRound, playerId: p.id, text, ...terms });
      game.news.unshift({ date, headline: p.surname + " \xB7 Contract news", body: text });
      game.finances.weeklyWages = wageBillFor(game);
    }
    function unavailable(game, p) {
      if (!p || managed(game, p.club) || game.playerState[p.id]?.leftClub || game.playerState[p.id]?.loan)
        return "Player unavailable";
      if (p.club >= 0 && p.club <= 113 && getSquad(p.club, 0, game).length <= 16) return "The club needs this player";
      if (getSquad(game.teamId, 0, game).length >= 30) return "Your squad is full";
    }
    function setContract(game, st, wage, years) {
      st.wage = wage;
      st.contractWeeks = years * 52;
      st.contractRounds = game.currentRound;
      st.contract = formatMoney(wage) + " per week \xB7 " + years + " yr";
      st.listed = false;
    }
    function renewContract(game, id, wage, years) {
      const p = playerById(id, game);
      if (!p || p.club !== game.teamId || game.playerState[id]?.loan || game.playerState[id]?.leftClub)
        return { ok: false, error: "Cannot renew this contract" };
      if (!Number.isSafeInteger(years) || years < 1 || years > 5 || !Number.isSafeInteger(wage))
        return { ok: false, error: "Invalid terms" };
      const demand = evaluatePlayer(p, game).wageDemand;
      if (wage < demand) return { ok: false, counter: demand, error: "Player wants " + formatMoney(demand) + " per week" };
      setTransferListed(game, id, false);
      setContract(game, ensurePlayerState(game, id), wage, years);
      dealNews(game, p, p.surname + " signs a new contract for " + years + " yr at " + formatMoney(wage) + "/wk");
      return { ok: true };
    }
    function borrowPlayer(game, id, rounds) {
      ensureGame(game);
      const p = playerById(id, game);
      const error = unavailable(game, p);
      if (error) return { ok: false, error };
      if (![4, 8, 12].includes(rounds) || game.currentRound >= game.fixtures.length)
        return { ok: false, error: "No loan available" };
      const remaining = Math.min(rounds, game.fixtures.length - game.currentRound);
      const wage = Math.ceil(evaluatePlayer(p, game).wageDemand / 2);
      const st = ensurePlayerState(game, p.id);
      st.loan = { remaining, wage, club: game.teamId };
      (game.loans || (game.loans = [])).push({ id: p.id });
      dealNews(game, p, p.surname + " joins on loan for " + remaining + " league rounds at " + formatMoney(wage) + "/wk");
      return { ok: true, remaining, wage };
    }
    function progressLoans(game) {
      for (const { id } of game.loans || []) {
        const st = game.playerState[id];
        if (--st.loan.remaining > 0) continue;
        delete st.loan;
        game.loans = game.loans.filter((l) => l.id !== id);
        if (game.tactics.lineup?.includes(id)) game.tactics.lineup = null;
        delete game.training[id];
        const p = playerById(id, game);
        dealNews(game, p, p.surname + " returns to " + teamById(p.club).name);
      }
    }
    function chargeTransfer(game, fee, bonus = 0) {
      game.finances.balance -= fee + bonus;
      game.finances.transferBudget -= fee + bonus;
      recordTransaction(game, "transferFees", -fee);
      recordTransaction(game, "playerBonusFines", bonus);
    }
    const PHONE_ODDS = [
      [4, 1, 3, 1, 1, 6],
      [7, 2, 5, 2, 1, 5],
      [3, 1, 2, 1, 1, 4],
      [5, 2, 1, 1, 1, 3],
      [2, 1, 1, 2, 1, 2],
      [11, 10, 1, 3, 10, 11],
      [1, 1, 1, 5, 1, 1],
      [10, 11, 1, 3, 11, 10],
      [1, 2, 1, 2, 2, 1],
      [1, 3, 1, 1, 5, 2],
      [1, 4, 2, 1, 3, 1],
      [1, 5, 5, 2, 7, 2],
      [1, 6, 3, 1, 4, 1]
    ];
    function bettingStrength(game, id) {
      const div = divisionOf(game, id), league = divisionSchedule(game, div);
      if (!league) return 4;
      const rank = tableRows(game, div).findIndex((r) => r.team.id === id) + 1;
      let form = 0, played = 0;
      for (let i = league.currentRound - 1; i >= 0 && played < 6; i--) {
        const match = league.fixtures[i].results?.find((m) => m.homeId === id || m.awayId === id);
        if (!match) continue;
        form += { W: 2, D: 1, L: 0 }[outcomeFor(match, id).outcome];
        played++;
      }
      return Math.trunc(((4 - div) * 9 + Math.trunc((30 - rank) / 4) + Math.trunc(form / 2)) / 10);
    }
    function sameGame(ticket, m, date) {
      return ticket?.date === date && ticket.homeId === m.homeId && ticket.awayId === m.awayId;
    }
    function phoneQuote(game, kind, club) {
      if (kind !== "bet" && !game.rigging) return { error: "Rigging is off" };
      let unit = 1e5;
      for (let i = 1; i < game.season; i++) unit = Math.floor(unit / 100) * 107;
      if (kind === "bung") {
        if (club === game.teamId) return { error: "You cannot 'bung' yourself" };
        if (!Number.isInteger(club) || !teamById(club)) return { error: "Select Club" };
        if (game.preference?.[club]) return { error: "You already have preferential treatment" };
        return { club, unit };
      }
      const day = nextMatchDay(game);
      if (day?.competition === "Friendly") return { error: kind === "rig" ? "You cannot rig friendlies" : "You cannot bet on friendlies" };
      const fx = getNextFixture(game, game.teamId);
      if (!fx || fx.date !== day?.date) return { error: "You have no game today" };
      const opponent = fx.isHome ? fx.awayId : fx.homeId;
      if (kind === "rig") return sameGame(game.rigged, fx, fx.date) ? { error: "This match is already rigged" } : { fx, unit, club: opponent };
      if (kind !== "bet") return { error: "Invalid offer" };
      if (game.bets?.some((b) => b.status === "pending" && sameGame(b, fx, fx.date)))
        return { error: "You already have a bet placed" };
      const row = PHONE_ODDS[clamp(6 + bettingStrength(game, game.teamId) - bettingStrength(game, opponent), 0, 12)];
      return { fx, max: 3 * unit, odds: [row.slice(0, 2), row.slice(2, 4), row.slice(4)] };
    }
    function phoneCash(game, amount) {
      const fin = normalizeFinance(game);
      fin.balance += amount;
      recordTransaction(game, amount > 0 ? "miscellaneousIncome" : "miscellaneousExpense", Math.abs(amount));
      fin.seasonProfit = ledgerTotals(fin.ledger.season).profitLoss;
    }
    function phoneOffer(game, kind, stake, index, club) {
      const q = phoneQuote(game, kind, club);
      if (q.error) return q;
      if (!Number.isSafeInteger(stake) || stake <= 0) return { error: "Enter an amount" };
      const { fx, unit } = q;
      if (kind === "bet") {
        if (![0, 1, 2].includes(index)) return { error: "Select an outcome" };
        if (stake > q.max) return { error: "Your bet is too large. The maximum bet is " + formatMoney(q.max) };
        if (stake > game.finances.balance) return { error: "You cannot afford this bet" };
        const type = [fx.isHome ? "home" : "away", "draw", fx.isHome ? "away" : "home"][index];
        (game.bets || (game.bets = [])).push({ ...fx, home: fx.homeName, away: fx.awayName, type, stake, odds: q.odds[index], status: "pending" });
      } else {
        if (stake > game.finances.balance) return { error: kind === "rig" ? "You cannot afford to pay this." : "You cannot afford to bung this much" };
        const factor = 1 + bettingStrength(game, q.club) + (hashSeed(q.club, game.seed ^ game.season) >>> 0) % 4;
        if (stake < unit * factor) return { error: kind === "rig" ? "They want more." : "They refuse to cooperate" };
        if (kind === "rig") game.rigged = { ...fx, club: q.club, stake };
        else (game.preference || (game.preference = {}))[q.club] = stake;
      }
      phoneCash(game, -stake);
      return { ok: true, message: kind === "rig" ? "OK. We'll lose the next game" : "Thanks, Nice dealing with you" };
    }
    function riggedSide(game, homeId, awayId) {
      if (!game?.rigged) return null;
      const day = nextMatchDay(game);
      return day && day.competition !== "Friendly" && sameGame(game.rigged, { homeId, awayId }, day.date) ? game.rigged.club : null;
    }
    function settlePhone(game, m, date, ledger) {
      if (!m) return;
      if (sameGame(game.rigged, m, date)) delete game.rigged;
      const bet = game.bets?.find((b) => b.status === "pending" && sameGame(b, m, date));
      if (!bet) return;
      const result = m.homeGoals === m.awayGoals ? "draw" : m.homeGoals > m.awayGoals ? "home" : "away";
      bet.status = result === bet.type ? "won" : "lost";
      bet.payout = result === bet.type ? bet.stake + Math.trunc(bet.stake * bet.odds[0] / bet.odds[1]) : 0;
      if (ledger) ledger.miscellaneousIncome += bet.payout;
      else if (bet.payout) phoneCash(game, bet.payout);
      game.news.unshift({
        date,
        headline: bet.payout ? "Bet won" : "Bet lost",
        body: bet.home + " v " + bet.away + ". Stake " + formatMoney(bet.stake) + ". Return " + formatMoney(bet.payout) + "."
      });
      return bet;
    }
    function askingFee(game, p, valuation) {
      return game.preference?.[p.club] ? Math.floor(valuation * 0.9) : valuation;
    }
    function signPlayer(game, playerId, offeredFee, terms = {}) {
      ensureGame(game);
      const p = playerById(playerId, game);
      const error = unavailable(game, p);
      if (error) return { ok: false, error };
      const ev = evaluatePlayer(p, game);
      const ask = { contract: 2, wages: ev.wageDemand, signingFee: ev.signingFee, clubFee: askingFee(game, p, ev.valuation) };
      const offer = { ...ask, ...terms, clubFee: offeredFee ?? ask.clubFee };
      const { contract, wages, signingFee, clubFee: fee, games = 0, extra = 0 } = offer;
      if (![contract, wages, signingFee, fee, games, extra].every((n) => Number.isSafeInteger(n) && n >= 0) || contract < 1 || contract > 5 || games > 38 || Boolean(games) !== Boolean(extra))
        return { ok: false, error: "Check terms. Set both games and extra fee, or neither." };
      const counter = {};
      for (const key of Object.keys(ask)) if (offer[key] < ask[key]) counter[key] = ask[key];
      if (Object.keys(counter).length) return { ok: false, counter, error: "Counteroffer received. Select Meet to match the terms." };
      const reserved = getSquad(game.teamId, 0, game).reduce((sum, x) => sum + (game.playerState[x.id]?.appearanceFee?.extra || 0), 0);
      const available = Math.max(0, Math.min(Number(game.finances.transferBudget) || 0, cashAvailable(game)) - reserved);
      if (fee + signingFee + extra > available)
        return { ok: false, error: "Available transfer funds " + formatMoney(available) };
      const { player: copy, state: st } = movePlayer(game, p, game.teamId);
      if (game.preference) delete game.preference[p.club];
      setContract(game, st, wages, contract);
      if (games) st.appearanceFee = { remaining: games, extra };
      chargeTransfer(game, fee, signingFee);
      cpuPayment(game, p.club, fee);
      dealNews(
        game,
        copy,
        p.surname + " signed from " + (teamById(p.club)?.name || "free agency") + " for " + formatMoney(fee) + " plus " + formatMoney(signingFee) + " signing fee",
        { contract, wages, signingFee, fee, games, extra, fromId: p.club, toId: game.teamId }
      );
      return { ok: true, fee, signingFee, player: copy };
    }
    function computeRound(game) {
      ensureGame(game);
      if (game.manager.status !== "active") throw new Error("Manager decision required");
      const friendly = game.friendlies.find((f) => !f.score);
      if (friendly) {
        const seed = hashSeed(friendly.round, game.seed) ^ 25278;
        const m = simulateMatch(friendly.homeId, friendly.awayId, createOriginalRng(seed), game);
        return { seasonOver: false, friendly: true, fixture: { ...friendly }, selectedMatch: m, results: [m] };
      }
      const cup = nextCup(game);
      if (cup) return cupMatchDay(game, cup);
      if (game.currentRound >= game.fixtures.length) {
        return { seasonOver: true };
      }
      const fixture = game.fixtures[game.currentRound];
      const rng = createOriginalRng((Math.imul(game.currentRound + 1, 7919) ^ hashSeed(game.teamId, game.seed)) >>> 0);
      const results = [];
      let selectedMatch = null;
      for (const pair of fixture.pairs) {
        const res = simulateMatch(pair.home, pair.away, rng, game);
        results.push(res);
        if (pair.home === game.teamId || pair.away === game.teamId) selectedMatch = res;
      }
      return {
        seasonOver: false,
        fixture,
        results,
        selectedMatch
      };
    }
    function applyRound(game, computed) {
      ensureGame(game);
      if (game.manager.status !== "active") throw new Error("Manager decision required");
      if (!computed || computed.seasonOver) {
        return { seasonOver: true };
      }
      if (computed.friendly) return applyFriendly(game, computed);
      if (nextMatchDay(game)?.competition === "Friendly") throw new Error("Play the friendly first");
      if (computed.cupKey) return applyCupMatch(game, computed);
      const fixture = computed.fixture;
      const pending = game.fixtures[game.currentRound];
      if (!pending || pending.date !== fixture.date || pending.round !== fixture.round || nextCup(game))
        throw new Error("League fixture is no longer pending");
      const results = computed.results;
      const selectedMatch = computed.selectedMatch;
      for (const res of results) {
        recordMatch(game, res);
        observePlayers(game, res, fixture);
        applyResult(game.table, res.homeId, res.awayId, res.homeGoals, res.awayGoals);
      }
      fixture.results = results.map((r) => ({
        homeId: r.homeId,
        awayId: r.awayId,
        homeGoals: r.homeGoals,
        awayGoals: r.awayGoals
      }));
      postClubWeek(game, fixture, results, selectedMatch, false);
      if (game.local) {
        peerLeague(game, fixture, results);
        game.local.ready = [];
        progressCups(game);
      }
      if (game.currentRound === game.fixtures.length) finishLeagues(game);
      return { seasonOver: false, round: fixture.round, date: fixture.date, results, selectedMatch: game.lastMatch };
    }
    function postClubWeek(game, fixture, results, selectedMatch, peer) {
      const selected = TEAM_BY_ID.get(game.teamId);
      const fin = game.finances;
      const isHome = !!(selectedMatch && selectedMatch.homeId === game.teamId);
      ensureGround(game);
      normalizeFinance(game);
      const rates = interestRates(game);
      let gateBase = 0, seasonSales = 0;
      let gate = 0;
      let attendance = 0;
      let facilityIncome = 0;
      const facilityLines = [];
      if (isHome) {
        const sales = homeGate(game, "League");
        attendance = sales.attendance;
        gateBase = sales.receipts;
        seasonSales = sales.passes;
        const fac = groundMatchdayIncome(game.ground, attendance, true);
        facilityIncome = fac.total;
        facilityLines.push(...fac.lines);
        gate = gateBase + facilityIncome;
      } else {
        gate = 35e3;
      }
      fin.lastGate = gate;
      if (isHome) fin.lastAttendance = attendance;
      fin.lastFacilityIncome = facilityIncome;
      fin.lastFacilityLines = facilityLines;
      const roundLedger = emptyLedger();
      const bet = settlePhone(game, selectedMatch, fixture.date, roundLedger);
      weeklySponsors(game, roundLedger);
      if (isHome) {
        roundLedger.gateReceipts = gateBase;
        roundLedger.seasonTicketSales = seasonSales;
        roundLedger.merchandiseCatering = facilityIncome;
      } else {
        roundLedger.tvAppearances = 35e3;
      }
      const wageBill = wageBillFor(game);
      fin.weeklyWages = Math.round(wageBill);
      roundLedger.playerWages = Math.round(wageBill);
      roundLedger.playerBonusFines = winPayment(game, selectedMatch);
      roundLedger.otherWages = staffPayroll(game, fixture.date);
      for (const p of getSquad(game.teamId, 0, game)) {
        const st = game.playerState[p.id];
        if (!st?.loan && (st?.contractWeeks === 0 || st?.youthIntake === game.season)) {
          const pay = weeklyPay(game, p);
          roundLedger.playerWages -= pay;
          roundLedger.otherWages += pay;
        }
      }
      roundLedger.depositInterest = Math.round(Math.max(0, fin.deposit) * rates.deposit / 5200);
      const month = fixture.date.slice(0, 7);
      if (fin.loan > 0 && fin.loanMonths > 0 && fin.lastLoanMonth !== month) {
        const instalment = Math.ceil(fin.loan / fin.loanMonths);
        fin.lastLoanMonth = month;
        fin.loan -= instalment;
        fin.loanMonths--;
        roundLedger.bankLoanRepaid = instalment;
      }
      roundLedger.loanInterest = (Number(fin.loan) > 0 ? Math.round(Number(fin.loan) * rates.loan / 100 / 52) : 0) + (Number(fin.balance) < 0 ? Math.round(-Number(fin.balance) * rates.overdraft / 100 / 52) : 0);
      const roundTotals = ledgerTotals(roundLedger);
      const weekNet = roundTotals.profitLoss;
      fin.balance = Math.round((Number(fin.balance) || 0) + weekNet);
      fin.ledger.week = mergeLedgers(fin.ledger.pending, roundLedger);
      fin.ledger.pending = emptyLedger();
      addLedgerInto(fin.ledger.season, roundLedger);
      if (fin.balance + fin.deposit < -1e5) {
        if (!(fin.bankWarnings % 4) || !fin.bankWarnings) game.news.unshift({
          date: fixture.date,
          headline: "Bank warning",
          body: "Current and deposit balances are more than \xA3100,000 in deficit. Visit the bank."
        });
        fin.bankWarnings = (fin.bankWarnings || 0) + 1;
      } else fin.bankWarnings = 0;
      fin.weekProfit = ledgerTotals(fin.ledger.week).profitLoss;
      fin.seasonProfit = ledgerTotals(fin.ledger.season).profitLoss;
      let selectedOutcome = null;
      if (selectedMatch) {
        selectedOutcome = outcomeFor(selectedMatch, game.teamId);
        const oppId = selectedMatch.homeId === game.teamId ? selectedMatch.awayId : selectedMatch.homeId;
        const opp = TEAM_BY_ID.get(oppId);
        const score = `${selectedMatch.homeGoals}-${selectedMatch.awayGoals}`;
        let headline;
        let body;
        if (selectedOutcome.outcome === "W") {
          headline = isHome ? `${selected.name} beat ${opp.name} ${score}` : `${selected.name} win at ${opp.name} ${score}`;
          body = `${game.managerName || selected.manager} was delighted with the performance at ${isHome ? selected.stadium : opp.stadium}. The result lifts the club up the table.`;
        } else if (selectedOutcome.outcome === "D") {
          headline = `${selected.name} share the spoils with ${opp.name}`;
          body = `It finished ${score} at ${isHome ? selected.stadium : opp.stadium}. There were chances at both ends but neither side could find a winner.`;
        } else {
          headline = isHome ? `${opp.name} take the points at ${selected.stadium}` : `${selected.name} go down ${score} at ${opp.name}`;
          body = `${game.managerName || selected.manager} admitted his side were second best. The squad must respond in the next fixture.`;
        }
        game.news.unshift({
          date: fixture.date,
          headline,
          body
        });
      }
      updateBoardConfidence(game, selectedOutcome, selectedMatch, isHome);
      if (selectedOutcome?.outcome === "L" && game.confidence.jobSecurity <= 20)
        game.manager.status = "dismissed";
      if (game.news.length > 12) game.news.length = 12;
      if (!peer) applyPlayerResults(game, results);
      game.lastRoundResults = results;
      game.lastMatch = selectedMatch ? {
        round: fixture.round,
        date: fixture.date,
        homeId: selectedMatch.homeId,
        awayId: selectedMatch.awayId,
        homeName: selectedMatch.homeName,
        awayName: selectedMatch.awayName,
        homeGoals: selectedMatch.homeGoals,
        awayGoals: selectedMatch.awayGoals,
        xgHome: selectedMatch.xgHome,
        xgAway: selectedMatch.xgAway,
        referee: selectedMatch.referee || null,
        events: selectedMatch.events,
        stats: selectedMatch.stats || null,
        ratings: selectedMatch.ratings || null,
        bet,
        winBonusPaid: roundLedger.playerBonusFines,
        livePlayed: !!selectedMatch.live,
        attendance: attendance || 0,
        gateReceipts: gateBase,
        facilityIncome,
        isHome,
        outcome: selectedOutcome ? selectedOutcome.outcome : null,
        scoreline: selectedOutcome ? selectedOutcome.scoreline : null
      } : null;
      game.history.push({
        round: fixture.round,
        date: fixture.date,
        results: results.map((r) => ({
          homeId: r.homeId,
          awayId: r.awayId,
          homeGoals: r.homeGoals,
          awayGoals: r.awayGoals
        }))
      });
      for (const p of getSquad(game.teamId, 0, game)) {
        const st = game.playerState[p.id];
        if (st && !st.loan && st.contractWeeks > 0) {
          st.contractRounds ?? (st.contractRounds = 0);
          st.contractWeeks--;
          st.contractRounds++;
          if (!st.contractWeeks) {
            setTransferListed(game, p.id, true);
            game.news.unshift({
              date: fixture.date,
              headline: p.surname + " is out of contract",
              body: "Renew before rejecting a transfer to avoid a tribunal."
            });
          }
        }
      }
      game.currentRound++;
      if (!peer) {
        syncDivisions(game);
        if (!game.local) progressCups(game);
      }
      const devRng = mulberry32((Math.imul(game.currentRound, 4099) ^ hashSeed(game.teamId, game.seed)) >>> 0);
      if (!peer) {
        const round = game.local ? Math.max(...game.local.order.map((id) => divisionSchedule(game, divisionOf(game, id)).currentRound)) : game.currentRound;
        if (!game.local || round > (game.local.developmentRound || 0)) {
          applyYouthDevelopment(game, mulberry32(hashSeed(307, game.seed ^ round)), round);
          if (game.local) game.local.developmentRound = round;
        }
      }
      const developed = applyTrainingDevelopment(game, mulberry32(hashSeed(game.teamId, game.seed ^ game.currentRound ^ 597)));
      processTransferMarket(game, devRng);
      if (!peer) processCpuTransfers(game);
      progressLoans(game);
      if (developed.length && game.lastTraining.camp) {
        game.news.unshift({
          date: fixture.date,
          headline: `${selected.name} training: players improve`,
          body: developed.map(({ id }) => playerById(id, game).surname).join(", ") + " improved at " + game.lastTraining.camp.venue + "."
        });
        if (game.news.length > 12) game.news.length = 12;
      }
      const completedWorks = progressGround(game);
      if (completedWorks.length) {
        game.news.unshift({
          date: fixture.date,
          headline: `${selected.name} ground improvement complete`,
          body: `Work completed on ${completedWorks.join(", ")}. Stadium capacity: ${groundCapacity(game.ground).toLocaleString("en-GB")}.`
        });
        if (game.news.length > 12) game.news.length = 12;
      }
    }
    function recordMatch(game, match) {
      recordRatings(match.ratings, (id) => ensurePlayerState(game, id));
    }
    function applyPlayerResults(game, results, cupMatch = false, division = divisionOf(game, game.teamId)) {
      const playedIds = /* @__PURE__ */ new Set();
      const newlyInjured = /* @__PURE__ */ new Set();
      const newlySuspended = /* @__PURE__ */ new Set();
      const injuryRng = mulberry32((Math.imul(game.currentRound + 1, 6271) ^ hashSeed(game.teamId, game.seed)) >>> 0);
      for (const res of results) {
        if (!res.ratings) continue;
        for (const side of ["home", "away"]) {
          for (const row of res.ratings[side] || []) {
            const st = ensurePlayerState(game, row.id);
            const priorApps = Number(st.apps) || 0;
            st.apps += 1;
            if (st.appearanceFee && !st.leftClub && --st.appearanceFee.remaining === 0) {
              const fee = st.appearanceFee.extra;
              delete st.appearanceFee;
              const player = playerById(row.id, game);
              const payer = game.local?.clubs[player.club] ? localView(game, player.club) : game;
              chargeTransfer(payer, fee);
              dealNews(payer, player, player.surname + " \xB7 Appearance fee paid " + formatMoney(fee));
            }
            if (row.goals) {
              const group = !cupMatch ? "league" : ["ec", "cw", "ue"].includes(cupMatch) ? "europe" : "cups";
              const totals = st.goalBreakdown || (st.goalBreakdown = { league: 0, cups: 0, europe: 0 });
              totals[group] += row.goals;
              st.goals += row.goals;
            }
            st.assists += row.assists || 0;
            st.yellow += row.yellow || 0;
            st.red += row.red || 0;
            st.injuries += row.injured || 0;
            st.lastRating = row.rating;
            if (row.red) {
              st.suspendedWeeks = Math.max(Number(st.suspendedWeeks) || 0, 3);
              newlySuspended.add(row.id);
            }
            if (row.yellow) {
              st.yellowSeason = (Number(st.yellowSeason) || 0) + row.yellow;
              if (st.yellowSeason >= 5) {
                st.yellowSeason -= 5;
                st.suspendedWeeks = Math.max(Number(st.suspendedWeeks) || 0, 1);
                newlySuspended.add(row.id);
              }
            }
            if (row.injured && !newlyInjured.has(row.id)) {
              newlyInjured.add(row.id);
              if (!(Number(st.injuredWeeks) > 0)) {
                st.injuredWeeks = 1 + Math.floor(injuryRng() * 5);
                st.injuryPhase = 1;
              }
            }
            st.form = clamp(Math.round((Number(st.form != null ? st.form : 50) * priorApps + row.rating) / (priorApps + 1) * 10) / 10, 0, 100);
            st.condition = clamp((row.condition != null ? row.condition : st.condition) + 5, 10, 100);
            playedIds.add(row.id);
          }
        }
      }
      if (cupMatch) return;
      for (const key of Object.keys(game.playerState)) {
        const st = game.playerState[key];
        if (game.local && divisionOf(game, playerById(key, game)?.club) !== division) continue;
        if (!playedIds.has(Number(key))) {
          st.condition = clamp((Number(st.condition) || 100) + 9, 10, 100);
        }
        if (!newlySuspended.has(Number(key)) && Number(st.suspendedWeeks) > 0) {
          st.suspendedWeeks = Math.max(0, Number(st.suspendedWeeks) - 1);
        }
        if (!newlyInjured.has(Number(key)) && Number(st.injuredWeeks) > 0) {
          st.injuredWeeks = Math.max(0, Number(st.injuredWeeks) - 1);
          if (st.injuredWeeks === 0) {
            const club = playerById(key, game)?.club;
            const own = managed(game, club);
            const staff = club === game.teamId ? game.staff : game.local?.clubs[club]?.staff;
            const physio = staff?.physios.length ? staffById(staff.physios[0]) : null;
            if (injuryRng() < (own ? 0.42 - (physio?.ability || 0) * 2e-3 : 1 / 3)) {
              st.injuredWeeks = 1 + Math.floor(injuryRng() * 3);
              st.injuryPhase = 4;
            } else {
              st.injuryPhase = 0;
              st.injuries = 0;
            }
          }
        }
      }
    }
    function advanceRound(game) {
      if (localTurn(game)) return { handoff: true };
      const computed = computeRound(game);
      if (computed.seasonOver) return { seasonOver: true };
      return applyRound(game, computed);
    }
    function serializeGame(game) {
      return JSON.stringify(game);
    }
    function deserializeGame(raw) {
      const game = typeof raw === "string" ? JSON.parse(raw) : raw;
      return ensureGame(game);
    }
    function teamById(id) {
      return TEAM_BY_ID.get(Number(id)) || null;
    }
    global.USM2Engine = {
      version: VERSION,
      createGame,
      localCareer,
      switchManager,
      localTurn,
      managerReview,
      resignManager,
      decideManager,
      advanceRound,
      computeRound,
      applyRound,
      createLiveMatch,
      simulateLiveMatch,
      tableRows,
      getSquad,
      getLineup,
      playerHistory,
      getStaff,
      staffById,
      staffWage,
      trainingCoach,
      drillRating,
      CAMP_VENUES,
      bookCamp,
      availableStaff,
      hireStaff,
      fireStaff,
      STAFF_LIMITS,
      GROUND_STANDS,
      GROUND_FACILITIES,
      GROUND_FACILITY_SHAPES,
      GROUND_MAP_COLS,
      GROUND_MAP_ROWS,
      GROUND_MAP_EMPTY,
      STAND_FLAG,
      roadAnchor,
      facilityShape,
      facilityWeeks,
      facilitySpaceFree,
      facilityFootprint,
      stadiumTemplateIndex,
      createGround,
      ensureGround,
      groundCapacity,
      TICKET_DEFAULTS,
      dosTickets,
      ticketBook,
      ticketCapacity,
      adjustTickets,
      standOptions,
      applyStandChange,
      applyFacilityBuild,
      buildingAtCell,
      demolishFacility,
      progressGround,
      PRODUCTS,
      OUTLETS,
      outletList,
      groundMatchdayIncome,
      LEDGER_ROWS,
      normalizeFinance,
      recordTransaction,
      getAccountsLedger,
      interestRates,
      cashAvailable,
      maxOverdraftLimit,
      borrowLoan,
      repayLoan,
      transferDeposit,
      setOverdraftLimit,
      setFormation,
      setMentality,
      autoLineup,
      suggestTeamChange,
      suggestFormation,
      setLineup,
      formationPositions,
      boardPlan,
      formationEffect,
      FORMATIONS,
      MENTALITIES,
      teamPower,
      teamById,
      evaluatePlayer,
      applyTeamTalk,
      bonusAmount,
      applyJournalistAnswer,
      createOriginalRng,
      playerAge,
      divisionOf,
      divisionSchedule,
      finishLeagues,
      nextCup,
      cupScore,
      cupRecord,
      rolloverSeason,
      boardConfidenceMetrics,
      getBoardConfidence,
      tribunalFee,
      fastSell,
      setTransferListed,
      replyToOffer,
      openingBid,
      revisedBid,
      pendingCupDates,
      sponsorComment,
      boardDeals,
      signBoards,
      signPlayer,
      borrowPlayer,
      renewContract,
      wageBillFor,
      roundSignificant,
      PLAYER_EVAL,
      phoneOffer,
      phoneQuote,
      askingFee,
      getNextFixture,
      nextMatchDay,
      friendlyDate,
      arrangeFriendly,
      getFixturesForTeam,
      outcomeFor,
      formatDate,
      formatMoney,
      serializeGame,
      deserializeGame,
      ensureGame
    };
  })(window);
})();
