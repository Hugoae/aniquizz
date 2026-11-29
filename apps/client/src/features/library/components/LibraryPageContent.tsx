import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Search, SlidersHorizontal, X } from 'lucide-react';
import type { LibrarySort } from '@aniquizz/shared';
import { LIBRARY_SORTS_BY_VIEW } from '@aniquizz/shared';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/context/AuthContext';
import { LibraryHero } from '@/features/library/components/LibraryHero';
import { LibraryBrowseNavigation } from '@/features/library/components/LibraryBrowseNavigation';
import { LibraryFilters } from '@/features/library/components/LibraryFilters';
import { LibraryTreeView } from '@/features/library/components/LibraryTreeView';
import { LibrarySongsGrid } from '@/features/library/components/LibrarySongsGrid';
import { LibraryAnimeList } from '@/features/library/components/LibraryAnimeList';
import { LibrarySongDrawer } from '@/features/library/components/LibrarySongDrawer';
import {
  LibraryEmptyState,
  LibraryListSkeleton,
  LibraryPaginationBar,
} from '@/features/library/components/LibraryPagination';
import { useLibraryBrowse } from '@/features/library/hooks/useLibraryBrowse';
import { useLibrarySongSelection } from '@/features/library/hooks/useLibrarySongSelection';
import {
  LIBRARY_COPY,
  LIBRARY_SORT_OPTIONS,
  LIBRARY_SONG_TYPE_OPTIONS,
} from '@/features/library/copy/libraryCopy';
import { libraryDifficultyLabel } from '@/features/library/lib/libraryStyles';

