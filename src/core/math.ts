export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export function truncDiv(a: number, b: number) {
  return Math.trunc(a / b);
}
