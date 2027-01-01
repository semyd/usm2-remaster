import { teamById } from "../database";
import { divisionOf } from "../competitions/leagues";
import { ensurePlayerState } from "./registry";
import { calculateValue, PLAYER_EVAL } from "./pricing";

function evaluatePlayer(player, game, stateOverride) {
  if (!player) return null;
  const state = stateOverride || (game ? ensurePlayerState(game, player.id) : null);
  const club = Number(player.club);
  const team = club >= 0 ? teamById(club) : null;
  const division = team && Number(team.division) !== 255 ? divisionOf(game, club) : undefined;
  return calculateValue(player, state, team, division);
}

export { evaluatePlayer, PLAYER_EVAL };
