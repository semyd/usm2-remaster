import type { Team } from "./engine/match/types";
import type { Footballer } from "./engine/transfers/types";

interface Database {
  teams: (Team & {division: number; stadium: string; nickname: string; manager: string; byte244: number})[];
  players: (Footballer & {age: number})[];
  coaches: {id: number; role: string; age: number; name: string; ability: number; grade: string}[];
  adverts: {id: number; name: string; values: number[]; groupA: number[]; groupB: number[]}[];
}

declare global {
  interface Window {
    USM2_DATA?: Database;
    USM2_GROUND?: {templates: string[]};
    USM2Engine: Record<string, unknown> | null;
    Buffer?: {from(text: string, encoding: "base64"): Uint8Array};
  }
}
