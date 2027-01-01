import { TEAM_BY_ID } from "../database";
import { hashSeed, createOriginalRng, mulberry32 } from "../../core/random";
import { peerLeague, localTurn } from "./local";
import { ensureGame } from "./save";
import { updateBoardConfidence } from "../club/board";
import { settlePhone } from "../club/phone";
import { staffPayroll } from "../club/staff";
import { nextCup, cupMatchDay, applyCupMatch, observePlayers, progressCups } from "../competitions/cups";
import { applyFriendly, nextMatchDay, outcomeFor } from "../competitions/fixtures";
import { finishLeagues, syncDivisions, divisionSchedule, divisionOf } from "../competitions/leagues";
import { applyResult } from "../competitions/standings";
import { normalizeFinance, interestRates } from "../finance/accounts";
import { emptyLedger, ledgerTotals, mergeLedgers, addLedgerInto } from "../finance/bank";
import { groundMatchdayIncome } from "../finance/retail";
import { weeklySponsors } from "../finance/sponsors";
import { homeGate } from "../finance/tickets";
import { ensureGround, progressGround, groundCapacity } from "../ground/construction";
import { simulateMatch } from "../match/simulators";
import { applyYouthDevelopment, applyTrainingDevelopment } from "../players/development";
import { getSquad, playerById } from "../players/registry";
import { recordMatch, applyPlayerResults } from "../players/results";
import { wageBillFor, winPayment, weeklyPay, setTransferListed, processTransferMarket,
  processCpuTransfers, progressLoans } from "../transfers/index";

function computeRound(game) {
  ensureGame(game);
  if (game.manager.status !== "active") throw new Error("Manager decision required");
  const friendly=game.friendlies.find(f=>!f.score);
  if (friendly) {
    const seed=hashSeed(friendly.round,game.seed)^0x62be;
    const m=simulateMatch(friendly.homeId,friendly.awayId,createOriginalRng(seed),game);
    return {seasonOver:false,friendly:true,fixture:{...friendly},selectedMatch:m,results:[m]};
  }
  const cup=nextCup(game);
  if(cup) return cupMatchDay(game,cup);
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
  if(computed.friendly) return applyFriendly(game,computed);
  if(nextMatchDay(game)?.competition==="Friendly") throw new Error("Play the friendly first");
  if(computed.cupKey) return applyCupMatch(game,computed);
  const fixture = computed.fixture;
  const pending=game.fixtures[game.currentRound];
  if (!pending || pending.date!==fixture.date || pending.round!==fixture.round || nextCup(game))
    throw new Error("League fixture is no longer pending");
  const results = computed.results;
  const selectedMatch = computed.selectedMatch;
  for (const res of results) {
    recordMatch(game,res);
    observePlayers(game,res,fixture);
    applyResult(game.table, res.homeId, res.awayId, res.homeGoals, res.awayGoals);
  }
  fixture.results = results.map((r) => ({
    homeId: r.homeId, awayId: r.awayId,
    homeGoals: r.homeGoals, awayGoals: r.awayGoals
  }));

  postClubWeek(game,fixture,results,selectedMatch,false);
  if (game.local) {
    peerLeague(game,fixture,results);
    game.local.ready=[];
    progressCups(game);
  }
  if (game.currentRound===game.fixtures.length) finishLeagues(game);
  return {seasonOver:false,round:fixture.round,date:fixture.date,results,selectedMatch:game.lastMatch};
}

