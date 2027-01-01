import { DATA } from "../database";
import { clamp } from "../../core/math";
import { staffById } from "../club/staff";
import { cashAvailable, recordTransaction } from "../finance/accounts";
import { ledgerTotals } from "../finance/bank";
import { ensurePlayerState, getSquad } from "./registry";
import { playerAttr } from "../../models/player";

// Original FUN_000307a8: every 12 weeks (weeks 12, 24 and 36 of the
// season) players attached to English clubs are developed. A random one of
// the first five outfield attributes (0x7b..0x7f) is chosen; younger
// players (<=27) with an attribute <=50 gain 0..2, otherwise 0..1, capped
// at 99. The clone stores the increments as per-player state boosts so the
// change feeds straight back into roleRatingFor/teamPower.
// The DOS automatic development pass is for unmanaged English clubs.
function applyYouthDevelopment(game,rng,round=game.currentRound) {
  if (![12,24,36].includes(round)) return;
  const clubs=new Set(game.divisions.flat());
  for (const id of game.local?.order || [game.teamId]) clubs.delete(id);
  for (const p of DATA.players.concat(game.newPlayers || [])) {
    const st=game.playerState[p.id];
    if (!clubs.has(p.club) || st?.leftClub || st?.loan || playerAge(p,game)>=33) continue;
    const idx=Math.floor(rng()*5);
    const current=playerAttr(p,idx,0,st);
    const gain=Math.floor(rng()*((current>50 || playerAge(p,game)>27) ? 2 : 3));
    if (gain && current<99) {
      const boosts=ensurePlayerState(game,p.id).attrBoosts;
      boosts[idx]=(boosts[idx] || 0)+Math.min(99-current,gain);
    }
  }
}

function playerAge(player, game) {
  if (!player) return 0;
  const st = game && game.playerState ? game.playerState[player.id] : null;
  const delta = st && Number.isFinite(Number(st.ageDelta)) ? Number(st.ageDelta) : 0;
  return Math.max(0, Math.round((Number(player.age) || 0) + delta));
}

// Full-release season rollover ageing/development (FUN_00019b90, older
// FUN_00019700). Called for English-club players at the end of a season.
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
  // Reset season statistics for the new campaign (original clears the
  // four competition stat blocks and form/condition bytes).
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

const DRILLS = {
  Corners:[2,8], "Free Kicks":[2,3], "5-A-Side":[2,8,9], "Fitness/Physical":[4,6,9],
  Penalties:[3], "Ball Skills":[8], Offside:[1,7], "Solo Runs":[4,8], Passing:[2],
  "Long Ball":[2], Defending:[1,6], Attacking:[3,4], Moves:[2,7], "Set Pieces":[2,3]
};
const FOCUS = {General:[7], Fitness:[4,6], Tactics:[2,7], Attack:[3,2], Defence:[1,8]};
const CAMP_VENUES = [
  {name:"Largs",country:"Scotland",cost:25000,climate:"Cool"},
  {name:"St George's Park",country:"England",cost:30000,climate:"Mild"},
  {name:"La Manga",country:"Spain",cost:40000,climate:"Warm"},
  {name:"Toulon",country:"France",cost:35000,climate:"Sunny"},
  {name:"Davos",country:"Switzerland",cost:45000,climate:"Alpine"}
];

function bookCamp(game,index,intensity) {
  const venue=CAMP_VENUES[index], level=["Light","Medium","Intense"].indexOf(intensity);
  if (!venue || level<0) return {error:"Choose a training camp"};
  if (game.trainingCamp) return {error:"A camp is already booked for next week"};
  if (game.currentRound>=game.fixtures.length) return {error:"The season is over"};
  const cost=venue.cost*(1+level/2);
  if (cost>cashAvailable(game)) return {error:"Insufficient funds for this camp"};
  game.finances.balance-=cost;
  recordTransaction(game,"miscellaneousExpense",cost);
  game.finances.seasonProfit=ledgerTotals(game.finances.ledger.season).profitLoss;
  game.trainingCamp={venue:venue.name,intensity,cost};
  return game.trainingCamp;
}

function trainingCoach(game,p) {
  const ids=game.staff.coaches;
  if (!ids.length) return null;
  const id=game.coachAssignments?.[p.id];
  return staffById(ids.includes(id) ? id : ids[p.id%ids.length]);
}

function drillRating(game,name) {
  const skills=DRILLS[name];
  const squad=getSquad(game.teamId,0,game);
  if (!skills || !squad.length) return 0;
  let total=0;
  for (const p of squad) for (const i of skills)
    total+=playerAttr(p,i,0,game.playerState[p.id]);
  return Math.round(total/(skills.length*squad.length));
}

// Coaching, workload and recovery weights are estimates. One league
// round consumes one plan, regardless of extra cup games or friendlies.
function applyTrainingDevelopment(game,rng) {
  const sessions=Object.values(game.teamTrainingPlan || {}).filter(d=>DRILLS[d] || d==="Individual");
  const load=game.teamTrainingPlan ? sessions.length : 18;
  const camp=game.trainingCamp;
  const gains=[];
  for (const p of getSquad(game.teamId,0,game)) {
    const st=ensurePlayerState(game,p.id);
    if (st.injuredWeeks>0) continue;
    const coach=trainingCoach(game,p);
    const focus=game.training[p.id] || "General";
    const rest=load===0 ? 4 : -Math.max(0,Math.floor((load-18)/5));
    st.condition=clamp(st.condition+rest+({Light:6,Medium:0,Intense:-4}[camp?.intensity] || 0),10,100);
    if (playerAge(p,game)>32) continue;
    const chance=(0.03+(coach?.ability || 0)*0.00055)*Math.min(load/18,1.5)
      + ({Light:0.01,Medium:0.10,Intense:0.16}[camp?.intensity] || 0);
    if (rng()>=chance) continue;
    const drill=sessions[Math.floor(rng()*sessions.length)];
    const pool=camp ? FOCUS[{Light:"General",Medium:"Tactics",Intense:"Fitness"}[camp.intensity]] :
      focus==="General" && DRILLS[drill] ? DRILLS[drill] : FOCUS[focus] || FOCUS.General;
    const idx=pool[Math.floor(rng()*pool.length)];
    if (playerAttr(p,idx,0,st)>=99) continue;
    st.attrBoosts[idx]=(st.attrBoosts[idx] || 0)+1;
    gains.push({id:p.id,idx});
  }
  game.lastTraining={round:game.currentRound,gains,camp};
  delete game.trainingCamp;
  return gains;
}

export { applySeasonAging, applyYouthDevelopment, applyTrainingDevelopment, trainingCoach,
  drillRating, CAMP_VENUES, bookCamp, playerAge };
