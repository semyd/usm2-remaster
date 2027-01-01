import { postClubWeek } from "./round";
import { createGame, ensureGame } from "./save";
import { separateStaff } from "../club/staff";
import { progressCups, nextCup, observePlayers, postCup } from "../competitions/cups";
import { divisionOf, divisionSchedule } from "../competitions/leagues";

// A local career stores the competition and player registry once. Only
// the active club occupies the usual top-level UI fields.
const WORLD = new Set(["version","seed","season","table","divisions","otherLeagues","fixtures",
  "currentRound","leagueIds","archive","seasonSummary","cups","playerState","newPlayers","teamState",
  "marketHistory","marketBalances","clubRecords","local","saveName","customData"]);

function clubFields(game) {
  return Object.fromEntries(Object.entries(game).filter(([key])=>!WORLD.has(key)));
}

function localCareer(entries,seed) {
  if (!Array.isArray(entries) || entries.length<2 || entries.length>8 ||
      entries.some(e=>!Number.isInteger(e.teamId) || e.teamId<0 || e.teamId>113) ||
      new Set(entries.map(e=>e.teamId)).size!==entries.length) throw new Error("Choose different English clubs");
  const games=entries.map(e=>{
    const g=createGame(e.teamId,seed);
    g.managerName=e.name;
    if (Number.isFinite(e.cash)) g.finances.balance=e.cash;
    g.rigging=!!e.rigging;
    return g;
  });
  const main=games[0];
  main.local={order:entries.map(e=>e.teamId),clubs:{},ready:[],decisions:{}};
  for (const other of games.slice(1)) main.local.clubs[other.teamId]=clubFields(other);
  for (const id of main.local.order) separateStaff(switchManager(main,id));
  switchManager(main,entries[0].teamId);
  return main;
}

function managed(game,id) {
  return id===game.teamId || !!game.local?.order.includes(id);
}

function localView(game,id) {
  if (game.teamId===id) return game;
  const profile=game.local.clubs[id];
  if (!profile) throw new Error("Unknown manager");
  const div=divisionOf(game,id),schedule=divisionSchedule(game,div);
  const view={...profile};
  for (const key of WORLD) if (key in game) view[key]=game[key];
  view.fixtures=schedule.fixtures;
  view.currentRound=schedule.currentRound;
  view.leagueIds=game.divisions[div].slice();
  return view;
}

function switchManager(game,id) {
  if (id===game.teamId) return game;
  const view=localView(game,id);
  const from=divisionOf(game,game.teamId),to=divisionOf(game,id);
  const clubs=game.local.clubs;
  clubs[game.teamId]=clubFields(game);
  delete clubs[id];
  if (from!==to) {
    game.otherLeagues[from]={fixtures:game.fixtures,currentRound:game.currentRound};
    game.otherLeagues[to]=null;
  }
  for (const key of Object.keys(game)) if (!WORLD.has(key)) delete game[key];
  Object.assign(game,view);
  return ensureGame(game);
}

function earliestLeague(game) {
  if (!game.local) return game.fixtures[game.currentRound]?.date;
  return game.local.order.map(id=>{
    const l=divisionSchedule(game,divisionOf(game,id));
    return l.fixtures[l.currentRound]?.date;
  }).filter(Boolean).sort()[0];
}

function localTurn(game) {
  const local=game.local;
  if (!local) return false;
  const active=game.teamId;
  const pending=local.order.find(id=>localView(game,id).manager.status!=="active");
  if (pending!=null && !game.local.decisions[pending]) {
    switchManager(game,pending);
    return true;
  }
  const friendly=local.order.find(id=>localView(game,id).friendlies.some(f=>!f.score));
  if (friendly!=null) {
    switchManager(game,friendly);
    return active!==friendly;
  }
  progressCups(game);
  const cup=nextCup(game);
  const date=earliestLeague(game);
  if (!cup && !date) return false;
  const due=local.order.filter(id=>{
    if (cup) return cup.next.pairs.some(p=>p.home===id || p.away===id);
    const l=divisionSchedule(game,divisionOf(game,id));
    return l.fixtures[l.currentRound]?.date===date;
  });
  if (due.includes(active) && !local.ready.includes(active)) local.ready.push(active);
  // Continue clockwise from the previous manager, including after reload.
  const start=local.order.indexOf(active)+1;
  const rotation=local.order.slice(start).concat(local.order.slice(0,start));
  const next=rotation.find(id=>due.includes(id) && !local.ready.includes(id))
    ?? (due.includes(active) ? active : due.at(-1));
  if (next===active) return false;
  switchManager(game,next);
  return true;
}

function peerLeague(game,fixture,results) {
  if (!game.local) return;
  for (const id of game.local.order) {
    if (id===game.teamId) continue;
    const match=results.find(m=>m.homeId===id || m.awayId===id);
    if (!match) continue;
    const peer=localView(game,id);
    peer.currentRound=fixture.round-1;
    for (const m of results) observePlayers(peer,m,fixture);
    postClubWeek(peer,fixture,results,match,true);
    game.local.clubs[id]=clubFields(peer);
  }
}

function peerCup(game,m,cup,fixture,own) {
  if (!game.local) return;
  let counted=own;
  for (const id of [m.homeId,m.awayId]) {
    if (!game.local.clubs[id]) continue;
    const peer=localView(game,id);
    postCup(peer,m,cup,fixture,counted);
    counted=true;
    game.local.clubs[id]=clubFields(peer);
  }
}

export { localView, managed, peerLeague, peerCup, earliestLeague, switchManager, clubFields,
  localTurn, localCareer };
