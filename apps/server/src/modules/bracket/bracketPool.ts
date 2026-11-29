import { prisma, type Prisma } from '@aniquizz/database';
import {
  bracketFranchiseIds,
  type BracketCandidate,
  type BracketFilters,
  type BracketListError,
} from '@aniquizz/shared';
import { resolvePlayerCatalogueWithMeta } from '../lists/listResolver';

const songSelect = { id: true, animeId: true } as const;

export interface BracketPool {
  songs: BracketCandidate[];
  listError: BracketListError | null;
}

const watchedConstraint = async (
  userId: string,
  filters: BracketFilters,
): Promise<{ ids: number[] | null; listError: BracketListError | null }> => {
  if (!filters.watched) return { ids: null, listError: null };
  const resolved = await resolvePlayerCatalogueWithMeta(userId);
  if (!resolved.provider) return { ids: [], listError: 'no_list' };
  return {
    ids: resolved.ids,
    listError: resolved.listError ?? null,
  };
};

/** Null means the filters exclude every song before the catalogue is queried. */
export const bracketPoolWhere = (
  filters: BracketFilters,
  watchedIds: number[] | null,
): Prisma.SongWhereInput | null => {
  if (watchedIds && watchedIds.length === 0) return null;

  if (filters.scope === 'anime' && filters.animeId !== undefined) {
    if (watchedIds && !watchedIds.includes(filters.animeId)) return null;
    return {
      downloadStatus: 'COMPLETED',
      animeId: filters.animeId,
      ...(filters.songTypes.length ? { songType: { in: filters.songTypes } } : {}),
      ...(filters.difficulties.length ? { difficulty: { in: filters.difficulties } } : {}),
    };
  }

  const franchiseIds = bracketFranchiseIds(filters);
  if (filters.scope === 'franchise' && franchiseIds.length === 0) return null;

  return {
    downloadStatus: 'COMPLETED',
    ...(filters.scope === 'franchise' ? { anime: { franchiseId: { in: franchiseIds } } } : {}),
    ...(watchedIds ? { animeId: { in: watchedIds } } : {}),
    ...(filters.songTypes.length ? { songType: { in: filters.songTypes } } : {}),
    ...(filters.difficulties.length ? { difficulty: { in: filters.difficulties } } : {}),
  };
};

export const loadBracketPool = async (
  userId: string,
  filters: BracketFilters,
): Promise<BracketPool> => {
  const watched = await watchedConstraint(userId, filters);
  const where = bracketPoolWhere(filters, watched.ids);
  if (!where) return { songs: [], listError: watched.listError };
  const songs = await prisma.song.findMany({ where, select: songSelect });
  return { songs, listError: watched.listError };
};

export const countBracketPool = async (
  userId: string,
  filters: BracketFilters,
): Promise<{ eligible: number; listError: BracketListError | null }> => {
  const watched = await watchedConstraint(userId, filters);
  const where = bracketPoolWhere(filters, watched.ids);
  if (!where) return { eligible: 0, listError: watched.listError };
  const eligible = await prisma.song.count({ where });
  return { eligible, listError: watched.listError };
};

/** Playable songs that were not part of the filtered pool. Used only after an explicit widen. */
export const listOutsideSongs = async (
  excludeIds: readonly number[],
): Promise<BracketCandidate[]> => {
  return prisma.song.findMany({
    where: {
      downloadStatus: 'COMPLETED',
      ...(excludeIds.length ? { id: { notIn: [...excludeIds] } } : {}),
    },
    select: songSelect,
  });
};
