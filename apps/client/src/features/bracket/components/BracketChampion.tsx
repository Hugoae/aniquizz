import { useState } from 'react';
import { ArrowLeft, Crown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { BracketSongView, BracketState } from '@aniquizz/shared';
import { Button } from '@/components/ui/button';
import { ConfettiLayer } from '@/features/game/components/modes/standard/gameover/ConfettiLayer';
import {
  GLOW,
  MULTI_VICTORY_CONFETTI,
} from '@/features/game/components/modes/standard/gameover/confettiPresets';
import { SongInfoCard } from '@/features/game/components/shared/SongInfoCard';
import { BracketBoard } from '@/features/bracket/components/BracketBoard';
import { BracketTreeIcon } from '@/features/bracket/components/BracketTreeIcon';
import { BracketPlayer } from '@/features/bracket/components/BracketDuelStage';
import type {
  BracketClipClock,
  BracketLaneLevel,
} from '@/features/bracket/hooks/useBracketExcerpt';
/**
 * Drawn above the clip. An inset shadow on the player itself sits under the video,
 * so a letterboxed file would hide the frame.
 */
const PLAYER_EDGE =
  "max-w-none after:pointer-events-none after:absolute after:inset-0 after:z-[1] after:content-[''] after:shadow-[inset_0_0_0_1px_hsl(var(--foreground)/0.35),inset_0_0_48px_hsl(var(--foreground)/0.14)]";

interface BracketChampionProps {
  state: BracketState;
  clocks: Record<number, BracketClipClock>;
  playingIds: ReadonlySet<number>;
  busy: boolean;
  levelFor: (songId: number) => BracketLaneLevel;
  bind: (songId: number) => (node: HTMLVideoElement | null) => void;
  onListen: (songId: number) => void;
  onSeek: (songId: number, seconds: number) => void;
  onHoldSeek: (songId: number, holding: boolean) => void;
  onVolume: (songId: number, volume: number) => void;
  onMuted: (songId: number, muted: boolean) => void;
  onLobby: () => void;
}

function WinnerStage({
  song,
  player,
}: {
  song: BracketSongView;
  player: Omit<BracketChampionProps, 'state' | 'onLobby'>;
}) {
  return (
    <div className="flex h-full min-h-0 w-full max-w-[820px] flex-col items-center">
      <Crown
        className="mb-2 h-8 w-8 shrink-0 animate-bounce text-warning drop-shadow-[0_0_10px_hsl(var(--warning)/0.5)]"
        aria-hidden="true"
      />
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center overflow-hidden">
        <div className="flex w-[min(100%,820px,calc((100dvh-24rem)*1.777))] max-w-full flex-col overflow-hidden rounded-xl border border-border">
          <BracketPlayer song={song} {...player} className={PLAYER_EDGE} />
          <div className="[&>div]:rounded-t-none [&>div]:shadow-none">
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
  );
}

/** Winner screen after the final. The board is the same visit, with a way back. */
export function BracketChampion(props: BracketChampionProps) {
  const { t } = useTranslation('bracket');
  const { state, onLobby, ...player } = props;
  const [board, setBoard] = useState(false);
  const song = state.champion;
  if (!song) return null;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {board ? null : (
        <ConfettiLayer dots={MULTI_VICTORY_CONFETTI} glowClassName={GLOW.multiVictory} />
      )}
      {board ? (
        <BracketBoard state={state} onBack={() => setBoard(false)} />
      ) : (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center gap-4 overflow-hidden px-4 py-3">
          <h1 className="shrink-0 overflow-visible px-2 text-center font-display text-3xl font-black uppercase italic tracking-normal sm:text-5xl">
            <span className="text-success drop-shadow-[0_0_16px_hsl(var(--success)/0.35)]">
              {t('champion')}
            </span>
          </h1>
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            <WinnerStage song={song} player={player} />
          </div>
          <div className="grid w-[min(100%,820px,calc((100dvh-24rem)*1.777))] max-w-full shrink-0 grid-cols-2 gap-3">
            <Button type="button" size="lg" variant="outline" className="w-full" onClick={onLobby}>
              <ArrowLeft aria-hidden="true" />
              {t('lobbyBack')}
            </Button>
            <Button type="button" size="lg" className="w-full" onClick={() => setBoard(true)}>
              <BracketTreeIcon />
              {t('finalBoard')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
