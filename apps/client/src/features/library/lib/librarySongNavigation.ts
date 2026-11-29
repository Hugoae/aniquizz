import type {
  LibraryAnimesResponse,
  LibraryBrowseParams,
  LibraryBrowseView,
  LibraryDifficulty,
  LibraryDiscoveredFilter,
  LibraryFranchiseGroup,
  LibraryLikedFilter,
  LibrarySong,
  LibrarySongType,
  LibrarySongsResponse,
  LibrarySort,
  LibraryTreeResponse,
} from '@aniquizz/shared';
import { LIBRARY_ANIME_SONGS_PAGE_SIZE } from '@aniquizz/shared';

export type LibrarySongNavigationScope = 'results' | 'anime' | 'franchise';

export interface LibrarySongNavigationContext {
  key: string;
  scope: LibrarySongNavigationScope;
  params: LibraryBrowseParams;
  page: number;
  pageSize: number;
  totalPages: number;
  currentResponse?: LibrarySongsResponse;
}

export interface LibrarySongNavigationSource {
  view: LibraryBrowseView;
  searchMode: boolean;
  query: string;
  page: number;
  pageSize: number;
  totalPages: number;
  animeId: number | null;
  sort: LibrarySort;
  songTypes: LibrarySongType[];
  difficulties: LibraryDifficulty[];
  discovered: LibraryDiscoveredFilter | '';
  liked: LibraryLikedFilter | '';
  songs: LibrarySongsResponse | null;
  animes: LibraryAnimesResponse | null;
  tree: LibraryTreeResponse | null;
}

function songListResponse(
  songs: LibrarySong[],
  pagination: LibrarySongsResponse['pagination'],
): LibrarySongsResponse {
  return { songs, pagination };
}

function treeSongs(tree: LibraryTreeResponse): LibrarySong[] {
  return tree.groups.flatMap((group) => group.animes.flatMap((anime) => anime.songs));
}

function getSongIndex(songs: LibrarySong[], songId: number): number {
  return songs.findIndex((candidate) => candidate.id === songId);
}

function makeContext(
  scope: LibrarySongNavigationScope,
  params: LibraryBrowseParams,
  page: number,
  pageSize: number,
  totalPages: number,
  currentResponse?: LibrarySongsResponse,
): LibrarySongNavigationContext {
  const keyParams = { ...params };
  delete keyParams.page;
  delete keyParams.pageSize;

  return {
    key: JSON.stringify([scope, keyParams, pageSize]),
    scope,
    params: { ...params, page, pageSize },
    page,
    pageSize,
    totalPages,
    currentResponse,
  };
}

function baseSongParams(source: LibrarySongNavigationSource): LibraryBrowseParams {
  return {
    q: source.animeId ? undefined : source.query || undefined,
    songType: source.songTypes.length ? source.songTypes : undefined,
    difficulty: source.difficulties.length ? source.difficulties : undefined,
    discovered: source.discovered || undefined,
    liked: source.liked || undefined,
    view: 'songs',
  };
}

function animeScope(
  song: LibrarySong,
  source: LibrarySongNavigationSource,
  page = 1,
  currentResponse?: LibrarySongsResponse,
  totalSongs?: number,
): LibrarySongNavigationContext {
  const pageSize = LIBRARY_ANIME_SONGS_PAGE_SIZE;
  return makeContext(
    'anime',
    {
      ...baseSongParams(source),
      animeId: song.anime.id,
      sort: source.sort,
    },
    page,
    pageSize,
    Math.max(1, Math.ceil((totalSongs ?? pageSize) / pageSize)),
    currentResponse,
  );
}

function findFranchiseGroup(
  groups: LibraryFranchiseGroup[],
  franchiseId: number,
): LibraryFranchiseGroup | undefined {
  return groups.find((group) => group.id === franchiseId);
}

export function createLibrarySongNavigationContext(
  song: LibrarySong,
  source: LibrarySongNavigationSource,
): LibrarySongNavigationContext {
  if (source.view === 'songs' && source.animeId) {
    return animeScope(
      song,
      source,
      source.page,
      source.songs ?? undefined,
      source.songs?.pagination.totalItems,
    );
  }

  if (source.view === 'songs' || (source.view === 'franchise' && source.searchMode)) {
    const currentResponse =
      source.view === 'songs'
        ? (source.songs ?? undefined)
        : source.tree
          ? songListResponse(treeSongs(source.tree), source.tree.pagination)
          : undefined;
    const pageSize = currentResponse?.pagination.pageSize ?? source.pageSize;
    return makeContext(
      'results',
      {
        ...baseSongParams(source),
        sort: source.sort,
      },
      source.page,
      pageSize,
      source.totalPages,
      currentResponse,
    );
  }

  if (source.view === 'anime') {
    const anime = source.animes?.animes.find((candidate) => candidate.id === song.anime.id);
    const songIndex = anime ? getSongIndex(anime.songs, song.id) : -1;
    const page = Math.floor(Math.max(songIndex, 0) / LIBRARY_ANIME_SONGS_PAGE_SIZE) + 1;
    return animeScope(song, source, page, undefined, anime?.songCount);
  }

  const franchiseId = song.franchise?.id;
  const group = franchiseId
    ? findFranchiseGroup(source.tree?.groups ?? [], franchiseId)
    : undefined;
  if (!group) return animeScope(song, source);

  const animeIndex = group.animes.findIndex((anime) => anime.id === song.anime.id);
  const anime = animeIndex >= 0 ? group.animes[animeIndex] : undefined;
  const songIndex = anime ? getSongIndex(anime.songs, song.id) : -1;
  const offsetBeforeAnime = group.animes
    .slice(0, Math.max(animeIndex, 0))
    .reduce((total, entry) => total + entry.songCount, 0);
  const offset = offsetBeforeAnime + Math.max(songIndex, 0);
  const pageSize = LIBRARY_ANIME_SONGS_PAGE_SIZE;
  const page = Math.floor(offset / pageSize) + 1;

  return makeContext(
    'franchise',
    {
      ...baseSongParams(source),
      franchiseId,
      sort: source.sort,
    },
    page,
    pageSize,
    Math.max(1, Math.ceil(group.songCount / pageSize)),
  );
}
