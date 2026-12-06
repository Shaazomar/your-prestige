/**
 * A headline count, rounded down so it stays true as stock moves:
 * 4,834 → "4,800+", 287 → "280+", 82 → "82". Small numbers stay exact.
 * For counts of what a visitor has just searched or filtered, show the exact
 * number instead.
 */
export function approxCount(n: number): string {
  if (n < 100) return n.toLocaleString("en-IN");
  const step = n < 1000 ? 10 : 100;
  return `${(Math.floor(n / step) * step).toLocaleString("en-IN")}+`;
}
