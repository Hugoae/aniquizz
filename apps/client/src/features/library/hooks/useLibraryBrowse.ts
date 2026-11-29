import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  LibraryAnimesResponse,
  LibraryBrowseParams,
  LibraryBrowseView,
  LibraryDifficulty,
  LibraryDiscoveredFilter,
  LibraryLikedFilter,
  LibraryMetaResponse,
  LibrarySort,
  LibrarySong,
  LibrarySongType,
  LibrarySongsResponse,
  LibraryTreeResponse,
} from '@aniquizz/shared';
import { defaultSortForView, LIBRARY_ANIME_SONGS_PAGE_SIZE } from '@aniquizz/shared';
import { useAuth } from '@/features/auth/context/AuthContext';
import { useLibraryBrowseData } from '@/features/library/hooks/useLibraryBrowseData';
import {
  buildLibrarySearchParams,
  isSortAllowed,
  libraryPageHref,
  nextDebouncedLibraryQuery,
  parseAnimeId,
  parseDifficulties,
  parseDiscovered,
  parseLiked,
  parsePage,
  parseSongId,
  parseSongTypes,
  parseSort,
  parseView,
  viewFromSearchParams,
} from '@/features/library/lib/libraryBrowseParams';

const DEBOUNCE_MS = 300;

export interface LibraryBrowseState {
  rawQuery: string;
  query: string;
  setRawQuery: (q: string) => void;
  songTypes: LibrarySongType[];
  toggleSongType: (t: LibrarySongType) => void;
  difficulties: LibraryDifficulty[];
  toggleDifficulty: (d: LibraryDifficulty) => void;
  discovered: LibraryDiscoveredFilter | '';
  setDiscovered: (d: LibraryDiscoveredFilter | '') => void;
  liked: LibraryLikedFilter | '';
  setLiked: (d: LibraryLikedFilter | '') => void;
  view: LibraryBrowseView;
  setView: (v: LibraryBrowseView) => void;
  sort: LibrarySort;
  setSort: (s: LibrarySort) => void;
  page: number;
  pageSize: number;
  animeId: number | null;
  setPage: (p: number) => void;
  songId: number | null;
  setSongId: (id: number | null) => void;
  clearFilters: () => void;
  meta: LibraryMetaResponse | null;
  tree: LibraryTreeResponse | null;
  songs: LibrarySongsResponse | null;
  animes: LibraryAnimesResponse | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  reload: () => void;
  deepLinkSong: LibrarySong | null;
  resultCount: number | null;
  totalPages: number;
  searchMode: boolean;
  pageHref: (page: number) => string;
}

