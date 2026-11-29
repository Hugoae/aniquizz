import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, LoaderCircle } from 'lucide-react';
import type { LibrarySong } from '@aniquizz/shared';
import { formatSongTypeLabel } from '@aniquizz/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { SongInfoCard } from '@/features/game/components/shared/SongInfoCard';
import { SongLikeButton } from '@/features/likes/components/SongLikeButton';
import { getVideoUrl } from '@/lib/video';
import { LIBRARY_COPY } from '@/features/library/copy/libraryCopy';
import { PrefVolumeVideo } from '@/features/settings/components/PrefVolumeVideo';
import type { LibrarySongNavigationScope } from '@/features/library/lib/librarySongNavigation';

interface LibrarySongDrawerProps {
  song: LibrarySong | null;
  onOpenChange: (open: boolean) => void;
  /** Start playback when the panel opens from a song's play control. */
  autoPlay?: boolean;
  navigation?: {
    scope: LibrarySongNavigationScope | null;
    hasNavigation: boolean;
    canGoPrevious: boolean;
    canGoNext: boolean;
    isLoading: boolean;
    hasError: boolean;
    goPrevious: () => void;
    goNext: () => void;
  };
}

const NO_NAVIGATION = {
  scope: null,
  hasNavigation: false,
  canGoPrevious: false,
  canGoNext: false,
  isLoading: false,
  hasError: false,
  goPrevious: () => undefined,
  goNext: () => undefined,
} as const;

export function LibrarySongDrawer({
  song,
  onOpenChange,
  autoPlay = false,
  navigation = NO_NAVIGATION,
}: LibrarySongDrawerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const songId = song?.id;
  const baseUrl = song ? getVideoUrl(song.videoKey) : '';
  const videoUrl = baseUrl;

  useEffect(() => {
    if (songId === undefined || !baseUrl) return;
    const el = videoRef.current;
    if (!el) return;

    const shouldPlay = autoPlay;

    const apply = () => {
      try {
        if (shouldPlay) void el.play().catch(() => {});
      } catch {
        /* Browser autoplay policies can reject playback without interrupting the reader. */
      }
    };

    if (el.readyState >= 1) {
      apply();
      return;
    }

    el.addEventListener('loadedmetadata', apply, { once: true });
    return () => el.removeEventListener('loadedmetadata', apply);
  }, [songId, baseUrl, autoPlay]);

  if (!song) return null;

  const typeLabel = formatSongTypeLabel(song.songType, song.sequence);

  return (
    <Dialog open={!!song} onOpenChange={onOpenChange}>
      <DialogContent className="grid max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-6xl gap-0 overflow-hidden rounded-2xl border-border bg-card p-0 shadow-2xl duration-200 sm:w-[calc(100%-3rem)] lg:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.9fr)] [@media(orientation:landscape)_and_(max-height:500px)]:h-[96dvh] [@media(orientation:landscape)_and_(max-height:500px)]:max-h-[96dvh] [@media(orientation:landscape)_and_(max-height:500px)]:grid-cols-[minmax(0,1.1fr)_minmax(20rem,1fr)] [&>button]:z-30 [&>button]:rounded-full [&>button]:bg-background/80 [&>button]:p-2">
        <div className="border-b border-border/60 bg-background lg:flex lg:items-center lg:border-b-0 lg:border-r [@media(orientation:landscape)_and_(max-height:500px)]:flex [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0 [@media(orientation:landscape)_and_(max-height:500px)]:items-center [@media(orientation:landscape)_and_(max-height:500px)]:justify-center [@media(orientation:landscape)_and_(max-height:500px)]:border-r [@media(orientation:landscape)_and_(max-height:500px)]:border-b-0">
          {videoUrl ? (
            <PrefVolumeVideo
              key={song.id}
              mediaRef={videoRef}
              src={videoUrl}
              controls
              autoPlay={autoPlay}
              playsInline
              preload="auto"
              className="aspect-video w-full bg-background"
              aria-label={`${LIBRARY_COPY.playPreview} — ${song.title}`}
            />
          ) : (
            <div className="flex aspect-video items-center justify-center bg-secondary/30 px-6 text-center text-sm text-muted-foreground">
              {LIBRARY_COPY.videoUnavailable}
            </div>
          )}
        </div>

        <div className="min-h-0 overflow-y-auto overscroll-contain">
          {navigation.hasNavigation || navigation.isLoading || navigation.hasError ? (
            <div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-3 sm:px-5 lg:pr-14 [@media(orientation:landscape)_and_(max-height:500px)]:pr-14">
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={LIBRARY_COPY.songPrevious}
                onClick={navigation.goPrevious}
                disabled={!navigation.canGoPrevious || navigation.isLoading}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline [@media(orientation:landscape)_and_(max-height:500px)]:!hidden">
                  {LIBRARY_COPY.songPrevious}
                </span>
              </Button>
              <span className="min-w-0 text-center text-xs font-medium text-muted-foreground">
                {navigation.scope === 'franchise'
                  ? LIBRARY_COPY.navigationScopeFranchise
                  : navigation.scope === 'anime'
                    ? LIBRARY_COPY.navigationScopeAnime
                    : LIBRARY_COPY.navigationScopeResults}
                {navigation.isLoading ? (
                  <LoaderCircle
                    className="ml-2 inline h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={LIBRARY_COPY.songNext}
                onClick={navigation.goNext}
                disabled={!navigation.canGoNext || navigation.isLoading}
                className="gap-2"
              >
                <span className="hidden sm:inline [@media(orientation:landscape)_and_(max-height:500px)]:!hidden">
                  {LIBRARY_COPY.songNext}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          ) : null}
          {navigation.hasError ? (
            <p
              role="alert"
              className="border-b border-border/60 px-5 py-2 text-sm text-destructive"
            >
              {LIBRARY_COPY.navigationError}
            </p>
          ) : null}

          <div className="space-y-5 p-5 md:p-6">
            <DialogHeader className="space-y-1 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="font-display text-xl">{song.title}</DialogTitle>
                {song.discovered && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {LIBRARY_COPY.discoveredBadge}
                  </span>
                )}
              </div>
              <DialogDescription className="text-sm">
                {song.artist} · {song.anime.name}
              </DialogDescription>
            </DialogHeader>

            <SongInfoCard
              animeName={song.anime.name}
              songTitle={song.title}
              artist={song.artist}
              type={typeLabel}
              difficulty={song.difficulty.toLowerCase()}
              franchise={song.franchise?.name}
              year={song.anime.seasonYear ?? undefined}
              format={song.anime.format}
              episodeRange={song.episodeRange}
              coverColor={song.anime.coverColor}
              coverImage={song.anime.coverImage ?? undefined}
              siteUrl={song.anime.siteUrl ?? undefined}
              isRevealed
              tags={song.tags}
              variant="band"
            />

            <div className="flex flex-col gap-2 border-t border-border/50 pt-4 sm:flex-row sm:flex-wrap sm:items-center">
              <SongLikeButton songId={song.id} initialLiked={song.liked} size="md" />
              {song.anime.siteUrl && (
                <Button variant="outline" className="gap-2" asChild>
                  <a href={song.anime.siteUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    {LIBRARY_COPY.openAnilist}
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
