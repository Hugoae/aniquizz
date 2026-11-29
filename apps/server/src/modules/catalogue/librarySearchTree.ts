import { prisma, type Prisma } from '@aniquizz/database';
import type {
  LibraryBrowseParams,
  LibraryFranchiseGroup,
  LibrarySong,
  LibraryTreeResponse,
} from '@aniquizz/shared';
import {
  capNestedSongs,
  catalogueSearchText,
  librarySearchRank,
  orderByLibrarySearch,
} from '@aniquizz/shared';
import { logger } from '../../utils/logger';
import { browseSongsByLikedRecent } from './libraryBrowse';
import { buildFranchiseGroupsBatch, ORPHAN_FRANCHISE_LABEL } from './libraryFranchiseGroups';
import {
  MAX_PAGE_SIZE,
  applyDiscoveredToGroups,
  applyLikedToGroups,
  buildSongFilter,
  emptyLibraryTreeResponse,
  resolveUserSongFlags,
} from './librarySongQuery';

const SEARCH_PAGE_SIZE = 24;

const countSongsInGroup = (group: LibraryFranchiseGroup): number =>
  group.animes.reduce((sum, anime) => sum + anime.songCount, 0);

/** Liked-recent still pages songs. A text query must not: one franchise, once, full count. */
const groupSongsIntoTree = (songs: LibrarySong[]): LibraryFranchiseGroup[] => {
  const franchiseMap = new Map<string, LibraryFranchiseGroup>();

  for (const song of songs) {
    const key = song.franchise ? String(song.franchise.id) : 'orphan';
    let group = franchiseMap.get(key);
    if (!group) {
      group = {
        id: song.franchise?.id ?? null,
        name: song.franchise?.name ?? ORPHAN_FRANCHISE_LABEL,
        genres: song.franchise?.genres ?? [],
        animes: [],
        songCount: 0,
      };
      franchiseMap.set(key, group);
    }

    let animeGroup = group.animes.find((anime) => anime.id === song.anime.id);
    if (!animeGroup) {
      animeGroup = {
        id: song.anime.id,
        name: song.anime.name,
        coverImage: song.anime.coverImage,
        coverColor: song.anime.coverColor,
        seasonYear: song.anime.seasonYear,
        format: song.anime.format,
        siteUrl: song.anime.siteUrl,
        popularity: song.anime.popularity,
        songs: [],
        songCount: 0,
      };
      group.animes.push(animeGroup);
    }
    animeGroup.songs.push(song);
  }

  return [...franchiseMap.values()].map((group) => {
    group.animes = group.animes.map((anime) => {
      const capped = capNestedSongs(anime.songs);
      return { ...anime, songs: capped.songs, songCount: capped.songCount };
    });
    group.songCount = countSongsInGroup(group);
    return group;
  });
};

export const browseLibrarySearchTree = async (
  opts: LibraryBrowseParams,
  userId?: string | null,
): Promise<LibraryTreeResponse> => {
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const pageSize = Math.min(
    Math.max(1, Math.floor(opts.pageSize ?? SEARCH_PAGE_SIZE)),
    MAX_PAGE_SIZE,
  );
  const sort = opts.sort ?? 'franchise';

  if (sort === 'liked_recent') {
    if (!userId) return emptyLibraryTreeResponse(page, pageSize, 'search');
    const flat = await browseSongsByLikedRecent(opts, userId, page, pageSize);
    return {
      groups: groupSongsIntoTree(flat.songs),
      pagination: flat.pagination,
      totalSongs: flat.pagination.totalItems,
      view: 'search',
    };
  }

  const text = catalogueSearchText(opts.q);
  const songFilter = await buildSongFilter(opts, userId);
  const franchiseWhere: Prisma.FranchiseWhereInput = {
    animes: { some: { songs: { some: songFilter } } },
  };
  const orphanWhere: Prisma.AnimeWhereInput = {
    franchiseId: null,
    songs: { some: songFilter },
  };

  const [franchises, orphanCount, totalSongs] = await Promise.all([
    prisma.franchise.findMany({
      where: franchiseWhere,
      select: { id: true, name: true, genres: true, maxPopularity: true },
    }),
    prisma.anime.count({ where: orphanWhere }),
    prisma.song.count({ where: songFilter }),
  ]);

  const ranked = orderByLibrarySearch(
    [
      ...franchises.map((franchise) => ({
        id: franchise.id as number | null,
        name: franchise.name,
        genres: franchise.genres,
        popularity: franchise.maxPopularity,
      })),
      ...(orphanCount > 0
        ? [{ id: null, name: ORPHAN_FRANCHISE_LABEL, genres: [] as string[], popularity: 0 }]
        : []),
    ],
    text,
    sort,
  );
  const slice = ranked.slice((page - 1) * pageSize, page * pageSize);
  const groups = await buildFranchiseGroupsBatch(
    slice.flatMap((item) =>
      item.id == null ? [] : [{ id: item.id, name: item.name, genres: item.genres }],
    ),
    slice.some((item) => item.id == null),
    songFilter,
    sort,
    new Set(),
  );
  const byId = new Map(groups.map((group) => [group.id, group]));
  const ordered = slice.flatMap((item) => {
    const group = byId.get(item.id);
    return group ? [group] : [];
  });

  if (text) {
    for (const group of ordered) {
      group.animes.sort((left, right) => {
        const rank = librarySearchRank(left.name, text) - librarySearchRank(right.name, text);
        if (rank !== 0) return rank;
        if (sort === 'popularity' && left.popularity !== right.popularity) {
          return right.popularity - left.popularity;
        }
        return left.name.localeCompare(right.name, 'fr');
      });
    }
  }

  if (userId && ordered.length) {
    try {
      const songIds = ordered.flatMap((group) =>
        group.animes.flatMap((anime) => anime.songs.map((song) => song.id)),
      );
      const flags = await resolveUserSongFlags(userId, songIds);
      applyDiscoveredToGroups(ordered, flags.discovered);
      applyLikedToGroups(ordered, flags.liked);
    } catch (error) {
      logger.warn('[Library] Failed to resolve user song flags for search tree', 'Library', error);
    }
  }

  return {
    groups: ordered,
    view: 'tree',
    totalSongs,
    pagination: {
      page,
      pageSize,
      totalItems: ranked.length,
      totalPages: Math.max(1, Math.ceil(ranked.length / pageSize)),
    },
  };
};
