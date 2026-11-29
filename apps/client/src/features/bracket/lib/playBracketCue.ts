/** Procedural cues (no assets). Undo falls. Random opens with a rise, ticks a two-note pattern, then resolves on a chord. */

interface Note {
  freq: number;
  start: number;
  duration: number;
  type: OscillatorType;
  /** Share of the peak gain. */
  level: number;
}

export interface RouletteStep {
  /** Seconds from the start of the spin. */
  at: number;
  side: 0 | 1;
}

const INTRO: Note[] = [
  { freq: 392, start: 0, duration: 0.11, type: 'triangle', level: 0.4 },
  { freq: 494, start: 0.1, duration: 0.11, type: 'triangle', level: 0.48 },
  { freq: 587, start: 0.2, duration: 0.13, type: 'sine', level: 0.62 },
  { freq: 784, start: 0.32, duration: 0.3, type: 'sine', level: 0.9 },
];

const LAND: Note[] = [
  { freq: 523, start: 0, duration: 0.2, type: 'sine', level: 0.5 },
  { freq: 659, start: 0, duration: 0.2, type: 'sine', level: 0.42 },
  { freq: 784, start: 0.03, duration: 0.24, type: 'triangle', level: 0.7 },
  { freq: 1046, start: 0.1, duration: 0.32, type: 'sine', level: 1 },
];

/** Early beats stay readable. The last ones stretch so the landing can be followed. */
function rouletteGap(at: number): number {
  const progress = at / 3;
  return 0.18 + progress ** 2.2 * 0.5;
}

/** Lands on the winner. The final move is never quicker than the beats before it. */
export function rouletteSteps(winnerSide: 0 | 1): RouletteStep[] {
  const steps: RouletteStep[] = [];
  let at = 0;
  let side: 0 | 1 = 0;
  while (at < 2.35) {
    steps.push({ at, side });
    side = side === 0 ? 1 : 0;
    at += rouletteGap(at);
  }
  const last = steps[steps.length - 1];
  if (last && last.side !== winnerSide) {
    const gap = Math.max(rouletteGap(last.at), 0.46);
    steps.push({ at: Math.min(2.9, last.at + gap), side: winnerSide });
  }
  return steps;
}

let ctx: AudioContext | null = null;
let active: OscillatorNode[] = [];

function context(): AudioContext | null {
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function stopBracketCueAudio(): void {
  const now = ctx?.currentTime ?? 0;
  for (const osc of active) {
    try {
      osc.stop(now);
    } catch {
      // Already stopped.
    }
  }
  active = [];
}

function peakFor(volumePercent: number): number {
  return Math.max(0.02, Math.min(0.12, (volumePercent / 100) * 0.12));
}

function tone(audio: AudioContext, note: Note, peak: number, base: number): void {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = note.type;
  osc.frequency.value = note.freq;
  const at = base + note.start;
  const loud = Math.max(0.0002, peak * note.level);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(loud, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + note.duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(at);
  osc.stop(at + note.duration + 0.02);
  active.push(osc);
}

function playNotes(notes: Note[], volumePercent: number, muted: boolean): void {
  if (muted) return;
  try {
    const audio = context();
    if (!audio) return;
    const base = audio.currentTime;
    const peak = peakFor(volumePercent);
    for (const note of notes) tone(audio, note, peak, base);
  } catch {
    // Autoplay policy — the visual cue still runs.
  }
}

export function playUndoSweep(volumePercent: number, muted: boolean): void {
  if (muted) return;
  try {
    const audio = context();
    if (!audio) return;
    const base = audio.currentTime;
    const peak = peakFor(volumePercent);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, base);
    osc.frequency.exponentialRampToValueAtTime(170, base + 0.34);
    gain.gain.setValueAtTime(0.0001, base);
    gain.gain.exponentialRampToValueAtTime(peak, base + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, base + 0.38);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(base);
    osc.stop(base + 0.4);
    active.push(osc);
  } catch {
    // Autoplay policy — the visual cue still runs.
  }
}

export function playRandomIntro(volumePercent: number, muted: boolean): void {
  playNotes(INTRO, volumePercent, muted);
}

export function playRandomLand(volumePercent: number, muted: boolean): void {
  playNotes(LAND, volumePercent, muted);
}

/** Two pitches, one per side, on the same clock as the highlights. */
export function playRoulette(
  steps: readonly RouletteStep[],
  volumePercent: number,
  muted: boolean,
): void {
  if (muted) return;
  try {
    const audio = context();
    if (!audio) return;
    const peak = peakFor(volumePercent) * 0.72;
    const base = audio.currentTime;
    for (const step of steps) {
      tone(
        audio,
        {
          freq: step.side === 0 ? 784 : 1046,
          start: step.at,
          duration: 0.055,
          type: 'triangle',
          level: 1,
        },
        peak,
        base,
      );
    }
  } catch {
    // Autoplay policy — the highlights still run.
  }
}
