import { teamById, DATA, TEAM_BY_ID } from "../database";
import { formatMoney } from "../../core/format";
import { clamp } from "../../core/math";
import { mulberry32, hashSeed } from "../../core/random";
import { archivePlayer } from "./history";
import { managed, switchManager, localView, clubFields } from "./local";
import { createManagerReviews } from "./manager";
import { createGame, ensureGame } from "./save";
import { separateStaff } from "../club/staff";
import { progressCups, initCups } from "../competitions/cups";
import { divisionOf, finishLeagues } from "../competitions/leagues";
import { applySeasonAging } from "../players/development";
import { getSquad, ensurePlayerState } from "../players/registry";
import { wageBillFor } from "../transfers/index";

// Only Arsenal's opening terms are confirmed. Scale other terms by club rating.
const { ensureManager, managerReview } = createManagerReviews({teamById, managed, getSquad});

function resignManager(game) {
  const manager = ensureManager(game);
  if (manager.status !== "active") throw new Error("No active contract");
  manager.status = "resigned";
  return managerReview(game);
}

function moveManager(game, teamId) {
  const old = game.teamId;
  const defaults = createGame(teamId, game.seed, game.season, game.divisions);
  const clubs = game.clubRecords ||= {};
  const target = clubs[teamId] || defaults;
  const former = clubs[old] = {};
  // The global player registry, league tables, fixtures and cups stay in place.
  for (const key of ["finances","ground","staff","staffTerms","training","coachAssignments","trainingCamp","lastTraining","tactics","ticketPrices",
    "scouting","sponsors","boardWeeks","advertAssistant","shirtDeal","shirtOffer","unsponsoredRounds","teamTrainingPlan","transferHistory","trophies"]) {
    if (game[key] != null) former[key] = game[key];
    if (target[key] != null) game[key] = target[key];
    else delete game[key];
  }
  delete clubs[teamId];
  for (const {id} of game.loans || []) delete game.playerState[id].loan;
  for (const key of ["loans","bets","rigging","transferOffers","friendlies","news","lastMatch","confidence"]) {
    if (defaults[key] !== undefined) game[key] = defaults[key];
    else delete game[key];
  }
  const from = divisionOf(game,old), to = divisionOf(game,teamId);
  if (from !== to) {
    game.otherLeagues[from] = {fixtures:game.fixtures,currentRound:game.currentRound};
    const schedule = game.otherLeagues[to];
    game.fixtures = schedule.fixtures;
    game.currentRound = schedule.currentRound;
    game.otherLeagues[to] = null;
    game.leagueIds = game.divisions[to].slice();
  }
  if (game.local) {
    separateStaff(game);
    game.local.order[game.local.order.indexOf(old)]=teamId;
    game.local.ready=game.local.ready.filter(id=>id!==old);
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
  const {reason, offers} = managerReview(game);
  if (reason === "active" || reason === "retired") throw new Error("No manager decision due");
  if (choice === "retire") {
    if (reason === "approach") throw new Error("Active contract");
    if (game.local) {
      const {local,teamId}=game;
      for (const {id} of game.loans || []) delete game.playerState[id].loan;
      local.order=local.order.filter(id=>id!==teamId);
      local.ready=local.ready.filter(id=>id!==teamId);
      const pending=local.order.find(id=>!local.decisions[id]);
      switchManager(game,pending ?? local.order[0]);
      (game.clubRecords ||= {})[teamId]=local.clubs[teamId];
      delete local.clubs[teamId];
      if (pending==null) return startLocalSeason(game);
      if (local.order.length===1) delete game.local;
      return game;
    }
    game.manager.status = "retired";
    game.manager.years = 0;
    return game;
  }
  const stay = reason === "approach" && choice === "stay";
  const offer = offers.find(o=>o.teamId === choice);
  if (!stay && !offer) throw new Error("Invalid job offer");
  const end = game.currentRound === game.fixtures.length;
  if (end && game.local) {
    const {order,decisions}=game.local;
    decisions[game.teamId]={teamId:offer?.teamId ?? game.teamId,offer,reason};
    const pending=order.find(id=>!decisions[id]);
    return pending==null ? startLocalSeason(game) : switchManager(game,pending);
  }
  return acceptPosition(end ? startNextSeason(game) : game,offer,reason,game.season);
}

function startLocalSeason(previous) {
  const {order,decisions}=previous.local;
  const game=startNextSeason(previous);
  game.local={order:order.slice(),clubs:{},ready:[],decisions:{}};
  for (const id of order) {
    if (id===game.teamId) continue;
    const club=createGame(id,game.seed,game.season,game.divisions);
    carryClub(club,localView(previous,id));
    club.finances.weeklyWages=Math.round(wageBillFor({...club,playerState:game.playerState,newPlayers:game.newPlayers}));
    game.local.clubs[id]=clubFields(club);
  }
  for (const id of order) {
    switchManager(game,id);
    const {offer,reason}=decisions[id];
    acceptPosition(game,offer,reason,previous.season);
  }
  if (order.length===1) delete game.local;
  return game;
}

function acceptPosition(next,offer,reason,season) {
  const manager = next.manager;
  if (!offer) {
    manager.years--;
    return next;
  }
  const old = next.teamId;
  manager.history.push({teamId:old, season, reason, next:offer.teamId});
  if (offer.teamId !== old) {
    moveManager(next,offer.teamId);
    manager.joined = next.season;
    manager.joinedDate = next.fixtures[next.currentRound-1]?.date || next.fixtures[0].date;
  }
  manager.status = "active";
  manager.years = offer.years;
  manager.salary = next.managerSalary = offer.salary;
  next.news.unshift({date:next.fixtures[next.currentRound].date,
    headline:teamById(next.teamId).name + (offer.renewal ? " renew manager contract" : " appoint new manager"),
    body:offer.years+" years at "+formatMoney(offer.salary)+" per year."});
  return next;
}

// Headless season simulations stay at the club if it offers a renewal.
function rolloverSeason(game) {
  if (game.currentRound !== game.fixtures.length) throw new Error("The season is still in progress");
  const {reason} = managerReview(game);
  return decideManager(game,reason === "approach" ? "stay" : game.teamId);
}

function carryClub(game,oldGame) {
  const copy = value=>JSON.parse(JSON.stringify(value));
  game.manager = copy(oldGame.manager);
  game.trophies=copy(oldGame.trophies||[]);
  for (const key of ["coachAssignments","shirtOffer","rigging","managerName","customData","ticketPrices","scouting","sponsors","boardWeeks","advertAssistant","shirtDeal","unsponsoredRounds","teamTrainingPlan","managerSalary"]) {
    if (oldGame[key]!=null) game[key]=copy(oldGame[key]);
  }
  if (oldGame.ground) game.ground = JSON.parse(JSON.stringify(oldGame.ground));
  if (oldGame.staff) game.staff = JSON.parse(JSON.stringify(oldGame.staff));
  if (oldGame.staffTerms) game.staffTerms=copy(oldGame.staffTerms);
  if (oldGame.training) game.training = JSON.parse(JSON.stringify(oldGame.training));
  if (oldGame.transferHistory) game.transferHistory = JSON.parse(JSON.stringify(oldGame.transferHistory));
  if (oldGame.confidence) game.confidence = JSON.parse(JSON.stringify(oldGame.confidence));
  if (oldGame.tactics) {
    game.tactics.boards=copy(oldGame.tactics.boards||{});
    game.tactics.saved=copy(oldGame.tactics.saved||{});
    for (const key of ["winBonus","individualInstructions","offsideTrap","passing"]) {
      if (oldGame.tactics[key]!=null) game.tactics[key]=copy(oldGame.tactics[key]);
    }
    game.tactics.formation = oldGame.tactics.formation || game.tactics.formation;
    game.tactics.mentality = oldGame.tactics.mentality || game.tactics.mentality;
  }
  if (oldGame.finances) {
    const f = oldGame.finances;
    for (const key of ["balance","transferBudget","loan","deposit","overdraftLimit","baseInterestRate",
      "loanMonths","ticketPrice","ticketIncome","maintenance","stadiumCapacity"]) {
      if (Number.isFinite(f[key])) game.finances[key] = f[key];
    }
    game.finances.ledger.pending = copy(f.ledger.pending);
  }
}

// Start a new season while keeping the career's original player state,
// finances and ground. Builds fresh fixtures/table and applies the
// full-release end-of-season ageing/development rules.
function startNextSeason(oldGame) {
  ensureGame(oldGame);
  const nextSeed = ((Number(oldGame.seed) || 19960817) + 1) >>> 0;
  const summary = finishLeagues(oldGame);
  const copy = value=>JSON.parse(JSON.stringify(value));
  const game = createGame(oldGame.teamId,nextSeed,oldGame.season+1,copy(summary.next));
  carryClub(game,oldGame);
  if (oldGame.saveName) game.saveName=oldGame.saveName;
  game.marketBalances = copy(oldGame.marketBalances || {});
  if (oldGame.clubRecords) game.clubRecords = copy(oldGame.clubRecords);
  game.archive = copy([...oldGame.archive,summary]);
  initCups(game,summary);
  const carriedState = {};
  for (const [id, st] of Object.entries(oldGame.playerState || {})) {
    carriedState[id] = JSON.parse(JSON.stringify(st));
    archivePlayer(carriedState[id],oldGame.season);
  }
  game.playerState = carriedState;
  if (oldGame.teamState) game.teamState = JSON.parse(JSON.stringify(oldGame.teamState));
  const rng = mulberry32((Math.imul(nextSeed, 2654435761) ^ hashSeed(oldGame.teamId, nextSeed)) >>> 0);
  const leagueTeams = new Set([...game.divisions.flat(),...game.leagueIds]);
  const priorYouth = Array.isArray(oldGame.newPlayers) ? JSON.parse(JSON.stringify(oldGame.newPlayers)) : [];
  game.newPlayers = [];
  const activeCount = new Map();
  for (const p of DATA.players.concat(priorYouth)) {
    if (!p || p.club < 0 || (!leagueTeams.has(p.club) && p.club !== game.teamId)) continue;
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
        // Keep a minimum squad: renew instead of releasing.
        st.contractWeeks = 104 + 52 * Math.floor(rng() * 3);
      } else {
        st.leftClub = true;
        activeCount.set(p.club, count - 1);
        left++;
      }
    }
    if (Number(p.id) >= 800000 && !st.leftClub) game.newPlayers.push(p);
    aged++;
  }
  // Original youth intake: one new youth player for each club whose
  // available squad is below 20 (17+ requires RNG(3)==1). Name and
  // attribute generation follows the full-release pattern; exact talent
  // distribution helper is approximated from a random existing player.
  let nextYouthId = 900000 + game.season * 1000;
  let youthCount = 0;
  for (const teamId of leagueTeams) {
    const squad = getSquad(teamId, 0, game);
    if (!squad.length || squad.length >= 20) continue;
    if (squad.length >= 17 && Math.floor(rng() * 3) !== 1) continue;
    const donor = squad[Math.floor(rng() * squad.length)];
    const id = nextYouthId++;
    const attrs = donor.attrs.map((v, i) => i === 5 ? 100 : clamp(Math.round(v * (0.55 + rng() * 0.30) + rng() * 8), 10, 99));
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

export { ensureManager, managerReview, resignManager, decideManager, rolloverSeason };
