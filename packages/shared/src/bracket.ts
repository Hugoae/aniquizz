import { z } from 'zod';

/** Personal song bracket (stage 1). Community votes and the team tiebreak are not part of this module. */

export const BRACKET_FRAME_SIZES = [8, 16, 32, 64, 128, 256] as const;
export type BracketFrameSize = (typeof BRACKET_FRAME_SIZES)[number];

export const BRACKET_EXCERPT_MS = 15_000;
export const BRACKET_MIN_SONGS = 8;
export const BRACKET_MAX_SONGS = 256;
export const BRACKET_MAX_IN_PROGRESS = 3;
export const BRACKET_MAX_CREATES_PER_DAY = 100;
export const BRACKET_MAX_FRANCHISES = 12;
export const BRACKET_CREATE_WINDOW_MS = 24 * 60 * 60 * 1000;
export const BRACKET_RESERVE_SIZE = 4;
/** Future staff top. A choice is stored when it is made and kept if the bracket is deleted. Player screens do not show a rate. */
export const BRACKET_PUBLIC_ACCOUNT_THRESHOLD = 30;

const SONG_TYPES = ['OP', 'ED', 'INSERT'] as const;
const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;

export type BracketSongType = (typeof SONG_TYPES)[number];
export type BracketDifficulty = (typeof DIFFICULTIES)[number];
export type BracketScope = 'catalogue' | 'franchise' | 'anime';
export type BracketStatus = 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
export type BracketListError = 'no_list' | 'anilist_blocked';

export interface BracketFilters {
  scope: BracketScope;
  /** Legacy single franchise. New brackets store `franchiseIds`. */
  franchiseId?: number;
  franchiseIds?: number[];
  /** Names aligned with `franchiseIds`. Display only. */
  franchiseLabels?: string[];
  animeId?: number;
  /** Display snapshot stored with the bracket. Ignored on create. */
  label?: string;
  songTypes: BracketSongType[];
  difficulties: BracketDifficulty[];
  watched: boolean;
}

/** One franchise or several. A stored bracket may still carry only `franchiseId`. */
export function bracketFranchiseIds(filters: {
  franchiseId?: number;
  franchiseIds?: readonly number[];
}): number[] {
  const listed = filters.franchiseIds ?? [];
  if (listed.length > 0) return [...new Set(listed)];
  return filters.franchiseId !== undefined ? [filters.franchiseId] : [];
}

export interface BracketCandidate {
  id: number;
  animeId: number;
}

export type BracketOffer =
  | { kind: 'draw'; frameSize: BracketFrameSize }
  | {
      kind: 'byes';
      frameSize: BracketFrameSize;
      songCount: number;
      byeCount: number;
      realDuels: number;
    }
  | {
      kind: 'expand';
      frameSize: BracketFrameSize;
      insideCount: number;
      outsideCount: number;
    };

export interface BracketPreview {
  eligible: number;
  requested: BracketFrameSize;
  offers: BracketOffer[];
  canIncludeAll: boolean;
  aboveMax: boolean;
  belowMin: boolean;
  listError: BracketListError | null;
}

/** Shape for a later staff ranking. Not sent on the player or share payload. */
export interface BracketSongStat {
  won: number;
  entered: number;
  accounts: number;
  visible: boolean;
}

export interface BracketSongView {
  id: number;
  title: string;
  artist: string;
  songType: BracketSongType;
  difficulty: BracketDifficulty;
  sequence: number;
  episodeRange: string | null;
  animeId: number;
  animeName: string;
  franchiseName: string | null;
  coverImage: string | null;
  coverColor: string | null;
  siteUrl: string | null;
  format: string | null;
  season: string | null;
  seasonYear: number | null;
  playbackUrl: string | null;
  unavailable: boolean;
}

export interface BracketDuelView {
  id: string;
  round: number;
  indexInRound: number;
  bye: boolean;
  winnerSongId: number | null;
  songA: BracketSongView;
  songB: BracketSongView | null;
}

