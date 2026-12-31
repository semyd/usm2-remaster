import { clamp } from "../../core/math";
import { formationPositions } from "./formations";

import type { MatchRow } from "./types";

interface BoardPoint { x: number; y: number; move?: string }
export interface Tactics {
  formation: string;
  boards?: Record<string, BoardPoint[]>;
  individualInstructions?: Record<number, string>;
}
type TeamPlan = { teamId: number; tactics: Tactics } | null;

// Board coordinates start at the team's own goal. Generate one sequence
// per situation independently of frame rate and saved boards.
export function boardPlan(tactics: Tactics, zone: number, away=false, restart=true) {
  if (!tactics?.boards) return null;
  const prefix=tactics.formation+"/";
  const boards=tactics.boards;
  const read=(mode: string,step: number)=>boards[prefix+mode+"/"+zone+"/"+step];
  const valid=(rows: BoardPoint[])=>Array.isArray(rows) && rows.length===11 &&
    rows.every(p=>Number.isFinite(p?.x) && Number.isFinite(p.y));
  const point=(p: BoardPoint)=>({
    u:clamp(away?100-p.x:p.x,2,98)/100,
    v:clamp(away?100-p.y:p.y,4,96)/100,
    move:p.move
  });
  const base=read(zone<5?"Attack Posn":"Defend Posn",0);
  const shape=valid(base)?base.map(point):null;
  const frames=[];
  for(const mode of restart?["Set Piece","Move"]:["Move"]) {
    for(let step=0;step<=10;step++) {
      const rows=read(mode,step);
      if (valid(rows)) frames.push({mode,step,players:rows.map(point)});
    }
  }
  return shape || frames.length ? {shape,frames} : null;
}

// Forward runs create more shots but leave space behind.
// Pass instructions influence the choice of assist provider.
function boardInfluence(game: TeamPlan, homeId: number, awayId: number, homeRows: MatchRow[], awayRows: MatchRow[]) {
  const normal={attack:0,defense:0,weights:null};
  if (!game?.tactics || (game.teamId!==homeId && game.teamId!==awayId)) return normal;
  const orders=game.tactics.individualInstructions;
  if (!orders && !game.tactics.boards) return normal;
  const attack=boardPlan(game.tactics,3,false,false);
  const defense=boardPlan(game.tactics,8,false,false);
  if (!attack && !defense && !orders) return normal;
  const defaults=formationPositions(game.tactics.formation);
  const own=game.teamId===homeId?homeRows:awayRows;
  const weights=new Map<MatchRow, {shot: number; pass: number}>();
  let depth=0, cover=0;
  for(let i=1;i<own.length;i++) {
    const initial=defaults[i].x/100;
    const runs=attack?.frames.map(f=>f.players[i])||[];
    const position=attack?.shape?.[i];
    const advance=(runs.at(-1)?.u ?? position?.u ?? initial)-initial;
    const retreat=initial-(defense?.frames.at(-1)?.players[i].u ?? defense?.shape?.[i].u ?? initial);
    const order=orders?.[own[i].id];
    const push=order==="Up"?1:order==="Back"?-1:0;
    const wide=order==="Left" || order==="Right";
    depth+=advance+push*0.12;
    cover+=retreat-push*0.12;
    const shot=runs.some(p=>p.move==="Shoot");
    const pass=runs.some(p=>p.move==="Pass");
    weights.set(own[i],{
      shot:clamp(1+advance*1.6+push*0.3-(wide?0.12:0)+(shot?0.65:0)-(pass?0.25:0),0.25,2.4),
      pass:(pass?1.8:shot?0.8:1)*(wide?1.35:1)
    });
  }
  return {attack:clamp(depth*0.06-cover*0.025,-0.1,0.1),
    defense:clamp(cover*0.06-depth*0.025,-0.1,0.1),weights};
}

export function matchWeights(game: TeamPlan, homeId: number, awayId: number, homeRows: MatchRow[], awayRows: MatchRow[]) {
  const influence=boardInfluence(game,homeId,awayId,homeRows,awayRows);
  const scorerWeight=(r: MatchRow)=>(r.role==="FWD"?4:r.role==="MID"?2:r.role==="DEF"?1:0.05)*(influence.weights?.get(r)?.shot??1);
  const assistWeight=(r: MatchRow)=>(r.role==="MID"?4:r.role==="FWD"?3:r.role==="DEF"?1.5:0.1)*(influence.weights?.get(r)?.pass??1);
  return {scorerWeight,assistWeight,influence};
}
