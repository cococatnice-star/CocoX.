/** Whole days from `now` (local time) to the next December 25th; 0 on Christmas Day. */
export function daysUntilChristmas(now: Date): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let christmas = new Date(now.getFullYear(), 11, 25);
  if (today.getTime() > christmas.getTime()) christmas = new Date(now.getFullYear() + 1, 11, 25);
  return Math.round((christmas.getTime() - today.getTime()) / 86_400_000);
}

export function christmasCountdownLabel(now: Date): string {
  const days = daysUntilChristmas(now);
  if (days === 0) return "Merry Christmas!";
  return days === 1 ? "1 day until Christmas" : `${days} days until Christmas`;
}
