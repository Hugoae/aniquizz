import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Film } from 'lucide-react';
import type { LibraryAnimeGroup, LibrarySong } from '@aniquizz/shared';
import { cn } from '@/lib/utils';
import { LIBRARY_COPY } from '@/features/library/copy/libraryCopy';
import { LibrarySongRow } from '@/features/library/components/LibrarySongRow';
import { LibraryNestedMoreLink } from '@/features/library/components/LibraryNestedMoreLink';

interface LibraryAnimeListProps {
  animes: LibraryAnimeGroup[];
  onSelectSong: (song: LibrarySong, shouldPlay?: boolean) => void;
  focusSongId?: number | null;
}

export function LibraryAnimeList({ animes, onSelectSong, focusSongId }: LibraryAnimeListProps) {
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    if (!focusSongId) return;
    const host = animes.find((anime) => anime.songs.some((song) => song.id === focusSongId));
    if (host) setExpanded((previous) => new Set(previous).add(host.id));
  }, [focusSongId, animes]);

  const toggleAnime = (id: number) =>
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <ul className="grid items-start gap-3 xl:grid-cols-2" aria-label={LIBRARY_COPY.viewAnime}>
      {animes.map((anime) => {
        const open = expanded.has(anime.id);
        return (
          <li key={anime.id} className={cn('glass-card overflow-hidden', open && 'xl:col-span-2')}>
            <button
              type="button"
              onClick={() => toggleAnime(anime.id)}
              aria-expanded={open}
              aria-label={
                open ? LIBRARY_COPY.collapseAnime(anime.name) : LIBRARY_COPY.expandAnime(anime.name)
              }
              className="group flex min-h-36 w-full items-center gap-4 p-4 text-left transition-colors hover:bg-secondary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:p-5"
            >
              <span className="shrink-0 text-muted-foreground" aria-hidden="true">
                {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </span>
              {anime.coverImage ? (
                <img
                  src={anime.coverImage}
                  alt=""
                  className="h-28 w-[4.5rem] shrink-0 rounded-lg border border-border/60 object-cover shadow-sm transition-transform group-hover:scale-[1.02]"
                  loading="lazy"
                  decoding="async"
                  width={72}
                  height={112}
                />
              ) : (
                <div className="flex h-28 w-[4.5rem] shrink-0 items-center justify-center rounded-lg border border-border/60 bg-secondary/50">
                  <Film className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </div>
              )}
              <span className="min-w-0 flex-1 space-y-2">
                <span className="block line-clamp-2 font-display text-base font-bold leading-snug text-foreground sm:text-lg">
                  {anime.name}
                </span>
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {anime.seasonYear ? <span>{anime.seasonYear}</span> : null}
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
                    {LIBRARY_COPY.animeSongCount(anime.songCount)}
                  </span>
                </span>
              </span>
            </button>

            {open ? (
              <ul className="divide-y divide-border/40 border-t border-border/50 bg-background/40">
                {anime.songs.map((song) => (
                  <li key={song.id}>
                    <LibrarySongRow
                      song={song}
                      onOpen={(selected) => onSelectSong(selected, true)}
                      className={cn(focusSongId === song.id && 'bg-primary/10')}
                    />
                  </li>
                ))}
                <LibraryNestedMoreLink
                  animeId={anime.id}
                  shown={anime.songs.length}
                  total={anime.songCount}
                  className="pl-3 sm:pl-4"
                />
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
