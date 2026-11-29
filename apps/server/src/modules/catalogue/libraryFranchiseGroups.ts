import { prisma, type Prisma } from '@aniquizz/database';
import type { LibraryAnimeGroup, LibraryFranchiseGroup, LibrarySort } from '@aniquizz/shared';
import {
  animeBrowseSelect,
  animeOrderBy,
  countSongsByAnimeId,
  mapLibrarySong,
} from './librarySongQuery';

export const ORPHAN_FRANCHISE_LABEL = 'Sans franchise';

type FranchiseRow = { id: number; name: string; genres: string[] };

const countSongsInGroup = (group: LibraryFranchiseGroup): number =>
  group.animes.reduce((sum, anime) => sum + anime.songCount, 0);

export const buildFranchiseGroupsBatch = async (
  franchiseRows: FranchiseRow[],
  includeOrphan: boolean,
  songFilter: Prisma.SongWhereInput,
  sort: LibrarySort,
  discovered: Set<number>,
): Promise<LibraryFranchiseGroup[]> => {
  const franchiseIds = franchiseRows.map((franchise) => franchise.id);
  const animeOr: Prisma.AnimeWhereInput[] = [];
  if (franchiseIds.length) animeOr.push({ franchiseId: { in: franchiseIds } });
  if (includeOrphan) animeOr.push({ franchiseId: null });
  if (!animeOr.length) return [];

  const animes = await prisma.anime.findMany({
    where: { OR: animeOr, songs: { some: songFilter } },
    orderBy: animeOrderBy(sort),
    select: animeBrowseSelect(songFilter),
  });
  if (!animes.length) return [];

  const songCountByAnime = await countSongsByAnimeId(
    animes.map((anime) => anime.id),
    songFilter,
  );

  const animesByFranchise = new Map<number | 'orphan', LibraryAnimeGroup[]>();
  for (const anime of animes) {
    const animeSongs = anime.songs.map((row) => mapLibrarySong(row, discovered.has(row.id)));
    if (!animeSongs.length) continue;
    const key: number | 'orphan' = anime.franchiseId ?? 'orphan';
    const group: LibraryAnimeGroup = {
      id: anime.id,
      name: anime.name,
      coverImage: anime.coverImage,
      coverColor: anime.coverColor,
      seasonYear: anime.seasonYear,
      format: anime.format,
      siteUrl: anime.siteUrl,
      popularity: anime.popularity,
      songs: animeSongs,
      songCount: songCountByAnime.get(anime.id) ?? animeSongs.length,
    };
    const list = animesByFranchise.get(key) ?? [];
    list.push(group);
    animesByFranchise.set(key, list);
  }

  const groups: LibraryFranchiseGroup[] = [];

  if (includeOrphan) {
    const orphanAnimes = animesByFranchise.get('orphan') ?? [];
    if (orphanAnimes.length) {
      const orphanGroup: LibraryFranchiseGroup = {
        id: null,
        name: ORPHAN_FRANCHISE_LABEL,
        genres: [],
        animes: orphanAnimes,
        songCount: 0,
      };
      orphanGroup.songCount = countSongsInGroup(orphanGroup);
      groups.push(orphanGroup);
    }
  }

  for (const franchise of franchiseRows) {
    const franchiseAnimes = animesByFranchise.get(franchise.id) ?? [];
    if (!franchiseAnimes.length) continue;
    const group: LibraryFranchiseGroup = {
      id: franchise.id,
      name: franchise.name,
      genres: franchise.genres,
      animes: franchiseAnimes,
      songCount: 0,
    };
    group.songCount = countSongsInGroup(group);
    groups.push(group);
  }

  return groups;
};
