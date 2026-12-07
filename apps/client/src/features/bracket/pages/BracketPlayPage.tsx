import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Dices, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import type { BracketState } from '@aniquizz/shared';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { BracketApiError, bracketApi } from '@/features/bracket/api/bracketApi';
import { BracketCueStamp } from '@/features/bracket/components/BracketCueStamp';
import { BracketChampion } from '@/features/bracket/components/BracketChampion';
import { BracketDuelStage } from '@/features/bracket/components/BracketDuelStage';
import { BracketMatchShell } from '@/features/bracket/components/BracketMatchBar';
import { useBracketDuelCue, type DuelCue } from '@/features/bracket/hooks/useBracketDuelCue';
import { usePlayerPrefs } from '@/features/settings/context/PlayerPrefsContext';
import { GlobalSettingsModal } from '@/features/settings/components/GlobalSettingsModal';
import { cn } from '@/lib/utils';
import { draftFromBracket, saveBracketSetupDraft } from '@/features/bracket/lib/bracketSetupDraft';
import { BRACKET_SETUP_PATH, bracketPlayPath } from '@/features/bracket/lib/bracketPaths';
import {
  bracketMatchCounter,
  bracketSegmentFills,
  bracketSegmentWeights,
  bracketStageLabel,
} from '@/features/bracket/lib/bracketStage';
import {
  useBracketExcerpt,
  type BracketClipClock,
  type BracketLaneLevel,
} from '@/features/bracket/hooks/useBracketExcerpt';

const DUEL_FADE_MS = 380;

