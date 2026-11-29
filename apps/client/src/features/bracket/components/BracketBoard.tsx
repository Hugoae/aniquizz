import { useState, type ReactNode } from 'react';
import { ArrowLeft, Crown, Minus, Plus, Scan, Share2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { BracketDuelView, BracketSongView, BracketState } from '@aniquizz/shared';
import { Button } from '@/components/ui/button';
import { bracketStageLabel } from '@/features/bracket/lib/bracketStage';
import {
  BRACKET_BLOCK_H,
  BRACKET_CHIP_W,
  BRACKET_LABEL_H,
  BRACKET_LINK_W,
  BRACKET_SONG_GAP,
  BRACKET_STUB,
  bracketChipLeft,
  bracketSideWidth,
  bracketSlotCenter,
  bracketTreeHeight,
  placeBracketRounds,
  type BracketSlot,
} from '@/features/bracket/lib/bracketBoardLayout';
import { bracketPngName, downloadBracketBoard } from '@/features/bracket/lib/downloadBracketBoard';
import { useBracketBoardCamera } from '@/features/bracket/hooks/useBracketBoardCamera';
import { cn } from '@/lib/utils';

const CHAMPION_W = 184;
/** Pulls the last connector onto the champion circle, which sits inset in its column. */
const CHAMPION_REACH = (CHAMPION_W - 112) / 2;

function SongChip({ song, won }: { song: BracketSongView; won: boolean }) {
  return (
    <div
      className={cn(
        'flex h-11 w-full items-center gap-2 rounded-xl border bg-card/80 p-1',
        won ? 'border-accent/70 bg-accent/10' : 'border-border/70 opacity-45',
      )}
    >
      {song.coverImage ? (
        <img src={song.coverImage} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="h-9 w-9 shrink-0 rounded-lg bg-muted" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-foreground">{song.title}</span>
        <span className="block truncate text-[10px] text-muted-foreground">{song.animeName}</span>
      </span>
    </div>
  );
}

function songsOf(duel: BracketDuelView): BracketSongView[] {
  return [duel.songA, duel.songB].filter((song): song is BracketSongView => song != null);
}

function HLine({ y, from, to }: { y: number; from: number; to: number }) {
  const left = Math.min(from, to);
  return (
    <div
      className="absolute h-0.5 bg-accent"
      style={{ top: y - 1, left, width: Math.max(2, Math.abs(to - from)) }}
    />
  );
}

function VLine({ x, y, height }: { x: number; y: number; height: number }) {
  return <div className="absolute w-0.5 bg-accent" style={{ left: x - 1, top: y, height }} />;
}

function Connectors({ placed, toward }: { placed: BracketSlot[][]; toward: 'left' | 'right' }) {
  const columns = placed.length;
  const lines: ReactNode[] = [];
  const dir = toward === 'left' ? 1 : -1;
  for (let roundIndex = 0; roundIndex < columns; roundIndex += 1) {
    const slots = placed[roundIndex] ?? [];
    const next = placed[roundIndex + 1];
    const chipLeft = bracketChipLeft(roundIndex, columns, toward);
    const edge = toward === 'left' ? chipLeft + BRACKET_CHIP_W : chipLeft;
    const spine = edge + dir * BRACKET_STUB;
    const far = edge + dir * BRACKET_LINK_W;
    if (!next) {
      const end = edge + dir * (BRACKET_LINK_W + CHAMPION_REACH);
      for (const slot of slots) {
        lines.push(
          <HLine key={`${slot.duel.id}-out`} y={bracketSlotCenter(slot)} from={edge} to={end} />,
        );
      }
      continue;
    }
    next.forEach((parent, index) => {
      const first = slots[index * 2];
      const second = slots[index * 2 + 1];
      if (!first) return;
      if (!second) {
        lines.push(
          <HLine
            key={`${parent.duel.id}-solo`}
            y={bracketSlotCenter(first)}
            from={edge}
            to={far}
          />,
        );
        return;
      }
      const y1 = bracketSlotCenter(first);
      const y2 = bracketSlotCenter(second);
      const mid = (y1 + y2) / 2;
      lines.push(
        <HLine key={`${parent.duel.id}-a`} y={y1} from={edge} to={spine} />,
        <HLine key={`${parent.duel.id}-b`} y={y2} from={edge} to={spine} />,
        <VLine
          key={`${parent.duel.id}-v`}
          x={spine}
          y={Math.min(y1, y2)}
          height={Math.abs(y2 - y1)}
        />,
        <HLine key={`${parent.duel.id}-c`} y={mid} from={spine} to={far} />,
      );
    });
  }
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {lines}
    </div>
  );
}

function Side({
  rounds,
  toward,
  frameSize,
}: {
  rounds: BracketDuelView[][];
  toward: 'left' | 'right';
  frameSize: number;
}) {
  const { t } = useTranslation('bracket');
  const placed = placeBracketRounds(rounds);
  const columns = placed.length;
  if (columns === 0 || (placed[0]?.length ?? 0) === 0) return null;
  const height = bracketTreeHeight(rounds);
  const width = bracketSideWidth(columns);

  return (
    <div className="relative shrink-0" style={{ width }}>
      <div className="relative" style={{ height: BRACKET_LABEL_H }}>
        {placed.map((slots, roundIndex) => (
          <p
            key={slots[0]?.duel.round ?? roundIndex}
            className="absolute top-0 whitespace-nowrap text-center text-[10px] font-semibold uppercase leading-tight tracking-[0.14em] text-muted-foreground"
            style={{ left: bracketChipLeft(roundIndex, columns, toward), width: BRACKET_CHIP_W }}
          >
            {bracketStageLabel(t, roundIndex, frameSize)}
          </p>
        ))}
      </div>
      <div className="relative" style={{ height, width }}>
        <Connectors placed={placed} toward={toward} />
        {placed.map((slots, roundIndex) =>
          slots.map((slot) => (
            <div
              key={slot.duel.id}
              className="absolute flex flex-col justify-center"
              style={{
                left: bracketChipLeft(roundIndex, columns, toward),
                top: slot.top,
                width: BRACKET_CHIP_W,
                height: BRACKET_BLOCK_H,
                gap: BRACKET_SONG_GAP,
              }}
            >
              {songsOf(slot.duel).map((song) => (
                <SongChip
                  key={song.id}
                  song={song}
                  won={slot.duel.winnerSongId === song.id || slot.duel.bye}
                />
              ))}
            </div>
          )),
        )}
      </div>
    </div>
  );
}

function ChampionMark({ song, height }: { song: BracketSongView | null; height: number }) {
  return (
    <div
      className="relative shrink-0"
      style={{ width: CHAMPION_W, height, marginTop: BRACKET_LABEL_H }}
    >
      <Crown
        className="absolute left-1/2 top-[calc(50%-6rem)] h-9 w-9 -translate-x-1/2 animate-bounce text-warning drop-shadow-[0_0_10px_hsl(var(--warning)/0.5)]"
        aria-hidden="true"
      />
      {song?.coverImage ? (
        <img
          src={song.coverImage}
          alt=""
          className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-warning object-cover shadow-[0_0_24px_hsl(var(--warning)/0.35)]"
        />
      ) : (
        <div className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-warning bg-muted" />
      )}
      {song ? (
        <div className="absolute left-1/2 top-[calc(50%+4rem)] w-full -translate-x-1/2 px-1 text-center">
          <p className="text-balance break-words font-display text-lg font-black leading-tight text-foreground">
            {song.title}
          </p>
          {song.animeName ? (
            <p className="mt-1 text-balance break-words text-xs leading-snug text-muted-foreground">
              {song.animeName}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function roundsOf(duels: readonly BracketDuelView[]): BracketDuelView[][] {
  const last = duels.reduce((max, duel) => Math.max(max, duel.round), 0);
  return Array.from({ length: last + 1 }, (_, round) =>
    duels.filter((duel) => duel.round === round).sort((a, b) => a.indexInRound - b.indexInRound),
  );
}

function half(duels: readonly BracketDuelView[], side: 'left' | 'right'): BracketDuelView[] {
  const mid = Math.ceil(duels.length / 2);
  return side === 'left' ? duels.slice(0, mid) : duels.slice(mid);
}

/** Final bracket. Large trees open readable, with the outer rounds free to leave the screen. */
export function BracketBoard({ state, onBack }: { state: BracketState; onBack: () => void }) {
  const { t } = useTranslation('bracket');
  const rounds = roundsOf(state.duels);
  const finalRound = Math.max(0, rounds.length - 1);
  const sideRounds = rounds.slice(0, finalRound);
  const leftRounds = sideRounds.map((duels) => half(duels, 'left'));
  const rightRounds = sideRounds.map((duels) => half(duels, 'right'));
  const treeHeight = Math.max(bracketTreeHeight(leftRounds), bracketTreeHeight(rightRounds));
  const champion = state.champion;
  const camera = useBracketBoardCamera(`${state.id}:${state.revision}`);
  const [saving, setSaving] = useState(false);

  const save = async (): Promise<void> => {
    const node = camera.treeRef.current;
    if (!node || saving) return;
    setSaving(true);
    try {
      await downloadBracketBoard(node, bracketPngName(champion?.title));
    } catch {
      toast.error(t('shareFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <Button type="button" variant="glass" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          {t('boardBack')}
        </Button>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="glass"
            size="icon"
            aria-label={t('zoomOut')}
            onClick={() => camera.zoomBy(1 / 1.2)}
          >
            <Minus aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="glass"
            size="icon"
            aria-label={t('zoomIn')}
            onClick={() => camera.zoomBy(1.2)}
          >
            <Plus aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="glass"
            size="icon"
            aria-label={t('zoomFit')}
            onClick={camera.reset}
          >
            <Scan aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div
        ref={camera.viewportRef}
        className="relative min-h-0 flex-1 cursor-grab touch-none overflow-hidden active:cursor-grabbing"
        onPointerDown={camera.onPointerDown}
        onPointerMove={camera.onPointerMove}
        onPointerUp={camera.onPointerUp}
        onPointerCancel={camera.onPointerUp}
      >
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            visibility: camera.ready ? 'visible' : 'hidden',
            transform: `translate(calc(-50% + ${camera.camera.x}px), calc(-50% + ${camera.camera.y}px)) scale(${camera.camera.scale})`,
          }}
        >
          <div ref={camera.treeRef} className="flex flex-col items-center gap-16 p-6">
            <div className="flex items-start">
              <Side rounds={leftRounds} toward="left" frameSize={state.frameSize} />
              <ChampionMark song={champion} height={treeHeight} />
              <Side rounds={rightRounds} toward="right" frameSize={state.frameSize} />
            </div>
            <div className="flex items-center gap-2">
              <span className="eq h-4 text-accent" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className="font-display text-2xl font-extrabold leading-none tracking-tight gradient-text">
                AniQuizz
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 justify-center">
        <Button
          type="button"
          size="lg"
          disabled={saving}
          aria-busy={saving}
          onClick={() => void save()}
        >
          <Share2 aria-hidden="true" />
          {t('shareBoard')}
        </Button>
      </div>
    </div>
  );
}
