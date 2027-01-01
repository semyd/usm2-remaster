import { teamById } from "../database";
import { formatMoney } from "../../core/format";
import { clamp } from "../../core/math";
import { hashSeed } from "../../core/random";
import { outcomeFor, nextMatchDay, getNextFixture } from "../competitions/fixtures";
import { divisionOf, divisionSchedule, tableRows } from "../competitions/leagues";
import { normalizeFinance, recordTransaction } from "../finance/accounts";
import { ledgerTotals } from "../finance/bank";

// DOS 0xf1d8c stores numerator and denominator pairs for win, draw and loss.
const PHONE_ODDS = [
  [4,1,3,1,1,6],[7,2,5,2,1,5],[3,1,2,1,1,4],[5,2,1,1,1,3],
  [2,1,1,2,1,2],[11,10,1,3,10,11],[1,1,1,5,1,1],[10,11,1,3,11,10],
  [1,2,1,2,2,1],[1,3,1,1,5,2],[1,4,2,1,3,1],[1,5,5,2,7,2],[1,6,3,1,4,1]
];

function bettingStrength(game,id) {
  const div=divisionOf(game,id), league=divisionSchedule(game,div);
  if (!league) return 4;
  const rank=tableRows(game,div).findIndex(r=>r.team.id===id)+1;
  let form=0, played=0;
  for (let i=league.currentRound-1;i>=0 && played<6;i--) {
    const match=league.fixtures[i].results?.find(m=>m.homeId===id || m.awayId===id);
    if (!match) continue;
    form+=({W:2,D:1,L:0})[outcomeFor(match,id).outcome];
    played++;
  }
  return Math.trunc(((4-div)*9+Math.trunc((30-rank)/4)+Math.trunc(form/2))/10);
}

function sameGame(ticket,m,date) {
  return ticket?.date===date && ticket.homeId===m.homeId && ticket.awayId===m.awayId;
}

function phoneQuote(game,kind,club) {
  if (kind!=="bet" && !game.rigging) return {error:"Rigging is off"};
  let unit=100000;
  for (let i=1;i<game.season;i++) unit=Math.floor(unit/100)*107;
  if (kind==="bung") {
    if (club===game.teamId) return {error:"You cannot 'bung' yourself"};
    if (!Number.isInteger(club) || !teamById(club)) return {error:"Select Club"};
    if (game.preference?.[club]) return {error:"You already have preferential treatment"};
    return {club,unit};
  }
  const day=nextMatchDay(game);
  if (day?.competition==="Friendly") return {error:kind==="rig"?"You cannot rig friendlies":"You cannot bet on friendlies"};
  const fx=getNextFixture(game,game.teamId);
  if (!fx || fx.date!==day?.date) return {error:"You have no game today"};
  const opponent=fx.isHome?fx.awayId:fx.homeId;
  if (kind==="rig") return sameGame(game.rigged,fx,fx.date)
    ? {error:"This match is already rigged"} : {fx,unit,club:opponent};
  if (kind!=="bet") return {error:"Invalid offer"};
  if (game.bets?.some(b=>b.status==="pending" && sameGame(b,fx,fx.date)))
    return {error:"You already have a bet placed"};
  const row=PHONE_ODDS[clamp(6+bettingStrength(game,game.teamId)-bettingStrength(game,opponent),0,12)];
  return {fx,max:3*unit,odds:[row.slice(0,2),row.slice(2,4),row.slice(4)]};
}

function phoneCash(game,amount) {
  const fin=normalizeFinance(game);
  fin.balance+=amount;
  recordTransaction(game,amount>0?"miscellaneousIncome":"miscellaneousExpense",Math.abs(amount));
  fin.seasonProfit=ledgerTotals(fin.ledger.season).profitLoss;
}

function phoneOffer(game,kind,stake,index,club) {
  const q=phoneQuote(game,kind,club);
  if (q.error) return q;
  if (!Number.isSafeInteger(stake) || stake<=0) return {error:"Enter an amount"};
  const {fx,unit}=q;
  if (kind==="bet") {
    if (![0,1,2].includes(index)) return {error:"Select an outcome"};
    if (stake>q.max) return {error:"Your bet is too large. The maximum bet is "+formatMoney(q.max)};
    if (stake>game.finances.balance) return {error:"You cannot afford this bet"};
    const type=[fx.isHome?"home":"away","draw",fx.isHome?"away":"home"][index];
    (game.bets ||= []).push({...fx,home:fx.homeName,away:fx.awayName,type,stake,odds:q.odds[index],status:"pending"});
  } else {
    if (stake>game.finances.balance) return {error:kind==="rig"?"You cannot afford to pay this.":"You cannot afford to bung this much"};
    // Estimated acceptance threshold, stable across reloads.
    const factor=1+bettingStrength(game,q.club)+(hashSeed(q.club,game.seed ^ game.season)>>>0)%4;
    if (stake<unit*factor) return {error:kind==="rig"?"They want more.":"They refuse to cooperate"};
    if (kind==="rig") game.rigged={...fx,club:q.club,stake};
    else (game.preference ||= {})[q.club]=stake;
  }
  phoneCash(game,-stake);
  return {ok:true,message:kind==="rig"?"OK. We'll lose the next game":"Thanks, Nice dealing with you"};
}

function riggedSide(game,homeId,awayId) {
  if (!game?.rigged) return null;
  const day=nextMatchDay(game);
  return day && day.competition!=="Friendly" && sameGame(game.rigged,{homeId,awayId},day.date)
    ? game.rigged.club : null;
}

function settlePhone(game,m,date,ledger) {
  if (!m) return;
  if (sameGame(game.rigged,m,date)) delete game.rigged;
  const bet=game.bets?.find(b=>b.status==="pending" && sameGame(b,m,date));
  if (!bet) return;
  const result=m.homeGoals===m.awayGoals?"draw":m.homeGoals>m.awayGoals?"home":"away";
  bet.status=result===bet.type?"won":"lost";
  bet.payout=result===bet.type?bet.stake+Math.trunc(bet.stake*bet.odds[0]/bet.odds[1]):0;
  if (ledger) ledger.miscellaneousIncome+=bet.payout;
  else if (bet.payout) phoneCash(game,bet.payout);
  game.news.unshift({date,headline:bet.payout?"Bet won":"Bet lost",
    body:bet.home+" v "+bet.away+". Stake "+formatMoney(bet.stake)+". Return "+formatMoney(bet.payout)+"."});
  return bet;
}

export { riggedSide, settlePhone, phoneOffer, phoneQuote };