export function LibraryPageContent() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const browse = useLibraryBrowse();
  const songSelection = useLibrarySongSelection(browse, user?.id ?? null);
  const listTopRef = useRef<HTMLDivElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const {
    songTypes,
    difficulties,
    discovered,
    liked,
    toggleSongType,
    toggleDifficulty,
    setDiscovered,
    setLiked,
    setPage,
    setRawQuery,
    clearFilters: clearBrowseFilters,
  } = browse;

  const hasActiveFilters =
    songTypes.length > 0 || difficulties.length > 0 || discovered !== '' || liked !== '';

  const activeFilters = useMemo(
    () => [
      ...songTypes.map((type) => ({
        key: `type-${type}`,
        label: LIBRARY_SONG_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type,
        onRemove: () => toggleSongType(type),
      })),
      ...difficulties.map((difficulty) => ({
        key: `difficulty-${difficulty}`,
        label: libraryDifficultyLabel(difficulty),
        onRemove: () => toggleDifficulty(difficulty),
      })),
      ...(discovered
        ? [
            {
              key: 'discovered',
              label:
                discovered === 'heard'
                  ? LIBRARY_COPY.filterDiscoveredHeard
                  : LIBRARY_COPY.filterDiscoveredUnheard,
              onRemove: () => setDiscovered(''),
            },
          ]
        : []),
      ...(liked
        ? [
            {
              key: 'liked',
              label:
                liked === 'liked' ? LIBRARY_COPY.filterLikedOnly : LIBRARY_COPY.filterLikedExclude,
              onRemove: () => setLiked(''),
            },
          ]
        : []),
    ],
    [
      difficulties,
      discovered,
      liked,
      setDiscovered,
      setLiked,
      songTypes,
      toggleDifficulty,
      toggleSongType,
    ],
  );

  const changePage = useCallback(
    (next: number) => {
      setPage(next);
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      listTopRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [setPage],
  );

  const clearSearch = useCallback(() => setRawQuery(''), [setRawQuery]);

  const clearFilters = useCallback(() => {
    clearBrowseFilters();
    setFiltersOpen(false);
  }, [clearBrowseFilters]);

  const hasContent =
    browse.view === 'songs'
      ? (browse.songs?.songs.length ?? 0) > 0
      : browse.view === 'anime'
        ? (browse.animes?.animes.length ?? 0) > 0
        : (browse.tree?.groups.length ?? 0) > 0;

  const activeDataReady =
    browse.view === 'songs'
      ? browse.songs !== null
      : browse.view === 'anime'
        ? browse.animes !== null
        : browse.tree !== null;
  const showInitialSkeleton = (browse.loading || browse.refreshing) && !activeDataReady;
  const showEmpty = !browse.loading && !browse.refreshing && !hasContent;
  const heading = browse.rawQuery.trim()
    ? LIBRARY_COPY.searchResultsHeading(browse.rawQuery.trim())
    : LIBRARY_COPY.resultsHeading;

  const filtersProps = {
    songTypes: browse.songTypes,
    onToggleSongType: browse.toggleSongType,
    difficulties: browse.difficulties,
    onToggleDifficulty: browse.toggleDifficulty,
    discovered: browse.discovered,
    onDiscoveredChange: browse.setDiscovered,
    liked: browse.liked,
    onLikedChange: browse.setLiked,
    isAuthenticated: !!user,
    onClear: clearFilters,
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-screen-2xl space-y-7 px-4 pb-20 pt-24 outline-none sm:px-6 lg:space-y-8 lg:px-10"
      >
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="-ml-2 gap-2 pl-2 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {LIBRARY_COPY.backHome}
        </Button>

        <LibraryHero meta={browse.meta} />

        <section className="space-y-5" aria-label={LIBRARY_COPY.navigationAria}>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={browse.rawQuery}
              onChange={(event) => browse.setRawQuery(event.target.value)}
              placeholder={LIBRARY_COPY.searchPlaceholder}
              aria-label={LIBRARY_COPY.filterSectionSearch}
              className="h-14 rounded-2xl border-border/70 bg-card/70 pl-12 pr-12 text-base shadow-sm placeholder:text-muted-foreground/70 focus-visible:border-primary/50"
            />
            {browse.rawQuery ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={LIBRARY_COPY.clearSearch}
                onClick={clearSearch}
                className="absolute right-2 top-1/2 h-10 w-10 -translate-y-1/2 text-muted-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>

          <LibraryBrowseNavigation view={browse.view} onViewChange={browse.setView} />
        </section>

        <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] xl:gap-8">
          <aside className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto pr-2 custom-scrollbar lg:block">
            <LibraryFilters {...filtersProps} />
          </aside>

          <section className="min-w-0 space-y-5" aria-label={heading}>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/50 pb-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  {heading}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {browse.resultCount !== null ? (
                    <span>{LIBRARY_COPY.resultsCount(browse.resultCount)}</span>
                  ) : null}
                  {browse.searchMode ? <span>{LIBRARY_COPY.searchModeHint}</span> : null}
                  {browse.view === 'songs' &&
                  !browse.searchMode &&
                  browse.rawQuery.trim() === '' ? (
                    <span>{LIBRARY_COPY.songsViewHint}</span>
                  ) : null}
                </div>
              </div>

              <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    'h-10 gap-2 bg-card/60 lg:hidden',
                    hasActiveFilters && 'border-primary/50 text-foreground',
                  )}
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen(true)}
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  {LIBRARY_COPY.filterToggle}
                </Button>

                <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="hidden sm:inline">{LIBRARY_COPY.filterSectionSort}</span>
                  <select
                    id="library-sort"
                    className="h-10 min-w-36 rounded-lg border border-border bg-card/80 px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    value={browse.sort}
                    onChange={(event) => browse.setSort(event.target.value as LibrarySort)}
                    aria-label={LIBRARY_COPY.filterSectionSort}
                  >
                    {LIBRARY_SORT_OPTIONS.map((option) => {
                      const allowedByView = LIBRARY_SORTS_BY_VIEW[browse.view].includes(
                        option.value,
                      );
                      const needsAuth = option.value === 'liked_recent' && !user;
                      const disabled = !allowedByView || needsAuth;
                      return (
                        <option key={option.value} value={option.value} disabled={disabled}>
                          {option.label}
                        </option>
                      );
                    })}
                  </select>
                </label>
              </div>
            </div>

            {activeFilters.length > 0 ? (
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label={LIBRARY_COPY.activeFilters}
              >
                {activeFilters.map((filter) => (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={filter.onRemove}
                    className="inline-flex h-8 items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 text-xs font-medium text-foreground transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {filter.label}
                    <X className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    <span className="sr-only">{LIBRARY_COPY.removeFilter}</span>
                  </button>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-xs"
                  onClick={clearFilters}
                >
                  {LIBRARY_COPY.filterClear}
                </Button>
              </div>
            ) : null}

            {browse.error ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm">
                <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {browse.error}
                </div>
                <Button variant="outline" size="sm" onClick={browse.reload}>
                  {LIBRARY_COPY.retry}
                </Button>
              </div>
            ) : null}

            {showInitialSkeleton ? (
              <LibraryListSkeleton />
            ) : showEmpty ? (
              <LibraryEmptyState
                title={browse.liked === 'liked' ? LIBRARY_COPY.emptyLikedTitle : undefined}
                hint={browse.liked === 'liked' ? LIBRARY_COPY.emptyLikedHint : undefined}
              />
            ) : (
              <div ref={listTopRef} className="relative scroll-mt-24 space-y-5">
                {browse.refreshing ? (
                  <div
                    className="pointer-events-none absolute inset-0 z-10 rounded-xl bg-background/35"
                    aria-hidden="true"
                  />
                ) : null}
                <div className={cn(browse.refreshing && 'opacity-60 transition-opacity')}>
                  {browse.view === 'songs' && browse.songs ? (
                    <LibrarySongsGrid
                      songs={browse.songs.songs}
                      onSelectSong={songSelection.handleSelect}
                      resetKey={browse.page}
                    />
                  ) : browse.view === 'anime' && browse.animes ? (
                    <LibraryAnimeList
                      animes={browse.animes.animes}
                      onSelectSong={songSelection.handleSelect}
                      focusSongId={browse.songId}
                    />
                  ) : browse.view === 'franchise' && browse.tree ? (
                    <LibraryTreeView
                      groups={browse.tree.groups}
                      onSelectSong={songSelection.handleSelect}
                      focusSongId={browse.songId}
                    />
                  ) : null}
                </div>
                <LibraryPaginationBar
                  page={browse.page}
                  totalPages={browse.totalPages}
                  onPageChange={changePage}
                  hrefForPage={browse.pageHref}
                />
              </div>
            )}
          </section>
        </div>
      </main>

      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
        <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto bg-card p-5 sm:p-6">
          <LibraryFilters {...filtersProps} titleAsDialogTitle />
        </DialogContent>
      </Dialog>

      <LibrarySongDrawer
        song={songSelection.selected}
        onOpenChange={songSelection.handleDrawerClose}
        autoPlay={songSelection.autoPlay}
        navigation={songSelection.navigation}
      />
    </div>
  );
}
