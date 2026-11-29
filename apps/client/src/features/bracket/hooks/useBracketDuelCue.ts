import { useEffect, useRef, useState } from 'react';
import { bracketRoundKind, type BracketState } from '@aniquizz/shared';
import { bracketApi } from '@/features/bracket/api/bracketApi';
import {
  playRandomIntro,
  playRandomLand,
  playRoulette,
  playUndoSweep,
  rouletteSteps,
  stopBracketCueAudio,
} from '@/features/bracket/lib/playBracketCue';

export type DuelCue =
  | { kind: 'random'; phase: 'stamp' | 'spin' | 'land'; songId: number; spotlightId: number }
  | { kind: 'undo'; phase: 'shake' | 'stamp' };

const UNDO_SHAKE_MS = 550;
const STAMP_MS = 1200;
const SPIN_MS = 3000;
const LAND_MS = 900;
/** Extra beat on the final duel so the winner can land before the result screen. */
const FINALE_EXTRA_MS = 900;

function revealDelay(current: BracketState, base: number): number {
  const duel = current.current;
  if (!duel || bracketRoundKind(duel.round, current.frameSize) !== 'final') return base;
  return base + FINALE_EXTRA_MS;
}

/** Full motion wins over the OS. Reduced, or an unset mode with OS reduce, skips the cue. */
function duelMotionOn(): boolean {
  const mode = document.documentElement.dataset.motion;
  if (mode === 'reduced') return false;
  if (mode === 'full') return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const UNDO_TOTAL_MS = UNDO_SHAKE_MS + STAMP_MS;

export function useBracketDuelCue(options: {
  busy: boolean;
  audioVolume: number;
  audioMuted: boolean;
  stopPlayback: () => void;
  /** Starts the request now. The screen waits at least `revealAt` ms, then crossfades. */
  commit: (task: Promise<BracketState>, revealAt: number) => void;
}) {
  const { busy, audioVolume, audioMuted, stopPlayback, commit } = options;
  const [cue, setCue] = useState<DuelCue | null>(null);
  const timers = useRef<number[]>([]);
  const cueRef = useRef(cue);
  cueRef.current = cue;

  const clearTimers = (): void => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  };

  const later = (ms: number, run: () => void): void => {
    const id = window.setTimeout(run, ms);
    timers.current.push(id);
  };

  useEffect(
    () => () => {
      clearTimers();
      stopBracketCueAudio();
    },
    [],
  );

  const undo = (current: BracketState): void => {
    if (busy || cueRef.current) return;
    stopPlayback();
    stopBracketCueAudio();
    playUndoSweep(audioVolume, audioMuted);
    const task = bracketApi.undo(current.id, current.revision);
    if (!duelMotionOn()) {
      commit(task, 0);
      return;
    }
    // Fade under the stamp, so it lifts onto the incoming duel.
    commit(task, Math.max(0, UNDO_TOTAL_MS - 380));
    setCue({ kind: 'undo', phase: 'shake' });
    later(UNDO_SHAKE_MS, () => {
      setCue({ kind: 'undo', phase: 'stamp' });
      later(STAMP_MS, () => setCue(null));
    });
  };

  const random = (current: BracketState): void => {
    const duel = current.current;
    if (!duel?.songB || busy || cueRef.current) return;
    const songId = Math.random() < 0.5 ? duel.songA.id : duel.songB.id;
    const songs = [duel.songA.id, duel.songB.id] as const;
    const winnerSide = songId === duel.songA.id ? 0 : 1;
    stopPlayback();
    stopBracketCueAudio();
    const task = bracketApi.choice(current.id, songId, current.revision);
    if (!duelMotionOn()) {
      playRandomLand(audioVolume, audioMuted);
      commit(task, 0);
      return;
    }
    const landHold = revealDelay(current, LAND_MS);
    commit(task, STAMP_MS + SPIN_MS + landHold);
    playRandomIntro(audioVolume, audioMuted);
    setCue({ kind: 'random', phase: 'stamp', songId, spotlightId: songs[0] });
    later(STAMP_MS, () => {
      const steps = rouletteSteps(winnerSide);
      playRoulette(steps, audioVolume, audioMuted);
      setCue({
        kind: 'random',
        phase: 'spin',
        songId,
        spotlightId: songs[steps[0]?.side ?? winnerSide],
      });
      for (const step of steps) {
        later(step.at * 1000, () => {
          setCue({
            kind: 'random',
            phase: 'spin',
            songId,
            spotlightId: songs[step.side],
          });
        });
      }
      later(SPIN_MS, () => {
        playRandomLand(audioVolume, audioMuted);
        setCue({ kind: 'random', phase: 'land', songId, spotlightId: songId });
        later(landHold, () => setCue(null));
      });
    });
  };

  const choose = (current: BracketState, songId: number): void => {
    const duel = current.current;
    if (!duel || busy || cueRef.current) return;
    stopPlayback();
    stopBracketCueAudio();
    playRandomLand(audioVolume, audioMuted);
    const task = bracketApi.choice(current.id, songId, current.revision);
    if (!duelMotionOn()) {
      commit(task, 0);
      return;
    }
    const hold = revealDelay(current, LAND_MS);
    commit(task, hold);
    setCue({ kind: 'random', phase: 'land', songId, spotlightId: songId });
    later(hold, () => setCue(null));
  };

  const cancel = (): void => {
    clearTimers();
    stopBracketCueAudio();
    setCue(null);
  };

  return { cue, undo, random, choose, cancel };
}
