import { describe, expect, it } from 'vitest';
import {
  bracketRealDuelTotal,
  bracketRoundKind,
  buildBracketPreview,
  buildOpeningPlan,
  currentOpenDuel,
  latestDecidedDuel,
  previewContainsOffer,
  rngFromSeed,
  roundWinners,
  separateAnimePairs,
  visibleBracketOffers,
  type BracketCandidate,
  type BracketDuelRef,
} from './bracket';

const songs = (
  count: number,
  animeOf: (index: number) => number = (index) => index + 1,
): BracketCandidate[] =>
  Array.from({ length: count }, (_, index) => ({ id: index + 1, animeId: animeOf(index) }));

const stable = (): number => 0.999999;

describe('buildBracketPreview', () => {
  it('offers a 64-song frame with 15 byes for 49 songs, plus a subset and an outside fill', () => {
    const preview = buildBracketPreview(49, 64);
    expect(preview.belowMin).toBe(false);
    expect(preview.aboveMax).toBe(false);
    expect(preview.canIncludeAll).toBe(true);
    expect(preview.offers).toEqual([
      { kind: 'draw', frameSize: 8 },
      { kind: 'draw', frameSize: 16 },
      { kind: 'draw', frameSize: 32 },
      {
        kind: 'byes',
        frameSize: 64,
        songCount: 49,
        byeCount: 15,
        realDuels: 17,
      },
      { kind: 'expand', frameSize: 64, insideCount: 49, outsideCount: 15 },
    ]);
    expect(bracketRealDuelTotal(64, 15)).toBe(48);
  });

  it('keeps the include-all bye offer when the selected size already fits inside the pool', () => {
    const visible = visibleBracketOffers(buildBracketPreview(49, 16));
    expect(visible.draw).toEqual({ kind: 'draw', frameSize: 16 });
    expect(visible.byes?.byeCount).toBe(15);
    expect(visible.expand).toBeNull();
  });

  it('only offers an outside fill below 8 songs', () => {
    const visible = visibleBracketOffers(buildBracketPreview(5, 16));
    expect(visible.draw).toBeNull();
    expect(visible.byes).toBeNull();
    expect(visible.expand).toEqual({
      kind: 'expand',
      frameSize: 16,
      insideCount: 5,
      outsideCount: 11,
    });
    expect(buildBracketPreview(5, 16).belowMin).toBe(true);
  });

  it('allows a 256 draw when the pool is larger and refuses to include every song', () => {
    const preview = buildBracketPreview(400, 256);
    expect(preview.aboveMax).toBe(true);
    expect(preview.canIncludeAll).toBe(false);
    expect(preview.offers.map((offer) => offer.kind)).toEqual([
      'draw',
      'draw',
      'draw',
      'draw',
      'draw',
      'draw',
    ]);
    expect(visibleBracketOffers(preview).draw?.frameSize).toBe(256);
  });

  it('does not invent byes when the pool is already a frame', () => {
    const preview = buildBracketPreview(16, 16);
    expect(preview.offers).toEqual([
      { kind: 'draw', frameSize: 8 },
      { kind: 'draw', frameSize: 16 },
    ]);
    expect(previewContainsOffer(preview, { kind: 'draw', frameSize: 8 })).toBe(true);
  });
});

describe('buildOpeningPlan', () => {
  it('gives 49 songs 15 first-round byes and 17 real opening duels', () => {
    const plan = buildOpeningPlan(
      songs(49, (index) => (index % 7) + 1),
      64,
      true,
      stable,
    );
    expect(plan.pairs.filter((pair) => pair.bye)).toHaveLength(15);
    expect(plan.pairs.filter((pair) => !pair.bye)).toHaveLength(17);
    expect(plan.slots).toHaveLength(49);
    expect(new Set(plan.slots.map((slot) => slot.songId)).size).toBe(49);
    expect(
      plan.pairs.every((pair) => (pair.bye ? pair.songBId == null : pair.songBId != null)),
    ).toBe(true);
  });

  it('keeps the same songs and splits opening pairs by anime when it can', () => {
    const pool = songs(8, (index) => Math.floor(index / 2) + 1);
    const plan = buildOpeningPlan(pool, 8, true, stable);
    expect(new Set(plan.slots.map((slot) => slot.songId))).toEqual(
      new Set(pool.map((song) => song.id)),
    );
    const playing = plan.pairs.filter((pair) => !pair.bye);
    for (const pair of playing) {
      const left = pool.find((song) => song.id === pair.songAId);
      const right = pool.find((song) => song.id === pair.songBId);
      expect(left?.animeId).not.toBe(right?.animeId);
    }
  });

  it('still pairs songs when every song is the same anime', () => {
    const plan = buildOpeningPlan(
      songs(8, () => 4),
      8,
      true,
      stable,
    );
    expect(plan.pairs).toHaveLength(4);
  });

  it('does not change the draw when variety is off', () => {
    const pool = songs(8, () => 1);
    const plan = buildOpeningPlan(pool, 8, false, stable);
    expect(plan.slots.map((slot) => slot.songId)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('repeats a seeded shuffle', () => {
    const pool = songs(16);
    const rng = () => rngFromSeed('bracket-seed');
    const left = buildOpeningPlan(pool, 16, false, rng());
    const right = buildOpeningPlan(pool, 16, false, rng());
    expect(left.slots).toEqual(right.slots);
  });
});

describe('separateAnimePairs', () => {
  it('pairs distinct animes first', () => {
    const ordered = separateAnimePairs([
      { id: 1, animeId: 1 },
      { id: 2, animeId: 1 },
      { id: 3, animeId: 2 },
      { id: 4, animeId: 2 },
    ]);
    expect(ordered.partial).toBe(false);
    expect(ordered.songs.map((song) => song.id)).toEqual([1, 3, 2, 4]);
  });
});

describe('duel progression', () => {
  const duels: BracketDuelRef[] = [
    { round: 0, indexInRound: 0, winnerSongId: 1, bye: false },
    { round: 0, indexInRound: 1, winnerSongId: null, bye: false },
    { round: 0, indexInRound: 2, winnerSongId: 9, bye: true },
  ];

  it('ignores byes when finding the open duel and the latest choice', () => {
    expect(currentOpenDuel(duels)?.indexInRound).toBe(1);
    expect(latestDecidedDuel(duels)?.winnerSongId).toBe(1);
  });

  it('waits for every duel in the round before publishing winners', () => {
    expect(roundWinners(duels, 0)).toBeNull();
    const ready = duels.map((duel) =>
      duel.indexInRound === 1 ? { ...duel, winnerSongId: 4 } : duel,
    );
    expect(roundWinners(ready, 0)).toEqual([1, 4, 9]);
  });
});

describe('bracketRoundKind', () => {
  it('names the last three rounds of a 16-song frame', () => {
    expect(bracketRoundKind(0, 16)).toBe('early');
    expect(bracketRoundKind(1, 16)).toBe('quarter');
    expect(bracketRoundKind(2, 16)).toBe('semi');
    expect(bracketRoundKind(3, 16)).toBe('final');
  });
});
