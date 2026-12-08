import { describe, expect, it } from 'vitest';
import { fillMatchOutcomes, outcomeDayKeys, outcomeWindowStart } from './matchOutcomeDays';

describe('match outcome days', () => {
  it('builds UTC day keys oldest first, including today', () => {
    const now = Date.parse('2026-12-08T18:00:00.000Z');
    expect(outcomeDayKeys(now, 3)).toEqual(['2026-12-06', '2026-12-07', '2026-12-08']);
    expect(outcomeWindowStart(outcomeDayKeys(now, 3)).toISOString()).toBe(
      '2026-12-06T00:00:00.000Z',
    );
  });

  it('keeps an empty day and ignores rows outside the window', () => {
    const filled = fillMatchOutcomes(
      ['2026-12-07', '2026-12-08'],
      [
        { date: '2026-12-07', status: 'FINISHED', count: 2 },
        { date: '2026-12-07', status: 'ABANDONED', count: 5 },
        { date: '2026-12-08', status: 'IN_PROGRESS', count: 1 },
        { date: '2026-12-01', status: 'ABANDONED', count: 9 },
        { date: '2026-12-08', status: 'OTHER', count: 4 },
      ],
    );
    expect(filled).toEqual([
      { date: '2026-12-07', finished: 2, abandoned: 5, inProgress: 0 },
      { date: '2026-12-08', finished: 0, abandoned: 0, inProgress: 1 },
    ]);
  });
});
