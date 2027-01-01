// Ground Improvements data recovered from USM2E:
//  - 8 stand sections from the pointer table at 0xe02d0 (4 stands + 4 corners)
//  - upgrade cost table 0xf8918 (source 0xdba80): 250k/400k/600k/400k/600k/1M
//  - upgrade weeks table 0xe19fc: 10/15/20/12/18/25, corner 12 (type 6)
//  - cover cost 0xf8930 (800k; 200k for 2,000 stands, 400k for 4,000)
//  - facility counts at club+0xdc9..0xdd2, limits 8 (carparks 10)
//  - facility cost per occupied placement tile at 0x100740 (0xec68c):
//    [1000, 3000, 10000, 20000, 50000, 5000, 30000, 30000, 80000, road 250, 5000]
//  - building footprints from PTR_DAT_000ec528 (non-0xff placement cells)
export const STAND_FLAG = { TERRACE: 1, SEATED: 2, COVERED: 4, BUILDING: 8, BOXES: 16 };
export const STAND_UPGRADE_COSTS = [250000, 400000, 600000, 400000, 600000, 1000000, 500000];
export const STAND_UPGRADE_WEEKS = [10, 15, 20, 12, 18, 25, 12];
export const STAND_COVER_COST = 800000;
export const STAND_COVER_WEEKS = 5;
export const GROUND_STANDS = [
  { id: "north", name: "North Stand", corner: false },
  { id: "south", name: "South Stand", corner: false },
  { id: "west", name: "West Stand", corner: false },
  { id: "east", name: "East Stand", corner: false },
  { id: "ne", name: "N/E Corner", corner: true, requires: [0, 3] },
  { id: "se", name: "S/E Corner", corner: true, requires: [1, 3] },
  { id: "sw", name: "S/W Corner", corner: true, requires: [1, 2] },
  { id: "nw", name: "N/W Corner", corner: true, requires: [0, 2] }
];
export const GROUND_FACILITIES = [
  { id: "smallShops", name: "Small Shops", typeId: 2, limit: 8, cells: 4, perTile: 10000, cost: 40000 },
  { id: "largeShops", name: "Large Shops", typeId: 4, limit: 8, cells: 5, perTile: 50000, cost: 250000 },
  { id: "bars", name: "Bars", typeId: 7, limit: 8, cells: 4, perTile: 30000, cost: 120000 },
  { id: "restaurants", name: "Restaurants", typeId: 8, limit: 8, cells: 5, perTile: 80000, cost: 400000 },
  { id: "road", name: "Road", typeId: 9, limit: Infinity, cells: 4, perTile: 250, cost: 1000 },
  { id: "programmes", name: "Programmes", typeId: 0, limit: 8, cells: 1, perTile: 1000, cost: 1000 },
  { id: "stalls", name: "Stalls", typeId: 1, limit: 8, cells: 2, perTile: 3000, cost: 6000 },
  { id: "burgerBars", name: "Burger Bars", typeId: 5, limit: 8, cells: 2, perTile: 5000, cost: 10000 },
  { id: "cafes", name: "Cafes", typeId: 6, limit: 8, cells: 3, perTile: 30000, cost: 90000 },
  { id: "carParks", name: "Carpark", typeId: 10, limit: 10, cells: 3, perTile: 5000, cost: 15000 }
];
export const FACILITY_KEYS = ["programmes", "stalls", "smallShops", "largeShops", "burgerBars", "cafes", "bars", "restaurants", "carParks", "road"];
// Original first placement grids from PTR_DAT_000ec528 (width, height,
// tile codes row-major; 0xff = transparent/empty). These are the building
// tile codes written into the 42x111 ground map at +0xd48d (see
// FUN_00076640 / FUN_000775d0).
export const GROUND_FACILITY_SHAPES: Record<number, {w: number; h: number; grid: number[]}> = {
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
export const GROUND_MAP_COLS = 42;
export const GROUND_MAP_ROWS = 111;
export const GROUND_MAP_EMPTY = 0x7a;

interface Cell {row: number; col: number}
interface MapState {
  buildings: (Cell & {id: string; facilityId: string})[];
  map: ArrayLike<number>;
}
type Facility = Pick<typeof GROUND_FACILITIES[number], "id" | "cells">;

// Building codes represent vertical strips. Align their baselines
// with the rows of the original stadium maps regardless of file order.
// Project the pointer onto the two diagonal axes. The cursor tip sits
// below the centre of the road, as in the 640 x 480 placement screen.
export function roadAnchor(x: number, y: number) {
  const dy=2*(Math.floor(y)-46);
  const right=Math.floor((dy+Math.floor(x)+7)/16);
  const left=Math.floor((dy-Math.floor(x)+6)/16);
  return {row:left+right-1,col:Math.floor((right-left)/2)};
}

export function facilityShape(typeId: number, _rotation: number, row: number = 0) {
  // The logical 2 x 2 road occupies three staggered map rows.
  if (typeId===9) return {w:2,h:3,grid:row&1 ?
    [79,255,79,79,79,255] : [255,79,79,79,255,79]};
  const base=GROUND_FACILITY_SHAPES[typeId];
  if (!base) return null;
  const tiles=base.grid.filter(v=>v!==255).sort((a,b)=>a-b);
  const offsets=[[0],[0,1],[0,2,2,0],[0,1],[0,2,4,2,0],[0,1],[0,2,2],
    [0,2,4,2],[0,2,4,2,0],null,[0,2,0]][typeId];
  if (!offsets) return base;
  const w=tiles.length===2 ? 1+(row&1) : tiles.length;
  const grid=Array<number>(w*(1+Math.max(...offsets))).fill(255);
  tiles.forEach((v,i)=>{grid[offsets[i]*w+(tiles.length===2?i*(row&1):i)]=v;});
  return {w,h:grid.length/w,grid};
}
export function facilityType(facilityId: string) {
  return GROUND_FACILITIES.find((f) => f.id === facilityId) || null;
}

export function nextBuildingId(ground: MapState) {
  let max = 0;
  (ground.buildings || []).forEach((b) => {
    const m = /^b(\d+)$/.exec(String(b && b.id || ""));
    if (m) max = Math.max(max, Number(m[1]));
  });
  return `b${max + 1}`;
}

// Estimated construction time in league rounds. Roads open immediately.
export function facilityWeeks(def: Facility) {
  return def.id === "road" ? 0 : Math.max(1, def.cells - 1);
}

// Reserve the space between the building strips stored on the map.
export function facilityFootprint(def: Facility, row: number, col: number) {
  if (def.id==="road") return [];
  const result=[],last=def.cells-1;
  for (let depth=0;depth<=2*last;depth++) {
    for (let left=Math.max(0,depth-last);left<=Math.min(depth,last);left++) {
      const right=depth-left;
      result.push({row:row+depth-last,col:col+Math.floor(((row&1)+last+right-left)/2),left,right});
    }
  }
  return result;
}

export function facilitySpaceFree(ground: MapState, def: Facility, row: number, col: number, cells: Cell[]) {
  const occupied=new Set();
  for (const b of ground.buildings) {
    const type=facilityType(b.facilityId);
    if (!type) continue;
    for (const c of facilityFootprint(type,b.row,b.col)) occupied.add(c.row*GROUND_MAP_COLS+c.col);
  }
  if (def.id==="road" && !cells.some(c=>ground.map[c.row*GROUND_MAP_COLS+c.col]===GROUND_MAP_EMPTY)) return false;
  return [...cells,...facilityFootprint(def,row,col)].every(c=>{
    const i=c.row*GROUND_MAP_COLS+c.col;
    return c.row>=0 && c.row<GROUND_MAP_ROWS && c.col>=0 && c.col<GROUND_MAP_COLS
      && !occupied.has(i) && (ground.map[i]===GROUND_MAP_EMPTY || (def.id==="road" ? ground.map[i]===79 : ground.map[i]===255));
  });
}
