import { formatMoney, roundSignificant } from "../../core/format";
import { truncDiv } from "../../core/math";
import { createOriginalRng, hashSeed } from "../../core/random";
import type { Team } from "../match/types";
import type { Context, Footballer, Game } from "./types";
import { buyerLimit, openingBid, revisedBid, tribunalFee, RETRY_LIMITS } from "./bids";
import { createContracts } from "./contracts";

export function createMarket(context: Context) {
  const { getSquad, managed, playerById, teamById, ensurePlayerState, evaluatePlayer,
    recordTransaction, divisionOf } = context;
  const { cpuPayment, setTransferListed, movePlayer, setContract, dealNews,
    ...contracts } = createContracts(context);

  // Unmanaged clubs have no weekly accounts. Keep their net transfer cash
  // separately until the manager takes charge and opens their books.
  function cpuFunds(game: Game, id: number) {
    const budget = game.clubRecords?.[id]?.finances.transferBudget ??
      350000 + (teamById(id).ratingA || 10)*45000;
    return budget + (game.marketBalances?.[id] || 0);
  }
  function processCpuTransfers(game: Game) {
    const ids = game.divisions.flat().filter(id=>!managed(game,id));
    const rng = createOriginalRng(hashSeed(game.currentRound,game.seed ^ 0x2b8a0));
    // Estimated activity and target selection. Keep the stream independent
    // of human offers, training and the match simulation.
    for (let attempt=0;attempt<3;attempt++) {
      if (rng.int(10)>=4 || ids.length<2) continue;
      const buyer = ids[rng.int(ids.length)];
      const squad = getSquad(buyer,0,game);
      if (squad.length>=26) continue;
      const limit = Math.min(cpuFunds(game,buyer),buyerLimit(game,teamById(buyer)));
      if (!(limit>0)) continue;
      const roles = [0,0,0,0];
      for (const p of squad) roles[evaluatePlayer(p,game).roleIndex]++;
      const need = roles.map((count,i)=>count/[2,7,7,4][i]);
      const target = need.indexOf(Math.min(...need));
      const candidates = [];
      for (let search=0;search<4;search++) {
        const seller = ids[rng.int(ids.length)];
        if (seller===buyer) continue;
        const available = getSquad(seller,0,game);
        if (available.length<=16) continue;
        const p = available[rng.int(available.length)];
        const st = game.playerState[p.id];
        if (st?.loan || st?.injuredWeeks || st?.movedSeason===game.season) continue;
        const ev = evaluatePlayer(p,game);
        if (!ev.valuation || ev.valuation>truncDiv(limit,100)*115) continue;
        const score = ev.rating + (ev.roleIndex===target ? 30 : 0) + (st?.listed ? 10 : 0);
        candidates.push({p,ev,score});
      }
      if (!candidates.length) continue;
      const {p,ev} = candidates.sort((a,b)=>b.score-a.score)[0];
      const st = game.playerState[p.id];
      const fee = roundSignificant(openingBid(ev.valuation,st.listingTicks||0,rng),3);
      if (!fee || fee>limit) continue;
      const moved = transferToCpu(game,p,buyer,ev.wageDemand,rng);
      const observers=[game,...Object.values(game.local?.clubs || {})];
      for (const job of observers.flatMap(c=>Object.values(c.scouting || {}))) {
        if (job?.playerId!==p.id) continue;
        job.playerId=moved.player.id;
        job.clubName=teamById(buyer).name;
        job.division=["Prem","Div1","Div2","Div3","Conf"][divisionOf(game,buyer)];
      }
      cpuPayment(game,p.club,fee);
      cpuPayment(game,buyer,-fee);
      const log = game.marketHistory ||= [];
      log.unshift({date:game.lastMatch?.date || game.fixtures[game.currentRound-1].date,
        season:game.season,round:game.currentRound,fromId:p.club,toId:buyer,
        playerId:moved.player.id,previousId:p.id,fee});
      if (log.length>100) log.length=100;
    }
  }

  function transferToCpu(game: Game, p: Footballer, buyer: number, wage: number, rng: ReturnType<typeof createOriginalRng>) {
    const moved = movePlayer(game,p,buyer);
    delete moved.state.appearanceFee;
    delete moved.state.insured;
    moved.state.movedSeason = game.season;
    moved.state.listingTicks = 0;
    setContract(game,moved.state,wage,1+rng.int(3));
    return moved;
  }

  function processTransferMarket(game: Game, rng: () => number) {
    const squad = getSquad(game.teamId, 0, game);
    for (const p of squad) {
      const st = ensurePlayerState(game, p.id);
      if (st.loan || st.leftClub) continue;
      if (st.listed) {
        st.listingTicks=Math.min(200,(st.listingTicks || 0)+1);
        continue;
      }
      if (game.currentRound >= 6 && (Number(st.apps) || 0) <= 2 && rng() < 0.08) {
        setTransferListed(game,p.id,true);
        game.news.unshift({
          date: (game.lastMatch && game.lastMatch.date) || game.fixtures[Math.min(game.currentRound, game.fixtures.length - 1)].date,
          headline: `${p.first} ${p.surname} requests a move`,
          body: `${p.first} ${p.surname} is unhappy with limited first-team opportunities and has asked to be placed on the transfer list.`
        });
      }
    }
    // Offers expire on league rounds, independently of friendlies and cups.
    const round=game.currentRound;
    const date=game.fixtures[round]?.date || game.lastMatch?.date || "";
    const expired=game.transferOffers.filter(o=>o.expires<=round);
    game.transferOffers=game.transferOffers.filter(o=>o.expires>round);
    for (const o of expired) {
      const p=playerById(o.playerId,game);
      if (!p) continue;
      game.news.unshift({date,headline:"Transfer offer expired",
        body:`${teamById(o.buyerId).name} have withdrawn their offer for ${p.first} ${p.surname}.`});
    }
    if (round>=game.fixtures.length || permanentSquadSize(game)<=16) return;
    const buyers=game.leagueIds.filter(id=>!managed(game,id) && getSquad(id,0,game).length<30);
    for (const p of squad) {
      const st=game.playerState[p.id];
      if (!st.listed || st.loan || p.club!==game.teamId || rng()>=0.12) continue;
      const bids=game.transferOffers.filter(o=>o.playerId===p.id);
      if (bids.length>=2) continue;
      const value=st.listPrice || evaluatePlayer(p,game).valuation;
      const pool=buyers.filter(id=>!bids.some(o=>o.buyerId===id) &&
        value<=truncDiv(buyerLimit(game,teamById(id)),100)*115);
      // A second bidder can arrive immediately or in a later round.
      const count=!bids.length && rng()<0.25 ? 2 : 1;
      for (let i=0;i<count && pool.length;i++) {
        const [buyerId]=pool.splice(Math.floor(rng()*pool.length),1);
        const random=createOriginalRng(Math.floor(rng()*0x7fffffff));
        const rawFee=openingBid(value,st.listingTicks ?? 0,random);
        const fee=roundSignificant(rawFee,3);
        if (!fee) continue;
        game.transferOffers.push({id:[game.season,round,p.id,buyerId].join("-"),playerId:p.id,
          buyerId,fee,rawFee,value,attempts:0,randomState:random.getState(),
          date,expires:Math.min(round+3,game.fixtures.length)});
        game.news.unshift({date,headline:"Transfer offer for "+p.surname,
          body:`${teamById(buyerId).name} offer ${formatMoney(fee)} for ${p.first} ${p.surname}. Check your fax machine.`});
      }
    }
  }

  function permanentSquadSize(game: Game) {
    return getSquad(game.teamId,0,game).filter(p=>!game.playerState[p.id]?.loan).length;
  }
  function replyToOffer(game: Game, id: string, action: string) {
    const bid=game.transferOffers.find(o=>o.id===id);
    if (!bid || bid.expires<=game.currentRound) return {ok:false,error:"Offer expired"};
    if (action==="end" && (game.playerState[bid.playerId]?.contractWeeks!==0 ||
        permanentSquadSize(game)<=16 || getSquad(bid.buyerId,0,game).length>=30)) {
      game.transferOffers=game.transferOffers.filter(o=>o.id!==id);
      return {ok:true,message:"Negotiations ended"};
    }
    const p=playerById(bid.playerId,game);
    const st=game.playerState[bid.playerId];
    const buyer=teamById(bid.buyerId);
    if (!p || p.club!==game.teamId || !st?.listed || st.leftClub || st.loan ||
        !buyer || managed(game,buyer.id) || getSquad(buyer.id,0,game).length>=30)
      return {ok:false,error:"Transfer unavailable"};
    if (permanentSquadSize(game)<=16) return {ok:false,error:"The board requires at least 16 permanent players"};
    if (!Number.isSafeInteger(bid.fee) || bid.fee<=0) return {ok:false,error:"Invalid offer"};
    // A separate stream per offer keeps replies stable across save/load and fax order.
    // Older offers retain their agreed price and can still be accepted or declined.
    const rng=createOriginalRng(bid.randomState ?? hashSeed(p.id,game.seed ^ buyer.id));
    if (action==="reject") {
      const raw=revisedBid(bid,bid.value ?? evaluatePlayer(p,game).valuation,buyerLimit(game,buyer),rng);
      if (!raw) {
        game.transferOffers=game.transferOffers.filter(o=>o.id!==id);
        return {ok:true,message:buyer.name+" have withdrawn their bid"};
      }
      bid.rawFee=raw;
      bid.fee=roundSignificant(raw,3);
      bid.randomState=rng.getState();
      bid.attempts=(bid.attempts || 0)+1;
      bid.final=bid.attempts===RETRY_LIMITS.length;
      return {ok:true,message:buyer.name+" now offer "+formatMoney(bid.fee)};
    }
    if (action!=="accept" && action!=="end") return {ok:false,error:"Invalid offer action"};
    const tribunal = action==="end";
    const fee = tribunal ? tribunalFee(bid.value ?? evaluatePlayer(p,game).valuation,st,rng) : bid.fee;
    if (!fee) {
      game.transferOffers=game.transferOffers.filter(o=>o.id!==id);
      return {ok:true,message:"Negotiations ended"};
    }
    return completeSale(game,p,buyer,fee,rng,tribunal);
  }

  function fastSell(game: Game, id: number) {
    const p=playerById(id,game), st=game.playerState[id];
    if (!p || p.club!==game.teamId || st?.loan || st?.leftClub || permanentSquadSize(game)<=16)
      return {ok:false,error:"The club cannot sell this player"};
    const rng=createOriginalRng(hashSeed(id,game.seed ^ game.currentRound));
    // Estimated from the DOS sale of a £3.3m keeper for £1.3m.
    const target=Math.max(1,roundSignificant(evaluatePlayer(p,game).valuation*.4,2));
    const buyers=game.divisions.flat().filter(club=>!managed(game,club) &&
      cpuFunds(game,club)>0 && getSquad(club,0,game).length<30);
    if (!buyers.length) return {ok:false,error:"No buyer available"};
    const funded=buyers.filter(club=>cpuFunds(game,club)>=target);
    const buyer=funded.length ? funded[rng.int(funded.length)] :
      buyers.sort((a,b)=>cpuFunds(game,b)-cpuFunds(game,a))[0];
    return completeSale(game,p,teamById(buyer),Math.min(target,cpuFunds(game,buyer)),rng,false);
  }

  function completeSale(game: Game, p: Footballer, buyer: Team, fee: number, rng: ReturnType<typeof createOriginalRng>, tribunal: boolean) {
    const st=ensurePlayerState(game,p.id);
    setTransferListed(game,p.id,false);
    const moved=transferToCpu(game,p,buyer.id,st.wage || evaluatePlayer(p,game).wageDemand,rng);
    cpuPayment(game,buyer.id,-fee);
    const lineup = game.tactics.lineup;
    if (lineup?.includes(p.id)) {
      const replacement=getSquad(game.teamId,0,game).find(x=>{
        const state=game.playerState[x.id];
        return !lineup.includes(x.id) && !state?.injuredWeeks && !state?.suspendedWeeks;
      });
      game.tactics.lineup=replacement ? lineup.map(id=>id===p.id ? replacement.id : id) : null;
    }
    for (const key of ["captainId","fkTakerId","cornerTakerId","penaltyTakerId"] as const) {
      if (game.tactics[key]===p.id) delete game.tactics[key];
    }
    delete game.training[p.id];
    delete game.coachAssignments?.[p.id];
    for (const table of [game.tactics.individualInstructions,game.tactics.marks]) {
      if (table) delete table[p.id];
    }
    game.finances.balance+=fee;
    game.finances.transferBudget+=fee;
    recordTransaction(game,"transferFees",fee);
    const message=(tribunal?"Tribunal: ":"")+`${p.first} ${p.surname} sold to ${buyer.name} for ${formatMoney(fee)}`;
    dealNews(game,p,message,{fromId:game.teamId,toId:buyer.id,fee,tribunal,newId:moved.player.id});
    return {ok:true,message,player:moved.player,fee,tribunal};
  }

  return { ...contracts, setTransferListed, dealNews, processCpuTransfers,
    processTransferMarket, replyToOffer, fastSell };
}
