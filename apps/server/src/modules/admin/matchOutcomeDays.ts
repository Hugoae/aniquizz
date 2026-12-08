/**
 * Daily match outcomes for the admin chart. A day key is a UTC calendar date,
 * the same slice the finished-match chart already used.
 */

export interface MatchDayOutcome {
  date: string;
  finished: number;
  abandoned: number;
  inProgress: number;
}

export interface MatchOutcomeRow {
  date: string;
  status: string;
  count: number;
}

const DAY_MS = 86_400_000;

/** Oldest → newest UTC dates, including today. `dayCount` of 1 is today only. */
export function outcomeDayKeys(now: number, dayCount: number): string[] {
  const days = Math.max(1, dayCount);
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(new Date(now - i * DAY_MS).toISOString().slice(0, 10));
  }
  return keys;
}

/** Inclusive lower bound for the oldest day key. */
export function outcomeWindowStart(keys: string[]): Date {
  return new Date(`${keys[0]}T00:00:00.000Z`);
}

export function fillMatchOutcomes(keys: string[], rows: MatchOutcomeRow[]): MatchDayOutcome[] {
  const byDate = new Map<string, MatchDayOutcome>(
    keys.map((date) => [date, { date, finished: 0, abandoned: 0, inProgress: 0 }]),
  );
  for (const row of rows) {
    const bucket = byDate.get(row.date);
    if (!bucket) continue;
    const count = Number(row.count);
    if (!Number.isFinite(count) || count <= 0) continue;
    if (row.status === 'FINISHED') bucket.finished += count;
    else if (row.status === 'ABANDONED') bucket.abandoned += count;
    else if (row.status === 'IN_PROGRESS') bucket.inProgress += count;
  }
  return keys.map((date) => byDate.get(date)!);
}
