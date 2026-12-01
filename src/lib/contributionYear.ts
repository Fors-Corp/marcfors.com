/** Trailing 365 calendar days, inclusive of today UTC. Same window as the CV clause. */
export function sumTrailingYear(
  days: readonly { date: string; count: number }[],
  today = new Date(),
): number {
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 364);
  const startIso = start.toISOString().slice(0, 10);
  const endIso = end.toISOString().slice(0, 10);
  return days
    .filter((day) => day.date >= startIso && day.date <= endIso && Number.isSafeInteger(day.count) && day.count >= 0)
    .reduce((sum, day) => sum + day.count, 0);
}
