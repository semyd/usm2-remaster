export function shootout(rng: () => number) {
  let home=0,away=0;
  const kicks: boolean[]=[];
  function kick() {
    const scored=rng()<0.75;
    kicks.push(scored);
    return Number(scored);
  }
  for(let i=0;i<5;i++) {
    home+=kick();
    if(home>away+5-i || away>home+4-i) break;
    away+=kick();
    if(Math.abs(home-away)>4-i) break;
  }
  while(home===away) { home+=kick(); away+=kick(); }
  return {home,away,kicks};
}
