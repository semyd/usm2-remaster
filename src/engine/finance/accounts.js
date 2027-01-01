import { teamById } from "../database";
import { createGame } from "../career/save";
import { createBank } from "./bank";

const {normalizeFinance, recordTransaction, getAccountsLedger, interestRates, cashAvailable,
  maxOverdraftLimit, borrowLoan, repayLoan, transferDeposit, setOverdraftLimit} =
  createBank({teamById, createGame});

export { recordTransaction, normalizeFinance, interestRates, cashAvailable, getAccountsLedger,
  maxOverdraftLimit, borrowLoan, repayLoan, transferDeposit, setOverdraftLimit };
