import { useMemo } from 'react';
import { Check, Music2, Timer, User, X, Zap } from 'lucide-react';
import { formatSpeedTimeSeconds, type RoundHistoryEntry } from '@aniquizz/shared';
import { answerTypeDisplayLabel } from '@/features/game/lib/answerTypeLabel';
import { SongLikeButton } from '@/features/likes/components/SongLikeButton';
import { formatSpeedRankLabel } from '@/features/game/copy/speedRankCopy';
import { pick, tx } from '@/lib/i18n/text';
import { cn } from '@/lib/utils';

interface RoundHistoryListProps {
  history: RoundHistoryEntry[];
  /** Show the song type chip (used in the richer solo list). */
  showType?: boolean;
  /** Speed-bonus match — show rank, time, and point breakdown per round. */
  speedBonusEnabled?: boolean;
  /** Hide the +N / 0 column (daily has no points). */
  showPoints?: boolean;
}

function SpeedPointsBreakdown({ round }: { round: RoundHistoryEntry }) {
  const bonus = round.speedBonus ?? 0;
  const base = bonus > 0 ? round.points - bonus : round.points;

  if (!round.isCorrect) {
    return <div className="text-lg font-bold text-muted-foreground/50">0</div>;
  }

  if (bonus > 0) {
    return (
      <div className="space-y-0.5">
        <div className="text-lg font-bold text-success">+{round.points}</div>
        <div className="font-mono text-[10px] tabular-nums text-muted-foreground">
          {base}+{bonus}
        </div>
      </div>
    );
  }

  return <div className="text-lg font-bold text-success">+{round.points}</div>;
}

/** Per-round recap rows shared by the solo panel and the multi detail dialog. */
export function RoundHistoryList({
  history,
  showType = true,
  speedBonusEnabled = false,
  showPoints = true,
}: RoundHistoryListProps) {
  const speedSummary = useMemo(() => {
    if (!speedBonusEnabled || history.length === 0) return null;

    const timed = history.filter((r) => r.isCorrect && r.answerTimeMs != null);
    const podiums = history.filter(
      (r) => r.speedRank != null && r.speedRank > 0 && r.speedRank <= 3,
    );
    const fastestMs = timed.reduce<number | null>(
      (best, r) =>
        r.answerTimeMs != null && (best == null || r.answerTimeMs < best) ? r.answerTimeMs : best,
      null,
    );

    return { podiums: podiums.length, fastestMs };
  }, [history, speedBonusEnabled]);

  if (!history || history.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        {pick(
          'Aucun détail de round disponible pour cette partie.',
          'No round breakdown for this match.',
        )}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {speedBonusEnabled && speedSummary && (
        <div className="flex flex-wrap gap-3 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs font-semibold text-accent">
          <span className="inline-flex items-center gap-1">
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            {pick(
              `${speedSummary.podiums} podium${speedSummary.podiums > 1 ? 's' : ''} vitesse`,
              `${speedSummary.podiums} speed podium${speedSummary.podiums > 1 ? 's' : ''}`,
            )}
          </span>
          {speedSummary.fastestMs != null && (
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              {pick('Meilleur', 'Best')}: {formatSpeedTimeSeconds(speedSummary.fastestMs)} s
            </span>
          )}
        </div>
      )}

      {history.map((round) => (
        <div
          key={round.round}
          className="flex items-center gap-4 rounded-lg border border-border/60 bg-background/50 p-3"
        >
          <div className="flex w-10 flex-col items-center justify-center gap-1">
            <span className="font-mono text-[10px] text-muted-foreground">#{round.round}</span>
            <div
              className={cn(
                'rounded-full p-1.5',
                round.isCorrect
                  ? 'bg-success/20 text-success'
                  : 'bg-destructive/20 text-destructive',
              )}
            >
              {round.isCorrect ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-base font-bold">{round.song.anime}</span>
              {showType && round.song.type && (
                <span className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                  {round.song.type}
                </span>
              )}
              {round.answerType && (
                <span className="rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                  {answerTypeDisplayLabel(round.answerType)}
                </span>
              )}
            </div>

            {round.song.artist?.trim() && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <User className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                <span className="truncate">{round.song.artist}</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Music2 className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
              <span className="truncate">{round.song.title}</span>
            </div>

            {speedBonusEnabled && round.isCorrect && round.answerTimeMs != null && (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-accent">
                  <Timer className="h-3 w-3" aria-hidden="true" />
                  {formatSpeedTimeSeconds(round.answerTimeMs)} s
                </span>
                {round.speedRank != null && round.speedRank > 0 && (
                  <span className="rounded-md border border-accent/30 bg-accent/10 px-1.5 py-0.5 text-accent">
                    {formatSpeedRankLabel(round.speedRank)} {tx('game', 'correctTag')}
                  </span>
                )}
              </div>
            )}

            {!round.isCorrect &&
              (round.myAnswer && round.myAnswer.trim() ? (
                <div className="mt-1 truncate text-[11px] text-destructive/80">
                  {tx('game', 'yourAnswer')} <span className="line-through">{round.myAnswer}</span>
                </div>
              ) : (
                <div className="mt-1 truncate text-[11px] italic text-muted-foreground/60">
                  {tx('game', 'noAnswer')}
                </div>
              ))}
          </div>

          <SongLikeButton songId={round.song.id} size="sm" stopPropagation />

          {showPoints && (
            <div className="min-w-[60px] text-right">
              {speedBonusEnabled ? (
                <SpeedPointsBreakdown round={round} />
              ) : (
                <div
                  className={cn(
                    'text-lg font-bold',
                    round.isCorrect ? 'text-success' : 'text-muted-foreground/50',
                  )}
                >
                  {round.isCorrect ? `+${round.points}` : '0'}
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
