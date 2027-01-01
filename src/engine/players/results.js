import { formatMoney } from "../../core/format";
import { clamp } from "../../core/math";
import { mulberry32, hashSeed } from "../../core/random";
import { recordRatings } from "../career/history";
import { localView, managed } from "../career/local";
import { staffById } from "../club/staff";
import { divisionOf } from "../competitions/leagues";
import { ensurePlayerState, playerById } from "./registry";
import { chargeTransfer, dealNews } from "../transfers/index";

// Match records are separate from training, discipline and contract counters.
// Compact rows keep browser saves small across all five divisions.
function recordMatch(game, match) {
  recordRatings(match.ratings, id => ensurePlayerState(game, id));
}

/** @param {string | false} cupMatch */
function applyPlayerResults(game,results,cupMatch=false,division=divisionOf(game,game.teamId)) {
  // Persist player condition/form/career stats from this round and let
  // unused squad players recover slightly between fixtures.
  const playedIds = new Set();
  const newlyInjured = new Set();
  const newlySuspended = new Set();
  const injuryRng = mulberry32((Math.imul(game.currentRound + 1, 6271) ^ hashSeed(game.teamId, game.seed)) >>> 0);
  for (const res of results) {
    if (!res.ratings) continue;
    for (const side of ["home", "away"]) {
      for (const row of res.ratings[side] || []) {
        const st = ensurePlayerState(game, row.id);
        const priorApps = Number(st.apps) || 0;
        st.apps += 1;
        if (st.appearanceFee && !st.leftClub && --st.appearanceFee.remaining===0) {
          const fee = st.appearanceFee.extra;
          delete st.appearanceFee;
          const player = playerById(row.id,game);
          const payer=game.local?.clubs[player.club] ? localView(game,player.club) : game;
          chargeTransfer(payer,fee);
          dealNews(payer,player,player.surname+" · Appearance fee paid "+formatMoney(fee));
        }
        if (row.goals) {
          const group=!cupMatch?"league":["ec","cw","ue"].includes(cupMatch)?"europe":"cups";
          const totals=st.goalBreakdown ||= {league:0,cups:0,europe:0};
          totals[group]+=row.goals;
          st.goals+=row.goals;
        }
        st.assists += row.assists || 0;
        st.yellow += row.yellow || 0;
        st.red += row.red || 0;
        st.injuries += row.injured || 0;
        st.lastRating = row.rating;
        // Suspension bookkeeping: a red card is a 3-match ban; five
        // accumulated yellows in the season trigger a one-match ban.
        if (row.red) {
          st.suspendedWeeks = Math.max(Number(st.suspendedWeeks) || 0, 3);
          newlySuspended.add(row.id);
        }
        if (row.yellow) {
          st.yellowSeason = (Number(st.yellowSeason) || 0) + row.yellow;
          if (st.yellowSeason >= 5) {
            st.yellowSeason -= 5;
            st.suspendedWeeks = Math.max(Number(st.suspendedWeeks) || 0, 1);
            newlySuspended.add(row.id);
          }
        }
        if (row.injured && !newlyInjured.has(row.id)) {
          newlyInjured.add(row.id);
          if (!(Number(st.injuredWeeks) > 0)) {
            st.injuredWeeks = 1 + Math.floor(injuryRng() * 5);
            st.injuryPhase = 1;
          }
        }
        // Original form updates are running averages: (old*apps + rating)/(apps+1).
        st.form = clamp(Math.round((((Number(st.form != null ? st.form : 50) * priorApps) + row.rating) / (priorApps + 1)) * 10) / 10, 0, 100);
        st.condition = clamp((row.condition != null ? row.condition : st.condition) + 5, 10, 100);
        playedIds.add(row.id);
      }
    }
  }
  // Cup appearances count without granting an extra recovery week.
  if(cupMatch) return;
  for (const key of Object.keys(game.playerState)) {
    const st = game.playerState[key];
    if (game.local && divisionOf(game,playerById(key,game)?.club)!==division) continue;
    if (!playedIds.has(Number(key))) {
      st.condition = clamp((Number(st.condition) || 100) + 9, 10, 100);
    }
    if (!newlySuspended.has(Number(key)) && Number(st.suspendedWeeks) > 0) {
      st.suspendedWeeks = Math.max(0, Number(st.suspendedWeeks) - 1);
    }
    if (!newlyInjured.has(Number(key)) && Number(st.injuredWeeks) > 0) {
      st.injuredWeeks = Math.max(0, Number(st.injuredWeeks) - 1);
      if (st.injuredWeeks === 0) {
        // Original injury-phase routine has a relapse/return roll at the
        // end of the scheduled weeks; 1/3 relapse for a short extra spell.
        const club=playerById(key,game)?.club;
        const own=managed(game,club);
        const staff=club===game.teamId ? game.staff : game.local?.clubs[club]?.staff;
        const physio=staff?.physios.length ? staffById(staff.physios[0]) : null;
        if (injuryRng() < (own ? 0.42-(physio?.ability||0)*0.002 : 1/3)) {
          st.injuredWeeks = 1 + Math.floor(injuryRng() * 3);
          st.injuryPhase = 4;
        } else {
          st.injuryPhase = 0;
          st.injuries = 0;
        }
      }
    }
  }
}

export { recordMatch, applyPlayerResults };
