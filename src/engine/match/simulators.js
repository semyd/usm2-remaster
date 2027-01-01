import { TEAM_BY_ID } from "../database";
import { riggedSide } from "../club/phone";
import { createInstantSimulator } from "./instant";
import { createLiveSimulator } from "./live";
import { teamPower } from "../players/lineup";
import { ensureTeamState } from "../players/registry";

const matchContext = { teamPower, TEAM_BY_ID, ensureTeamState, riggedSide };
const simulateMatch = createInstantSimulator(matchContext);
const { simulateLiveMatch, createLiveMatch } = createLiveSimulator(matchContext);

export { simulateMatch, createLiveMatch, simulateLiveMatch };
