import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LibrarySong, LibrarySongsResponse } from '@aniquizz/shared';
import { libraryApi } from '@/lib/libraryApi';
import type { LibrarySongNavigationContext } from '@/features/library/lib/librarySongNavigation';

const responseCache = new Map<string, LibrarySongsResponse>();
const MAX_CACHED_RESPONSES = 18;

function rememberResponse(key: string, response: LibrarySongsResponse): void {
  responseCache.delete(key);
  responseCache.set(key, response);
  while (responseCache.size > MAX_CACHED_RESPONSES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey === undefined) break;
    responseCache.delete(oldestKey);
  }
}

interface UseLibrarySongNavigationOptions {
  song: LibrarySong | null;
  context: LibrarySongNavigationContext | null;
  viewerId: string | null;
  onNavigate: (song: LibrarySong, context: LibrarySongNavigationContext) => void;
}

export function useLibrarySongNavigation({
  song,
  context,
  viewerId,
  onNavigate,
}: UseLibrarySongNavigationOptions) {
  const cacheKey = useMemo(
    () => (context ? `${viewerId ?? 'guest'}:${context.key}:${context.page}` : ''),
    [context, viewerId],
  );
  const [resolved, setResolved] = useState<{
    key: string;
    response: LibrarySongsResponse;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!song || !context) {
      setResolved(null);
      setLoading(false);
      setError(false);
      return;
    }

    if (context.currentResponse) {
      rememberResponse(cacheKey, context.currentResponse);
      setResolved({ key: cacheKey, response: context.currentResponse });
      setLoading(false);
      setError(false);
      return;
    }

    const cached = responseCache.get(cacheKey);
    if (cached) {
      setResolved({ key: cacheKey, response: cached });
      setLoading(false);
      setError(false);
      return;
    }

    let cancelled = false;
    setResolved(null);
    setLoading(true);
    setError(false);

    libraryApi
      .songs(context.params)
      .then((response) => {
        rememberResponse(cacheKey, response);
        if (cancelled) return;
        setResolved({ key: cacheKey, response });
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        setError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, context, song]);

  const response =
    resolved?.key === cacheKey ? resolved.response : (context?.currentResponse ?? null);
  const currentIndex = response?.songs.findIndex((entry) => entry.id === song?.id) ?? -1;
  const totalPages = response?.pagination.totalPages ?? context?.totalPages ?? 1;

  const move = useCallback(
    async (direction: -1 | 1) => {
      if (!song || !context || !response || currentIndex < 0 || loading) return;

      const nextIndex = currentIndex + direction;
      if (nextIndex >= 0 && nextIndex < response.songs.length) {
        onNavigate(response.songs[nextIndex], { ...context, currentResponse: response });
        return;
      }

      const nextPage = context.page + direction;
      if (nextPage < 1 || nextPage > totalPages) return;

      const nextCacheKey = `${viewerId ?? 'guest'}:${context.key}:${nextPage}`;
      setLoading(true);
      setError(false);

      try {
        const nextResponse =
          responseCache.get(nextCacheKey) ??
          (await libraryApi.songs({ ...context.params, page: nextPage }));
        rememberResponse(nextCacheKey, nextResponse);
        const target =
          direction > 0 ? nextResponse.songs[0] : nextResponse.songs[nextResponse.songs.length - 1];
        if (!target) {
          setLoading(false);
          setError(true);
          return;
        }

        onNavigate(target, {
          ...context,
          page: nextPage,
          params: { ...context.params, page: nextPage },
          totalPages: nextResponse.pagination.totalPages,
          currentResponse: nextResponse,
        });
        setResolved({ key: nextCacheKey, response: nextResponse });
        setLoading(false);
      } catch {
        setLoading(false);
        setError(true);
      }
    },
    [context, currentIndex, loading, onNavigate, response, song, totalPages, viewerId],
  );

  return {
    scope: context?.scope ?? null,
    hasNavigation: currentIndex >= 0,
    canGoPrevious: currentIndex > 0 || (!!context && context.page > 1),
    canGoNext:
      currentIndex >= 0 &&
      (!!response && currentIndex < response.songs.length - 1
        ? true
        : !!context && context.page < totalPages),
    isLoading: loading,
    hasError: error,
    goPrevious: () => void move(-1),
    goNext: () => void move(1),
  };
}
