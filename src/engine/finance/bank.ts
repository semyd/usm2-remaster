import { formatMoney } from "../../core/format";

// Bank screen finance model recovered from FUN_00034860 / FUN_00036cd4 /
// FUN_0003750c. The original club record stores Current (+0x1b), Deposit
// (+0x23), Loan (+0xb0b0) and OD Limit (+0x27); Cash Available is
// Current + Deposit + OD Limit. Interest rates are derived from the
// floating base rate (+2% for OD, base for loan, base-5% for deposit).
export const LEDGER_ROWS: {label: string; income?: Key[]; expenditure?: Key[]}[] = [
  { label: "Gate Receipts", income: ["gateReceipts"] },
  { label: "Season Ticket Sales", income: ["seasonTicketSales"] },
  { label: "Transfer Fees", income: ["transferFees"] },
  { label: "Player Wages", expenditure: ["playerWages"] },
  { label: "Player Bonus & Fines", expenditure: ["playerBonusFines"] },
  { label: "Other Wages", expenditure: ["otherWages"] },
  { label: "Sponsorship", income: ["sponsorship"] },
  { label: "Advertising", income: ["advertising"] },
  { label: "TV Appearances", income: ["tvAppearances"] },
  { label: "Ground Improvements", expenditure: ["groundImprovements"] },
  { label: "Merchandise & Catering", income: ["merchandiseCatering"] },
  { label: "Bank Loan", income: ["bankLoanReceived"], expenditure: ["bankLoanRepaid"] },
  { label: "Bank Interest", income: ["depositInterest"], expenditure: ["loanInterest"] },
  { label: "Miscellaneous", income: ["miscellaneousIncome"], expenditure: ["miscellaneousExpense"] }
];
const LEDGER_KEYS = [
  "gateReceipts", "seasonTicketSales", "transferFees", "playerWages",
  "playerBonusFines", "otherWages", "sponsorship", "advertising",
  "tvAppearances", "groundImprovements", "merchandiseCatering",
  "bankLoanReceived", "bankLoanRepaid", "loanInterest", "depositInterest",
  "miscellaneousIncome", "miscellaneousExpense"
] as const;

type Key = typeof LEDGER_KEYS[number];
type Ledger = Record<Key, number>;
interface Accounts {
  week: Ledger;
  season: Ledger;
  pending: Ledger;
  weekLabel?: string;
}
export interface Finances {
  ledger: Accounts;
  deposit: number;
  balance: number;
  overdraftLimit: number;
  baseInterestRate: number;
  weekProfit: number;
  seasonProfit: number;
  loan: number;
  loanMonths: number;
  ticketIncome: number;
  stadiumCapacity: number;
}
interface Club { teamId: number; seed: number; finances: Finances }
interface Context {
  teamById(id: number): {ratingA: number} | null;
  createGame(teamId: number, seed: number): Club;
}

export function emptyLedger() {
  const out = {} as Ledger;
  LEDGER_KEYS.forEach((key) => { out[key] = 0; });
  return out;
}

export function mergeLedgers(a: Ledger, b: Ledger) {
  const out = emptyLedger();
  LEDGER_KEYS.forEach((key) => {
    out[key] = Math.round((Number(a && a[key]) || 0) + (Number(b && b[key]) || 0));
  });
  return out;
}

export function addLedgerInto(target: Ledger, source: Ledger) {
  LEDGER_KEYS.forEach((key) => {
    target[key] = Math.round((Number(target[key]) || 0) + (Number(source && source[key]) || 0));
  });
  return target;
}
export function ledgerTotals(ledger: Ledger) {
  let income = 0;
  let expenditure = 0;
  const rows = LEDGER_ROWS.map((row) => {
    const inc = (row.income || []).reduce((sum, key) => sum + (Number(ledger && ledger[key]) || 0), 0);
    const exp = (row.expenditure || []).reduce((sum, key) => sum + (Number(ledger && ledger[key]) || 0), 0);
    income += inc;
    expenditure += exp;
    return { label: row.label, income: Math.round(inc), expenditure: Math.round(exp) };
  });
  return {
    rows,
    totalIncome: Math.round(income),
    totalExpenditure: Math.round(expenditure),
    profitLoss: Math.round(income - expenditure)
  };
}

