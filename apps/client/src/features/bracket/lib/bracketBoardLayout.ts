import type { BracketDuelView } from '@aniquizz/shared';

/** Fixed chip box. The tree is positioned from these, so the connectors meet the chips. */
export const BRACKET_CHIP_W = 208;
export const BRACKET_CHIP_H = 44;
export const BRACKET_SONG_GAP = 8;
export const BRACKET_BLOCK_H = BRACKET_CHIP_H * 2 + BRACKET_SONG_GAP;
/** Tight vertical rhythm. Width comes from the links, so the tree reads wide rather than tall. */
export const BRACKET_OUTER_GAP = 12;
/** Long arm between rounds. A classic bracket spends its space sideways. */
export const BRACKET_LINK_W = 160;
export const BRACKET_STUB = 22;
export const BRACKET_LABEL_H = 32;

export interface BracketSlot {
  duel: BracketDuelView;
  top: number;
}

function centerOf(slot: BracketSlot): number {
  return slot.top + BRACKET_BLOCK_H / 2;
}

/**
 * Outer round is packed. Each later match sits on the midpoint of the two matches that feed it,
 * which is what lets a connector run from those two centers to the next chip.
 */
export function placeBracketRounds(rounds: readonly BracketDuelView[][]): BracketSlot[][] {
  const placed: BracketSlot[][] = [];
  const outer = rounds[0] ?? [];
  placed.push(
    outer.map((duel, index) => ({
      duel,
      top: index * (BRACKET_BLOCK_H + BRACKET_OUTER_GAP),
    })),
  );
  for (let round = 1; round < rounds.length; round += 1) {
    const previous = placed[round - 1] ?? [];
    placed.push(
      (rounds[round] ?? []).map((duel, index) => {
        const first = previous[index * 2];
        const second = previous[index * 2 + 1] ?? first;
        if (!first) return { duel, top: 0 };
        const mid = (centerOf(first) + centerOf(second)) / 2;
        return { duel, top: mid - BRACKET_BLOCK_H / 2 };
      }),
    );
  }
  return placed;
}

export function bracketTreeHeight(rounds: readonly BracketDuelView[][]): number {
  const outer = rounds[0]?.length ?? 0;
  if (outer === 0) return BRACKET_BLOCK_H;
  return outer * BRACKET_BLOCK_H + (outer - 1) * BRACKET_OUTER_GAP;
}

export function bracketChipLeft(
  roundIndex: number,
  columns: number,
  toward: 'left' | 'right',
): number {
  const visual = toward === 'left' ? roundIndex : columns - 1 - roundIndex;
  return visual * (BRACKET_CHIP_W + BRACKET_LINK_W) + (toward === 'right' ? BRACKET_LINK_W : 0);
}

export function bracketSideWidth(columns: number): number {
  return columns * (BRACKET_CHIP_W + BRACKET_LINK_W);
}

export function bracketSlotCenter(slot: BracketSlot): number {
  return centerOf(slot);
}
