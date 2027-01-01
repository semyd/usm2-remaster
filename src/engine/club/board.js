import { clamp } from "../../core/math";
import { ensureGame } from "../career/save";
import { getSquad, ensurePlayerState } from "../players/registry";

// Five original board/fan confidence meters (chairmanOpinion,
// staffMorale, financialStability, fanMorale, jobSecurity). Updated each
// match week from results, the balance sheet and club morale.
function boardConfidenceMetrics(game) {
  ensureGame(game);
  return game.confidence;
}

function getBoardConfidence(game) {
  const c = boardConfidenceMetrics(game);
  return Math.round((c.chairmanOpinion + c.staffMorale + c.financialStability + c.fanMorale + c.jobSecurity) / 5);
}

function updateBoardConfidence(game, outcome) {
  ensureGame(game);
  const c = game.confidence;
  const result = outcome ? outcome.outcome : "D";
  const gf = outcome ? outcome.gf : 0;
  const ga = outcome ? outcome.ga : 0;
  const margin = (gf - ga);
  const chairDelta = result === "W" ? 2 : result === "L" ? -2 : 0;
  const fanDelta = result === "W" ? 1.5 + Math.min(1, Math.max(0, margin) * 0.25)
    : result === "L" ? -1.5 - Math.min(1, Math.max(0, -margin) * 0.25) : 0;
  c.chairmanOpinion = clamp(Math.round((c.chairmanOpinion + chairDelta) * 10) / 10, 0, 100);
  c.fanMorale = clamp(Math.round((c.fanMorale + fanDelta) * 10) / 10, 0, 100);
  c.staffMorale = clamp(Math.round((c.staffMorale + (result === "W" ? 0.8 : result === "L" ? -0.8 : 0.2)) * 10) / 10, 0, 100);
  const balance = Number(game.finances && game.finances.balance) || 0;
  const target = clamp(50 + balance / 20000, 0, 100);
  c.financialStability = clamp(Math.round((c.financialStability * 0.95 + target * 0.05) * 10) / 10, 0, 100);
  c.jobSecurity = clamp(Math.round((c.chairmanOpinion * 0.60 + c.fanMorale * 0.20 + c.financialStability * 0.20) * 10) / 10, 0, 100);
}

// Team talk choices affect squad confidence and player form/condition.
function applyTeamTalk(game, choice) {
  ensureGame(game);
  const c = game.confidence;
  const squad = getSquad(game.teamId, 30, game);
  if (choice === "encourage") {
    c.staffMorale = clamp(Math.round((c.staffMorale + 3) * 10) / 10, 0, 100);
    c.fanMorale = clamp(Math.round((c.fanMorale + 1) * 10) / 10, 0, 100);
    for (const p of squad) {
      const st = ensurePlayerState(game, p.id);
      st.form = clamp(Math.round((Number(st.form != null ? st.form : 50) + 1.5) * 10) / 10, 0, 100);
    }
  } else if (choice === "calm") {
    c.staffMorale = clamp(Math.round((c.staffMorale + 1) * 10) / 10, 0, 100);
    for (const p of squad) {
      const st = ensurePlayerState(game, p.id);
      st.condition = clamp(Math.round((Number(st.condition) || 100) + 2), 10, 100);
    }
  } else {
    c.staffMorale = clamp(Math.round((c.staffMorale - 1) * 10) / 10, 0, 100);
    c.chairmanOpinion = clamp(Math.round((c.chairmanOpinion + 0.5) * 10) / 10, 0, 100);
    for (const p of squad) {
      const st = ensurePlayerState(game, p.id);
      st.form = clamp(Math.round((Number(st.form != null ? st.form : 50) - 1) * 10) / 10, 0, 100);
    }
  }
  return c;
}

function applyJournalistAnswer(game, answer) {
  ensureGame(game);
  const c = game.confidence;
  const text = String(answer || "").toLowerCase();
  let fanDelta = 1;
  let chairDelta = 0;
  if (/no comment|none|stupid|don't know|crap|outta/.test(text)) { fanDelta = -2; chairDelta = -1; }
  else if (/great|character|deserved|best|proud|delighted|confident|support/.test(text)) { fanDelta = 2; chairDelta = 1; }
  c.fanMorale = clamp(Math.round((c.fanMorale + fanDelta) * 10) / 10, 0, 100);
  c.chairmanOpinion = clamp(Math.round((c.chairmanOpinion + chairDelta) * 10) / 10, 0, 100);
  return c;
}

export { updateBoardConfidence, applyTeamTalk, applyJournalistAnswer, boardConfidenceMetrics,
  getBoardConfidence };
