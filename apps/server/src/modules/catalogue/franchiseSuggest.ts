import { prisma } from '@aniquizz/database';
import { librarySearchRank } from '@aniquizz/shared';

const SUGGEST_LIMIT = 8;
/** Popularity pool before the prefix rank. The franchise table is small. */
const SUGGEST_POOL = 40;

/** 0 = name starts with the query, 1 = a later word does, 2 = the letters appear inside. */
export function franchiseSuggestionRank(name: string, query: string): number {
  return Math.min(librarySearchRank(name, query), 2);
}

/**
 * Franchises whose name contains the query and that still have a playable opening or ending.
 * One indexed-enough read, then a rank of at most 40 names. No song rows, no fuzzy scan.
 */
export async function searchPlayableFranchises(
  query: string,
): Promise<Array<{ id: number; name: string }>> {
  const term = query.trim();
  if (term.length < 2 || term.length > 80) return [];

  const rows = await prisma.franchise.findMany({
    where: {
      name: { contains: term, mode: 'insensitive' },
      animes: {
        some: {
          songs: {
            some: { downloadStatus: 'COMPLETED', songType: { in: ['OP', 'ED'] } },
          },
        },
      },
    },
    select: { id: true, name: true, maxPopularity: true },
    orderBy: [{ maxPopularity: 'desc' }, { name: 'asc' }],
    take: SUGGEST_POOL,
  });

  return rows
    .sort((left, right) => {
      const rank =
        franchiseSuggestionRank(left.name, term) - franchiseSuggestionRank(right.name, term);
      if (rank !== 0) return rank;
      if (right.maxPopularity !== left.maxPopularity)
        return right.maxPopularity - left.maxPopularity;
      return left.name.localeCompare(right.name);
    })
    .slice(0, SUGGEST_LIMIT)
    .map(({ id, name }) => ({ id, name }));
}
