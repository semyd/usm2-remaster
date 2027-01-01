/* Independent USM2 web-clone engine prototype.
 * Browser entry point. Run npm run build to regenerate engine.js.
 *
 * It does not execute original game code: competition fixtures, match
 * simulation, results, league table and finances are our own implementation.
 * Club/player data comes from window.USM2_DATA (local TEAMN/PLAYERN copy).
 */
import { DATA, VERSION, teamById } from "./engine/database";
import { roundSignificant, formatDate, formatMoney } from "./core/format";
import { createOriginalRng } from "./core/random";
import { playerHistory } from "./engine/career/history";
import { localCareer, switchManager, localTurn } from "./engine/career/local";
import { advanceRound, computeRound, applyRound } from "./engine/career/round";
import { createGame, serializeGame, deserializeGame, ensureGame } from "./engine/career/save";
import { managerReview, resignManager, decideManager, rolloverSeason } from "./engine/career/season";
import { applyTeamTalk, applyJournalistAnswer, boardConfidenceMetrics,
  getBoardConfidence } from "./engine/club/board";
import { phoneOffer, phoneQuote } from "./engine/club/phone";
import { getStaff, staffById, staffWage, availableStaff, hireStaff, fireStaff,
  STAFF_LIMITS } from "./engine/club/staff";
import { pendingCupDates } from "./engine/competitions/calendar";
import { nextCup, cupScore } from "./engine/competitions/cups";
import { getNextFixture, nextMatchDay, friendlyDate, arrangeFriendly, getFixturesForTeam,
  outcomeFor } from "./engine/competitions/fixtures";
import { tableRows, divisionOf, divisionSchedule, finishLeagues, cupRecord } from "./engine/competitions/leagues";
import { normalizeFinance, recordTransaction, getAccountsLedger, interestRates, cashAvailable,
  maxOverdraftLimit, borrowLoan, repayLoan, transferDeposit, setOverdraftLimit } from "./engine/finance/accounts";
import { LEDGER_ROWS } from "./engine/finance/bank";
import { PRODUCTS, OUTLETS, outletList, groundMatchdayIncome } from "./engine/finance/retail";
import { sponsorComment, boardDeals, signBoards } from "./engine/finance/sponsors";
import { TICKET_DEFAULTS, dosTickets, ticketBook, ticketCapacity, adjustTickets } from "./engine/finance/tickets";
import { stadiumTemplateIndex, createGround, ensureGround, groundCapacity, standOptions,
  applyStandChange, applyFacilityBuild, buildingAtCell, demolishFacility,
  progressGround } from "./engine/ground/construction";
import { GROUND_STANDS, GROUND_FACILITIES, GROUND_FACILITY_SHAPES, GROUND_MAP_COLS,
  GROUND_MAP_ROWS, GROUND_MAP_EMPTY, STAND_FLAG, roadAnchor, facilityShape,
  facilityWeeks, facilitySpaceFree, facilityFootprint } from "./engine/ground/map";
import { boardPlan } from "./engine/match/board";
import { formationPositions, formationEffect, FORMATIONS, MENTALITIES } from "./engine/match/formations";
import { createLiveMatch, simulateLiveMatch } from "./engine/match/simulators";
import { trainingCoach, drillRating, CAMP_VENUES, bookCamp, playerAge } from "./engine/players/development";
import { getLineup, setFormation, setMentality, autoLineup, suggestTeamChange,
  suggestFormation, setLineup, teamPower } from "./engine/players/lineup";
import { getSquad } from "./engine/players/registry";
import { evaluatePlayer, PLAYER_EVAL } from "./engine/players/valuation";
import { tribunalFee, openingBid, revisedBid } from "./engine/transfers/bids";
import { bonusAmount, fastSell, setTransferListed, replyToOffer, signPlayer, borrowPlayer,
  renewContract, wageBillFor, askingFee } from "./engine/transfers/index";

window.USM2Engine = DATA ? {
  version: VERSION,
  createGame, localCareer, switchManager, localTurn,
  managerReview, resignManager, decideManager,
  advanceRound,
  computeRound,
  applyRound,
  createLiveMatch, simulateLiveMatch,
  tableRows,
  getSquad,
  getLineup, playerHistory,
  getStaff,
  staffById,
  staffWage, trainingCoach, drillRating, CAMP_VENUES, bookCamp,
  availableStaff,
  hireStaff,
  fireStaff,
  STAFF_LIMITS,
  GROUND_STANDS,
  GROUND_FACILITIES,
  GROUND_FACILITY_SHAPES,
  GROUND_MAP_COLS,
  GROUND_MAP_ROWS,
  GROUND_MAP_EMPTY,
  STAND_FLAG,
  roadAnchor, facilityShape, facilityWeeks, facilitySpaceFree, facilityFootprint,
  stadiumTemplateIndex,
  createGround,
  ensureGround,
  groundCapacity, TICKET_DEFAULTS, dosTickets, ticketBook, ticketCapacity, adjustTickets,
  standOptions,
  applyStandChange,
  applyFacilityBuild,
  buildingAtCell,
  demolishFacility,
  progressGround,
  PRODUCTS, OUTLETS, outletList, groundMatchdayIncome,
  LEDGER_ROWS,
  normalizeFinance,
  recordTransaction,
  getAccountsLedger,
  interestRates,
  cashAvailable,
  maxOverdraftLimit,
  borrowLoan,
  repayLoan,
  transferDeposit,
  setOverdraftLimit,
  setFormation,
  setMentality,
  autoLineup, suggestTeamChange, suggestFormation,
  setLineup,
  formationPositions, boardPlan,
  formationEffect,
  FORMATIONS,
  MENTALITIES,
  teamPower,
  teamById,
  evaluatePlayer,
  applyTeamTalk, bonusAmount,
  applyJournalistAnswer,
  createOriginalRng,
  playerAge,
  divisionOf, divisionSchedule, finishLeagues, nextCup, cupScore, cupRecord,
  rolloverSeason,
  boardConfidenceMetrics,
  getBoardConfidence,
  tribunalFee, fastSell, setTransferListed, replyToOffer, openingBid, revisedBid,
  pendingCupDates, sponsorComment, boardDeals, signBoards, signPlayer, borrowPlayer, renewContract, wageBillFor,
  roundSignificant,
  PLAYER_EVAL,
  phoneOffer, phoneQuote, askingFee, getNextFixture, nextMatchDay, friendlyDate, arrangeFriendly,
  getFixturesForTeam,
  outcomeFor,
  formatDate,
  formatMoney,
  serializeGame,
  deserializeGame,
  ensureGame
} : null;
