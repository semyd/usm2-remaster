export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Original USM2 RNG (FUN_0009c94c / full FUN_0009d920): a 32-bit LFSR-like
// state with 7..31 or 15..31 shifts depending on the requested range.
// The DOS routine takes EAX=range and returns EDX = state % range.
export function createOriginalRng(seed: number) {
  let state = (Number(seed) >>> 0) || 0x6D2B79F5;
  function nextRange(range: number) {
    const n = Math.trunc(Number(range) || 0);
    if (n <= 0) return 0;
    const start = n < 256 ? 7 : 15;
    for (let i = start; i < 32; i++) {
      if ((state & 1) === 0) {
        state = state >>> 1;
      } else {
        state = ((state >>> 1) | 0x40000000) >>> 0;
      }
      if ((state & 8) !== 0) state = (state ^ 0x40000000) >>> 0;
    }
    const signed = state | 0;
    return ((signed % n) + n) % n;
  }
  const rng = () => nextRange(65536) / 65536;
  rng.int = nextRange;
  rng.getState = () => state >>> 0;
  rng.setState = (value: number) => { state = (Number(value) >>> 0) || 1; };
  return rng;
}

export function hashSeed(teamId: number, seed: number) {
  return (((seed == null ? 19960817 : seed) >>> 0) ^ Math.imul(teamId + 1, 2654435761)) >>> 0;
}
