import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  LibraryAnimesResponse,
  LibraryBrowseParams,
  LibraryBrowseView,
  LibraryMetaResponse,
  LibrarySong,
  LibrarySongsResponse,
  LibraryTreeResponse,
} from '@aniquizz/shared';
import { libraryBrowseNeedsActor } from '@aniquizz/shared';
import { libraryApi, LibraryApiError } from '@/lib/libraryApi';
import { LIBRARY_COPY } from '@/features/library/copy/libraryCopy';

type CachedBrowseResponse =
  | { view: 'franchise'; response: LibraryTreeResponse }
  | { view: 'anime'; response: LibraryAnimesResponse }
  | { view: 'songs'; response: LibrarySongsResponse };

const browseResponseCache = new Map<string, CachedBrowseResponse>();
const MAX_BROWSE_CACHE_ENTRIES = 18;

function rememberBrowseResponse(key: string, response: CachedBrowseResponse): void {
  browseResponseCache.delete(key);
  browseResponseCache.set(key, response);
  while (browseResponseCache.size > MAX_BROWSE_CACHE_ENTRIES) {
    const oldestKey = browseResponseCache.keys().next().value;
    if (oldestKey === undefined) break;
    browseResponseCache.delete(oldestKey);
  }
}

interface UseLibraryBrowseDataOptions {
  params: LibraryBrowseParams;
  view: LibraryBrowseView;
  userId: string | null;
  authReady: boolean;
  songId: number | null;
}

export function useLibraryBrowseData({
  params,
  view,
  userId,
  authReady,
  songId,
}: UseLibraryBrowseDataOptions) {
  const [meta, setMeta] = useState<LibraryMetaResponse | null>(null);
  const [tree, setTree] = useState<LibraryTreeResponse | null>(null);
  const [songs, setSongs] = useState<LibrarySongsResponse | null>(null);
  const [animes, setAnimes] = useState<LibraryAnimesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetchKey, setFetchKey] = useState(0);
  const [deepLinkSong, setDeepLinkSong] = useState<LibrarySong | null>(null);
  const hasLoadedOnce = useRef(false);
  const needsActor = libraryBrowseNeedsActor(params);
  const waitForAuth = needsActor && !authReady;

  const reload = useCallback(() => setFetchKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;
    libraryApi
      .meta()
      .then((response) => {
        if (!cancelled) setMeta(response);
      })
      .catch(() => {
        /* meta is best-effort */
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (waitForAuth || (needsActor && !userId)) return;

    let cancelled = false;
    const cacheKey = JSON.stringify([userId, params]);
    const cached = browseResponseCache.get(cacheKey);
    if (cached?.view === view) {
      if (cached.view === 'franchise') {
        setTree(cached.response);
        setSongs(null);
        setAnimes(null);
      } else if (cached.view === 'anime') {
        setAnimes(cached.response);
        setTree(null);
        setSongs(null);
      } else {
        setSongs(cached.response);
        setTree(null);
        setAnimes(null);
      }
      setLoading(false);
      setRefreshing(true);
    } else {
      setTree(null);
      setSongs(null);
      setAnimes(null);
      if (hasLoadedOnce.current) setRefreshing(true);
      else setLoading(true);
    }
    setError(null);

    const run = async () => {
      if (view === 'songs') {
        const response = await libraryApi.songs(params);
        rememberBrowseResponse(cacheKey, { view, response });
        if (cancelled) return;
        setSongs(response);
        setTree(null);
        setAnimes(null);
      } else if (view === 'anime') {
        const response = await libraryApi.animes(params);
        rememberBrowseResponse(cacheKey, { view, response });
        if (cancelled) return;
        setAnimes(response);
        setTree(null);
        setSongs(null);
      } else {
        const response = await libraryApi.tree(params);
        rememberBrowseResponse(cacheKey, { view, response });
        if (cancelled) return;
        setTree(response);
        setSongs(null);
        setAnimes(null);
      }
      hasLoadedOnce.current = true;
    };

    run()
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof LibraryApiError ? cause.message : LIBRARY_COPY.networkError);
        if (!hasLoadedOnce.current) {
          setTree(null);
          setSongs(null);
          setAnimes(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchKey, needsActor, params, userId, view, waitForAuth]);

  useEffect(() => {
    if (!songId) {
      setDeepLinkSong(null);
      return;
    }
    let cancelled = false;
    libraryApi
      .song(songId)
      .then((song) => {
        if (!cancelled) setDeepLinkSong(song);
      })
      .catch(() => {
        if (!cancelled) setDeepLinkSong(null);
      });
    return () => {
      cancelled = true;
    };
  }, [songId, userId]);

  const resultCount =
    view === 'songs'
      ? (songs?.pagination.totalItems ?? null)
      : view === 'anime'
        ? (animes?.totalSongs ?? null)
        : (tree?.totalSongs ?? null);
  const totalPages =
    view === 'songs'
      ? (songs?.pagination.totalPages ?? 1)
      : view === 'anime'
        ? (animes?.pagination.totalPages ?? 1)
        : (tree?.pagination.totalPages ?? 1);

  return {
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
  };
}
