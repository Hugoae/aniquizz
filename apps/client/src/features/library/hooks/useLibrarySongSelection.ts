import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LibrarySong } from '@aniquizz/shared';
import type { LibraryBrowseState } from '@/features/library/hooks/useLibraryBrowse';
import { useLibrarySongNavigation } from '@/features/library/hooks/useLibrarySongNavigation';
import {
  createLibrarySongNavigationContext,
  type LibrarySongNavigationContext,
  type LibrarySongNavigationSource,
} from '@/features/library/lib/librarySongNavigation';

export function useLibrarySongSelection(browse: LibraryBrowseState, viewerId: string | null) {
  const { page, setPage, setSongId } = browse;
  const [selected, setSelected] = useState<LibrarySong | null>(null);
  const [navigationContext, setNavigationContext] = useState<LibrarySongNavigationContext | null>(
    null,
  );
  const [autoPlay, setAutoPlay] = useState(false);

  const navigationSource = useMemo<LibrarySongNavigationSource>(
    () => ({
      view: browse.view,
      searchMode: browse.searchMode,
      query: browse.query,
      page: browse.page,
      pageSize: browse.pageSize,
      totalPages: browse.totalPages,
      animeId: browse.animeId,
      sort: browse.sort,
      songTypes: browse.songTypes,
      difficulties: browse.difficulties,
      discovered: browse.discovered,
      liked: browse.liked,
      songs: browse.songs,
      animes: browse.animes,
      tree: browse.tree,
    }),
    [
      browse.animeId,
      browse.animes,
      browse.discovered,
      browse.difficulties,
      browse.liked,
      browse.page,
      browse.pageSize,
      browse.query,
      browse.searchMode,
      browse.songs,
      browse.songTypes,
      browse.sort,
      browse.totalPages,
      browse.tree,
      browse.view,
    ],
  );

  const handleSelect = useCallback(
    (song: LibrarySong, shouldPlay = true, context?: LibrarySongNavigationContext) => {
      const nextContext = context ?? createLibrarySongNavigationContext(song, navigationSource);
      if (nextContext.scope === 'results' && nextContext.page !== page) {
        setPage(nextContext.page);
      }
      setNavigationContext(nextContext);
      setAutoPlay(shouldPlay);
      setSelected(song);
      setSongId(song.id);
    },
    [navigationSource, page, setPage, setSongId],
  );

  const handleDrawerClose = useCallback(
    (open: boolean) => {
      if (open) return;
      setSelected(null);
      setNavigationContext(null);
      setAutoPlay(false);
      setSongId(null);
    },
    [setSongId],
  );

  const handleNavigationSelect = useCallback(
    (song: LibrarySong, context: LibrarySongNavigationContext) => {
      handleSelect(song, true, context);
    },
    [handleSelect],
  );

  useEffect(() => {
    if (browse.deepLinkSong?.id === browse.songId && browse.deepLinkSong.id !== selected?.id) {
      setAutoPlay(false);
      setSelected(browse.deepLinkSong);
      setNavigationContext(
        createLibrarySongNavigationContext(browse.deepLinkSong, navigationSource),
      );
    } else if (!browse.songId) {
      setSelected(null);
      setNavigationContext(null);
      setAutoPlay(false);
    }
  }, [browse.deepLinkSong, browse.songId, navigationSource, selected?.id]);

  const navigation = useLibrarySongNavigation({
    song: selected,
    context: navigationContext,
    viewerId,
    onNavigate: handleNavigationSelect,
  });

  return { selected, autoPlay, navigation, handleSelect, handleDrawerClose };
}
