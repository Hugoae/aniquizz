import { prisma, type Prisma } from '@aniquizz/database';
import {
  bracketRealDuelTotal,
  currentOpenDuel,
  storedBracketFiltersSchema,
  type BracketDuelView,
  type BracketFilters,
  type BracketSongView,
  type BracketState,
  type BracketSummary,
} from '@aniquizz/shared';
import { toPlaybackUrl } from '../../lib/mediaPlaybackUrl';
import { logger } from '../../utils/logger';

const FALLBACK_FILTERS: BracketFilters = {
  scope: 'catalogue',
  songTypes: [],
  difficulties: [],
  watched: false,
};

const songInclude = {
  include: {
    anime: {
      select: {
        id: true,
        name: true,
        coverImage: true,
        coverColor: true,
        siteUrl: true,
        format: true,
        season: true,
        seasonYear: true,
        franchise: { select: { name: true } },
      },
    },
  },
} satisfies Prisma.SongDefaultArgs;

const bracketInclude = {
  champion: songInclude,
  reserve: {
    where: { consumed: false },
    include: { song: songInclude },
  },
  duels: {
    orderBy: [{ round: 'asc' as const }, { indexInRound: 'asc' as const }],
    include: { songA: songInclude, songB: songInclude },
  },
} satisfies Prisma.SongBracketInclude;

type BracketRow = Prisma.SongBracketGetPayload<{ include: typeof bracketInclude }>;
type SongRow = NonNullable<BracketRow['champion']>;

const readFilters = (value: Prisma.JsonValue): BracketFilters => {
  const parsed = storedBracketFiltersSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  logger.warn('Stored bracket filters could not be read', 'Bracket');
  return FALLBACK_FILTERS;
};

const toSong = (song: SongRow, playback: boolean): BracketSongView => ({
  id: song.id,
  title: song.title,
  artist: song.artist,
  songType: song.songType,
  sequence: song.sequence,
  episodeRange: song.episodeRange,
  difficulty: song.difficulty,
  animeId: song.anime.id,
  animeName: song.anime.name,
  franchiseName: song.anime.franchise?.name ?? null,
  coverImage: song.anime.coverImage,
  coverColor: song.anime.coverColor,
  siteUrl: song.anime.siteUrl,
  format: song.anime.format,
  season: song.anime.season,
  seasonYear: song.anime.seasonYear,
  playbackUrl: playback && song.videoKey ? toPlaybackUrl(song.videoKey) : null,
  unavailable: song.videoKey.length === 0,
});

const presentRow = (row: BracketRow): BracketState => {
  const filters = readFilters(row.filters);
  const currentRef = currentOpenDuel(row.duels);
  const playbackIds = new Set<number>();
  if (currentRef) {
    playbackIds.add(currentRef.songAId);
    if (currentRef.songBId != null) playbackIds.add(currentRef.songBId);
  }

  const duels: BracketDuelView[] = row.duels.map((duel) => ({
    id: duel.id,
    round: duel.round,
    indexInRound: duel.indexInRound,
    bye: duel.bye,
    winnerSongId: duel.winnerSongId,
    songA: toSong(duel.songA, playbackIds.has(duel.songAId)),
    songB: duel.songB ? toSong(duel.songB, playbackIds.has(duel.songB.id)) : null,
  }));

  const current = currentRef ? (duels.find((duel) => duel.id === currentRef.id) ?? null) : null;
  const completedDuels = row.duels.filter((duel) => !duel.bye && duel.winnerSongId != null).length;

  return {
    id: row.id,
    status: row.status,
    revision: row.revision,
    frameSize: row.frameSize,
    byeCount: row.byeCount,
    variety: row.variety,
    filters,
    realDuels: bracketRealDuelTotal(row.frameSize, row.byeCount),
    completedDuels,
    current,
    duels,
    // The winner screen replays this song. Earlier songs stay without a URL.
    champion: row.champion ? toSong(row.champion, true) : null,
    reserve: row.reserve.map((entry) => toSong(entry.song, false)),
    countsTowardAggregates: row.countsTowardAggregates,
    testBracket: row.testBracket,
    createdAt: row.createdAt.toISOString(),
  };
};

export const presentOwned = async (id: string, ownerId: string): Promise<BracketState | null> => {
  const row = await prisma.songBracket.findFirst({
    where: { id, ownerId },
    include: bracketInclude,
  });
  if (!row) return null;
  return presentRow(row);
};

const LIST_LIMIT = 5;

const listInclude = {
  champion: { select: { title: true } },
  duels: { where: { bye: false, winnerSongId: { not: null } }, select: { id: true } },
} as const;

export const listOwnedBrackets = async (ownerId: string): Promise<BracketSummary[]> => {
  const active = await prisma.songBracket.findMany({
    where: { ownerId, status: 'IN_PROGRESS' },
    orderBy: { updatedAt: 'desc' },
    take: LIST_LIMIT,
    include: listInclude,
  });
  const room = LIST_LIMIT - active.length;
  const rest =
    room > 0
      ? await prisma.songBracket.findMany({
          where: { ownerId, status: { not: 'IN_PROGRESS' } },
          orderBy: { updatedAt: 'desc' },
          take: room,
          include: listInclude,
        })
      : [];
  const rows = [...active, ...rest].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  return rows.map((row) => ({
    id: row.id,
    status: row.status,
    frameSize: row.frameSize,
    byeCount: row.byeCount,
    filters: readFilters(row.filters),
    championTitle: row.champion?.title ?? null,
    completedDuels: row.duels.length,
    realDuels: bracketRealDuelTotal(row.frameSize, row.byeCount),
    countsTowardAggregates: row.countsTowardAggregates,
    testBracket: row.testBracket,
    revision: row.revision,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
};
