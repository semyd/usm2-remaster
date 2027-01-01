import { DATA } from "../database";

function boardDeals(game) {
  return (game.sponsors||[]).map(id=>DATA.adverts.find(a=>a.id===id)).filter(Boolean)
    .map(a=>({id:a.id,name:a.name,count:a.groupB[0],amount:a.values[0],
      weeks:game.boardWeeks?.[a.id] ?? a.groupA[0],weekly:a.groupB[0]*a.values[0]}));
}

function signBoards(game,id) {
  const a=DATA.adverts.find(a=>a.id===id);
  if (!a || game.sponsors.includes(id)) return false;
  const occupied=boardDeals(game).reduce((sum,d)=>sum+d.count,0);
  if (occupied+a.groupB[0]>24) return false;
  game.sponsors.push(id);
  (game.boardWeeks ||= {})[id]=a.groupA[0];
  return true;
}

// Browser rule. Wait one offer cycle before escalating by chairman opinion.
function sponsorComment(game) {
  if (game.shirtDeal || (game.unsponsoredRounds ?? game.currentRound) < 6) return null;
  const opinion=game.confidence?.chairmanOpinion ?? 75;
  return opinion<45 ? "D72" : opinion<65 ? "D71" : "D70";
}

function weeklySponsors(game,ledger) {
  game.unsponsoredRounds=game.shirtDeal ? 0 : (game.unsponsoredRounds ?? game.currentRound)+1;
  if (game.advertAssistant) {
    const offers=DATA.adverts.slice().sort((a,b)=>b.values[0]-a.values[0]);
    for (const a of offers) if (signBoards(game,a.id)) break;
  }
  for (const d of boardDeals(game)) {
    // Older saves already received the full payment.
    if (game.boardWeeks?.[d.id]==null) continue;
    ledger.advertising+=d.weekly;
    if (--game.boardWeeks[d.id]===0) {
      delete game.boardWeeks[d.id];
      game.sponsors=game.sponsors.filter(id=>id!==d.id);
    }
  }
  if (game.shirtDeal) {
    ledger.sponsorship+=game.shirtDeal.weekly;
    if (--game.shirtDeal.weeks===0) delete game.shirtDeal;
  }
  if (game.shirtOffer && --game.shirtOffer.valid===0) delete game.shirtOffer;
  if (!game.shirtDeal && !game.shirtOffer && (game.currentRound+1)%6===0) {
    const a=DATA.adverts[(game.teamId+game.season+game.currentRound)%DATA.adverts.length];
    game.shirtOffer={name:a.name,weekly:a.values[0]*5,weeks:26,valid:3};
    game.news.unshift({date:game.fixtures[game.currentRound].date,headline:"Shirt sponsorship offer",
      body:a.name+" has offered a shirt deal. Visit the chairman and select the shirt."});
  }
}

export { weeklySponsors, sponsorComment, boardDeals, signBoards };
