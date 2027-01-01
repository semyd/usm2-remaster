import { teamById } from "../database";
import { createGame, ensureGame } from "../career/save";
import { recordTransaction } from "../finance/accounts";
import { GROUND_MAP_COLS, GROUND_MAP_ROWS, GROUND_MAP_EMPTY, FACILITY_KEYS, GROUND_FACILITIES,
  facilityShape, GROUND_STANDS, STAND_FLAG, STAND_UPGRADE_COSTS, STAND_UPGRADE_WEEKS,
  STAND_COVER_COST, STAND_COVER_WEEKS, facilityType, facilitySpaceFree, nextBuildingId,
  facilityWeeks } from "./map";

function decodeBase64Bytes(text) {
  if (typeof atob === "function") {
    const bin = atob(text);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  if (window.Buffer && typeof window.Buffer.from === "function") {
    return Uint8Array.from(window.Buffer.from(text, "base64"));
  }
  return new Uint8Array(0);
}

function decodeTemplateMap(index) {
  const G = window.USM2_GROUND;
  const idx = Math.max(0, Math.min(20, Number(index) || 0));
  if (G && Array.isArray(G.templates) && G.templates[idx]) {
    try {
      const bytes = decodeBase64Bytes(G.templates[idx]);
      if (bytes.length === GROUND_MAP_COLS * GROUND_MAP_ROWS) return Array.from(bytes);
    } catch (_) { /* fall through to empty grass */ }
  }
  return new Array(GROUND_MAP_COLS * GROUND_MAP_ROWS).fill(GROUND_MAP_EMPTY);
}

function stadiumTemplateIndex(team) {
  const ratingA = Number(team && team.ratingA) || 10;
  // The original chooses one of the 21 STADIUMS.MAP layouts from a club
  // attribute; club rating is the closest 1..20 equivalent in our data.
  return Math.max(0, Math.min(20, Math.round(((ratingA - 1) / 19) * 20)));
}

function templateFacilityCounts(map) {
  const counts = {};
  FACILITY_KEYS.forEach((key) => { counts[key] = 0; });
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
  const stands = GROUND_STANDS.map(() => ({ cap: 0, flags: 0, weeks: 0 }));
  if (team.id===1) {
    // Highbury in the English v1.07 starting save.
    [10000,10000,10000,4000,0,0,3000,0].forEach((cap,i)=>{
      stands[i]={cap,flags:i<4 ? 22 : i===6 ? 6 : 0,weeks:0};
    });
  } else if (ratingA <= 4) {
    // Small ground: two terraces, 4,000 total capacity.
    stands[0] = { cap: 2000, flags: STAND_FLAG.TERRACE, weeks: 0 };
    stands[1] = { cap: 2000, flags: STAND_FLAG.TERRACE, weeks: 0 };
  } else if (ratingA <= 9) {
    for (let i = 0; i < 4; i++) stands[i] = { cap: 2000, flags: STAND_FLAG.TERRACE, weeks: 0 };
  } else if (ratingA <= 15) {
    // Two all-seater covered stands and two covered terraces (16,000).
    stands[0] = { cap: 4000, flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED, weeks: 0 };
    stands[1] = { cap: 4000, flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED, weeks: 0 };
    stands[2] = { cap: 4000, flags: STAND_FLAG.TERRACE | STAND_FLAG.COVERED, weeks: 0 };
    stands[3] = { cap: 4000, flags: STAND_FLAG.TERRACE | STAND_FLAG.COVERED, weeks: 0 };
  } else {
    // Top ground: four covered all-seater stands plus all four corners (52,000).
    for (let i = 0; i < 4; i++) stands[i] = { cap: 10000, flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED, weeks: 0 };
    for (let i = 4; i < 8; i++) stands[i] = { cap: 3000, flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED, weeks: 0 };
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
    // Older saves predate the STADIUMS.MAP-style template. If they have no
    // recorded facilities, seed the counts from the pre-built facilities
    // visible in the template map so the UI, map and income stay in sync.
    const hasCounts = FACILITY_KEYS.some((key) => (Number(game.ground.facilities[key]) || 0) > 0);
    if (!hasCounts) game.ground.facilities = templateFacilityCounts(game.ground.map);
  } else {
    game.ground.map = game.ground.map.map((v) => Number(v) & 0xff);
  }
  if (!Array.isArray(game.ground.buildings)) game.ground.buildings = [];
  if (!game.finances) game.finances = createGame(game.teamId, game.seed).finances;
  game.finances.stadiumCapacity = groundCapacity(game.ground);
  return game.ground;
}

// Estimate box places from the Highbury stand flags and 37,700 total.
function boxCapacity(stand) {
  return stand.flags & STAND_FLAG.BOXES ? Math.ceil(stand.cap/5000)*100 : 0;
}

function groundCapacity(ground) {
  if (!ground || !Array.isArray(ground.stands)) return 0;
  return ground.stands.reduce((sum, st) => {
    if (!st || (st.flags & STAND_FLAG.BUILDING)) return sum;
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
    return st && (st.flags & STAND_FLAG.SEATED) && (st.flags & STAND_FLAG.COVERED) &&
      st.cap === 10000 && !(st.flags & STAND_FLAG.BUILDING);
  });
}

function standUpgradeOption(game, index) {
  const def = GROUND_STANDS[index];
  const st = game.ground.stands[index];
  if (!def || !st || (st.flags & STAND_FLAG.BUILDING)) return null;
  if (st.weeks > 0) return null;
  const flags = st.flags;
  if (def.corner) {
    if (!cornerUnlocked(game, index)) return null;
    if (st.cap === 0) {
      return {
        kind: "upgrade",
        label: "Build corner seating (3,000)",
        short: "+3,000 seats",
        cap: 3000,
        flags: STAND_FLAG.SEATED | STAND_FLAG.COVERED,
        cost: STAND_UPGRADE_COSTS[6],
        weeks: STAND_UPGRADE_WEEKS[6]
      };
    }
    return null;
  }
  if (st.cap === 0) {
    return {
      kind: "upgrade", label: "Build terraces · 2,000", short: "Terraces 2,000",
      cap: 2000, flags: (flags & ~(STAND_FLAG.SEATED | STAND_FLAG.TERRACE)) | STAND_FLAG.TERRACE,
      cost: STAND_UPGRADE_COSTS[0], weeks: STAND_UPGRADE_WEEKS[0]
    };
  }
  if (st.cap === 2000 && !(flags & STAND_FLAG.SEATED)) {
    return {
      kind: "upgrade", label: "Expand terraces · 4,000", short: "Terraces 4,000",
      cap: 4000, flags, cost: STAND_UPGRADE_COSTS[1], weeks: STAND_UPGRADE_WEEKS[1]
    };
  }
  if (st.cap === 4000 && !(flags & STAND_FLAG.SEATED)) {
    return {
      kind: "upgrade", label: "Expand terraces · 10,000", short: "Terraces 10,000",
      cap: 10000, flags, cost: STAND_UPGRADE_COSTS[2], weeks: STAND_UPGRADE_WEEKS[2]
    };
  }
  if (st.cap === 10000 && !(flags & STAND_FLAG.SEATED) && (flags & STAND_FLAG.TERRACE)) {
    return {
      kind: "upgrade", label: "Convert to all-seater · 2,000", short: "Seating 2,000",
      cap: 2000, flags: (flags & ~STAND_FLAG.TERRACE) | STAND_FLAG.SEATED,
      cost: STAND_UPGRADE_COSTS[3], weeks: STAND_UPGRADE_WEEKS[3]
    };
  }
  if (st.cap === 2000 && (flags & STAND_FLAG.SEATED)) {
    return {
      kind: "upgrade", label: "Extend all-seater · 4,000", short: "Seating 4,000",
      cap: 4000, flags, cost: STAND_UPGRADE_COSTS[4], weeks: STAND_UPGRADE_WEEKS[4]
    };
  }
  if (st.cap === 4000 && (flags & STAND_FLAG.SEATED)) {
    return {
      kind: "upgrade", label: "Extend all-seater · 10,000", short: "Seating 10,000",
      cap: 10000, flags, cost: STAND_UPGRADE_COSTS[5], weeks: STAND_UPGRADE_WEEKS[5]
    };
  }
  return null;
}

function standCoverOption(game, index) {
  const def = GROUND_STANDS[index];
  const st = game.ground.stands[index];
  if (!def || !st || !st.cap || (st.flags & STAND_FLAG.BUILDING) || st.weeks > 0) return null;
  if (st.flags & STAND_FLAG.COVERED) {
    return {
      kind: "cover", label: "Remove cover", short: "No cover",
      flags: st.flags & ~STAND_FLAG.COVERED, cost: 0, weeks: 0, removesCover: true
    };
  }
  let cost;
  if (def.corner) cost = Math.round(STAND_COVER_COST / 2);
  else if (st.cap === 2000) cost = Math.round(STAND_COVER_COST / 4);
  else if (st.cap === 4000) cost = Math.round(STAND_COVER_COST / 2);
  else cost = STAND_COVER_COST;
  const weeks = def.corner ? Math.floor(STAND_COVER_WEEKS / 2) : STAND_COVER_WEEKS;
  return {
    kind: "cover", label: "Add cover", short: "Covered",
    flags: st.flags | STAND_FLAG.COVERED, cost, weeks
  };
}

function standDemolishOption(game, index) {
  const def = GROUND_STANDS[index];
  const st = game.ground.stands[index];
  if (!def || !st || !st.cap || (st.flags & STAND_FLAG.BUILDING) || st.weeks > 0) return null;
  const flags = st.flags;
  if (def.corner) {
    return { kind: "demolish", label: "Demolish corner", short: "No stand", cap: 0, flags: flags & ~3, cost: 0, weeks: 0 };
  }
  if (st.cap === 10000) {
    return { kind: "demolish", label: "Reduce to 4,000 terraces", short: "4,000", cap: 4000, flags, cost: 0, weeks: 0 };
  }
  if (st.cap === 4000) {
    return { kind: "demolish", label: "Reduce to 2,000 terraces", short: "2,000", cap: 2000, flags, cost: 0, weeks: 0 };
  }
  if (st.cap === 2000) {
    if (flags & STAND_FLAG.SEATED) {
      return {
        kind: "demolish", label: "Remove seats (back to 10,000 terraces)", short: "10,000 terraces",
        cap: 10000, flags: (flags & ~STAND_FLAG.SEATED) | STAND_FLAG.TERRACE, cost: 0, weeks: 0
      };
    }
    return {
      kind: "demolish", label: "Demolish stand", short: "No stand",
      cap: 0, flags: flags & ~(STAND_FLAG.TERRACE | STAND_FLAG.SEATED | STAND_FLAG.COVERED), cost: 0, weeks: 0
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
    st.flags = (opt.flags | STAND_FLAG.BUILDING);
    st.weeks = opt.weeks;
  }
  fin.stadiumCapacity = groundCapacity(game.ground);
  return { ok: true, option: opt };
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
  let cost=def.cost;
  if ((!placement || def.id!=="road") && (fin.balance || 0) < def.cost) {
    return { ok: false, error: def.id === "road" ? "You cannot afford to lay a road" : "You cannot afford this building" };
  }
  let placed = null;
  if (placement) {
    const row = Math.floor(Number(placement.row));
    const col = Math.floor(Number(placement.col));
    const rotation = (((Number(placement.rotation) || 0) % 4) + 4) % 4;
    const shape = facilityShape(def.typeId, rotation,row);
    if (!shape) return { ok: false, error: "This facility cannot be placed" };
    if (!Number.isFinite(row) || !Number.isFinite(col) ||
        row < 0 || col < 0 || row + shape.h > GROUND_MAP_ROWS || col + shape.w > GROUND_MAP_COLS) {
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
    if (!facilitySpaceFree(ground,def,row,col,cells)) return {ok:false,error:"That space is already occupied"};
    if (def.id==="road") {
      // An extension owns only its new tiles, including after a save and reload.
      cells=cells.filter(c=>ground.map[c.row*GROUND_MAP_COLS+c.col]===GROUND_MAP_EMPTY);
      cost=cells.length*def.perTile;
      if ((fin.balance||0)<cost) return {ok:false,error:"You cannot afford to lay a road"};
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
  const idx = (ground.buildings || []).findIndex((b) => b && b.id === buildingId);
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

export { groundCapacity, createGround, ensureGround, progressGround, standMode, boxCapacity,
  stadiumTemplateIndex, standOptions, applyStandChange, applyFacilityBuild,
  buildingAtCell, demolishFacility };
