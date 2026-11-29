import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';

interface Camera {
  x: number;
  y: number;
  scale: number;
}

const MIN_SCALE = 0.05;
const MAX_SCALE = 2.5;
/**
 * Below this, fitting the whole tree would shrink the chips too far.
 * Large brackets open at natural size instead, and the outer rounds leave the screen.
 */
const OPEN_IF_BELOW = 0.55;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * Opens a large bracket zoomed on the champion. The fit control still shows the whole tree.
 * Wheel, buttons, and drag zoom and pan; outer rounds are allowed to leave the screen.
 */
export function useBracketBoardCamera(resetKey: string) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<Camera>({ x: 0, y: 0, scale: 1 });
  const movedRef = useRef(false);
  const frameRef = useRef<'open' | 'fit'>('open');
  const dragRef = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, scale: 1 });
  const [ready, setReady] = useState(false);

  const apply = useCallback((next: Camera): void => {
    const current = cameraRef.current;
    if (current.x === next.x && current.y === next.y && current.scale === next.scale) return;
    cameraRef.current = next;
    setCamera(next);
  }, []);

  const frame = useCallback(
    (mode: 'open' | 'fit'): boolean => {
      const viewport = viewportRef.current;
      const tree = treeRef.current;
      if (!viewport || !tree) return false;
      const width = tree.offsetWidth;
      const height = tree.offsetHeight;
      if (width < 8 || height < 8) return false;
      const pad = 32;
      const fitScale = Math.min(
        (viewport.clientWidth - pad) / width,
        (viewport.clientHeight - pad) / height,
      );
      const fitted = clamp(fitScale, MIN_SCALE, 1);
      const scale = mode === 'fit' || fitScale >= OPEN_IF_BELOW ? fitted : 1;
      apply({ x: 0, y: 0, scale });
      return true;
    },
    [apply],
  );

  useLayoutEffect(() => {
    movedRef.current = false;
    frameRef.current = 'open';
    setReady(false);
    let frameId = 0;
    let attempts = 0;
    const measure = (): void => {
      attempts += 1;
      if (frame('open') || attempts > 12) {
        setReady(true);
        return;
      }
      frameId = window.requestAnimationFrame(measure);
    };
    measure();
    return () => window.cancelAnimationFrame(frameId);
  }, [frame, resetKey]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(() => {
      if (!movedRef.current) frame(frameRef.current);
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [frame]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onWheel = (event: WheelEvent): void => {
      event.preventDefault();
      movedRef.current = true;
      const current = cameraRef.current;
      const scale = clamp(
        current.scale * (event.deltaY < 0 ? 1.12 : 1 / 1.12),
        MIN_SCALE,
        MAX_SCALE,
      );
      const rect = viewport.getBoundingClientRect();
      const cx = event.clientX - rect.left - rect.width / 2;
      const cy = event.clientY - rect.top - rect.height / 2;
      const ratio = scale / current.scale;
      apply({
        scale,
        x: cx - (cx - current.x) * ratio,
        y: cy - (cy - current.y) * ratio,
      });
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [apply]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return;
    movedRef.current = true;
    const current = cameraRef.current;
    dragRef.current = { px: event.clientX, py: event.clientY, x: current.x, y: current.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    const start = dragRef.current;
    if (!start) return;
    apply({
      ...cameraRef.current,
      x: start.x + event.clientX - start.px,
      y: start.y + event.clientY - start.py,
    });
  };

  const onPointerUp = (): void => {
    dragRef.current = null;
  };

  const zoomBy = (factor: number): void => {
    movedRef.current = true;
    const current = cameraRef.current;
    apply({ ...current, scale: clamp(current.scale * factor, MIN_SCALE, MAX_SCALE) });
  };

  const reset = (): void => {
    movedRef.current = false;
    frameRef.current = 'fit';
    frame('fit');
  };

  return {
    viewportRef,
    treeRef,
    camera,
    ready,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    zoomBy,
    reset,
  };
}
