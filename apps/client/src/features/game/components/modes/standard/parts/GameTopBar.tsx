import { LogOut, Pause, Play, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FullscreenButton } from '@/components/layout/FullscreenButton';
import { ProfileButton } from '@/components/layout/ProfileButton';
import { cn } from '@/lib/utils';
import { useSettingsCopy } from '@/features/settings/copy/settingsCopy';
import { GAME_COPY } from '@/features/game/copy/gameCopy';
import { pick } from '@/lib/i18n/text';
import { FoundHeard } from '@/features/game/components/shared/RaceLaneStats';
import { TestMatchMark } from '@/features/hub/components/config/TestMatchOption';
import type { MyProfile } from './types';

interface GameTopBarProps {
  currentRound: number;
  totalRounds: number;
  isGamePaused: boolean;
  isPausePending: boolean;
  pauseVotes: number;
  pauseRequired: number;
  myProfile: MyProfile;
  onShowLeave: () => void;
  onVotePause: () => void;
  onShowProfile: () => void;
  onShowSettings: () => void;
  /** HTTP daily (and similar) has no pause vote. */
  showPause?: boolean;
  /** Hide Round N/M + bar when a custom meter (e.g. daily tracks) is shown below. */
  showRoundProgress?: boolean;
  /** Time-attack: titles found (the run clock lives on the video stage). */
  foundCount?: number | null;
  /** Titles heard, so the header shows found / heard. */
  heardCount?: number | null;
  /** Admin test match: nothing from this run is saved. */
  testMatch?: boolean;
  /** Red shortcut that opens this mode's end screen. Test matches only. */
  showFinishTest?: boolean;
  onFinishTest?: () => void;
}

export function GameTopBar({
  currentRound,
  totalRounds,
  isGamePaused,
  isPausePending,
  pauseVotes,
  pauseRequired,
  myProfile,
  onShowLeave,
  onVotePause,
  onShowProfile,
  onShowSettings,
  showPause = true,
  showRoundProgress = true,
  foundCount = null,
  heardCount = null,
  testMatch = false,
  showFinishTest = false,
  onFinishTest,
}: GameTopBarProps) {
  const roundProgress = totalRounds > 0 ? (currentRound / totalRounds) * 100 : 0;
  const copy = useSettingsCopy();
  const timeAttackMeter = foundCount != null;

  // Pause is a majority vote — surface the tally so a lone voter gets feedback
  // before the threshold is reached (a real gap today: nothing changed on click).
  const showPauseTally = !isGamePaused && pauseRequired > 1 && pauseVotes > 0;
  const pauseLabel = isGamePaused
    ? pick('Reprendre', 'Resume')
    : showPauseTally
      ? `Pause (${pauseVotes}/${pauseRequired})`
      : 'Pause';

  return (
    <header className="relative z-50 flex h-16 shrink-0 items-center justify-between border-b border-border bg-card/95 px-4">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={onShowLeave}
          className="gap-2 text-muted-foreground hover:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden md:inline">{pick('Quitter', 'Leave')}</span>
        </Button>
        {showFinishTest ? (
          <Button type="button" variant="destructive" size="sm" onClick={onFinishTest}>
            {pick('Finir la partie', 'End the match')}
          </Button>
        ) : null}
        {showPause && (
          <Button
            variant={isGamePaused || isPausePending || showPauseTally ? 'secondary' : 'outline'}
            size="sm"
            onClick={onVotePause}
            className={cn(
              'ml-2 gap-2',
              isGamePaused && 'border-none bg-warning text-warning-foreground hover:bg-warning/90',
            )}
          >
            {isGamePaused ? (
              <Play className="h-4 w-4 fill-current" />
            ) : (
              <Pause className="h-4 w-4 fill-current" />
            )}
            {pauseLabel}
          </Button>
        )}
      </div>

      <div className="pointer-events-none absolute left-1/2 flex h-full -translate-x-1/2 flex-col items-center justify-center pt-1">
        <div className={cn('flex items-center gap-2', showRoundProgress && 'mb-2')}>
          <span className="eq h-3.5 text-primary" aria-hidden="true">
            <i></i>
            <i></i>
            <i></i>
            <i></i>
          </span>
          <span className="font-display text-xl font-extrabold leading-none tracking-tight gradient-text">
            AniQuizz
          </span>
          {testMatch ? <TestMatchMark /> : null}
        </div>
        {showRoundProgress && timeAttackMeter && (
          <div className="pointer-events-auto flex items-center gap-3 font-mono text-sm tabular-nums">
            <span
              key={`${foundCount}-${heardCount ?? ''}`}
              className="animate-scale-in"
              aria-live="polite"
            >
              {heardCount != null ? (
                <FoundHeard found={foundCount} heard={heardCount} className="text-sm" />
              ) : (
                <span className="font-bold text-success">
                  {GAME_COPY.timeAttack.found(foundCount)}
                </span>
              )}
            </span>
          </div>
        )}
        {showRoundProgress && !timeAttackMeter && (
          <div className="pointer-events-auto flex w-64 items-center justify-center gap-3 text-[10px] text-muted-foreground">
            <span className="font-mono font-bold tabular-nums" aria-live="polite">
              Round {currentRound}/{totalRounds}
            </span>
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-md bg-secondary"
              role="progressbar"
              aria-valuenow={currentRound}
              aria-valuemin={0}
              aria-valuemax={totalRounds}
              aria-label={pick('Progression de la partie', 'Match progress')}
            >
              <div
                className="h-full bg-gradient-primary transition-all duration-1000"
                style={{ width: `${roundProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        <FullscreenButton />
        <Button
          variant="ghost"
          size="icon"
          onClick={onShowSettings}
          aria-label={copy.openAria}
          className="text-muted-foreground hover:text-foreground"
        >
          <Settings className="h-4 w-4" />
        </Button>
        <ProfileButton
          username={myProfile.username}
          avatar={myProfile.avatar}
          xp={myProfile.xp}
          onClick={onShowProfile}
        />
      </div>
    </header>
  );
}