export interface BracketState {
  id: string;
  status: BracketStatus;
  revision: number;
  frameSize: number;
  byeCount: number;
  variety: boolean;
  filters: BracketFilters | null;
  realDuels: number;
  completedDuels: number;
  current: BracketDuelView | null;
  duels: BracketDuelView[];
  champion: BracketSongView | null;
  reserve: BracketSongView[];
  countsTowardAggregates: boolean;
  testBracket: boolean;
  createdAt: string;
}

export interface BracketSummary {
  id: string;
  status: BracketStatus;
  frameSize: number;
  byeCount: number;
  filters: BracketFilters;
  championTitle: string | null;
  completedDuels: number;
  realDuels: number;
  countsTowardAggregates: boolean;
  testBracket: boolean;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

const frameSizeSchema = z
  .number()
  .int()
  .refine((value): value is BracketFrameSize => isBracketFrameSize(value));

const uniqueList = (values: readonly string[]): boolean => new Set(values).size === values.length;

const refineFilters = (
  value: {
    scope: BracketScope;
    franchiseId?: number;
    franchiseIds?: number[];
    animeId?: number;
    songTypes: BracketSongType[];
    difficulties: BracketDifficulty[];
  },
  ctx: z.RefinementCtx,
): void => {
  if (value.scope === 'franchise' && bracketFranchiseIds(value).length === 0) {
    ctx.addIssue({ code: 'custom', path: ['franchiseIds'], message: 'franchise' });
  }
  if (value.scope === 'anime' && value.animeId === undefined) {
    ctx.addIssue({ code: 'custom', path: ['animeId'], message: 'anime' });
  }
  if (!uniqueList(value.songTypes) || !uniqueList(value.difficulties)) {
    ctx.addIssue({ code: 'custom', path: ['songTypes'], message: 'duplicate' });
  }
};

const bracketFiltersObject = z.object({
  scope: z.enum(['catalogue', 'franchise', 'anime']),
  franchiseId: z.number().int().positive().optional(),
  franchiseIds: z.array(z.number().int().positive()).max(BRACKET_MAX_FRANCHISES).optional(),
  animeId: z.number().int().positive().optional(),
  songTypes: z.array(z.enum(SONG_TYPES)).max(3),
  difficulties: z.array(z.enum(DIFFICULTIES)).max(3),
  watched: z.boolean(),
});

export const bracketFiltersSchema = bracketFiltersObject.superRefine(refineFilters);

export const storedBracketFiltersSchema = bracketFiltersObject
  .extend({
    label: z.string().trim().min(1).max(200).optional(),
    franchiseLabels: z
      .array(z.string().trim().min(1).max(120))
      .max(BRACKET_MAX_FRANCHISES)
      .optional(),
  })
  .superRefine(refineFilters);

export const bracketOfferSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('draw'), frameSize: frameSizeSchema }),
  z.object({
    kind: z.literal('byes'),
    frameSize: frameSizeSchema,
    songCount: z.number().int().positive(),
    byeCount: z.number().int().positive(),
    realDuels: z.number().int().nonnegative(),
  }),
  z.object({
    kind: z.literal('expand'),
    frameSize: frameSizeSchema,
    insideCount: z.number().int().nonnegative(),
    outsideCount: z.number().int().positive(),
  }),
]);

export const bracketCreateSchema = z.object({
  filters: bracketFiltersSchema,
  requested: frameSizeSchema,
  offer: bracketOfferSchema,
  variety: z.boolean(),
  test: z.boolean().optional(),
});

export const bracketPreviewSchema = z.object({
  filters: bracketFiltersSchema,
  requested: frameSizeSchema,
});

export const bracketRevisionSchema = z.object({
  revision: z.number().int().nonnegative(),
});

export const bracketChoiceSchema = bracketRevisionSchema.extend({
  songId: z.number().int().positive(),
});

export const isBracketFrameSize = (value: number): value is BracketFrameSize =>
  (BRACKET_FRAME_SIZES as readonly number[]).includes(value);

export const nextFrameAtLeast = (count: number): BracketFrameSize | null =>
  BRACKET_FRAME_SIZES.find((size) => size >= count) ?? null;

export const bracketRealDuelTotal = (frameSize: number, byeCount: number): number =>
  frameSize - 1 - byeCount;

