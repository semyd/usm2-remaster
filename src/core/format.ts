export function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso || "");
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${days[d.getUTCDay()]} ${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatMoney(amount: number) {
  return "£" + Math.round(Number(amount) || 0).toLocaleString("en-GB");
}
// FUN_0002d390 / old FUN_0002cb80: truncate an integer to the given number
// of leading significant decimal digits (e.g. 172250 with 2 -> 170000).
export function roundSignificant(value: number, digits: number) {
  let v = Math.trunc(Number(value) || 0);
  const threshold = Math.pow(10, digits);
  if (Math.abs(v) < threshold) return v;
  let count = 0;
  while (Math.abs(v) >= threshold) {
    v = Math.trunc(v / 10);
    count++;
  }
  for (let i = 0; i < count; i++) v *= 10;
  return v;
}
