import type { Context, MatchEvent, MatchGame, Random, Selection, LiveRow, Power, Taker, CupFixture, Referee, ExtraTime, LiveResult, LiveStats } from "./types";
import { commentary, matchTeam } from "./shared";
import { clamp } from "../../core/math";
import { scaleMatchRatings } from "./ratings";
import { matchWeights } from "./board";
import { REFEREE_NAMES, REFEREE_RATINGS } from "./tables";
import { DEFAULT_FORMATION } from "./formations";
import { passingShape, playPass, throwInPlan } from "./passing";
import { shootout } from "./shootout";
import { mulberry32 } from "../../core/random";

export function createLiveSimulator({ teamPower, TEAM_BY_ID, ensureTeamState, riggedSide }: Context) {
  // Live-played human match (FUN_000896e4 + FUN_000905e0).
  // The DOS live loop does not call FUN_00021088: ratings start at 45 (0x2d),
  // the team stat globals start at zero and are incremented by the events the
  // live simulation produces (shots on/off target, corners, free kicks and
  // possession frames). This is a compact event-driven port of that flow;
  // it shares the team-strength inputs, referee table, post-match rating
  // scaling (FUN_00023f14) and persistence format with simulateMatch.
  function simulateLiveMatch(homeId: number, awayId: number, rng: Random, game: MatchGame) {
    return createLiveMatch(homeId,awayId,rng,game).advance(90);
  }

  // Each kick-off gets one random stream and event log. Only new minutes consume draws.
  function createLiveMatch(homeId: number, awayId: number, rng: Random, game: MatchGame, assignedReferee?: Referee, cupFixture?: CupFixture) {
    const tie=cupFixture?.pairs.find(pair=>pair.home===homeId && pair.away===awayId);
    const decisive=tie && cupFixture && ["knockout","replay","second"].includes(cupFixture.mode);
    let endMinute=90;
    const hp = teamPower(homeId, game);
    const ap = teamPower(awayId, game);
    const homeTeam = matchTeam(TEAM_BY_ID, homeId);
    const awayTeam = matchTeam(TEAM_BY_ID, awayId);
    const refereeIdx = Math.floor(rng() * REFEREE_NAMES.length);
    const referee = assignedReferee || { name: REFEREE_NAMES[refereeIdx], rating: REFEREE_RATINGS[refereeIdx] };
    const rint = (n: number) => (rng.int ? rng.int(n) : Math.floor(rng() * n));
    const homeAggression = clamp(ensureTeamState(game, homeId).aggression, 0, 2);
    const awayAggression = clamp(ensureTeamState(game, awayId).aggression, 0, 2);
    const makeRows = (roles: Selection[]) => roles.map((r) => {
      const st = r.state || { condition: 100, form: 50 };
      const startCondition = clamp(Math.round(st.condition != null ? st.condition : 100), 10, 100);
      const drainRange = Math.max(1, 17 - Math.floor(startCondition / 7));
      return {
        id: r.player.id,
        name: `${r.player.first || "?"} ${r.player.surname || ""}`.trim(),
        role: r.role,
        // Live XI ratings start at 45 (0x2d), unlike the 50 (0x32) used by
        // the CPU/Instant simulator FUN_00021088.
        rating: 45,
        goals: 0,
        assists: 0,
        yellow: 0,
        red: 0,
        injured: 0,
        minutes:0, drain:Math.floor(rng()*drainRange), condition:startCondition
      };
    });
    let homeRows: LiveRow[] = makeRows(hp.roles);
    let awayRows: LiveRow[] = makeRows(ap.roles);
    const retired: LiveRow[]=[];
    const homeManager=homeId===game.teamId;
    let elapsed=0, expectedHome=0, expectedAway=0;
    let finished: LiveResult | undefined;
    const available=(r: Pick<LiveRow,"red"|"injured">)=>!r.red && !r.injured;
    function syncPlayers(rows: LiveRow[],roles: Selection[]) {
      const current=new Map(rows.map(r=>[r.id,r]));
      const next=roles.map(({player})=>player.id);
      const leaving=rows.filter(r=>!next.includes(r.id));
      if (retired.length+leaving.length>3 || leaving.some(r=>r.red) || next.some(id=>retired.some(r=>r.id===id)))
        throw new Error("Invalid substitution");
      retired.push(...leaving);
      return roles.map(role=>{
        const row=current.get(role.player.id) || {...makeRows([role])[0],substitute:true};
        row.role=role.role;
        return row;
      });
    }
    const emptyStats = (): LiveStats => ({
      shotsOn: 0, shotsOff: 0, freeKicks: 0, corners: 0, possession: 50,
      fouls: 0, yellow: 0, red: 0, injuries: 0, passes: 0, completed: 0,
      interceptions: 0, passesOut: 0, throwIns: 0, saves: 0
    });
    const homeStats = emptyStats(), awayStats = emptyStats();
    const events: MatchEvent[] = [];
    const possessionFrames: number[] = [];
    const passes: LiveResult["passes"] = [];
    const result: ExtraTime & Pick<LiveResult, "passes"> = {passes};
    // Store only totals in cup results and saved games.
    Object.defineProperty(result,"passes",{enumerable:false,writable:false,configurable:false});
    const passingRng=mulberry32(rng.getState?.() ?? Math.floor(rng()*0xffffffff));
    let homeBall=true,carrier: number | null=null;
    const restart=(home: boolean,id: number | null=null)=>{homeBall=home;carrier=id;};
    const origPool = commentary();
    // Keep the draw range of the shipped 583-line pack even with no text.
    // The DOS generator advances by a different amount for ranges below 256.
    const origLine = () => {
      const slots=583;
      const slot=rint(slots);
      return origPool[Math.floor(slot*origPool.length/slots)];
    };
    const pickRow = (rows: LiveRow[], weightFn: (row: LiveRow)=>number, excludeId?: number) => {
      let total = 0;
      for (const r of rows) {
        if (!available(r) || r.id === excludeId) continue;
        total += Math.max(0.01, weightFn(r));
      }
      if (total <= 0) return null;
      let roll = rng() * total;
      for (const r of rows) {
        if (!available(r) || r.id === excludeId) continue;
        roll -= Math.max(0.01, weightFn(r));
        if (roll <= 0) return r;
      }
      return null;
    };
    function advance(target: number,current=game,message?: string): LiveResult {
      if (!Number.isInteger(target) || target<elapsed || target>endMinute) throw new RangeError("Invalid match minute");
      if (finished) return finished;
      const hpNow=homeManager?teamPower(homeId,current):hp;
      const apNow=homeManager?ap:teamPower(awayId,current);
      if (homeManager) homeRows=syncPlayers(homeRows,hpNow.roles);
      else awayRows=syncPlayers(awayRows,apNow.roles);
      const tactics=current.tactics;
      const intensity=tactics.tackling==="hard"?1:tactics.tackling==="soft"?-1:0;
      const tempo=message==="demand"?1.12:message==="calm"?0.94:message==="encourage"?1.04:1;
      const risk=message==="demand"?1.06:message==="calm"?0.90:1;
      const direct=tactics.passing==="long";
      const possessionShift=(homeManager?1:-1)*(direct?-0.025:0);
      const {scorerWeight:baseShot,assistWeight:basePass,influence}=matchWeights(current,homeId,awayId,homeRows,awayRows);
      const marked=new Set();
      const own=homeManager?homeRows:awayRows,opponents=homeManager?awayRows:homeRows;
      own.forEach((row,i)=>{
        if (available(row) && tactics.individualInstructions?.[row.id]==="Man 2 Man")
          marked.add(tactics.marks?.[row.id] ?? opponents[11-i]?.id);
      });
      const scorerWeight=(r: LiveRow)=>baseShot(r)*(marked.has(r.id)?0.65:1);
      const assistWeight=(r: LiveRow)=>basePass(r)*(marked.has(r.id)?0.8:1);
      const anyWeight = () => 1;
      const homeRatingDiff = ((Number(homeTeam.ratingA) || 10) - (Number(awayTeam.ratingB) || 10)) * 0.022;
      const awayRatingDiff = ((Number(awayTeam.ratingA) || 10) - (Number(homeTeam.ratingB) || 10)) * 0.022;
      // Goal expectation derived from the same strength inputs as the
      // simulator; live events then decide whether each chance is converted.
      const homeRate = clamp(1.32 + (hpNow.attack - apNow.defense) * 0.08 + homeRatingDiff, 0.3, 3.4) * 1.08;
      const awayRate = clamp(1.02 + (apNow.attack - hpNow.defense) * 0.08 + awayRatingDiff, 0.22, 3.0);
      // Roughly 4.5 chances per expected goal (22% conversion below).
      const rig=riggedSide(game,homeId,awayId);
      const homeChanceP = (homeManager?tempo*(direct?1.04:1):risk) * (rig===homeId?0.65:1) * (homeRate / 0.22) / 90 * (1+(homeId===game.teamId?influence.attack:-influence.defense));
      const awayChanceP = (homeManager?risk:tempo*(direct?1.04:1)) * (rig===awayId?0.65:1) * (awayRate / 0.22) / 90 * (1+(awayId===game.teamId?influence.attack:-influence.defense));
      const pBias = clamp(0.5 + (hpNow.totals.total - apNow.totals.total) / 700 + possessionShift + 0.035, 0.28, 0.72);

      const shape=(home: boolean,power: Power,rows: LiveRow[])=>passingShape(power.roles,rows,
        home===homeManager?tactics.formation:DEFAULT_FORMATION,
        home===homeManager?tactics.individualInstructions:null,home);
      const homeShape=shape(true,hpNow,homeRows),awayShape=shape(false,apNow,awayRows);
      function goalChance(defenders: typeof homeShape) {
        const keeper=defenders.find(p=>p.row.role==="GK");
        return keeper?clamp(0.22+(50-keeper.keeping)*0.0014,0.15,0.29):0.36;
      }

      function setPieceTaker(isHome: boolean,key: Taker,weight: (r: LiveRow)=>number) {
        const rows=isHome?homeRows:awayRows;
        const chosen=isHome===homeManager && rows.find(r=>r.id===tactics[key] && available(r));
        const fallback=pickRow(rows.filter(r=>r.role!=="GK"),weight);
        return chosen || fallback || rows.find(available);
      }

      const pushShotOff = (minute: number, isHome: boolean) => {
        const teamId = isHome ? homeId : awayId;
        const team = isHome ? homeTeam : awayTeam;
        const rows = isHome ? homeRows : awayRows;
        const stats = isHome ? homeStats : awayStats;
        const shooter = pickRow(rows, scorerWeight);
        stats.shotsOff++;
        restart(!isHome);
        const custom = rint(2) === 0 ? origLine() : null;
        events.push({
          minute, type: "chance", teamId, playerId: shooter ? shooter.id : null,
          stat: "shotOff", kind: "shotoff",
          text: custom || `${shooter ? shooter.name : team.name} shoots from distance — just wide.`
        });
      };
      const pushShotOn = (minute: number, isHome: boolean, penaltyTaker: LiveRow | null=null) => {
        const teamId = isHome ? homeId : awayId;
        const team = isHome ? homeTeam : awayTeam;
        const oppTeam = isHome ? awayTeam : homeTeam;
        const rows = isHome ? homeRows : awayRows;
        const oppRows = isHome ? awayRows : homeRows;
        const stats = isHome ? homeStats : awayStats;
        const shooter = penaltyTaker || pickRow(rows, scorerWeight);
        const keeper = oppRows.find((r) => r.role === "GK" && available(r));
        stats.shotsOn++;
        const stopper=keeper || oppRows.find(available);
        if (stopper) stopper.rating += 1;
        if (stopper) (isHome?awayStats:homeStats).saves++;
        restart(!isHome,stopper?.id);
        const custom = rint(2) === 0 ? origLine() : null;
        events.push({
          minute, type: "chance", teamId, playerId: shooter ? shooter.id : null,
          stat: "shotOn", kind: "save", keeperId:stopper?.id, penalty:!!penaltyTaker,
          text: penaltyTaker ? "Penalty saved! "+penaltyTaker.name+" is denied." : custom || `Good save! ${oppTeam.name}'s keeper keeps out ${shooter ? shooter.name : team.name}.`
        });
      };
      const pushGoal = (minute: number, isHome: boolean, penalty: LiveRow | false) => {
        const teamId = isHome ? homeId : awayId;
        const team = isHome ? homeTeam : awayTeam;
        const rows = isHome ? homeRows : awayRows;
        const oppRows = isHome ? awayRows : homeRows;
        const stats = isHome ? homeStats : awayStats;
        const scorer = penalty || pickRow(rows, (r) => scorerWeight(r) * (1 + r.rating / 100));
        if (!scorer) return;
        let assist = null;
        if (!penalty && rng() < 0.78) {
          assist = pickRow(rows, (r) => assistWeight(r) * (1 + r.rating / 100), scorer.id);
          if (assist) { assist.assists++; assist.rating += 2; }
        }
        restart(!isHome);
        scorer.goals++;
        scorer.rating += 4;
        stats.shotsOn++;
        if (oppRows.length) {
          const beaten = pickRow(oppRows,anyWeight);
          if (beaten) beaten.rating -= 2;
        }
        events.push({
          minute, type: "goal", teamId, playerId: scorer.id,
          assistId: assist ? assist.id : null, stat: "goal", penalty: !!penalty,
          text: `Goal for ${team.name}! ${scorer.name} finds the net.` + (assist ? ` (assist: ${assist.name})` : "")
        });
      };
      const pushCorner = (minute: number, isHome: boolean) => {
        const teamId = isHome ? homeId : awayId;
        const team = isHome ? homeTeam : awayTeam;
        const stats = isHome ? homeStats : awayStats;
        const taker=setPieceTaker(isHome,"cornerTakerId",assistWeight);
        restart(isHome,taker?.id);
        stats.corners++;
        const custom = rint(2) === 0 ? origLine() : null;
        events.push({
          minute, type: "chance", teamId, playerId:taker?.id, stat: "corner", kind: "corner",
          text: custom || `Corner for ${team.name}.`
        });
      };

      for (let minute = elapsed+1; minute <= target; minute++) {
        for (const r of homeRows) if (available(r)) r.minutes++;
        for (const r of awayRows) if (available(r)) r.minutes++;
        const h=homeShape.filter(p=>available(p.row)),a=awayShape.filter(p=>available(p.row));
        if (minute===46 || minute===106) restart(false);
        if (minute===91) restart(true);
        let homeFrames=0;
        for (let frame=0;frame<4;frame++) {
          const pass=playPass(homeBall?h:a,homeBall?a:h,carrier,direct && homeBall===homeManager,
            (homeBall?0.5-pBias:pBias-0.5)*0.12,passingRng,homeBall?1:-1);
          if (pass) {
            const stats=homeBall?homeStats:awayStats;
            const plan=pass.out && throwInPlan(homeBall?a:h,pass.out,
              homeBall!==homeManager && tactics.setPieces?.throwIn==="Long",homeBall?-1:1);
            if (pass.out && !plan) delete pass.out;
            passes.push({...pass,minute,home:homeBall});
            stats.passes++;
            if (plan) {
              stats.passesOut++;
              restart(!homeBall,plan.receiverId);
              (homeBall?homeStats:awayStats).throwIns++;
              const team=homeBall?homeTeam:awayTeam;
              events.push({minute,type:"chance",kind:"throwIn",stat:"throwIn",teamId:team.id,
                passerId:pass.from,passIndex:passes.length-1,...plan,
                text:(plan.long?"Long throw-in for ":"Throw-in for ")+team.name+"."});
            } else if (pass.interceptor!=null) {
              restart(!homeBall,pass.interceptor);
              (homeBall?homeStats:awayStats).interceptions++;
            } else {
              carrier=pass.to;
              stats.completed++;
            }
          }
          if (homeBall) homeFrames++;
        }
        possessionFrames.push(homeFrames);
        const homeLoss=homeRows.length-h.length,awayLoss=awayRows.length-a.length;
        const homeP=homeChanceP*Math.pow(0.9,homeLoss)*Math.pow(1.07,awayLoss)*(0.5+homeFrames/4);
        const awayP=awayChanceP*Math.pow(0.9,awayLoss)*Math.pow(1.07,homeLoss)*(1.5-homeFrames/4);
        const homeFinish=goalChance(a),awayFinish=goalChance(h);
        expectedHome+=homeP*homeFinish;
        expectedAway+=awayP*awayFinish;
        const attempt=(home: boolean,finish: number)=>{
          const roll=rng();
          if (roll<finish) pushGoal(minute,home,false);
          else if (roll<finish+0.36) pushShotOff(minute,home);
          else if (roll<0.88) pushShotOn(minute,home);
          else pushCorner(minute,home);
        };
        if (rng()<homeP) attempt(true,homeFinish);
        if (rng()<awayP) attempt(false,awayFinish);
        // Occasional corner / offside / penalty award.
        if (rng() < 0.014) pushCorner(minute, rng() < pBias);
        const offsideSide = rng() < pBias;
        const trap=tactics.offsideTrap && (offsideSide?awayId:homeId)===game.teamId;
        if (rng() < (trap?0.025:0.015)) {
          const rows = offsideSide ? homeRows : awayRows;
          const team = offsideSide ? homeTeam : awayTeam;
          const caught = pickRow(rows, scorerWeight);
          restart(!offsideSide);
          if (caught) caught.rating -= 1;
          events.push({
            minute, type: "chance", teamId: offsideSide ? homeId : awayId,
            playerId: caught ? caught.id : null, stat: "offside", kind: "offside",
            text: `Caught Offside — ${caught ? caught.name : team.name} (${team.name}) is flagged by the assistant referee.`
          });
        }
        if (rng() < 0.0012) {
          const penSide = rng() < pBias;
          const team = penSide ? homeTeam : awayTeam;
          const taker=setPieceTaker(penSide,"penaltyTakerId",scorerWeight);
          if (taker) {
            events.push({
              minute, type: "chance", teamId: penSide ? homeId : awayId,
              stat: "penalty", kind: "penalty", playerId:taker.id,
              text: `PENALTY to ${team.name}! The referee points to the spot.`
            });
            if (rng() < 0.68) pushGoal(minute, penSide, taker);
            else pushShotOn(minute, penSide,taker);
          }
        }
        // Fouls / free kicks and live card decisions.
        for (const isHome of [true, false]) {
          const aggr = clamp((isHome?homeAggression:awayAggression)+(isHome===homeManager?intensity:0),0,2);
          const foulP = 0.015 + aggr * 0.004 + Math.max(0, Number(referee.rating) || 0) * 0.0004;
          if (rng() >= foulP) continue;
          const teamId = isHome ? homeId : awayId;
          const team = isHome ? homeTeam : awayTeam;
          const oppTeam = isHome ? awayTeam : homeTeam;
          const rows = isHome ? homeRows : awayRows;
          const oppRows = isHome ? awayRows : homeRows;
          const stats = isHome ? homeStats : awayStats;
          const oppStats = isHome ? awayStats : homeStats;
          stats.fouls++;
          oppStats.freeKicks++;
          const offender = pickRow(rows, anyWeight);
          const victim = pickRow(oppRows, scorerWeight);
          const taker=setPieceTaker(!isHome,"fkTakerId",assistWeight);
          restart(!isHome,taker?.id);
          const foulWords = ["Trips", "Fouls", "Pushes", "Holds"];
          const foulWord = foulWords[rint(foulWords.length)];
          events.push({
            minute, type: "chance", teamId: isHome ? awayId : homeId,
            playerId: victim ? victim.id : null, takerId:taker?.id, stat: "freekick", kind: "foul",
            foulWord, offenderId: offender ? offender.id : null, offenderTeamId: teamId,
            text: `${foulWord} — ${offender ? offender.name : team.name}. Free kick to ${oppTeam.name}.`
          });
          const cardThreshold = 0.12 + (Number(referee.rating) || 0) * 0.006 + aggr * 0.04;
          if (offender && rng() < cardThreshold) {
            if (offender.yellow >= 1) {
              offender.red = 1;
              offender.rating -= 3;
              stats.red++;
              events.push({
                minute, type: "red", teamId, playerId: offender.id, stat: "red",
                text: `RED CARD! ${offender.name} (${team.name}) is sent off.`
              });
            } else {
              offender.yellow++;
              offender.rating -= 1;
              stats.yellow++;
              events.push({
                minute, type: "yellow", teamId, playerId: offender.id, stat: "yellow",
                text: `Yellow card for ${offender.name} (${team.name}).`
              });
            }
          }
        }
        // Injuries are rolled per side over the match (FUN_00095694 assists).
        for (const isHome of [true, false]) {
          if (rng() >= 0.0012) continue;
          const rows = isHome ? homeRows : awayRows;
          const pool = rows.filter(available);
          if (!pool.length) continue;
          const p = pool[rint(pool.length)];
          p.injured = 1;
          p.rating -= 2;
          p.condition = clamp(p.condition - 10, 10, 100);
          const stats = isHome ? homeStats : awayStats;
          stats.injuries++;
          events.push({
            minute, type: "injury", teamId: isHome ? homeId : awayId,
            playerId: p.id, stat: "injury",
            text: `${p.name} picks up an injury and leaves the field.`
          });
        }
      }

      elapsed=target;
      const allHome=homeManager?homeRows.concat(retired):homeRows;
      const allAway=homeManager?awayRows:awayRows.concat(retired);
      let homeFramesTotal = 0;
      for (const f of possessionFrames) homeFramesTotal += f;
      const possHome = elapsed?Math.round(100*homeFramesTotal/(elapsed*4)):50;
      homeStats.possession = possHome;
      awayStats.possession = 100 - possHome;
      const homeGoals = allHome.reduce((s, r) => s + r.goals, 0);
      const awayGoals = allAway.reduce((s, r) => s + r.goals, 0);

      const tied=decisive && homeGoals-awayGoals+(tie.carry||0)===0;
      if (elapsed===90 && tied) {
        endMinute=120;
        result.extraTime=true;
        result.regulation=[homeGoals,awayGoals];
      }
      if (elapsed===endMinute) {
        scaleMatchRatings(allHome,allAway,homeGoals,awayGoals);
        if (tied) result.pens=shootout(rng);
      }
      const finalizeRows = (rows: LiveRow[]) => rows.map(({drain,...r}) => ({
        ...r,
        rating: clamp(Math.round(r.rating), 1, elapsed===endMinute?99:100),
        condition: clamp(Math.round(r.condition-drain*r.minutes/90), 10, 100)
      }));
      // Preserve event order within each minute, including penalties and cards.
      const snapshot: LiveResult = Object.assign(result,{
        homeId,
        awayId,
        homeName: homeTeam.name,
        awayName: awayTeam.name,
        homeGoals,
        awayGoals,
        xgHome: Math.round(expectedHome * 100) / 100,
        xgAway: Math.round(expectedAway * 100) / 100,
        referee,
        events,
        stats: { home: homeStats, away: awayStats },
        ratings: { home: finalizeRows(allHome), away: finalizeRows(allAway) },
        live: true as const,
        possessionFrames
      });
      if (elapsed===endMinute) finished=snapshot;
      return snapshot;
    }
    return {advance};
  }

  return { simulateLiveMatch, createLiveMatch };
}
