import { formatMoney } from "../../core/format";
import type { Context, Footballer, Game, Result, State, Terms } from "./types";

export function createContracts(context: Context) {
  const { getSquad, evaluatePlayer, managed, playerById, teamById, ensureGame,
    ensurePlayerState, cashAvailable, recordTransaction, outcomeFor } = context;

  function cpuPayment(game: Game, id: number, amount: number) {
    if (!game.divisions.some(ids=>ids.includes(id))) return;
    const balances = game.marketBalances ||= {};
    balances[id] = (balances[id] || 0) + amount;
  }
  function setTransferListed(game: Game, id: number, listed: boolean, price: number | null = null) {
    const p=playerById(id,game);
    if (!p || p.club!==game.teamId || game.playerState[id]?.loan || game.playerState[id]?.leftClub) return false;
    const st=ensurePlayerState(game,id);
    if (!listed || !st.listed) st.listingTicks=0;
    st.listed=listed;
    if (listed && price!==null && Number.isSafeInteger(price) && price>0) st.listPrice=price;
    else delete st.listPrice;
    if (!listed) game.transferOffers=game.transferOffers.filter(o=>o.playerId!==p.id);
    return true;
  }
  // Keep the original data immutable and use the same roster model for both directions.
  function movePlayer(game: Game, p: Footballer, club: number) {
    const old=ensurePlayerState(game,p.id);
    let id=800000+game.season*1000+game.newPlayers.length+1;
    while (game.playerState[id] || playerById(id,game)) id++;
    const player={...p,id,club,attrs:p.attrs.slice()};
    game.newPlayers.push(player);
    const state=game.playerState[id]={...old,attrBoosts:old.attrBoosts.slice()};
    old.leftClub=true;
    return {player,state};
  }
  function weeklyPay(game: Game, p: Footballer) {
    const st=game.playerState[p.id];
    return st?.loan?.wage ?? st?.wage ?? evaluatePlayer(p,game)?.wageDemand ?? 0;
  }

  function wageBillFor(game: Game) {
    return getSquad(game.teamId,0,game).reduce((sum,p)=>sum+weeklyPay(game,p),0);
  }

  // Estimated bonus per participant. Penalties decide a drawn match.
  // Advancing on aggregate alone does not count as winning the second leg.
  function bonusAmount(game: Game, ids: number[], percent: number) {
    if (![10,30,50].includes(percent)) return 0;
    const played=new Set(ids);
    return getSquad(game.teamId,0,game).reduce((sum,p)=>
      sum+(played.has(p.id)?Math.round(weeklyPay(game,p)*percent/100):0),0);
  }

  function winPayment(game: Game, match: Result) {
    const rate=game.tactics.winBonus;
    if (!match || !rate) return 0;
    const result=outcomeFor(match,game.teamId);
    if (result.outcome!=="W" && !(result.outcome==="D" && match.pens && match.winner===game.teamId)) return 0;
    const side=match.homeId===game.teamId?"home":"away";
    const ids=(match.ratings?.[side]||[]).map(row=>row.id);
    return bonusAmount(game,ids.concat(match.participants||[]),rate);
  }

  function dealNews(game: Game, p: Footballer, text: string, terms: Record<string, number | boolean> = {}) {
    const date = game.fixtures[game.currentRound]?.date || game.lastMatch?.date || "";
    game.transferHistory.unshift({date,season:game.season,round:game.currentRound,playerId:p.id,text,...terms});
    game.news.unshift({date,headline:p.surname+" · Contract news",body:text});
    game.finances.weeklyWages = wageBillFor(game);
  }

  function unavailable(game: Game, p: Footballer) {
    if (managed(game,p.club) || game.playerState[p.id]?.leftClub || game.playerState[p.id]?.loan)
      return "Player unavailable";
    if (p.club>=0 && p.club<=113 && getSquad(p.club,0,game).length<=16) return "The club needs this player";
    if (getSquad(game.teamId,0,game).length>=30) return "Your squad is full";
  }

  function setContract(game: Game, st: State, wage: number, years: number) {
    st.wage = wage;
    st.contractWeeks = years*52;
    st.contractRounds = game.currentRound;
    st.contract = formatMoney(wage)+" per week · "+years+" yr";
    st.listed = false;
  }

  function renewContract(game: Game, id: number, wage: number, years: number) {
    const p = playerById(id,game);
    if (!p || p.club!==game.teamId || game.playerState[id]?.loan || game.playerState[id]?.leftClub)
      return {ok:false,error:"Cannot renew this contract"};
    if (!Number.isSafeInteger(years) || years<1 || years>5 || !Number.isSafeInteger(wage))
      return {ok:false,error:"Invalid terms"};
    const demand = evaluatePlayer(p,game).wageDemand;
    if (wage<demand) return {ok:false,counter:demand,error:"Player wants "+formatMoney(demand)+" per week"};
    setTransferListed(game,id,false);
    setContract(game,ensurePlayerState(game,id),wage,years);
    dealNews(game,p,p.surname+" signs a new contract for "+years+" yr at "+formatMoney(wage)+"/wk");
    return {ok:true};
  }

  function borrowPlayer(game: Game, id: number, rounds: number) {
    ensureGame(game);
    const p = playerById(id,game);
    if (!p) return {ok:false,error:"Player unavailable"};
    const error = unavailable(game,p);
    if (error) return {ok:false,error};
    if (![4,8,12].includes(rounds) || game.currentRound>=game.fixtures.length)
      return {ok:false,error:"No loan available"};
    const remaining = Math.min(rounds,game.fixtures.length-game.currentRound);
    const wage = Math.ceil(evaluatePlayer(p,game).wageDemand/2);
    const st = ensurePlayerState(game,p.id);
    st.loan = {remaining,wage,club:game.teamId};
    (game.loans ||= []).push({id:p.id});
    dealNews(game,p,p.surname+" joins on loan for "+remaining+" league rounds at "+formatMoney(wage)+"/wk");
    return {ok:true,remaining,wage};
  }

  function progressLoans(game: Game) {
    for (const {id} of game.loans || []) {
      const st = game.playerState[id];
      if (!st.loan) continue;
      if (--st.loan.remaining>0) continue;
      delete st.loan;
      game.loans = (game.loans ?? []).filter(l => l.id!==id);
      if (game.tactics.lineup?.includes(id)) game.tactics.lineup = null;
      delete game.training[id];
      const p = playerById(id,game);
      if (p) dealNews(game,p,p.surname+" returns to "+teamById(p.club).name);
    }
  }

  function chargeTransfer(game: Game, fee: number, bonus=0) {
    game.finances.balance -= fee+bonus;
    game.finances.transferBudget -= fee+bonus;
    recordTransaction(game,"transferFees",-fee);
    recordTransaction(game,"playerBonusFines",bonus);
  }
  function askingFee(game: Game, p: Footballer, valuation: number) {
    return game.preference?.[p.club]?Math.floor(valuation*0.9):valuation;
  }

  function signPlayer(game: Game, playerId: number, offeredFee: number | undefined, terms: Partial<Terms> = {}) {
    ensureGame(game);
    const p = playerById(playerId,game);
    if (!p) return {ok:false,error:"Player unavailable"};
    const error = unavailable(game,p);
    if (error) return {ok:false,error};
    const ev = evaluatePlayer(p,game);
    const ask = {contract:2,wages:ev.wageDemand,signingFee:ev.signingFee,clubFee:askingFee(game,p,ev.valuation)};
    const offer = {...ask,...terms,clubFee:offeredFee ?? ask.clubFee};
    const {contract,wages,signingFee,clubFee:fee,games=0,extra=0} = offer;
    if (![contract,wages,signingFee,fee,games,extra].every(n=>Number.isSafeInteger(n) && n>=0) ||
        contract<1 || contract>5 || games>38 || Boolean(games)!==Boolean(extra))
      return {ok:false,error:"Check terms. Set both games and extra fee, or neither."};
    const counter: Partial<Terms> = {};
    for (const key of Object.keys(ask) as (keyof typeof ask)[]) if (offer[key]<ask[key]) counter[key]=ask[key];
    if (Object.keys(counter).length) return {ok:false,counter,error:"Counteroffer received. Select Meet to match the terms."};
    const reserved = getSquad(game.teamId,0,game).reduce((sum,x)=>
      sum+(game.playerState[x.id]?.appearanceFee?.extra || 0),0);
    const available = Math.max(0,Math.min(Number(game.finances.transferBudget)||0,cashAvailable(game))-reserved);
    if (fee+signingFee+extra>available)
      return {ok:false,error:"Available transfer funds "+formatMoney(available)};
    const {player:copy,state:st}=movePlayer(game,p,game.teamId);
    if (game.preference) delete game.preference[p.club];
    setContract(game,st,wages,contract);
    if (games) st.appearanceFee = {remaining:games,extra};
    chargeTransfer(game,fee,signingFee);
    cpuPayment(game,p.club,fee);
    dealNews(game,copy,p.surname+" signed from "+(teamById(p.club)?.name || "free agency")+" for "+formatMoney(fee)+" plus "+formatMoney(signingFee)+" signing fee",
      {contract,wages,signingFee,fee,games,extra,fromId:p.club,toId:game.teamId});
    return {ok:true,fee,signingFee,player:copy};
  }

  return {cpuPayment, setTransferListed, movePlayer, setContract, dealNews, weeklyPay,
    wageBillFor, bonusAmount, winPayment, renewContract, borrowPlayer, progressLoans,
    chargeTransfer, askingFee, signPlayer};
}
