import { teamById } from "../database";
import { managed } from "../career/local";
import { ensureGame } from "../career/save";
import { outcomeFor } from "../competitions/fixtures";
import { divisionOf } from "../competitions/leagues";
import { cashAvailable, recordTransaction } from "../finance/accounts";
import { getSquad, playerById, ensurePlayerState } from "../players/registry";
import { evaluatePlayer } from "../players/valuation";
import { createMarket } from "./market";

const {setTransferListed, dealNews, processCpuTransfers, processTransferMarket, replyToOffer,
  fastSell, weeklyPay, wageBillFor, bonusAmount, winPayment, renewContract, borrowPlayer,
  progressLoans, chargeTransfer, askingFee, signPlayer} = createMarket({
    getSquad, evaluatePlayer, managed, playerById, teamById, ensureGame, ensurePlayerState,
    cashAvailable, recordTransaction, outcomeFor, divisionOf
  });

export { winPayment, wageBillFor, weeklyPay, setTransferListed, processTransferMarket,
  processCpuTransfers, progressLoans, chargeTransfer, dealNews, bonusAmount, fastSell,
  replyToOffer, signPlayer, borrowPlayer, renewContract, askingFee };
