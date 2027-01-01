import type { RatingRow } from "../match/types";

type Row = RatingRow & { substitute?: boolean };
interface Ratings { home: Row[]; away: Row[] }
// Keep the compact array order used in saves. Older saves only have individual totals.
interface History {
  record?: number[];
  previousTotals?: number[];
  recent?: number[][];
  leftClub?: boolean;
  apps?: number;
  subs?: number;
  goals?: number;
  assists?: number;
  mom?: number;
  form?: number;
  yellow?: number;
  red?: number;
}

function seasonRecord(st: History) {
  if (st.record) return st.record;
  const apps=st.apps||0;
  return [apps,st.subs||0,st.goals||0,st.assists||0,st.mom||0,
    (st.form||0)*apps,st.yellow||0,st.red||0];
}

function addRecord(a: number[], b?: number[]) {
  return a.map((n,i)=>n+(b?.[i]||0));
}

export function recordRatings(ratings: Ratings | undefined, stateFor: (id: number) => History) {
  if (!ratings) return;
  const rows=[...ratings.home,...ratings.away];
  if (!rows.length) return;
  const best=rows.reduce((a,b)=>a.rating>=b.rating?a:b);
  for (const row of rows) {
    const st=stateFor(row.id);
    st.record=addRecord(seasonRecord(st),[1,Number(!!row.substitute),row.goals,row.assists,
      Number(row===best),row.rating,row.yellow,row.red]);
  }
}

export function archivePlayer(st: History, season: number) {
  const current=seasonRecord(st);
  if (!current[0] || st.leftClub) return;
  st.previousTotals=addRecord(current,st.previousTotals);
  st.recent=[[season,...current],...(st.recent||[]).slice(0,2)];
  st.record=current.map(()=>0);
}

export function playerHistory(game: {playerState: Record<number, History>}, id: number) {
  const st=game.playerState[id]||{};
  const current=seasonRecord(st);
  function summary([apps,subs,goals,assists,mom,ratings,yellow,red]: number[]) {
    return {apps,subs,goals,assists,mom,performance:apps?Math.round(ratings/apps):null,yellow,red};
  }
  return {current:summary(current),career:summary(addRecord(current,st.previousTotals)),
    recent:(st.recent||[]).map(([season,...row])=>({season,...summary(row)}))};
}