export type BracketRoundKind = 'final' | 'semi' | 'quarter' | 'early';

export const bracketRoundKind = (round: number, frameSize: number): BracketRoundKind => {
  const rounds = Math.log2(frameSize);
  if (!Number.isInteger(rounds) || round < 0 || round >= rounds) return 'early';
  const fromEnd = rounds - 1 - round;
  if (fromEnd === 0) return 'final';
  if (fromEnd === 1) return 'semi';
  if (fromEnd === 2) return 'quarter';
  return 'early';
};

export const buildBracketPreview = (
  eligible: number,
  requested: BracketFrameSize,
  listError: BracketListError | null = null,
): BracketPreview => {
  const offers: BracketOffer[] = [];
  const belowMin = eligible < BRACKET_MIN_SONGS;
  const aboveMax = eligible > BRACKET_MAX_SONGS;

  if (!belowMin) {
    for (const size of BRACKET_FRAME_SIZES) {
      if (size <= eligible) offers.push({ kind: 'draw', frameSize: size });
    }
    if (eligible <= BRACKET_MAX_SONGS && !isBracketFrameSize(eligible)) {
      const frame = nextFrameAtLeast(eligible);
      if (frame) {
        const byeCount = frame - eligible;
        offers.push({
          kind: 'byes',
          frameSize: frame,
          songCount: eligible,
          byeCount,
          realDuels: (eligible - byeCount) / 2,
        });
      }
    }
  }

  if (eligible < requested) {
    offers.push({
      kind: 'expand',
      frameSize: requested,
      insideCount: eligible,
      outsideCount: requested - eligible,
    });
  }

  return {
    eligible,
    requested,
    offers,
    canIncludeAll: eligible >= BRACKET_MIN_SONGS && eligible <= BRACKET_MAX_SONGS,
    aboveMax,
    belowMin,
    listError,
  };
};

export const offersEqual = (left: BracketOffer, right: BracketOffer): boolean => {
  if (left.kind !== right.kind || left.frameSize !== right.frameSize) return false;
  if (left.kind === 'draw' && right.kind === 'draw') return true;
  if (left.kind === 'byes' && right.kind === 'byes') {
    return left.songCount === right.songCount && left.byeCount === right.byeCount;
  }
  if (left.kind === 'expand' && right.kind === 'expand') {
    return left.insideCount === right.insideCount && left.outsideCount === right.outsideCount;
  }
  return false;
};

export const previewContainsOffer = (preview: BracketPreview, offer: BracketOffer): boolean =>
  preview.offers.some((item) => offersEqual(item, offer));

/** Cards the setup screen shows for the size the player currently has selected. */
export const visibleBracketOffers = (
  preview: BracketPreview,
): {
  draw: Extract<BracketOffer, { kind: 'draw' }> | null;
  byes: Extract<BracketOffer, { kind: 'byes' }> | null;
  expand: Extract<BracketOffer, { kind: 'expand' }> | null;
} => ({
  draw:
    preview.offers.find(
      (offer): offer is Extract<BracketOffer, { kind: 'draw' }> =>
        offer.kind === 'draw' && offer.frameSize === preview.requested,
    ) ?? null,
  byes:
    preview.offers.find(
      (offer): offer is Extract<BracketOffer, { kind: 'byes' }> => offer.kind === 'byes',
    ) ?? null,
  expand:
    preview.offers.find(
      (offer): offer is Extract<BracketOffer, { kind: 'expand' }> =>
        offer.kind === 'expand' && offer.frameSize === preview.requested,
    ) ?? null,
});

export const hashSeed = (input: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

export const mulberry32 = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let next = Math.imul(state ^ (state >>> 15), 1 | state);
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next;
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
};

export const rngFromSeed = (seed: string): (() => number) => mulberry32(hashSeed(seed));

export const shuffleInPlace = <T>(items: T[], rng: () => number): T[] => {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    const current = items[index];
    items[index] = items[swap] as T;
    items[swap] = current as T;
  }
  return items;
};

