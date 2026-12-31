import { clamp } from "../../core/math";
import { playerAttr, type Player, type PlayerState } from "../../models/player";
import { formationPositions } from "./formations";
import type { MatchRow } from "./types";

interface Position { u: number; v: number }
interface OnPitch extends Position {
  row: MatchRow;
  passing: number;
  throwing: number;
  control: number;
  tackle: number;
  keeping: number;
}
interface Selection { player: Player; state: PlayerState | null }
type Direction = 1 | -1;

// Derive pitch positions from the formation. Fixed simulation steps
// keep movement independent of frame rate and clock speed.
export function passingShape(
  roles: Selection[], rows: MatchRow[], formation: string,
  orders: Record<number, string> | null, home: boolean
): OnPitch[] {
  const slots=formationPositions(formation);
  return roles.map(({player,state},i)=>{
    const order=orders?.[player.id];
    const slot=slots[i];
    const x=slot.x/100+(order==="Up"?0.09:order==="Back"?-0.09:0);
    const y=slot.y/100+(order==="Left"?-0.12:order==="Right"?0.12:0);
    const skill=(index: number)=>clamp(playerAttr(player,index,40,state),0,100);
    return {row:rows[i],u:home?x:1-x,v:home?y:1-y,
      passing:skill(2),throwing:skill(5),control:skill(8),tackle:skill(1),keeping:skill(0)};
  });
}

export function playPass(
  side: OnPitch[], opposition: OnPitch[], carrier: number | null, direct: boolean,
  pressure: number, random: () => number, dir: Direction
) {
  const from=side.find(p=>p.row.id===carrier) || side.find(p=>p.row.role==="MID") || side[0];
  if (!from || !opposition.length || side.length<2) return null;
  // Prefer an open receiver. Long passes give extra weight to territory gained.
  let receiver,blocker,best=-1,challenge=0;
  for (const to of side) {
    if (to===from || to.row.role==="GK") continue;
    const dx=to.u-from.u,dy=(to.v-from.v)*0.66;
    const length2=Math.max(0.001,dx*dx+dy*dy);
    const distance=Math.sqrt(length2);
    let nearest=null,danger=0;
    for (const rival of opposition) {
      const rx=rival.u-from.u,ry=(rival.v-from.v)*0.66;
      const t=clamp((rx*dx+ry*dy)/length2,0.12,1);
      const gap=(rx-t*dx)**2+(ry-t*dy)**2;
      const threat=(0.5+rival.tackle/100)/(1+gap*180);
      if (threat>danger) { danger=threat; nearest=rival; }
    }
    const weight=(direct?0.35+distance*2:1/(0.35+distance*2))*
      (1+clamp(dir*dx*1.6,-0.65,0.9))*(0.6+to.control/100)/(1+danger*2);
    const score=Math.pow(random(),1/weight);
    if (score>best) {
      best=score;receiver=to;blocker=nearest;
      challenge=0.14+distance*0.20+danger*0.15+pressure-(from.passing+to.control)*0.0007;
    }
  }
  if (!receiver) return null;
  const roll=random();
  const cut=blocker && roll<clamp(challenge,0.12,0.50);
  // Some misplaced passes cross the touchline, especially during wide play.
  const width=Math.abs(receiver.v-0.5)*2;
  const outRisk=0.012+width*0.055+Math.abs(from.v-receiver.v)*0.024+(direct?0.008:0);
  if (cut && roll<outRisk) {
    const v=receiver.v<0.5?0:1;
    const u=clamp(receiver.u+(receiver.u-from.u)*0.25,0.04,0.96);
    return {from:from.row.id,to:receiver.row.id,interceptor:null,out:{u,v}};
  }
  return {from:from.row.id,to:receiver.row.id,interceptor:cut && blocker?blocker.row.id:null};
}

export function throwInPlan(players: OnPitch[], spot: Position, long: boolean, dir: Direction) {
  const field=players.filter(p=>p.row.role!=="GK");
  const distance=(p: OnPitch)=>Math.hypot(p.u-spot.u,(p.v-spot.v)*0.66);
  const taker=field.reduce<OnPitch | null>((best,p)=>!best || distance(p)<distance(best)?p:best,null);
  if (!taker) return null;
  const range=long?0.19+taker.throwing*0.002:0.105;
  let receiver=null,best=Infinity;
  for (const p of players) {
    if (p===taker) continue;
    const cost=Math.abs(distance(p)-range)-(p.u-spot.u)*dir*(long?0.6:0.1)
      +(p.row.role==="GK"?1:0)-p.control*0.0004;
    if (cost<best) {receiver=p;best=cost;}
  }
  if (!receiver) return null;
  const depth=clamp((receiver.u-spot.u)*dir,-range*0.65,range*0.8);
  const targetU=clamp(spot.u+dir*depth,0.03,0.97);
  const inset=Math.sqrt(range*range-depth*depth)/0.66;
  return {playerId:taker.row.id,receiverId:receiver.row.id,long,
    u:spot.u,v:spot.v,targetU,targetV:spot.v===0?inset:1-inset};
}
