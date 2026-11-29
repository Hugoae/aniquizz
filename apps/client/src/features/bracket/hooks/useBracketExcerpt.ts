import { useCallback, useEffect, useRef, useState } from 'react';
import { usePlayerPrefs } from '@/features/settings/context/PlayerPrefsContext';

export interface BracketClipClock {
  current: number;
  duration: number;
}

export interface BracketLaneLevel {
  volume: number;
  muted: boolean;
}

const applyLevel = (node: HTMLVideoElement, muted: boolean, volume: number): void => {
  node.muted = muted;
  node.volume = muted ? 0 : Math.min(1, Math.max(0, volume / 100));
};

const readClock = (node: HTMLVideoElement): BracketClipClock => ({
  current: Number.isFinite(node.currentTime) ? node.currentTime : 0,
  duration: Number.isFinite(node.duration) ? node.duration : 0,
});

/**
 * Each lane plays on its own, from the start through the end of the file.
 * Mute and volume stay on that lane, so one side can stay visible while the
 * other is the one you hear. Nothing loops.
 */
export function useBracketExcerpt() {
  const nodes = useRef(new Map<number, HTMLVideoElement>());
  const cleanups = useRef(new Map<number, () => void>());
  const binders = useRef(new Map<number, (node: HTMLVideoElement | null) => void>());
  const scrubbing = useRef(new Set<number>());
  const { audioVolume, audioMuted } = usePlayerPrefs();
  const [overrides, setOverrides] = useState<Record<number, { volume?: number; muted?: boolean }>>(
    {},
  );
  const [clocks, setClocks] = useState<Record<number, BracketClipClock>>({});
  const [playingIds, setPlayingIds] = useState<ReadonlySet<number>>(() => new Set());

  const levelFor = useCallback(
    (songId: number): BracketLaneLevel => {
      const over = overrides[songId];
      return {
        volume: over?.volume ?? audioVolume,
        muted: over?.muted ?? audioMuted,
      };
    },
    [audioMuted, audioVolume, overrides],
  );

  const levelRef = useRef(levelFor);
  levelRef.current = levelFor;

  const markPlaying = useCallback((songId: number, playing: boolean): void => {
    setPlayingIds((current) => {
      if (current.has(songId) === playing) return current;
      const next = new Set(current);
      if (playing) next.add(songId);
      else next.delete(songId);
      return next;
    });
  }, []);

  const publish = useCallback((songId: number, node: HTMLVideoElement): void => {
    if (scrubbing.current.has(songId)) return;
    const next = readClock(node);
    setClocks((current) => {
      const previous = current[songId];
      if (
        previous &&
        previous.duration === next.duration &&
        Math.abs(previous.current - next.current) < 0.05
      ) {
        return current;
      }
      return { ...current, [songId]: next };
    });
  }, []);

  useEffect(() => {
    for (const [songId, node] of nodes.current) {
      const level = levelFor(songId);
      applyLevel(node, level.muted, level.volume);
    }
  }, [levelFor]);

  const register = useCallback(
    (songId: number, node: HTMLVideoElement | null): void => {
      const detach = cleanups.current.get(songId);
      if (!node) {
        detach?.();
        cleanups.current.delete(songId);
        nodes.current.delete(songId);
        return;
      }
      if (nodes.current.get(songId) === node) return;
      detach?.();
      node.loop = false;
      node.playsInline = true;
      const onTick = (): void => publish(songId, node);
      const onEnded = (): void => {
        scrubbing.current.delete(songId);
        publish(songId, node);
        markPlaying(songId, false);
      };
      node.addEventListener('timeupdate', onTick);
      node.addEventListener('loadedmetadata', onTick);
      node.addEventListener('durationchange', onTick);
      node.addEventListener('ended', onEnded);
      cleanups.current.set(songId, () => {
        node.removeEventListener('timeupdate', onTick);
        node.removeEventListener('loadedmetadata', onTick);
        node.removeEventListener('durationchange', onTick);
        node.removeEventListener('ended', onEnded);
      });
      nodes.current.set(songId, node);
      const level = levelRef.current(songId);
      applyLevel(node, level.muted, level.volume);
    },
    [markPlaying, publish],
  );

  const bind = useCallback(
    (songId: number): ((node: HTMLVideoElement | null) => void) => {
      const existing = binders.current.get(songId);
      if (existing) return existing;
      const next = (node: HTMLVideoElement | null): void => register(songId, node);
      binders.current.set(songId, next);
      return next;
    },
    [register],
  );

  const stop = useCallback((): void => {
    for (const node of nodes.current.values()) node.pause();
    setPlayingIds(new Set());
  }, []);

  const toggle = useCallback(
    async (songId: number): Promise<boolean> => {
      const node = nodes.current.get(songId);
      if (!node) return false;
      if (!node.paused) {
        node.pause();
        publish(songId, node);
        markPlaying(songId, false);
        return true;
      }
      const duration = Number.isFinite(node.duration) ? node.duration : 0;
      if (node.ended || (duration > 0 && node.currentTime >= duration - 0.05)) {
        node.currentTime = 0;
      }
      try {
        await node.play();
        markPlaying(songId, true);
        return true;
      } catch {
        markPlaying(songId, false);
        return false;
      }
    },
    [markPlaying, publish],
  );

  const seek = useCallback((songId: number, seconds: number): void => {
    const node = nodes.current.get(songId);
    if (!node || !Number.isFinite(seconds)) return;
    const duration = Number.isFinite(node.duration) ? node.duration : 0;
    const next = duration > 0 ? Math.min(Math.max(0, seconds), duration) : Math.max(0, seconds);
    node.currentTime = next;
    setClocks((current) => ({
      ...current,
      [songId]: { current: next, duration },
    }));
  }, []);

  const holdSeek = useCallback((songId: number, holding: boolean): void => {
    if (holding) scrubbing.current.add(songId);
    else scrubbing.current.delete(songId);
  }, []);

  const setLaneVolume = useCallback((songId: number, volume: number): void => {
    setOverrides((current) => ({
      ...current,
      [songId]: {
        ...current[songId],
        volume,
        ...(volume > 0 ? { muted: false } : { muted: true }),
      },
    }));
  }, []);

  const setLaneMuted = useCallback((songId: number, muted: boolean): void => {
    setOverrides((current) => ({
      ...current,
      [songId]: { ...current[songId], muted },
    }));
  }, []);

  useEffect(
    () => () => {
      for (const node of nodes.current.values()) node.pause();
    },
    [],
  );

  return {
    clocks,
    playingIds,
    levelFor,
    bind,
    toggle,
    seek,
    holdSeek,
    stop,
    setLaneVolume,
    setLaneMuted,
  };
}