export function useLibraryBrowse(): LibraryBrowseState {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, authReady } = useAuth();
  const isAuthenticated = !!user;
  const searchKey = searchParams.toString();
  const historyModeRef = useRef<'push' | 'replace'>('replace');
  const lastSyncedSearchRef = useRef(searchKey);
  const skipUrlWriteRef = useRef(false);

  const [rawQuery, setRawQuery] = useState(() => searchParams.get('q') ?? '');
  const [query, setQuery] = useState(() => searchParams.get('q')?.trim() ?? '');
  const [songTypes, setSongTypes] = useState<LibrarySongType[]>(() =>
    parseSongTypes(searchParams.get('songType')),
  );
  const [difficulties, setDifficulties] = useState<LibraryDifficulty[]>(() =>
    parseDifficulties(searchParams.get('difficulty')),
  );
  const [discovered, setDiscovered] = useState<LibraryDiscoveredFilter | ''>(() =>
    parseDiscovered(searchParams.get('discovered')),
  );
  const [liked, setLiked] = useState<LibraryLikedFilter | ''>(() =>
    parseLiked(searchParams.get('liked')),
  );
  const [view, setViewState] = useState<LibraryBrowseView>(() =>
    viewFromSearchParams(searchParams),
  );
  const [sort, setSortState] = useState<LibrarySort>(() => {
    const fromUrl = parseSort(searchParams.get('sort'));
    const initialView = viewFromSearchParams(searchParams);
    if (fromUrl && isSortAllowed(fromUrl, initialView, !!user)) return fromUrl;
    return defaultSortForView(initialView);
  });
  const [page, setPageState] = useState(() => parsePage(searchParams.get('page')));
  const [songId, setSongIdState] = useState<number | null>(() =>
    parseSongId(searchParams.get('songId')),
  );
  const [animeId, setAnimeId] = useState<number | null>(() =>
    parseAnimeId(searchParams.get('animeId')),
  );

  useEffect(() => {
    if (searchKey === lastSyncedSearchRef.current) return;

    const params = new URLSearchParams(searchKey);
    const nextView = viewFromSearchParams(params);
    const requestedSort = parseSort(params.get('sort'));
    const nextSort =
      requestedSort && isSortAllowed(requestedSort, nextView, isAuthenticated)
        ? requestedSort
        : defaultSortForView(nextView);

    lastSyncedSearchRef.current = searchKey;
    skipUrlWriteRef.current = true;
    historyModeRef.current = 'replace';
    setRawQuery(params.get('q') ?? '');
    setQuery(params.get('q')?.trim() ?? '');
    setSongTypes(parseSongTypes(params.get('songType')));
    setDifficulties(parseDifficulties(params.get('difficulty')));
    setDiscovered(parseDiscovered(params.get('discovered')));
    setLiked(parseLiked(params.get('liked')));
    setViewState(nextView);
    setSortState(nextSort);
    setPageState(parsePage(params.get('page')));
    setSongIdState(parseSongId(params.get('songId')));
    setAnimeId(parseAnimeId(params.get('animeId')));
  }, [isAuthenticated, searchKey]);

  useEffect(() => {
    const t = setTimeout(() => {
      const next = nextDebouncedLibraryQuery(rawQuery, query);
      if (next.query !== query) setQuery(next.query);
      if (next.resetPage) {
        setPageState(1);
        setAnimeId(null);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [rawQuery, query]);

  const browseParams: LibraryBrowseParams = useMemo(
    () => ({
      q: animeId ? undefined : query || undefined,
      animeId: animeId ?? undefined,
      songType: songTypes.length ? songTypes : undefined,
      difficulty: difficulties.length ? difficulties : undefined,
      discovered: discovered || undefined,
      liked: liked || undefined,
      sort,
      view,
      page,
      pageSize: animeId ? LIBRARY_ANIME_SONGS_PAGE_SIZE : view === 'songs' || query ? 24 : 20,
    }),
    [query, animeId, songTypes, difficulties, discovered, liked, sort, view, page],
  );

  const browseData = useLibraryBrowseData({
    params: browseParams,
    view,
    userId: user?.id ?? null,
    authReady,
    songId,
  });
  const { meta, tree, songs, animes, loading, refreshing, error, reload, deepLinkSong } =
    browseData;

  const setSongId = useCallback((id: number | null) => {
    historyModeRef.current = id === null ? 'replace' : 'push';
    setSongIdState(id);
  }, []);

  const setPage = useCallback((nextPage: number) => {
    historyModeRef.current = 'push';
    setPageState(nextPage);
  }, []);

  const setView = useCallback(
    (next: LibraryBrowseView) => {
      historyModeRef.current = 'push';
      setViewState(next);
      setAnimeId(null);
      if (next !== 'songs' && liked === 'liked') setLiked('');
      setSortState((prev) => {
        if (next === 'songs') return defaultSortForView('songs');
        return isSortAllowed(prev, next, isAuthenticated) ? prev : defaultSortForView(next);
      });
      setPageState(1);
    },
    [isAuthenticated, liked],
  );

  const setSort = useCallback((s: LibrarySort) => {
    historyModeRef.current = 'push';
    setSortState(s);
    setPageState(1);
  }, []);

  useEffect(() => {
    if (skipUrlWriteRef.current) {
      skipUrlWriteRef.current = false;
      return;
    }

    const nextParams = buildLibrarySearchParams({
      query,
      songTypes,
      difficulties,
      discovered,
      liked,
      view,
      sort,
      page,
      songId,
      animeId,
    });
    const nextSearchKey = nextParams.toString();
    lastSyncedSearchRef.current = nextSearchKey;
    if (nextSearchKey === searchKey) return;

    const replace = historyModeRef.current !== 'push';
    historyModeRef.current = 'replace';
    setSearchParams(nextParams, { replace });
  }, [
    query,
    songTypes,
    difficulties,
    discovered,
    liked,
    view,
    sort,
    page,
    songId,
    animeId,
    searchKey,
    setSearchParams,
  ]);

  useEffect(() => {
    if (!authReady) return;
    if (!discovered || user) return;
    setDiscovered('');
  }, [discovered, user, authReady]);

  useEffect(() => {
    if (!authReady) return;
    if (!liked || user) return;
    setLiked('');
  }, [liked, user, authReady]);

  useEffect(() => {
    if (!authReady) return;
    if (sort === 'liked_recent' && !user) {
      setSortState(defaultSortForView(view));
    }
  }, [sort, user, view, authReady]);

  const toggleSongType = useCallback((t: LibrarySongType) => {
    historyModeRef.current = 'push';
    setSongTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
    setPageState(1);
  }, []);

  const toggleDifficulty = useCallback((d: LibraryDifficulty) => {
    historyModeRef.current = 'push';
    setDifficulties((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
    setPageState(1);
  }, []);

  const wrapSetDiscovered = useCallback((d: LibraryDiscoveredFilter | '') => {
    historyModeRef.current = 'push';
    setDiscovered(d);
    setPageState(1);
  }, []);

  const wrapSetLiked = useCallback((d: LibraryLikedFilter | '') => {
    historyModeRef.current = 'push';
    setLiked(d);
    setPageState(1);
    if (d === 'liked') {
      setViewState('songs');
      setSortState(defaultSortForView('songs'));
      setAnimeId(null);
    }
  }, []);

  const clearFilters = useCallback(() => {
    historyModeRef.current = 'push';
    setSongTypes([]);
    setDifficulties([]);
    setDiscovered('');
    setLiked('');
    setPageState(1);
  }, []);

  const { resultCount, totalPages } = browseData;

  const searchMode = view === 'franchise' && tree?.view === 'search';

  const pageHref = useCallback(
    (nextPage: number) =>
      libraryPageHref(
        {
          query,
          songTypes,
          difficulties,
          discovered,
          liked,
          view,
          sort,
          page: nextPage,
          songId,
          animeId,
        },
        nextPage,
      ),
    [query, songTypes, difficulties, discovered, liked, view, sort, songId, animeId],
  );

  return {
    rawQuery,
    query,
    setRawQuery,
    songTypes,
    toggleSongType,
    difficulties,
    toggleDifficulty,
    discovered,
    setDiscovered: wrapSetDiscovered,
    liked,
    setLiked: wrapSetLiked,
    view,
    setView,
    sort,
    setSort,
    page,
    pageSize: browseParams.pageSize ?? 24,
    animeId,
    setPage,
    songId,
    setSongId,
    clearFilters,
    meta,
    tree,
    songs,
    animes,
    loading,
    refreshing,
    error,
    reload,
    deepLinkSong,
    resultCount,
    totalPages,
    searchMode,
    pageHref,
  };
}

export { isSortAllowed, parseSort, parseView };
