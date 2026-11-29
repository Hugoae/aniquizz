import { prisma, type Prisma } from '@aniquizz/database';
import type {
  LibraryAnimeGroup,
  LibraryAnimesResponse,
  LibrarySongSearchRank,
  LibrarySongsResponse,
  LibrarySort,
} from '@aniquizz/shared';
import { compareLibrarySongSearch, orderByLibrarySearch } from '@aniquizz/shared';
import { logger } from '../../utils/logger';
import {
  animeBrowseSelect,
  countSongsByAnimeId,
  mapRowsWithUserFlags,
  resolveUserSongFlags,
  songSelect,
} from './librarySongQuery';

const emptySongs = (page: number, pageSize: number, totalItems: number): LibrarySongsResponse => ({
  songs: [],
  pagination: {
    page,
    pageSize,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
  },
});

/** Songs whose title, artist, anime, or franchise best matches the query come first. */
export const browseSongsRanked = async (
  where: Prisma.SongWhereInput,
  text: string,
  sort: LibrarySort,
  page: number,
  pageSize: number,
  userId?: string | null,
): Promise<LibrarySongsResponse> => {
  const matches = await prisma.song.findMany({
    where,
    select: {
      id: true,
      title: true,
      artist: true,
      likeCount: true,
      songType: true,
      sequence: true,
      anime: {
        select: {
          name: true,
          popularity: true,
          franchise: { select: { name: true } },
        },
      },
    },
  });

  const ranked: Array<LibrarySongSearchRank & { id: number }> = matches.map((song) => ({
    id: song.id,
    title: song.title,
    artist: song.artist,
    likeCount: song.likeCount,
    songType: song.songType,
    sequence: song.sequence,
    animeName: song.anime.name,
    popularity: song.anime.popularity,
    franchiseName: song.anime.franchise?.name ?? '',
  }));
  ranked.sort((left, right) => compareLibrarySongSearch(left, right, text, sort));

  const pageIds = ranked.slice((page - 1) * pageSize, page * pageSize).map((song) => song.id);
  if (!pageIds.length) return emptySongs(page, pageSize, ranked.length);

  const rows = await prisma.song.findMany({
    where: { id: { in: pageIds } },
    select: songSelect,
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const ordered = pageIds.flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });

  let discovered = new Set<number>();
  let liked = new Set<number>();
  if (userId && ordered.length) {
    try {
      const flags = await resolveUserSongFlags(
        userId,
        ordered.map((row) => row.id),
      );
      discovered = flags.discovered;
      liked = flags.liked;
    } catch (error) {
      logger.warn('[Library] Failed to resolve user song flags for ranked songs', 'Library', error);
    }
  }

  return {
    songs: mapRowsWithUserFlags(ordered, discovered, liked),
    pagination: {
      page,
      pageSize,
      totalItems: ranked.length,
      totalPages: Math.max(1, Math.ceil(ranked.length / pageSize)),
    },
  };
};

/** Animes whose own name, or their franchise name, best matches the query come first. */
export const browseAnimesRanked = async (
  animeWhere: Prisma.AnimeWhereInput,
  songFilter: Prisma.SongWhereInput,
  text: string,
  sort: LibrarySort,
  page: number,
  pageSize: number,
  userId?: string | null,
): Promise<LibraryAnimesResponse> => {
  const [matches, totalSongs] = await Promise.all([
    prisma.anime.findMany({
      where: animeWhere,
      select: {
        id: true,
        name: true,
        popularity: true,
        franchise: { select: { name: true } },
      },
    }),
    prisma.song.count({ where: songFilter }),
  ]);

  const ranked = orderByLibrarySearch(
    matches.map((anime) => ({
      id: anime.id,
      name: anime.name,
      popularity: anime.popularity,
      franchiseName: anime.franchise?.name ?? '',
    })),
    text,
    sort,
    (anime) => [anime.name, anime.franchiseName],
  );
  const pageItems = ranked.slice((page - 1) * pageSize, page * pageSize);
  const pagination = {
    page,
    pageSize,
    totalItems: ranked.length,
    totalPages: Math.max(1, Math.ceil(ranked.length / pageSize)),
  };
  if (!pageItems.length) return { animes: [], pagination, totalSongs };

  const animes = await prisma.anime.findMany({
    where: { id: { in: pageItems.map((anime) => anime.id) } },
    select: animeBrowseSelect(songFilter),
  });
  const byId = new Map(animes.map((anime) => [anime.id, anime]));
  const ordered = pageItems.flatMap((item) => {
    const anime = byId.get(item.id);
    return anime ? [anime] : [];
  });

  const songCountByAnime = await countSongsByAnimeId(
    ordered.map((anime) => anime.id),
    songFilter,
  );
  const nestedRows = ordered.flatMap((anime) => anime.songs);
  let discovered = new Set<number>();
  let liked = new Set<number>();
  if (userId && nestedRows.length) {
    try {
      const flags = await resolveUserSongFlags(
        userId,
        nestedRows.map((song) => song.id),
      );
      discovered = flags.discovered;
      liked = flags.liked;
    } catch (error) {
      logger.warn(
        '[Library] Failed to resolve user song flags for ranked animes',
        'Library',
        error,
      );
    }
  }

  const groups: LibraryAnimeGroup[] = ordered
    .map((anime) => ({
      id: anime.id,
      name: anime.name,
      coverImage: anime.coverImage,
      coverColor: anime.coverColor,
      seasonYear: anime.seasonYear,
      format: anime.format,
      siteUrl: anime.siteUrl,
      popularity: anime.popularity,
      songs: mapRowsWithUserFlags(anime.songs, discovered, liked),
      songCount: songCountByAnime.get(anime.id) ?? anime.songs.length,
    }))
    .filter((anime) => anime.songs.length > 0);

  return { animes: groups, pagination, totalSongs };
};
