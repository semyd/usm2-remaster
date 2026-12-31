import type { Context, MatchEvent, MatchGame, Random, Selection, RatingRow, Team, MatchResult } from "./types";
import { commentary, matchTeam } from "./shared";
import { clamp } from "../../core/math";
import { scaleMatchRatings } from "./ratings";
import { matchWeights } from "./board";
import { REFEREE_NAMES, REFEREE_RATINGS, SCORE_TABLE, INCIDENT_TABLE } from "./tables";
import { formationDef, DEFAULT_FORMATION } from "./formations";

export function createInstantSimulator({ teamPower, TEAM_BY_ID, ensureTeamState, riggedSide }: Context) {
  function simulateMatch(homeId: number, awayId: number, rng: Random, game: MatchGame): MatchResult {
    const hp = teamPower(homeId, game);
    const ap = teamPower(awayId, game);
    const homeTeam = matchTeam(TEAM_BY_ID, homeId);
    const awayTeam = matchTeam(TEAM_BY_ID, awayId);
    const refereeIdx = Math.floor(rng() * REFEREE_NAMES.length);
    const referee = { name: REFEREE_NAMES[refereeIdx], rating: REFEREE_RATINGS[refereeIdx] };
    const homeAggression = clamp(ensureTeamState(game, homeId).aggression, 0, 2);
    const awayAggression = clamp(ensureTeamState(game, awayId).aggression, 0, 2);
    // Exact DOS formation interaction (FUN_00021088): attack/defence cross
    // terms from the four line totals, then the 110% home advantage, the
    // 1100 cap with excess transferred to the opponent, and division by 221.
    const formationFor = (teamId: number) => {
      if (game.local?.clubs[teamId]) return formationDef(game.local.clubs[teamId].tactics.formation);
      if (game && Number(teamId) === game.teamId && game.tactics) return formationDef(game.tactics.formation);
      return formationDef(DEFAULT_FORMATION);
    };
    const factorsFor = (f: ReturnType<typeof formationDef>) => {
      if (f.def > 4) return { atk: 3, def: 5 };
      if (f.fwd > 2) return { atk: 5, def: 3 };
      return { atk: 4, def: 4 };
    };
    const hf = formationFor(homeId);
    const af = formationFor(awayId);
    const hFac = factorsFor(hf);
    const aFac = factorsFor(af);
    const hAttack = hFac.atk * (Math.floor(hp.totals.mid / 2) + hp.totals.gk + hp.totals.def);
    const aAttack = aFac.atk * (Math.floor(ap.totals.mid / 2) + ap.totals.gk + ap.totals.def);
    const hDefence = hFac.def * (Math.floor(hp.totals.mid / (hf.def * 2)) + Math.floor((hf.def + 2) * hp.totals.fwd / 2));
    const aDefence = aFac.def * (Math.floor(ap.totals.mid / (af.def * 2)) + Math.floor((af.def + 2) * ap.totals.fwd / 2));
    let homeTotal = hp.totals.total + Math.trunc((hAttack - aDefence) / 4);
    let awayTotal = ap.totals.total + Math.trunc((aAttack - hDefence) / 4);
    homeTotal = Math.trunc(homeTotal * 110 / 100);
    if (homeTotal > 1100) { awayTotal -= (homeTotal - 1100); homeTotal = 1100; }
    if (awayTotal > 1100) { homeTotal -= (awayTotal - 1100); awayTotal = 1100; }
    let hBucket = clamp(Math.trunc(homeTotal / 221), 0, 4);
    let aBucket = clamp(Math.trunc(awayTotal / 221), 0, 4);
    const rig=riggedSide(game,homeId,awayId);
    if (rig===homeId) {
      if (hBucket) hBucket--; else aBucket=Math.min(4,aBucket+1);
    } else if (rig===awayId) {
      if (aBucket) aBucket--; else hBucket=Math.min(4,hBucket+1);
    }
    if (hBucket === aBucket && Math.floor(rng() * 3) === 1) {
      // Original tie-break: RNG(3)==1 nudges the stronger team's bucket up;
      // at bucket 4 it lowers the opponent instead.
      if (homeTotal >= awayTotal) {
        if (hBucket < 4) hBucket++; else if (aBucket > 0) aBucket--;
      } else if (aBucket < 4) aBucket++; else if (hBucket > 0) hBucket--;
    }
    const slot = SCORE_TABLE[hBucket * 5 + aBucket];
    const rint = (n: number) => (rng.int ? rng.int(n) : Math.floor(rng() * n));
    const picked = slot[rint(slot.length)] || 0;
    let homeGoals = Math.floor(picked / 10);
    let awayGoals = picked % 10;
    // Original high-score extension (0x226da): with RNG(30) above a
    // threshold, a 3-goal lead can become 3..5 and the trailing side may add
    // 0..1 (unless it had 0 goals).
    if (rint(30) > 22) {
      if (homeGoals === 3 && awayGoals < 3) {
        homeGoals += rint(3);
        if (awayGoals !== 0 && homeGoals !== 3) awayGoals += rint(2);
      }
      if (awayGoals === 3 && homeGoals < awayGoals) {
        awayGoals += rint(3);
        if (homeGoals !== 0 && awayGoals !== 3) homeGoals += rint(2);
      }
    }
    // Expected goals remain informational for the UI; derive them from the
    // same bucket distribution instead of the old Poisson parameters.
    let sumH = 0;
    let sumA = 0;
    for (const v of slot) { sumH += Math.floor(v / 10); sumA += v % 10; }
    const homeXg = sumH / slot.length;
    const awayXg = sumA / slot.length;

    const makeRows = (roles: Selection[]) => roles.map((r) => {
      const st = r.state || { condition: 100, form: 50 };
      // Original post-match condition drain: RNG(17 - floor(condition/7)),
      // clamped to a floor of 10.
      const startCondition = clamp(Math.round(st.condition != null ? st.condition : 100), 10, 100);
      const drainRange = Math.max(1, 17 - Math.floor(startCondition / 7));
      return {
        id: r.player.id,
        name: `${r.player.first || "?"} ${r.player.surname || ""}`.trim(),
        role: r.role,
        rating: 50,
        goals: 0,
        assists: 0,
        yellow: 0,
        red: 0,
        injured: 0,
        condition: clamp(startCondition - Math.floor(rng() * drainRange), 10, 100)
      };
    });
    const homeRows = makeRows(hp.roles);
    const awayRows = makeRows(ap.roles);

    const pickFrom = (rows: RatingRow[], weightFn: (row: RatingRow)=>number, excludeId?: number) => {
      let total = 0;
      for (const r of rows) {
        if (excludeId != null && r.id === excludeId) continue;
        total += Math.max(0.01, weightFn(r));
      }
      if (total <= 0) return null;
      let roll = rng() * total;
      for (const r of rows) {
        if (excludeId != null && r.id === excludeId) continue;
        roll -= Math.max(0.01, weightFn(r));
        if (roll <= 0) return r;
      }
      return rows[rows.length - 1] || null;
    };
    const {scorerWeight,assistWeight}=matchWeights(game,homeId,awayId,homeRows,awayRows);
    const homeStats = {
      shotsOn: Math.max(homeGoals, Math.round(hp.totals.total / 170 + rng() * 2)),
      shotsOff: 0, freeKicks: 0, corners: 0, possession: 50,
      fouls: 0, yellow: 0, red: 0, injuries: 0
    };
    const awayStats = {
      shotsOn: Math.max(awayGoals, Math.round(ap.totals.total / 170 + rng() * 2)),
      shotsOff: 0, freeKicks: 0, corners: 0, possession: 50,
      fouls: 0, yellow: 0, red: 0, injuries: 0
    };
    homeStats.shotsOff = Math.max(0, Math.round(homeStats.shotsOn * (0.45 + rng() * 0.55) + rng() * 2));
    awayStats.shotsOff = Math.max(0, Math.round(awayStats.shotsOn * (0.45 + rng() * 0.55) + rng() * 2));
    homeStats.fouls = clamp(8 + Math.floor(rng() * 8), 5, 24);
    awayStats.fouls = clamp(8 + Math.floor(rng() * 8), 5, 24);
    homeStats.corners = clamp(Math.floor(rng.int ? rng.int(100) / 25 : rng() * 4) + Math.round(hp.totals.total / 250), 0, 12);
    awayStats.corners = clamp(Math.floor(rng.int ? rng.int(100) / 25 : rng() * 4) + Math.round(ap.totals.total / 250), 0, 12);
    // Original possession formula: (homeTotal - awayTotal)/44 + 50 with a
    // small random deviation, clamped 25..75.
    const possHome = clamp(Math.round(50 + (hp.totals.total - ap.totals.total) / 44 + (rng() * 6 - 3)), 25, 75);
    homeStats.possession = possHome;
    awayStats.possession = 100 - possHome;

    const events: MatchEvent[] = [];
    const addGoals = (rows: RatingRow[], goals: number, team: Team, teamId: number, opponentRows: RatingRow[]) => {
      for (let i = 0; i < goals; i++) {
        const scorer = pickFrom(rows, (r) => scorerWeight(r) * (1 + r.rating / 100));
        if (!scorer) continue;
        scorer.goals++;
        scorer.rating += 4;
        if (opponentRows && opponentRows.length) {
          const beaten = opponentRows[rint(opponentRows.length)];
          if (beaten) beaten.rating -= 2;
        }
        let assist = null;
        if (rng() < 0.78) {
          assist = pickFrom(rows, (r) => assistWeight(r) * (1 + r.rating / 100), scorer.id);
          if (assist) {
            assist.assists++;
            assist.rating += 2;
          }
        }
        events.push({
          minute: 1 + Math.floor(rng() * 90),
          type: "goal",
          teamId,
          playerId: scorer.id,
          assistId: assist ? assist.id : null,
          text: `Goal for ${team.name}! ${scorer.name} finds the net.` +
            (assist ? ` (assist: ${assist.name})` : "")
        });
      }
    };
    // Exact incident count logic from FUN_00021088 (0x22ddd and 0x23569):
    // si = 2 - team aggression (byte +0xcf); threshold = 40 + 8*si + referee
    // tendency (-13..16); count = table[0xdc124 + si + RNG(9)]. The same
    // roll/count drives both the foul/card loop and the injury loop.
    const addDiscipline = (rows: RatingRow[], team: Team, teamId: number, stats: typeof homeStats, aggression: number) => {
      const si = 2 - clamp(Number(aggression) || 0, 0, 2);
      const threshold = 40 + si * 8 + referee.rating;
      if (Math.floor(rng() * 100) < threshold) {
        const count = INCIDENT_TABLE[Math.floor(rng() * 9) + si] || 0;
        for (let i = 0; i < count; i++) {
          const p = rows[Math.floor(rng() * rows.length)];
          if (!p || p.red) continue;
          if (p.yellow >= 1) {
            p.red = 1;
            p.rating -= 3;
            stats.red++;
            events.push({
              minute: 1 + Math.floor(rng() * 90), type: "red", teamId,
              playerId: p.id, text: `RED CARD! ${p.name} (${team.name}) is sent off.`
            });
          } else {
            p.yellow++;
            p.rating -= 1;
            stats.yellow++;
            events.push({
              minute: 1 + Math.floor(rng() * 90), type: "yellow", teamId,
              playerId: p.id, text: `Yellow card for ${p.name} (${team.name}).`
            });
          }
        }
      }
      if (Math.floor(rng() * 100) < threshold) {
        const count = INCIDENT_TABLE[Math.floor(rng() * 9) + si] || 0;
        for (let i = 0; i < count; i++) {
          const p = rows[Math.floor(rng() * rows.length)];
          if (!p || p.injured) continue;
          p.injured = 1;
          p.rating -= 2;
          p.condition = clamp(p.condition - 10, 10, 100);
          stats.injuries++;
          events.push({
            minute: 1 + Math.floor(rng() * 90), type: "injury", teamId,
            playerId: p.id, text: `${p.name} picks up an injury and leaves the field.`
          });
        }
      }
    };
    addGoals(homeRows, homeGoals, homeTeam, homeId, awayRows);
    addGoals(awayRows, awayGoals, awayTeam, awayId, homeRows);
    addDiscipline(homeRows, homeTeam, homeId, homeStats, homeAggression);
    addDiscipline(awayRows, awayTeam, awayId, awayStats, awayAggression);
    // CPU/Instant simulator path (FUN_00021088): free-kick totals base 10
    // plus 3 per disciplinary/injury incident with a small variance.
    // A normal live-played DOS match does not use this formula: FUN_000896e4
    // resets the stat globals and FUN_000905e0 increments them from live
    // events (see .dev/re/analysis/match_runtime_internals.md).
    homeStats.freeKicks = clamp(10 + 3 * (awayStats.yellow + awayStats.red + awayStats.injuries) + rint(4), 4, 40);
    awayStats.freeKicks = clamp(10 + 3 * (homeStats.yellow + homeStats.red + homeStats.injuries) + rint(4), 4, 40);

    scaleMatchRatings(homeRows,awayRows,homeGoals,awayGoals);
    const finalizeRows = (rows: RatingRow[]) => rows.map((r) => ({
      ...r,
      rating: clamp(Math.round(r.rating), 1, 99),
      condition: clamp(Math.round(r.condition), 10, 100)
    }));

    // Instant scores and shot totals have already been calculated. Summaries
    // can describe those attempts, but must never invent additional saves.
    const savesLeft = new Map([[homeId,homeStats.shotsOn-homeGoals],[awayId,awayStats.shotsOn-awayGoals]]);
    const chances = clamp(Math.round((homeStats.shotsOff + awayStats.shotsOff) / 3), 2, 8);
    for (let i = 0; i < chances; i++) {
      const isHome = rng() < 0.55;
      const teamId = isHome ? homeId : awayId;
      const team = isHome ? homeTeam : awayTeam;
      const rows = isHome ? homeRows : awayRows;
      const shooter = pickFrom(rows, scorerWeight);
      const oppRows = isHome ? awayRows : homeRows;
      const oppKeeper = oppRows.find((r) => r.role === "GK");
      const lines = [
        `Chance for ${team.name} from a corner, cleared by the defence.`,
        `${shooter ? shooter.name : team.name} shoots from distance — just wide.`,
        `Good save! ${(isHome ? awayTeam : homeTeam).name}’s goalkeeper keeps the shot out.`,
        `Free kick for ${team.name} on the edge of the box.`
      ];
      let lineIdx = Math.floor(rng() * lines.length);
      if (lineIdx === 2) {
        if (!oppKeeper || !savesLeft.get(teamId)) lineIdx = 3;
        else savesLeft.set(teamId,(savesLeft.get(teamId) ?? 0)-1);
      }
      const origPool = commentary();
      const originalLine = lineIdx === 0 ? origPool[Math.floor(rng() * origPool.length)] : null;
      // Original rating side-effects for chances: shooter +1, save/keeper +1
      // on the keeper-save line; offside/chance messages have no card impact.
      if (lineIdx === 1 && shooter) shooter.rating += 1;
      if (lineIdx === 2 && oppKeeper) oppKeeper.rating += 1;
      events.push({
        minute: 1 + Math.floor(rng() * 90),
        type: "chance",
        teamId,
        ...(lineIdx === 2 ? {kind:"save",stat:"shotOn",keeperId:oppKeeper?.id,playerId:shooter?.id} : {}),
        text: originalLine || lines[lineIdx]
      });
    }
    // Original live presentation includes offside and penalty-set-piece
    // messages in addition to goals/cards/injuries/chances.
    const offsides = clamp(rint(5), 1, 4);
    for (let i = 0; i < offsides; i++) {
      const isHome = rng() < 0.5;
      const teamId = isHome ? homeId : awayId;
      const team = isHome ? homeTeam : awayTeam;
      const rows = isHome ? homeRows : awayRows;
      const caught = pickFrom(rows, scorerWeight);
      events.push({
        minute: 1 + Math.floor(rng() * 90),
        type: "chance",
        teamId,
        text: `Caught Offside — ${caught ? caught.name : team.name} (${team.name}) is flagged by the assistant referee.`
      });
    }
    if (rint(4) === 0) {
      const isHome = rng() < 0.5;
      const teamId = isHome ? homeId : awayId;
      // Preserve the existing random draw. Attach the penalty to a recorded
      // unassisted goal or save rather than adding an unresolved award.
      const taker = teamId === game.teamId ? game.tactics?.penaltyTakerId : null;
      const attempts = events.filter(e => e.teamId === teamId && e.playerId != null &&
        (taker == null || e.playerId === taker) &&
        ((e.type === "goal" && e.assistId == null) || e.kind === "save") &&
        !events.some(other => other.playerId === e.playerId && other.minute <= e.minute &&
          (other.type === "red" || other.type === "injury")));
      const attempt = attempts[Math.floor(rng() * attempts.length)];
      if (attempt) {
        attempt.penalty = true;
        const player = (isHome ? homeRows : awayRows).find(r => r.id === attempt.playerId);
        const team = isHome ? homeTeam : awayTeam;
        if (!player) throw new Error("Missing penalty taker");
        attempt.text = attempt.type === "goal"
          ? `Goal for ${team.name}! ${player.name} scores from the spot.`
          : `Penalty saved! ${(isHome ? awayTeam : homeTeam).name}’s goalkeeper denies ${player.name}.`;
      }
    }
    const priority = { goal: 0, red: 1, yellow: 2, injury: 3, chance: 4 };
    events.sort((a, b) => a.minute - b.minute || (priority[a.type] ?? 9) - (priority[b.type] ?? 9));

    return {
      homeId,
      awayId,
      homeName: homeTeam.name,
      awayName: awayTeam.name,
      homeGoals,
      awayGoals,
      xgHome: Math.round(homeXg * 100) / 100,
      xgAway: Math.round(awayXg * 100) / 100,
      referee,
      events,
      stats: { home: homeStats, away: awayStats },
      ratings: { home: finalizeRows(homeRows), away: finalizeRows(awayRows) }
    };
  }

  return simulateMatch;
}