/**
 * Opening pairs should not share an anime when another opponent exists.
 * The song set is unchanged. `partial` means at least one pair still shares an anime.
 */
export const separateAnimePairs = (
  songs: readonly BracketCandidate[],
): { songs: BracketCandidate[]; partial: boolean } => {
  if (songs.length % 2 !== 0) throw new Error('Bracket pairs require an even number of songs.');
  const pool = [...songs];
  const ordered: BracketCandidate[] = [];
  let partial = false;
  while (pool.length >= 2) {
    const left = pool.shift();
    if (!left) break;
    const other = pool.findIndex((song) => song.animeId !== left.animeId);
    if (other < 0) {
      partial = true;
      const right = pool.shift();
      if (!right) break;
      ordered.push(left, right);
    } else {
      const [right] = pool.splice(other, 1);
      if (!right) break;
      ordered.push(left, right);
    }
  }
  return { songs: ordered, partial };
};

export interface OpeningSlot {
  songId: number;
  bye: boolean;
}

export interface OpeningPair {
  songAId: number;
  songBId: number | null;
  bye: boolean;
}

export interface OpeningPlan {
  slots: OpeningSlot[];
  pairs: OpeningPair[];
}

/**
 * Power-of-two frame. Songs that do not fit a pair receive a first-round bye
 * and are ordered after the real pairs. Variety never pulls in extra songs.
 */
export const buildOpeningPlan = (
  songs: readonly BracketCandidate[],
  frameSize: number,
  variety: boolean,
  rng: () => number,
): OpeningPlan => {
  if (!isBracketFrameSize(frameSize)) throw new Error('Bracket frame size is invalid.');
  if (songs.length < 1 || songs.length > frameSize) {
    throw new Error('Bracket song count does not fit the frame.');
  }
  const ids = new Set(songs.map((song) => song.id));
  if (ids.size !== songs.length) throw new Error('Bracket songs must be unique.');

  const shuffled = shuffleInPlace([...songs], rng);
  const byeCount = frameSize - shuffled.length;
  const byeSongs = shuffled.slice(0, byeCount);
  let playing = shuffled.slice(byeCount);
  if (playing.length % 2 !== 0) throw new Error('Bracket draw is not a valid frame.');

  if (variety && playing.length > 0) {
    playing = separateAnimePairs(playing).songs;
  }

  const pairs: OpeningPair[] = [];
  const slots: OpeningSlot[] = [];
  for (let index = 0; index < playing.length; index += 2) {
    const left = playing[index];
    const right = playing[index + 1];
    if (!left || !right) break;
    pairs.push({ songAId: left.id, songBId: right.id, bye: false });
    slots.push({ songId: left.id, bye: false }, { songId: right.id, bye: false });
  }
  for (const bye of byeSongs) {
    pairs.push({ songAId: bye.id, songBId: null, bye: true });
    slots.push({ songId: bye.id, bye: true });
  }
  return { slots, pairs };
};

export interface BracketDuelRef {
  round: number;
  indexInRound: number;
  winnerSongId: number | null;
  bye: boolean;
}

export const currentOpenDuel = <T extends BracketDuelRef>(duels: readonly T[]): T | null => {
  const open = duels.filter((duel) => !duel.bye && duel.winnerSongId == null);
  open.sort((left, right) => left.round - right.round || left.indexInRound - right.indexInRound);
  return open[0] ?? null;
};

export const latestDecidedDuel = <T extends BracketDuelRef>(duels: readonly T[]): T | null => {
  const decided = duels.filter((duel) => !duel.bye && duel.winnerSongId != null);
  decided.sort((left, right) => right.round - left.round || right.indexInRound - left.indexInRound);
  return decided[0] ?? null;
};

/** Winner ids in pair order once every duel in the round has a winner, including byes. */
export const roundWinners = (duels: readonly BracketDuelRef[], round: number): number[] | null => {
  const inRound = duels
    .filter((duel) => duel.round === round)
    .sort((left, right) => left.indexInRound - right.indexInRound);
  if (!inRound.length || inRound.some((duel) => duel.winnerSongId == null)) return null;
  return inRound.map((duel) => duel.winnerSongId as number);
};
