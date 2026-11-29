import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  GAME_CONFIG,
  type BracketFrameSize,
  type BracketFilters,
  type BracketOffer,
  type BracketState,
} from '@aniquizz/shared';
import { getVideoUrl } from '@/lib/video';
import { bracketApi } from '@/features/bracket/api/bracketApi';
import { bracketPlayPath } from '@/features/bracket/lib/bracketPaths';

export interface BracketLaunchRequest {
  filters: BracketFilters;
  requested: BracketFrameSize;
  offer: BracketOffer;
  variety: boolean;
  test?: boolean;
}

const parked = new Set<HTMLVideoElement>();

/** Enough of the file to start. A stuck file must not hold the countdown forever. */
function warmClip(url: string): Promise<void> {
  if (!url) return Promise.resolve();
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    parked.add(video);
    let settled = false;
    const finish = (): void => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      parked.delete(video);
      video.removeAttribute('src');
      video.load();
      resolve();
    };
    const timer = window.setTimeout(finish, 12_000);
    video.addEventListener('canplay', finish, { once: true });
    video.addEventListener('error', finish, { once: true });
    video.src = url;
  });
}

function releaseParked(): void {
  for (const video of parked) {
    video.removeAttribute('src');
    video.load();
  }
  parked.clear();
}

export function useBracketLaunch() {
  const navigate = useNavigate();
  const { t } = useTranslation('bracket');
  const [loading, setLoading] = useState(false);
  const [count, setCount] = useState(5);
  const [clipsReady, setClipsReady] = useState(false);
  const cancelRef = useRef(0);
  const goneRef = useRef(false);
  const createdRef = useRef<BracketState | null>(null);

  useEffect(() => {
    if (!loading) return;
    const introSeconds = Math.round(GAME_CONFIG.TIMERS.INTRO_DELAY / 1000);
    const startedAt = Date.now();
    const tick = (): void => {
      const elapsed = (Date.now() - startedAt) / 1000;
      setCount(Math.max(0, Math.ceil(introSeconds - elapsed)));
    };
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    if (!loading || count !== 0 || !clipsReady || goneRef.current) return;
    const ready = createdRef.current;
    if (!ready) return;
    goneRef.current = true;
    releaseParked();
    navigate(bracketPlayPath(ready.id), { state: { bracket: ready } });
  }, [clipsReady, count, loading, navigate]);

  const start = useCallback(
    (body: BracketLaunchRequest): void => {
      if (loading) return;
      const ticket = ++cancelRef.current;
      goneRef.current = false;
      createdRef.current = null;
      setClipsReady(false);
      setLoading(true);
      void bracketApi
        .create(body)
        .then(async (state) => {
          if (cancelRef.current !== ticket) {
            await bracketApi.cancelLaunch(state.id).catch(() => undefined);
            return;
          }
          createdRef.current = state;
          const urls = [state.current?.songA, state.current?.songB]
            .filter((song) => song != null)
            .map((song) => getVideoUrl(song.playbackUrl));
          await Promise.all(urls.map((url) => warmClip(url)));
          if (cancelRef.current !== ticket || goneRef.current) {
            releaseParked();
            if (cancelRef.current !== ticket) {
              await bracketApi.cancelLaunch(state.id).catch(() => undefined);
            }
            return;
          }
          setClipsReady(true);
        })
        .catch((error: unknown) => {
          if (cancelRef.current !== ticket) return;
          toast.error(error instanceof Error ? error.message : t('createFailed'));
          releaseParked();
          setLoading(false);
        });
    },
    [loading, t],
  );

  const cancel = useCallback((): void => {
    if (goneRef.current) return;
    cancelRef.current += 1;
    releaseParked();
    const id = createdRef.current?.id;
    createdRef.current = null;
    setLoading(false);
    setClipsReady(false);
    if (!id) return;
    void bracketApi.cancelLaunch(id).catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : t('loadError'));
    });
  }, [t]);

  return { loading, count, clipsReady, start, cancel };
}
