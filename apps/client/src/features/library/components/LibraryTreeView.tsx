import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { LibraryFranchiseGroup, LibrarySong } from '@aniquizz/shared';
import { cn } from '@/lib/utils';
import { LIBRARY_COPY } from '@/features/library/copy/libraryCopy';
import { LibraryNestedMoreLink } from '@/features/library/components/LibraryNestedMoreLink';
import { LibrarySongRow } from '@/features/library/components/LibrarySongRow';
import {
  loadExpandedAnimes,
  loadExpandedFranchises,
  saveExpandedAnimes,
  saveExpandedFranchises,
} from '@/features/library/lib/libraryStorage';

interface LibraryTreeViewProps {
  groups: LibraryFranchiseGroup[];
  onSelectSong: (song: LibrarySong, shouldPlay?: boolean) => void;
  focusSongId?: number | null;
}

const groupKey = (group: LibraryFranchiseGroup): string =>
  group.id === null ? 'orphan' : String(group.id);

function FranchiseArtwork({ group }: { group: LibraryFranchiseGroup }) {
  const covers = group.animes
    .flatMap((anime) => (anime.coverImage ? [anime.coverImage] : []))
    .slice(0, 3);

  if (covers.length === 0) return null;

  return (
    <span className="flex shrink-0 -space-x-4" aria-hidden="true">
      {covers.map((cover, index) => (
        <img
          key={`${cover}-${index}`}
          src={cover}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-16 w-11 rounded-lg border-2 border-card object-cover shadow-sm sm:h-20 sm:w-14 md:h-24 md:w-16"
        />
      ))}
    </span>
  );
}

export function LibraryTreeView({ groups, onSelectSong, focusSongId }: LibraryTreeViewProps) {
  const [expandedFranchises, setExpandedFranchises] = useState<Set<string>>(() =>
    loadExpandedFranchises(),
  );
  const [expandedAnimes, setExpandedAnimes] = useState<Set<number>>(() => loadExpandedAnimes());

  useEffect(() => saveExpandedFranchises(expandedFranchises), [expandedFranchises]);
  useEffect(() => saveExpandedAnimes(expandedAnimes), [expandedAnimes]);

  useEffect(() => {
    if (!focusSongId) return;
    for (const group of groups) {
      for (const anime of group.animes) {
        if (anime.songs.some((song) => song.id === focusSongId)) {
          setExpandedFranchises((previous) => new Set(previous).add(groupKey(group)));
          setExpandedAnimes((previous) => new Set(previous).add(anime.id));
          return;
        }
      }
    }
  }, [focusSongId, groups]);

  const toggleFranchise = useCallback((key: string) => {
    setExpandedFranchises((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const toggleAnime = useCallback((id: number) => {
    setExpandedAnimes((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  return (
    <div className="space-y-3 animate-fade-in">
      {groups.map((group) => {
        const key = groupKey(group);
        const isOpen = expandedFranchises.has(key);

        return (
          <article key={key} className="glass-card overflow-hidden">
            <button
              type="button"
              onClick={() => toggleFranchise(key)}
              aria-expanded={isOpen}
              className={cn(
                'flex w-full items-center gap-5 px-4 py-5 text-left transition-colors sm:gap-6 sm:px-6',
                'hover:bg-secondary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
              )}
            >
              <span className="shrink-0 text-muted-foreground" aria-hidden="true">
                {isOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </span>
              <FranchiseArtwork group={group} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-base font-bold tracking-tight text-foreground sm:text-lg">
                  {group.name}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {LIBRARY_COPY.franchiseSongs(group.songCount, group.animes.length)}
                </span>
              </span>
            </button>

            {isOpen ? (
              <div className="border-t border-border/50">
                {group.animes.map((anime) => {
                  const animeOpen = expandedAnimes.has(anime.id);
                  return (
                    <section key={anime.id} className="border-b border-border/40 last:border-0">
                      <button
                        type="button"
                        onClick={() => toggleAnime(anime.id)}
                        aria-expanded={animeOpen}
                        aria-label={
                          animeOpen
                            ? LIBRARY_COPY.collapseAnime(anime.name)
                            : LIBRARY_COPY.expandAnime(anime.name)
                        }
                        className={cn(
                          'flex min-h-14 w-full items-center gap-3 bg-secondary/10 px-4 py-2.5 text-left sm:px-6',
                          'hover:bg-secondary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                        )}
                      >
                        <span className="shrink-0 text-muted-foreground" aria-hidden="true">
                          {animeOpen ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </span>
                        {anime.coverImage ? (
                          <img
                            src={anime.coverImage}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-10 w-7 shrink-0 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-7 shrink-0 items-center justify-center rounded bg-primary/15 text-[10px] font-bold text-primary">
                            {anime.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                          {anime.name}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {LIBRARY_COPY.animeSongCount(anime.songCount)}
                        </span>
                      </button>

                      {animeOpen ? (
                        <ul className="divide-y divide-border/30 bg-background/40">
                          {anime.songs.map((song) => (
                            <li key={song.id}>
                              <LibrarySongRow
                                song={song}
                                onOpen={(selected) => onSelectSong(selected, true)}
                                className={cn(
                                  'pl-8 transition-colors sm:pl-12',
                                  focusSongId === song.id &&
                                    'bg-primary/10 ring-1 ring-inset ring-primary/30',
                                )}
                              />
                            </li>
                          ))}
                          <LibraryNestedMoreLink
                            animeId={anime.id}
                            shown={anime.songs.length}
                            total={anime.songCount}
                            className="pl-8 sm:pl-12"
                          />
                        </ul>
                      ) : null}
                    </section>
                  );
                })}
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
