import type { Role } from "../../models/player";

// Shared identity used as the key for both passing and scoring decisions.
export interface MatchRow {
  id: number;
  role: Role;
}
