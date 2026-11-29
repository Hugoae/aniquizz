import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { BracketSongView } from '@aniquizz/shared';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { SongInfoCard } from '@/features/game/components/shared/SongInfoCard';
import type {
  BracketClipClock,
  BracketLaneLevel,
} from '@/features/bracket/hooks/useBracketExcerpt';
import { useSettingsCopy } from '@/features/settings/copy/settingsCopy';
import { revealAccentStyle } from '@/features/game/lib/revealMeta';
import { getVideoUrl } from '@/lib/video';
import { cn } from '@/lib/utils';

interface BracketDuelStageProps {
  songA: BracketSongView;
  songB: BracketSongView | null;
  clocks: Record<number, BracketClipClock>;
  playingIds: ReadonlySet<number>;
  busy: boolean;
  canChoose: boolean;
  levelFor: (songId: number) => BracketLaneLevel;
  bind: (songId: number) => (node: HTMLVideoElement | null) => void;
  onListen: (songId: number) => void;
  onChoose: (songId: number) => void;
  onSeek: (songId: number, seconds: number) => void;
  onHoldSeek: (songId: number, holding: boolean) => void;
  onVolume: (songId: number, volume: number) => void;
  onMuted: (songId: number, muted: boolean) => void;
  /** Song the roulette is resting on. */
  spotlightSongId?: number | null;
  /** Hold and pulse the spotlight. The spin itself only pops. */
  spotlightPulse?: boolean;
  /** The song left behind, drawn in grayscale. */
  desaturateSongId?: number | null;
  /** Both songs, used while an undo is playing. */
  desaturateAll?: boolean;
}

/** Same frame on both sides, matching the in-game player proportion. */
const PLAYER_FRAME = 'aspect-video w-full max-w-[820px]';

export function BracketDuelStage(props: BracketDuelStageProps) {
  const { t } = useTranslation('bracket');
  const { songA, songB } = props;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col md:flex-row md:items-start">
      <BracketHalf {...props} song={songA} side="left" />
      {songB ? (
        <>
          <div className="pointer-events-none z-30 flex shrink-0 items-center justify-center py-2 md:w-24 md:self-start md:py-0">
            <div className="md:absolute md:left-1/2 md:top-0 md:flex md:aspect-video md:w-[min(820px,calc((100%-9rem)/2))] md:-translate-x-1/2 md:items-center md:justify-center">
              <VsMark label={t('versus')} />
            </div>
          </div>
          <BracketHalf {...props} song={songB} side="right" />
        </>
      ) : null}
    </div>
  );
}

