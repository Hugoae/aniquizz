import { Check, Heart, Mic2, Music2, Play } from 'lucide-react';
import { formatSongTypeLabel, type LibrarySong } from '@aniquizz/shared';
import { Button } from '@/components/ui/button';
import { SongLikeButton } from '@/features/likes/components/SongLikeButton';
import { LIBRARY_COPY } from '@/features/library/copy/libraryCopy';
import {
  libraryDifficultyClass,
  libraryDifficultyLabel,
} from '@/features/library/lib/libraryStyles';
import { cn } from '@/lib/utils';

interface LibrarySongRowProps {
  song: LibrarySong;
  onOpen: (song: LibrarySong) => void;
  showCover?: boolean;
  className?: string;
}

export function LibrarySongRow({
  song,
  onOpen,
  showCover = false,
  className,
}: LibrarySongRowProps) {
  return (
    <div className={cn('flex items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4', className)}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => onOpen(song)}
        aria-label={`${LIBRARY_COPY.playPreview} — ${song.title}`}
        className="h-10 w-10 shrink-0 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground"
      >
        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
      </Button>

      <button
        type="button"
        onClick={() => onOpen(song)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-4"
      >
        {showCover ? (
          song.anime.coverImage ? (
            <img
              src={song.anime.coverImage}
              alt=""
              className="h-20 w-14 shrink-0 rounded-md border border-border/60 object-cover sm:h-24 sm:w-16"
              loading="lazy"
              decoding="async"
              width={64}
              height={96}
            />
          ) : (
            <span className="flex h-20 w-14 shrink-0 items-center justify-center rounded-md border border-border/60 bg-secondary/50 text-xs text-muted-foreground sm:h-24 sm:w-16">
              —
            </span>
          )
        ) : null}

        <span className="min-w-0 flex-1 space-y-1.5">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 rounded border border-border/60 bg-secondary/40 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-foreground">
              {formatSongTypeLabel(song.songType, song.sequence)}
            </span>
            <span
              className={cn(
                'rounded px-1.5 py-0.5 text-[10px] font-bold uppercase',
                libraryDifficultyClass(song.difficulty),
              )}
            >
              {libraryDifficultyLabel(song.difficulty)}
            </span>
            {song.discovered ? (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold text-success"
                title={LIBRARY_COPY.discoveredBadge}
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                {LIBRARY_COPY.discoveredBadge}
              </span>
            ) : null}
          </span>

          <span className="flex min-w-0 items-center gap-1.5 truncate font-semibold leading-tight text-foreground">
            <Music2 className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">{song.title}</span>
          </span>
          <span className="flex min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground">
            <Mic2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">{song.artist}</span>
            {showCover ? (
              <>
                <span className="shrink-0 text-muted-foreground/50">·</span>
                <span className="truncate">{song.anime.name}</span>
              </>
            ) : null}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Heart className="h-3 w-3 fill-primary/40 text-primary" aria-hidden="true" />
            <span title={LIBRARY_COPY.metaLikesAria(song.likeCount)}>
              {LIBRARY_COPY.metaLikes(song.likeCount)}
            </span>
          </span>
        </span>
      </button>

      <SongLikeButton songId={song.id} initialLiked={song.liked} size="md" stopPropagation />
    </div>
  );
}