function postClubWeek(game,fixture,results,selectedMatch,peer) {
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
    const sales=homeGate(game,"League");
    attendance=sales.attendance;
    gateBase=sales.receipts;
    seasonSales=sales.passes;
    const fac = groundMatchdayIncome(game.ground, attendance,true);
    facilityIncome = fac.total;
    facilityLines.push(...fac.lines);
    gate = gateBase + facilityIncome;
  } else {
    gate = 35000;
  }
  fin.lastGate = gate;
  if (isHome) fin.lastAttendance = attendance;
  fin.lastFacilityIncome = facilityIncome;
  fin.lastFacilityLines = facilityLines;
  const roundLedger = emptyLedger();
  const bet=settlePhone(game,selectedMatch,fixture.date,roundLedger);
  weeklySponsors(game,roundLedger);
  if (isHome) {
    roundLedger.gateReceipts = gateBase;
    roundLedger.seasonTicketSales = seasonSales;
    roundLedger.merchandiseCatering = facilityIncome;
  } else {
    roundLedger.tvAppearances = 35000;
  }
  // Original weekly wage rule: squad wages are paid every week. The clone
  // derives the wage bill from the original FUN_0002d400 demand values.
  const wageBill = wageBillFor(game);
  fin.weeklyWages = Math.round(wageBill);
  roundLedger.playerWages = Math.round(wageBill);
  roundLedger.playerBonusFines = winPayment(game,selectedMatch);
  roundLedger.otherWages = staffPayroll(game,fixture.date);
  for (const p of getSquad(game.teamId,0,game)) {
    const st=game.playerState[p.id];
    if (!st?.loan && (st?.contractWeeks===0 || st?.youthIntake===game.season)) {
      const pay=weeklyPay(game,p);
      roundLedger.playerWages-=pay;
      roundLedger.otherWages+=pay;
    }
  }
  roundLedger.depositInterest=Math.round(Math.max(0,fin.deposit)*rates.deposit/5200);
  const month=fixture.date.slice(0,7);
  if (fin.loan>0 && fin.loanMonths>0 && fin.lastLoanMonth!==month) {
    const instalment=Math.ceil(fin.loan/fin.loanMonths);
    fin.lastLoanMonth=month;
    fin.loan-=instalment;
    fin.loanMonths--;
    roundLedger.bankLoanRepaid=instalment;
  }
  roundLedger.loanInterest = (Number(fin.loan) > 0 ? Math.round(Number(fin.loan) * rates.loan / 100 / 52) : 0) +
    (Number(fin.balance) < 0 ? Math.round(-Number(fin.balance) * rates.overdraft / 100 / 52) : 0);
  const roundTotals = ledgerTotals(roundLedger);
  const weekNet = roundTotals.profitLoss;
  fin.balance = Math.round((Number(fin.balance) || 0) + weekNet);
  fin.ledger.week = mergeLedgers(fin.ledger.pending, roundLedger);
  fin.ledger.pending = emptyLedger();
  addLedgerInto(fin.ledger.season, roundLedger);
  if (fin.balance+fin.deposit < -100000) {
    if (!(fin.bankWarnings%4) || !fin.bankWarnings) game.news.unshift({date:fixture.date,
      headline:"Bank warning",body:"Current and deposit balances are more than £100,000 in deficit. Visit the bank."});
    fin.bankWarnings=(fin.bankWarnings||0)+1;
  } else fin.bankWarnings=0;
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
      headline = isHome
        ? `${selected.name} beat ${opp.name} ${score}`
        : `${selected.name} win at ${opp.name} ${score}`;
      body = `${game.managerName || selected.manager} was delighted with the performance at ${isHome ? selected.stadium : opp.stadium}. The result lifts the club up the table.`;
    } else if (selectedOutcome.outcome === "D") {
      headline = `${selected.name} share the spoils with ${opp.name}`;
      body = `It finished ${score} at ${isHome ? selected.stadium : opp.stadium}. There were chances at both ends but neither side could find a winner.`;
    } else {
      headline = isHome
        ? `${opp.name} take the points at ${selected.stadium}`
        : `${selected.name} go down ${score} at ${opp.name}`;
      body = `${game.managerName || selected.manager} admitted his side were second best. The squad must respond in the next fixture.`;
    }
    game.news.unshift({
      date: fixture.date,
      headline,
      body
    });
  }
  updateBoardConfidence(game, selectedOutcome);
  // Browser estimate. Only a competitive league loss can trigger dismissal.
  if (selectedOutcome?.outcome === "L" && game.confidence.jobSecurity <= 20)
    game.manager.status = "dismissed";
  if (game.news.length > 12) game.news.length = 12;

  if (!peer) applyPlayerResults(game,results);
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
    bet,winBonusPaid:roundLedger.playerBonusFines,
    livePlayed: !!selectedMatch.live,
    attendance: attendance || 0,
    gateReceipts: gateBase, facilityIncome,
    isHome,
    outcome: selectedOutcome ? selectedOutcome.outcome : null,
    scoreline: selectedOutcome ? selectedOutcome.scoreline : null
  } : null;
  game.history.push({
    round: fixture.round,
    date: fixture.date,
    results: results.map((r) => ({
      homeId: r.homeId, awayId: r.awayId,
      homeGoals: r.homeGoals, awayGoals: r.awayGoals
    }))
  });
  for (const p of getSquad(game.teamId,0,game)) {
    const st = game.playerState[p.id];
    if (st && !st.loan && st.contractWeeks>0) {
      st.contractRounds ??= 0;
      st.contractWeeks--;
      st.contractRounds++;
      if (!st.contractWeeks) {
        setTransferListed(game,p.id,true);
        game.news.unshift({date:fixture.date,headline:p.surname+" is out of contract",
          body:"Renew before rejecting a transfer to avoid a tribunal."});
      }
    }
  }
  game.currentRound++;
  if (!peer) {syncDivisions(game);if (!game.local) progressCups(game);}
  const devRng = mulberry32((Math.imul(game.currentRound, 4099) ^ hashSeed(game.teamId, game.seed)) >>> 0);
  if (!peer) {
    // Different divisions have different numbers of midweek rounds.
    const round=game.local ? Math.max(...game.local.order.map(id=>
      divisionSchedule(game,divisionOf(game,id)).currentRound)) : game.currentRound;
    if (!game.local || round>(game.local.developmentRound || 0)) {
      applyYouthDevelopment(game,mulberry32(hashSeed(307,game.seed ^ round)),round);
      if (game.local) game.local.developmentRound=round;
    }
  }
  const developed=applyTrainingDevelopment(game,mulberry32(hashSeed(game.teamId,game.seed ^ game.currentRound ^ 0x255)));
  processTransferMarket(game, devRng);
  if (!peer) processCpuTransfers(game);
  progressLoans(game);
  if (developed.length && game.lastTraining.camp) {
    game.news.unshift({
      date: fixture.date,
      headline: `${selected.name} training: players improve`,
      body: developed.map(({id})=>playerById(id,game).surname).join(", ")+" improved at "+game.lastTraining.camp.venue+"."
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

function advanceRound(game) {
  if (localTurn(game)) return {handoff:true};
  const computed = computeRound(game);
  if (computed.seasonOver) return { seasonOver: true };
  return applyRound(game, computed);
}

export { postClubWeek, advanceRound, computeRound, applyRound };
