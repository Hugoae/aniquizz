import type { LibrarySongType, LibrarySort } from './library';

export interface CatalogueSearchTokens {
  /** Remaining free-text after OP/ED/INSERT tokens are stripped. */
  text: string;
  songType: LibrarySongType | null;
  sequence: number | null;
}

/**
 * Labels shown in the library (`OP1`, `ED5`). Last type token wins.
 * Standalone "in" is never INSERT — only `in1` / `insert`.
 */
const TYPE_TOKEN_RE =
  /\b(?:openings?|endings?|inserts?|op|ed)(?:[\s._-]*(\d{1,2}))?\b|\bin(\d{1,2})\b/gi;

const songTypeFromMatch = (raw: string): LibrarySongType => {
  const lower = raw.trim().toLowerCase();
  if (lower.startsWith('ending')) return 'ED';
  if (lower.startsWith('opening')) return 'OP';
  if (lower.startsWith('insert') || /^in\d/.test(lower)) return 'INSERT';
  if (lower.startsWith('ed')) return 'ED';
  return 'OP';
};

/** Parse `bleach ED5`, `naruto op 1`, `ED3` into anime text + type/sequence filters. */
export function parseCatalogueSearchQuery(raw: string): CatalogueSearchTokens {
  let songType: LibrarySongType | null = null;
  let sequence: number | null = null;
  const tokenRe = new RegExp(TYPE_TOKEN_RE.source, 'gi');
  const text = raw
    .replace(tokenRe, (match, typeSeq: string | undefined, inSeq: string | undefined) => {
      songType = songTypeFromMatch(match);
      const seqRaw = typeSeq ?? inSeq;
      sequence = seqRaw ? Number.parseInt(seqRaw, 10) : null;
      if (sequence != null && !Number.isFinite(sequence)) sequence = null;
      return ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { text, songType, sequence };
}

/** Free text used to rank names. Type tokens such as `OP1` are not part of the name. */
export function catalogueSearchText(raw: string | undefined): string {
  return parseCatalogueSearchQuery(raw ?? '').text.trim();
}

/**
 * How closely a name matches a library query.
 * 0 starts with it, 1 a later word does, 2 the letters sit inside, 3 no match.
 */
export function librarySearchRank(name: string, query: string): number {
  const label = name.toLocaleLowerCase();
  const term = query.trim().toLocaleLowerCase();
  if (!term) return 3;
  if (label.startsWith(term)) return 0;
  if (label.includes(` ${term}`)) return 1;
  if (label.includes(term)) return 2;
  return 3;
}

/** Best rank among the names that identify one result (title, anime, franchise). */
export function bestLibrarySearchRank(names: readonly string[], query: string): number {
  let best = 3;
  for (const name of names) {
    if (!name) continue;
    const rank = librarySearchRank(name, query);
    if (rank < best) best = rank;
    if (best === 0) return 0;
  }
  return best;
}

export interface LibrarySongSearchRank {
  title: string;
  artist: string;
  likeCount: number;
  songType: string;
  sequence: number;
  animeName: string;
  popularity: number;
  franchiseName: string;
}

/** Relevance first, then the selected catalogue sort. Stable when both are equal. */
export function orderByLibrarySearch<T extends { name: string; popularity: number }>(
  items: readonly T[],
  query: string,
  sort: LibrarySort,
  namesFor: (item: T) => readonly string[] = (item) => [item.name],
): T[] {
  const decorated = items.map((item, index) => ({
    item,
    index,
    rank: bestLibrarySearchRank(namesFor(item), query),
  }));
  decorated.sort((left, right) => {
    if (left.rank !== right.rank) return left.rank - right.rank;
    const bySort = compareLibrarySearchTie(left.item, right.item, sort);
    if (bySort !== 0) return bySort;
    return left.index - right.index;
  });
  return decorated.map((entry) => entry.item);
}

export function compareLibrarySongSearch(
  left: LibrarySongSearchRank,
  right: LibrarySongSearchRank,
  query: string,
  sort: LibrarySort,
): number {
  const rank =
    bestLibrarySearchRank([left.title, left.artist, left.animeName, left.franchiseName], query) -
    bestLibrarySearchRank([right.title, right.artist, right.animeName, right.franchiseName], query);
  if (rank !== 0) return rank;
  switch (sort) {
    case 'title':
      return left.title.localeCompare(right.title, 'fr') || left.sequence - right.sequence;
    case 'anime':
      return (
        left.animeName.localeCompare(right.animeName, 'fr') ||
        left.songType.localeCompare(right.songType) ||
        left.sequence - right.sequence
      );
    case 'popularity':
      return (
        right.popularity - left.popularity ||
        left.songType.localeCompare(right.songType) ||
        left.sequence - right.sequence
      );
    case 'likes':
      return left.likeCount === right.likeCount
        ? left.title.localeCompare(right.title, 'fr')
        : right.likeCount - left.likeCount;
    case 'franchise_desc':
      return (
        right.franchiseName.localeCompare(left.franchiseName, 'fr') ||
        left.animeName.localeCompare(right.animeName, 'fr') ||
        left.sequence - right.sequence
      );
    default:
      return (
        left.franchiseName.localeCompare(right.franchiseName, 'fr') ||
        left.animeName.localeCompare(right.animeName, 'fr') ||
        left.songType.localeCompare(right.songType) ||
        left.sequence - right.sequence
      );
  }
}

function compareLibrarySearchTie(
  left: { name: string; popularity: number },
  right: { name: string; popularity: number },
  sort: LibrarySort,
): number {
  if (sort === 'popularity' || sort === 'likes') {
    if (left.popularity !== right.popularity) return right.popularity - left.popularity;
  }
  if (sort === 'franchise_desc') return right.name.localeCompare(left.name, 'fr');
  return left.name.localeCompare(right.name, 'fr');
}

/**
 * Combine a UI type filter with a type token from the query.
 * `null` = no type constraint. `[]` = impossible (e.g. library OP + query ED5).
 */
export function resolveCatalogueSongTypes(
  selected: readonly LibrarySongType[] | undefined,
  parsed: LibrarySongType | null,
): LibrarySongType[] | null {
  if (!parsed) return selected?.length ? [...selected] : null;
  if (!selected?.length) return [parsed];
  return selected.includes(parsed) ? [parsed] : [];
}