/** Full motion wins over the OS. Reduced, or an unset mode with OS reduce, skips the fade. */
function duelMotionOn(): boolean {
  const mode = document.documentElement.dataset.motion;
  if (mode === 'reduced') return false;
  if (mode === 'full') return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function BracketPlayPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation('bracket');
  const { audioVolume, audioMuted } = usePlayerPrefs();
  const [state, setState] = useState<BracketState | null>(() => {
    const seeded = (location.state as { bracket?: BracketState } | null)?.bracket;
    return seeded?.id === id ? seeded : null;
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [finishingTest, setFinishingTest] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef<number | null>(null);
  const cancelCue = useRef<() => void>(() => {});
  const mounted = useRef(true);
  const player = useBracketExcerpt();
  const stopPlayback = player.stop;
  const duel = state?.current;
  if (duel) {
    player.placeLane(duel.songA.id, 'left');
    if (duel.songB) player.placeLane(duel.songB.id, 'right');
  }

  useEffect(() => {
    let cancelled = false;
    void bracketApi
      .get(id)
      .then((next) => {
        if (!cancelled) setState(next);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : t('loadError'));
      });
    return () => {
      cancelled = true;
    };
  }, [id, t]);

  useEffect(() => {
    stopPlayback();
  }, [state?.current?.id, stopPlayback]);

  useEffect(() => {
    // Strict Mode runs the cleanup once on mount. Without this reset the page
    // looks alive but every later choice is dropped, and busy stays on.
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (leaveTimer.current != null) window.clearTimeout(leaveTimer.current);
    };
  }, []);

  const handoff = (next: BracketState): void => {
    if (!mounted.current) return;
    if (!duelMotionOn()) {
      setState(next);
      setLeaving(false);
      setBusy(false);
      return;
    }
    setLeaving(true);
    if (leaveTimer.current != null) window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => {
      leaveTimer.current = null;
      setState(next);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setLeaving(false);
          setBusy(false);
        });
      });
    }, DUEL_FADE_MS);
  };

  const fail = (reason: unknown): void => {
    if (!mounted.current) return;
    if (leaveTimer.current != null) window.clearTimeout(leaveTimer.current);
    cancelCue.current();
    setLeaving(false);
    setBusy(false);
    if (reason instanceof BracketApiError && reason.status === 409 && reason.bracket) {
      setState(reason.bracket);
      toast.message(t('conflict'));
      return;
    }
    toast.error(reason instanceof Error ? reason.message : t('loadError'));
  };

  const commit = (task: Promise<BracketState>, revealAt: number): void => {
    if (!state || busy) return;
    setBusy(true);
    const started = performance.now();
    void task
      .then((next) => {
        if (!mounted.current) return;
        const wait = Math.max(0, revealAt - (performance.now() - started));
        if (leaveTimer.current != null) window.clearTimeout(leaveTimer.current);
        leaveTimer.current = window.setTimeout(() => {
          leaveTimer.current = null;
          handoff(next);
        }, wait);
      })
      .catch(fail);
  };

  const { cue, undo, random, choose, cancel } = useBracketDuelCue({
    busy,
    audioVolume,
    audioMuted,
    stopPlayback,
    commit,
  });
  cancelCue.current = cancel;

  const listen = (songId: number): void => {
    void player.toggle(songId).then((ok) => {
      if (!ok) toast.error(t('playbackFailed'));
    });
  };

  const finishTest = (): void => {
    if (!state || finishingTest || state.status !== 'IN_PROGRESS' || !state.testBracket) return;
    setFinishingTest(true);
    void bracketApi
      .finishTest(state.id)
      .then((next) => {
        if (mounted.current) setState(next);
      })
      .catch((reason: unknown) => {
        toast.error(reason instanceof Error ? reason.message : t('loadError'));
      })
      .finally(() => {
        if (mounted.current) setFinishingTest(false);
      });
  };

  const leaveToSetup = (): void => {
    if (!state) {
      navigate(BRACKET_SETUP_PATH);
      return;
    }
    const draft = draftFromBracket(state);
    void saveBracketSetupDraft(draft);
    navigate(BRACKET_SETUP_PATH, { state: { bracketSetup: draft } });
  };

  const counter =
    state?.current != null ? bracketMatchCounter(state.duels, state.current.round) : null;
  const segments = state
    ? bracketSegmentFills(state.duels, state.frameSize, state.status === 'COMPLETED')
    : [];
  const weights = state ? bracketSegmentWeights(state.frameSize, state.byeCount) : [];
  const matchLabel = counter ? `${counter.current} / ${counter.total}` : '';

  return (
    <>
      <BracketMatchShell
        className={cue?.kind === 'undo' && cue.phase === 'shake' ? 'bracket-shake' : undefined}
        description={t('subtitle')}
        path={id ? bracketPlayPath(id) : BRACKET_SETUP_PATH}
        segments={segments}
        weights={weights}
        matchLabel={matchLabel}
        progressLabel={
          state
            ? counter
              ? t('progress', { current: counter.current, total: counter.total })
              : t('progressDone', { done: state.completedDuels, total: state.realDuels })
            : t('loading')
        }
        testBracket={state?.testBracket === true}
        showFinishTest={state?.testBracket === true && state.status === 'IN_PROGRESS'}
        finishingTest={finishingTest}
        onFinishTest={finishTest}
        onLeave={() => setLeaveOpen(true)}
      >
        {!state && !error ? (
          <p className="m-auto text-sm text-muted-foreground">{t('loading')}</p>
        ) : null}
        {error ? <p className="m-auto text-sm text-warning">{error}</p> : null}
        {state ? (
          <PlayBody
            state={state}
            busy={busy}
            clocks={player.clocks}
            playingIds={player.playingIds}
            levelFor={player.levelFor}
            bind={player.bind}
            onListen={listen}
            onSeek={player.seek}
            onHoldSeek={player.holdSeek}
            onChoose={(songId) => choose(state, songId)}
            onLobby={leaveToSetup}
            onVolume={player.setLaneVolume}
            onMuted={player.setLaneMuted}
            cue={cue}
            leaving={leaving}
            onUndo={() => undo(state)}
            onRandom={() => random(state)}
          />
        ) : null}
        <AlertDialog open={leaveOpen} onOpenChange={setLeaveOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('leaveTitle')}</AlertDialogTitle>
              <AlertDialogDescription>
                {state?.status === 'IN_PROGRESS' ? t('leaveBody') : t('leaveBodyDone')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
              <AlertDialogAction onClick={leaveToSetup}>{t('leaveConfirm')}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </BracketMatchShell>
      <GlobalSettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
      {cue?.kind === 'undo' && cue.phase === 'stamp' ? <BracketCueStamp tone="undo" /> : null}
      {cue?.kind === 'random' && cue.phase === 'stamp' ? <BracketCueStamp tone="random" /> : null}
    </>
  );
}