function VsMark({ label }: { label: string }) {
  return (
    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-primary/50 bg-card font-display text-sm font-black tracking-widest text-primary shadow-lg">
      <span aria-hidden="true">VS</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

function formatClock(seconds: number): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest.toString().padStart(2, '0')}`;
}

function BracketHalf(
  props: BracketDuelStageProps & { song: BracketSongView; side: 'left' | 'right' },
) {
  const { t } = useTranslation('bracket');
  const {
    song,
    side,
    busy,
    canChoose,
    onChoose,
    spotlightSongId = null,
    spotlightPulse = false,
    desaturateSongId = null,
    desaturateAll = false,
  } = props;
  // Grow away from the center mark, anchored on the card, so the larger frame does not cover the VS.
  const growOrigin =
    side === 'left'
      ? 'origin-bottom md:origin-bottom-right'
      : 'origin-bottom md:origin-bottom-left';
  const [hot, setHot] = useState(false);
  const armed = canChoose && !busy;
  const spotlight = spotlightSongId === song.id;
  const washed = desaturateAll || desaturateSongId === song.id;

  return (
    <div
      className={cn(
        'relative flex min-h-0 min-w-0 flex-1 flex-col',
        (armed && hot) || spotlight ? 'z-20' : null,
      )}
    >
      <div className="pointer-events-none relative z-10 flex min-h-0 flex-1 items-start justify-center px-3">
        <div
          className={cn(
            'flex w-full max-w-[820px] flex-col overflow-hidden rounded-xl shadow-2xl',
            growOrigin,
            washed && 'grayscale',
            spotlight
              ? 'transition-[filter] duration-200 ease-out'
              : 'transition-[transform,filter] duration-300 ease-out',
            armed && hot && !spotlight && 'scale-105',
            spotlight && spotlightPulse && 'bracket-pick-pulse',
            spotlight && !spotlightPulse && 'bracket-spin-pop',
          )}
          style={
            (armed && hot) || (spotlight && !washed)
              ? revealAccentStyle(song.coverColor)
              : undefined
          }
        >
          <div className="pointer-events-auto">
            <BracketPlayer {...props} />
          </div>
          <div
            className="pointer-events-auto relative"
            onMouseEnter={() => {
              if (armed) setHot(true);
            }}
            onMouseLeave={() => setHot(false)}
          >
            {armed ? (
              <button
                type="button"
                className="absolute inset-0 z-0 cursor-pointer rounded-b-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
                aria-label={`${t('choose')} ${song.title}`}
                onClick={() => onChoose(song.id)}
                onFocus={() => setHot(true)}
                onBlur={() => setHot(false)}
              />
            ) : null}
            <div className="pointer-events-none relative z-10 [&>div]:rounded-t-none [&>div]:shadow-none">
              <SongInfoCard
                variant="band"
                isRevealed
                animeName={song.animeName}
                songTitle={song.title}
                artist={song.artist}
                type={`${song.songType}${song.sequence}`}
                difficulty={song.difficulty.toLowerCase()}
                franchise={song.franchiseName ?? undefined}
                year={song.seasonYear ?? undefined}
                season={song.season}
                format={song.format}
                episodeRange={song.episodeRange}
                coverImage={song.coverImage ?? undefined}
                songId={song.id}
                showLikeButton
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BracketPlayer({
  song,
  clocks,
  playingIds,
  busy,
  levelFor,
  bind,
  onListen,
  onSeek,
  onHoldSeek,
  onVolume,
  onMuted,
  className,
}: Pick<
  BracketDuelStageProps,
  | 'clocks'
  | 'playingIds'
  | 'busy'
  | 'levelFor'
  | 'bind'
  | 'onListen'
  | 'onSeek'
  | 'onHoldSeek'
  | 'onVolume'
  | 'onMuted'
> & { song: BracketSongView; className?: string }) {
  const { t } = useTranslation('bracket');
  const copy = useSettingsCopy();
  const url = getVideoUrl(song.playbackUrl);
  const blocked = song.unavailable || !url;
  const playing = playingIds.has(song.id);
  const level = levelFor(song.id);
  const clock = clocks[song.id] ?? { current: 0, duration: 0 };
  const max = clock.duration > 0 ? clock.duration : 1;
  const value = clock.duration > 0 ? Math.min(clock.current, clock.duration) : 0;
  const percent = copy.volumeValue(level.volume);
  const [chrome, setChrome] = useState(false);
  const hideTimer = useRef<number | null>(null);
  const clearHide = (): void => {
    if (hideTimer.current == null) return;
    window.clearTimeout(hideTimer.current);
    hideTimer.current = null;
  };
  useEffect(() => clearHide, []);
  const reveal = (): void => {
    clearHide();
    setChrome(true);
  };
  const conceal = (): void => {
    clearHide();
    hideTimer.current = window.setTimeout(() => setChrome(false), 1500);
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-b-none rounded-t-xl bg-background',
        PLAYER_FRAME,
        className,
      )}
      onMouseEnter={reveal}
      onMouseLeave={conceal}
    >
      {url ? (
        <>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption -- the clip is the song; no caption file exists */}
          <video
            ref={bind(song.id)}
            src={url}
            className="h-full w-full object-contain"
            preload="metadata"
            playsInline
            disablePictureInPicture
            controlsList="nodownload"
          />
        </>
      ) : (
        <div className="flex h-full items-center justify-center px-6 text-center text-sm text-warning">
          {t('unavailable')}
        </div>
      )}
      <button
        type="button"
        className={cn(
          'absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          chrome ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        disabled={blocked || busy}
        aria-label={playing ? t('stop') : t('listen')}
        onClick={() => onListen(song.id)}
      >
        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-border/70 bg-card/80 text-foreground shadow-lg">
          {playing ? (
            <Pause className="h-7 w-7 fill-current" aria-hidden="true" />
          ) : (
            <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
          )}
        </span>
      </button>
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-background/95 via-background/70 to-transparent px-2 pb-2 pt-10 transition-opacity duration-200',
          chrome ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <div className="flex items-center gap-2">
          <span className="w-9 shrink-0 text-right font-mono text-[11px] font-semibold tabular-nums text-foreground">
            {formatClock(value)}
          </span>
          <Slider
            className="w-auto min-w-0 flex-1"
            min={0}
            max={max}
            step={0.1}
            disabled={blocked || clock.duration <= 0}
            value={[value]}
            aria-label={t('seek')}
            aria-valuetext={`${formatClock(value)} / ${formatClock(clock.duration)}`}
            onPointerDown={() => onHoldSeek(song.id, true)}
            onPointerUp={() => onHoldSeek(song.id, false)}
            onValueChange={([next]) => {
              if (next == null) return;
              onHoldSeek(song.id, true);
              onSeek(song.id, next);
            }}
            onValueCommit={() => onHoldSeek(song.id, false)}
          />
          <span className="w-9 shrink-0 font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
            {formatClock(clock.duration)}
          </span>
        </div>
      </div>
      <div
        className={cn(
          'absolute right-3 top-3 z-30 transition-opacity duration-200',
          chrome ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <div className="group/vol flex items-center rounded-lg border border-border/60 bg-background/95 p-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-pressed={level.muted}
            aria-label={level.muted ? t('unmute') : t('mute')}
            className="h-8 w-8 rounded-md"
            onClick={() => onMuted(song.id, !level.muted)}
          >
            {level.muted || level.volume === 0 ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
          <Slider
            className="w-20"
            min={0}
            max={100}
            step={1}
            value={[level.volume]}
            aria-label={`${t('volume')}, ${percent}`}
            onValueChange={([next]) => {
              if (next == null) return;
              onVolume(song.id, next);
            }}
          />
          <span className="max-w-0 overflow-hidden whitespace-nowrap text-right font-mono text-[11px] font-semibold tabular-nums text-muted-foreground opacity-0 transition-all duration-200 group-hover/vol:ml-2 group-hover/vol:mr-2 group-hover/vol:max-w-14 group-hover/vol:opacity-100 group-focus-within/vol:ml-2 group-focus-within/vol:mr-2 group-focus-within/vol:max-w-14 group-focus-within/vol:opacity-100">
            {percent}
          </span>
        </div>
      </div>
    </div>
  );
}
