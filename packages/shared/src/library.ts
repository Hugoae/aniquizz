// Public music library browse contract (v26.2 / v26.4 views).

export type LibrarySongType = 'OP' | 'ED' | 'INSERT';
export type LibraryDifficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type LibrarySort =
  'franchise' | 'franchise_desc' | 'popularity' | 'anime' | 'title' | 'likes' | 'liked_recent';

/** UI browse layout (URL `view=`). Independent of server `LibraryTreeResponse.view`. */
export type LibraryBrowseView = 'franchise' | 'anime' | 'songs';

export interface LibraryAnimeRef {
  id: number;
  name: string;
  coverImage: string | null;
  coverColor: string | null;
  seasonYear: number | null;
  format: string | null;
  siteUrl: string | null;
  /** AniList popularity score. */
  popularity: number;
}

export interface LibraryFranchiseRef {
  id: number;
  name: string;
  genres: string[];
}

/** Playable catalogue row exposed by GET /library/songs. */
export interface LibrarySong {
  id: number;
  title: string;
  artist: string;
  songType: LibrarySongType;
  sequence: number;
  videoKey: string;
  difficulty: LibraryDifficulty;
  episodeRange: string | null;
  duration: number | null;
  tags: string[];
  anime: LibraryAnimeRef;
  franchise: LibraryFranchiseRef | null;
  /** Present when the caller is authenticated and has heard this song in a match. */
  discovered?: boolean;
  /** Present when the caller is authenticated and liked this song. */
  liked?: boolean;
  /** Total users who liked this song (catalogue-wide). */
  likeCount: number;
}

export interface LibraryPagination {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface LibrarySongsResponse {
  songs: LibrarySong[];
  pagination: LibraryPagination;
  /** True when songs are the profile owner's pinned showcase selection. */
  curated?: boolean;
  /** Total liked songs for the profile owner (may exceed `songs.length`). */
  totalLikes?: number;
  /** False when the owner hid favorites from public viewers. */
  visible?: boolean;
  /** Owner setting: whether favorites appear on the public profile. */
  publicVisible?: boolean;
}

export interface LibraryMetaResponse {
  totalSongs: number;
  totalAnimes: number;
  totalFranchises: number;
  byType: Record<LibrarySongType, number>;
  byDifficulty: Record<LibraryDifficulty, number>;
  /** Present when the caller is authenticated. */
  likedCount?: number;
}

export type LibraryDiscoveredFilter = 'heard' | 'unheard';
export type LibraryLikedFilter = 'liked' | 'unliked';

export interface SongLikeToggleResponse {
  songId: number;
  liked: boolean;
}

export interface SongLikesIdsResponse {
  songIds: number[];
  total: number;
}

/** Ordered song ids pinned for profile showcase (max 5). */
export interface ProfilePinnedSongsResponse {
  songIds: number[];
  /** Present on GET /library/likes/pinned so the pin dialog skips N× song fetches. */
  songs?: LibrarySong[];
}

export interface ProfilePinnedSongsInput {
  songIds: number[];
}

export interface LibraryBrowseParams {
  q?: string;
  songType?: LibrarySongType[];
  difficulty?: LibraryDifficulty[];
  franchiseId?: number;
  animeId?: number;
  sort?: LibrarySort;
  view?: LibraryBrowseView;
  /** Requires auth — filter songs the user has / has not heard in a match. */
  discovered?: LibraryDiscoveredFilter;
  /** Requires auth — filter songs the user liked / did not like. */
  liked?: LibraryLikedFilter;
  page?: number;
  pageSize?: number;
}

/** Nested tree/anime lists cap payload per title (One Piece OPs+EDs, etc.). */
export const MAX_NESTED_SONGS_PER_ANIME = 24;

/** Bound offset pagination across the client URL and public browse API. */
export const MAX_LIBRARY_PAGE = 1_000;

/** Songs view page size when filtering a single anime (virtualized; not the tree cap). */
export const LIBRARY_ANIME_SONGS_PAGE_SIZE = 96;

/** Keep the first `cap` songs and remember the untruncated total. */
export const capNestedSongs = <T>(
  songs: readonly T[],
  cap = MAX_NESTED_SONGS_PER_ANIME,
): { songs: T[]; songCount: number } => ({
  songs: songs.slice(0, cap),
  songCount: songs.length,
});

/** Anime node inside a franchise group (GET /library/tree) or anime browse. */
export interface LibraryAnimeGroup {
  id: number;
  name: string;
  coverImage: string | null;
  coverColor: string | null;
  seasonYear: number | null;
  format: string | null;
  siteUrl: string | null;
  popularity: number;
  songs: LibrarySong[];
  /** Matching playable songs; may exceed `songs.length` when the nested list is capped. */
  songCount: number;
}

/** Franchise row in the hierarchical library browse view. */
export interface LibraryFranchiseGroup {
  /** null = virtual "Sans franchise" bucket. */
  id: number | null;
  name: string;
  genres: string[];
  animes: LibraryAnimeGroup[];
  songCount: number;
}

export interface LibraryTreeResponse {
  groups: LibraryFranchiseGroup[];
  pagination: LibraryPagination;
  /** Total playable songs matching the current filters (all pages). */
  totalSongs: number;
  /** `search` is only the liked-recent song page. A text query stays `tree`: one franchise per row. */
  view?: 'tree' | 'search';
}

/** Paginated anime list (GET /library/animes). */
export interface LibraryAnimesResponse {
  animes: LibraryAnimeGroup[];
  pagination: LibraryPagination;
  totalSongs: number;
}

/** Sorts enabled per browse layout (client disables the rest). */
export const LIBRARY_SORTS_BY_VIEW: Record<LibraryBrowseView, readonly LibrarySort[]> = {
  franchise: ['franchise', 'franchise_desc', 'popularity'],
  anime: ['anime', 'popularity'],
  songs: ['title', 'anime', 'popularity', 'likes', 'liked_recent'],
};

export const defaultSortForView = (view: LibraryBrowseView): LibrarySort => {
  switch (view) {
    case 'anime':
      return 'anime';
    case 'songs':
      return 'title';
    default:
      return 'franchise';
  }
};

/** Liked / heard / liked_recent filters are per-user — never silently fall back to the full catalogue. */
export function libraryBrowseNeedsActor(
  opts: Pick<LibraryBrowseParams, 'liked' | 'discovered' | 'sort'>,
): boolean {
  return Boolean(opts.liked || opts.discovered || opts.sort === 'liked_recent');
}
