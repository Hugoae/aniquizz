import { prisma, type Prisma } from '@aniquizz/database';
import type { LibraryBrowseParams, LibrarySort, LibraryTreeResponse } from '@aniquizz/shared';
import { logger } from '../../utils/logger';
import { buildFranchiseGroupsBatch, ORPHAN_FRANCHISE_LABEL } from './libraryFranchiseGroups';
import { browseLibrarySearchTree } from './librarySearchTree';
import {
  MAX_PAGE_SIZE,
  applyDiscoveredToGroups,
  applyLikedToGroups,
  buildSongFilter,
  emptyLibraryTreeResponse,
  resolveUserSongFlags,
  shouldReturnEmptyPersonalBrowse,
} from './librarySongQuery';

const TREE_PAGE_SIZE = 20;

type FranchiseRow = { id: number; name: string; genres: string[] };

const franchiseOrderBy = (sort: LibrarySort): Prisma.FranchiseOrderByWithRelationInput => {
  if (sort === 'franchise_desc') return { name: 'desc' };
  return { name: 'asc' };
};

/** Popularity rank via denormalized Franchise.maxPopularity (SQL, not a full JS load). */
const countFranchisesAbovePopularity = (
  franchiseWhere: Prisma.FranchiseWhereInput,
  minExclusive: number,
): Promise<number> =>
  prisma.franchise.count({
    where: { ...franchiseWhere, maxPopularity: { gt: minExclusive } },
  });

const fetchFranchiseSliceByPopularity = async (
  franchiseWhere: Prisma.FranchiseWhereInput,
  skip: number,
  take: number,
): Promise<FranchiseRow[]> => {
  if (take <= 0) return [];
  return prisma.franchise.findMany({
    where: franchiseWhere,
    orderBy: [{ maxPopularity: 'desc' }, { name: 'asc' }],
    skip,
    take,
    select: { id: true, name: true, genres: true },
  });
};

const computeOrphanRank = async (
  sort: LibrarySort,
  songFilter: Prisma.SongWhereInput,
  franchiseWhere: Prisma.FranchiseWhereInput,
): Promise<number> => {
  const orphanAgg = await prisma.anime.aggregate({
    where: { franchiseId: null, songs: { some: songFilter } },
    _max: { popularity: true },
  });
  const orphanMaxPop = orphanAgg._max.popularity ?? 0;

  if (sort === 'popularity') {
    return countFranchisesAbovePopularity(franchiseWhere, orphanMaxPop);
  }
  if (sort === 'franchise_desc') {
    return prisma.franchise.count({
      where: { ...franchiseWhere, name: { gt: ORPHAN_FRANCHISE_LABEL } },
    });
  }
  return prisma.franchise.count({
    where: { ...franchiseWhere, name: { lt: ORPHAN_FRANCHISE_LABEL } },
  });
};

const fetchFranchiseSlice = async (
  franchiseWhere: Prisma.FranchiseWhereInput,
  songFilter: Prisma.SongWhereInput,
  sort: LibrarySort,
  skip: number,
  take: number,
): Promise<FranchiseRow[]> => {
  if (sort === 'popularity') {
    return fetchFranchiseSliceByPopularity(franchiseWhere, skip, take);
  }
  if (take <= 0) return [];
  return prisma.franchise.findMany({
    where: franchiseWhere,
    orderBy: franchiseOrderBy(sort),
    skip,
    take,
    select: { id: true, name: true, genres: true },
  });
};

export const browseLibraryTree = async (
  opts: LibraryBrowseParams,
  userId?: string | null,
): Promise<LibraryTreeResponse> => {
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const pageSize = Math.min(
    Math.max(1, Math.floor(opts.pageSize ?? TREE_PAGE_SIZE)),
    MAX_PAGE_SIZE,
  );

  if (shouldReturnEmptyPersonalBrowse(opts, userId)) {
    return emptyLibraryTreeResponse(
      page,
      pageSize,
      opts.sort === 'liked_recent' ? 'search' : 'tree',
    );
  }

  const q = opts.q?.trim();
  if (q) return browseLibrarySearchTree(opts, userId);
  const sort = opts.sort ?? 'franchise';
  const songFilter = await buildSongFilter(opts, userId);

  const franchiseWhere: Prisma.FranchiseWhereInput = {
    animes: { some: { songs: { some: songFilter } } },
  };

  const orphanAnimeWhere: Prisma.AnimeWhereInput = {
    franchiseId: null,
    songs: { some: songFilter },
  };

  const [orphanCount, franchiseTotal, totalSongs, orphanRank] = await Promise.all([
    prisma.anime.count({ where: orphanAnimeWhere }),
    prisma.franchise.count({ where: franchiseWhere }),
    prisma.song.count({ where: songFilter }),
    prisma.anime
      .count({ where: orphanAnimeWhere })
      .then(async (count) =>
        count > 0 ? computeOrphanRank(sort, songFilter, franchiseWhere) : -1,
      ),
  ]);

  const hasOrphan = orphanCount > 0;
  const totalGroups = franchiseTotal + (hasOrphan ? 1 : 0);
  const totalPages = Math.max(1, Math.ceil(totalGroups / pageSize));
  const start = (page - 1) * pageSize;

  let franchiseSkip = start;
  if (hasOrphan && start > orphanRank) franchiseSkip -= 1;

  let franchiseTake = pageSize;
  let includeOrphan = false;
  if (hasOrphan && start <= orphanRank && start + pageSize > orphanRank) {
    includeOrphan = true;
    franchiseTake -= 1;
  }

  const franchises = await fetchFranchiseSlice(
    franchiseWhere,
    songFilter,
    sort,
    franchiseSkip,
    franchiseTake,
  );

  const groups = await buildFranchiseGroupsBatch(
    franchises,
    includeOrphan,
    songFilter,
    sort,
    new Set(),
  );

  if (userId && groups.length) {
    try {
      const songIds = groups.flatMap((g) => g.animes.flatMap((a) => a.songs.map((s) => s.id)));
      const flags = await resolveUserSongFlags(userId, songIds);
      applyDiscoveredToGroups(groups, flags.discovered);
      applyLikedToGroups(groups, flags.liked);
    } catch (e) {
      logger.warn('[Library] Failed to resolve user song flags for tree', 'Library', e);
    }
  }

  return {
    groups,
    view: 'tree',
    pagination: {
      page,
      pageSize,
      totalItems: totalGroups,
      totalPages,
    },
    totalSongs,
  };
};