function PlayBody({
  state,
  busy,
  clocks,
  playingIds,
  levelFor,
  bind,
  onListen,
  onSeek,
  onHoldSeek,
  onChoose,
  onLobby,
  onVolume,
  onMuted,
  onUndo,
  onRandom,
  cue,
  leaving,
}: {
  state: BracketState;
  busy: boolean;
  clocks: Record<number, BracketClipClock>;
  playingIds: ReadonlySet<number>;
  levelFor: (songId: number) => BracketLaneLevel;
  bind: (songId: number) => (node: HTMLVideoElement | null) => void;
  onListen: (songId: number) => void;
  onSeek: (songId: number, seconds: number) => void;
  onHoldSeek: (songId: number, holding: boolean) => void;
  onChoose: (songId: number) => void;
  onLobby: () => void;
  onVolume: (songId: number, volume: number) => void;
  onMuted: (songId: number, muted: boolean) => void;
  onUndo: () => void;
  onRandom: () => void;
  cue: DuelCue | null;
  leaving: boolean;
}) {
  const { t } = useTranslation('bracket');
  const playable = state.status === 'IN_PROGRESS';
  const canUndo = playable && state.completedDuels > 0;
  const canRandom = playable && state.current?.songB != null;
  const notice = state.status === 'ABANDONED' ? t('abandonedReadonly') : null;

  const loserId =
    cue?.kind === 'random' && cue.phase === 'land' && state.current?.songB
      ? cue.songId === state.current.songA.id
        ? state.current.songB.id
        : state.current.songA.id
      : null;

  return (
    <div
      className={cn(
        'bracket-duel-face relative flex min-h-0 flex-1 flex-col',
        leaving && 'bracket-duel-out',
      )}
    >
      {notice ? (
        <p className="shrink-0 px-4 py-2 text-center text-xs text-muted-foreground">{notice}</p>
      ) : null}

      {state.current ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="mb-8 mt-5 flex shrink-0 flex-col items-center gap-3 sm:mb-10 sm:mt-7">
            <h2
              className="text-center font-display text-3xl font-black uppercase tracking-[0.18em] sm:text-4xl"
              style={{
                backgroundImage: 'var(--gradient-stage)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {bracketStageLabel(t, state.current.round, state.frameSize)}
            </h2>
            <span className="h-0.5 w-16 rounded-full bg-gradient-primary" aria-hidden="true" />
            {canUndo || canRandom ? (
              <div className="mt-1 flex items-center gap-2">
                {canUndo ? (
                  <Button
                    type="button"
                    variant="glass"
                    size="sm"
                    disabled={busy || cue != null}
                    onClick={onUndo}
                    aria-label={t('undo')}
                  >
                    <Undo2 aria-hidden="true" />
                    {t('undoShort')}
                  </Button>
                ) : null}
                {canRandom ? (
                  <Button
                    type="button"
                    variant="glass"
                    size="sm"
                    disabled={busy || cue != null}
                    onClick={onRandom}
                  >
                    <Dices aria-hidden="true" />
                    {t('random')}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
          <BracketDuelStage
            songA={state.current.songA}
            songB={state.current.songB}
            clocks={clocks}
            playingIds={playingIds}
            busy={busy}
            canChoose={playable && cue == null && !leaving}
            spotlightSongId={
              cue?.kind === 'random' && cue.phase !== 'stamp' ? cue.spotlightId : null
            }
            spotlightPulse={cue?.kind === 'random' && cue.phase === 'land'}
            desaturateAll={cue?.kind === 'undo'}
            desaturateSongId={loserId}
            levelFor={levelFor}
            bind={bind}
            onListen={onListen}
            onChoose={onChoose}
            onSeek={onSeek}
            onHoldSeek={onHoldSeek}
            onVolume={onVolume}
            onMuted={onMuted}
          />
        </div>
      ) : state.champion ? (
        <BracketChampion
          state={state}
          clocks={clocks}
          playingIds={playingIds}
          busy={busy}
          levelFor={levelFor}
          bind={bind}
          onListen={onListen}
          onSeek={onSeek}
          onHoldSeek={onHoldSeek}
          onVolume={onVolume}
          onMuted={onMuted}
          onLobby={onLobby}
        />
      ) : (
        <p className="m-auto text-sm text-muted-foreground">{t('loading')}</p>
      )}
    </div>
  );
}