export function createBank({teamById, createGame}: Context) {
  function normalizeFinance(game: Club): Finances;
  function normalizeFinance(game: Club | null): Finances | null {
    if (!game) return null;
    if (!game.finances) game.finances = createGame(game.teamId, game.seed).finances;
    const f = game.finances;
    const team = teamById(game.teamId);
    const seed = Number(game.seed) || 19960817;
    const ratingA = Number(team && team.ratingA) || 10;
    if (!Number.isFinite(Number(f.deposit))) f.deposit = 0;
    if (!Number.isFinite(Number(f.overdraftLimit))) f.overdraftLimit = 0;
    if (!Number.isFinite(Number(f.baseInterestRate))) {
      // Original FUN_00017a54: random(7) + 9, i.e. 9..15%.
      f.baseInterestRate = 9 + (Math.abs(seed) % 7);
    }
    if (!Number.isFinite(Number(f.weekProfit))) f.weekProfit = 0;
    if (!Number.isFinite(Number(f.seasonProfit))) f.seasonProfit = 0;
    if (!Number.isFinite(Number(f.loanMonths))) f.loanMonths = 48;
    const hadLedger = !!(f.ledger && typeof f.ledger === "object");
    if (!hadLedger) f.ledger = {} as Accounts;
    (["week", "pending", "season"] as const).forEach((period) => {
      if (!f.ledger[period] || typeof f.ledger[period] !== "object") f.ledger[period] = emptyLedger();
      LEDGER_KEYS.forEach((key) => {
        const v = Number(f.ledger[period][key]);
        f.ledger[period][key] = Number.isFinite(v) ? Math.round(v) : 0;
      });
    });
    // Legacy saves: approximate the opening season ticket entry from the old
    // ticketIncome field so the first accounts screen is not empty.
    if (!hadLedger && Number(f.ticketIncome) > 0) {
      f.ledger.season.seasonTicketSales = Math.round(Number(f.ticketIncome) || 0);
    }
    if (!Number.isFinite(Number(f.stadiumCapacity))) f.stadiumCapacity = ratingA;
    return f;
  }

  function recordTransaction(game: Club, key: Key, amount: number) {
    if (!LEDGER_KEYS.includes(key)) return;
    const f = normalizeFinance(game);
    const value = Math.round(Number(amount) || 0);
    if (!value) return;
    f.ledger.pending[key] += value;
    f.ledger.season[key] += value;
  }
  function getAccountsLedger(game: Club, period: string) {
    const f = normalizeFinance(game);
    const requested = period === "season" ? "season" : "week";
    if (requested === "season") {
      const report = ledgerTotals(f.ledger.season);
      return Object.assign({ period: "season", weekLabel: "Season Accounts" }, report);
    }
    const week = mergeLedgers(f.ledger.week, f.ledger.pending);
    const report = ledgerTotals(week);
    return Object.assign({ period: "week", weekLabel: f.ledger.weekLabel || "Week From Monday" }, report);
  }

  function interestRates(game: Club) {
    const f = normalizeFinance(game);
    const base = Number(f.baseInterestRate) || 10;
    return {
      base,
      overdraft: base + 2,
      loan: base,
      deposit: Math.max(0, base - 5)
    };
  }

  function cashAvailable(game: Club) {
    const f = normalizeFinance(game);
    return Math.round((Number(f.balance) || 0) + (Number(f.deposit) || 0) + (Number(f.overdraftLimit) || 0));
  }

  function maxOverdraftLimit(game: Club) {
    const f = normalizeFinance(game);
    const team = teamById(game.teamId);
    const ratingA = Number(team && team.ratingA) || 10;
    const base = Math.max(0, Number(f.ticketIncome) || 0) * 0.35 + ratingA * 25000 + Math.max(0, Number(f.balance) + Number(f.deposit)) * 0.25;
    const rounded = Math.round(base / 10000) * 10000;
    return Math.max(rounded, Number(f.overdraftLimit) || 0);
  }

  function borrowLoan(game: Club, amount: number) {
    const f = normalizeFinance(game);
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) return { ok: false, error: "Enter a positive loan amount" };
    if (!f.loan || !f.loanMonths) f.loanMonths=48;
    f.loan = Math.round((Number(f.loan) || 0) + amt);
    f.balance = Math.round((Number(f.balance) || 0) + amt);
    recordTransaction(game, "bankLoanReceived", amt);
    return { ok: true, amount: amt };
  }

  function repayLoan(game: Club, amount: number) {
    const f = normalizeFinance(game);
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) return { ok: false, error: "Enter a positive repayment" };
    if ((Number(f.loan) || 0) < amt) return { ok: false, error: "You cannot repay more than the outstanding loan" };
    if ((Number(f.balance) || 0) < amt) return { ok: false, error: "You don't have the cash available to repay the loan." };
    f.loan = Math.round((Number(f.loan) || 0) - amt);
    f.balance = Math.round((Number(f.balance) || 0) - amt);
    recordTransaction(game, "bankLoanRepaid", amt);
    return { ok: true, amount: amt };
  }

  function transferDeposit(game: Club, direction: string, amount: number) {
    const f = normalizeFinance(game);
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) return { ok: false, error: "Please enter an amount to transfer" };
    if (direction === "toDeposit") {
      if ((Number(f.balance) || 0) < amt) return { ok: false, error: "There isn't enough cash in your account to make the transfer." };
      f.balance = Math.round((Number(f.balance) || 0) - amt);
      f.deposit = Math.round((Number(f.deposit) || 0) + amt);
      return { ok: true, message: "The cash is now in your Deposit Account." };
    }
    if (direction === "toCurrent") {
      if ((Number(f.deposit) || 0) < amt) return { ok: false, error: "There isn't enough cash in your Deposit Account to make the transfer." };
      f.deposit = Math.round((Number(f.deposit) || 0) - amt);
      f.balance = Math.round((Number(f.balance) || 0) + amt);
      return { ok: true, message: "The cash is now in your Current Account." };
    }
    return { ok: false, error: "Unknown transfer direction" };
  }

  function setOverdraftLimit(game: Club, newLimit: number) {
    const f = normalizeFinance(game);
    const limit = Math.round(Number(newLimit) || 0);
    if (!Number.isFinite(limit) || limit < 0) return { ok: false, error: "Invalid overdraft limit" };
    const currentUse = Math.max(0, -(Number(f.balance) || 0));
    if (limit < currentUse && limit < (Number(f.overdraftLimit) || 0)) {
      return { ok: false, error: "You cannot reduce your limit below the level of your existing overdraft." };
    }
    const max = maxOverdraftLimit(game);
    if (limit > max) {
      return { ok: false, error: `I will sanction a maximum overdraft of ${formatMoney(max)}` };
    }
    f.overdraftLimit = limit;
    return { ok: true, limit, message: "That's fine, the new limit applies from today." };
  }

  return { normalizeFinance, recordTransaction, getAccountsLedger, interestRates, cashAvailable, maxOverdraftLimit, borrowLoan, repayLoan, transferDeposit, setOverdraftLimit };
}
