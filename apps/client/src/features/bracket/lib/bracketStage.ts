import { bracketRoundKind } from '@aniquizz/shared';

type StageTranslator = {
  (key: 'roundFinal' | 'roundSemi' | 'roundQuarter'): string;
  (key: 'roundOf', options: { count: number; songs: number }): string;
};

/** Field size at this round. French "128èmes" means 128 duels, so 256 songs. */
export function bracketStageLabel(t: StageTranslator, round: number, frameSize: number): string {
  const kind = bracketRoundKind(round, frameSize);
  if (kind === 'final') return t('roundFinal');
  if (kind === 'semi') return t('roundSemi');
  if (kind === 'quarter') return t('roundQuarter');
  const songs = frameSize / 2 ** round;
  const matches = songs / 2;
  return t('roundOf', {
    count: Number.isInteger(matches) ? matches : round + 1,
    songs: Number.isInteger(songs) ? songs : round + 1,
  });
}

export interface BracketStageDuel {
  round: number;
  bye: boolean;
  winnerSongId: number | null;
}

/**
 * Duels in each round, first round through the final.
 * The bar uses these as widths: a round of 128 is wider than a round of 64.
 * Byes shorten only the first round, because they are not duels.
 */
export function bracketSegmentWeights(frameSize: number, byeCount: number): number[] {
  const stages = Math.round(Math.log2(frameSize));
  if (stages < 1 || !Number.isInteger(Math.log2(frameSize))) return [];
  return Array.from({ length: stages }, (_, round) => {
    const matches = frameSize / 2 ** (round + 1);
    const weight = round === 0 ? matches - Math.max(0, byeCount) : matches;
    return Math.max(1, weight);
  });
}

/** One fill ratio per stage. Future stages stay empty until their duels exist. */
export function bracketSegmentFills(
  duels: BracketStageDuel[],
  frameSize: number,
  completed: boolean,
): number[] {
  const stages = Math.round(Math.log2(frameSize));
  if (stages < 1 || !Number.isInteger(Math.log2(frameSize))) return [];
  return Array.from({ length: stages }, (_, round) => {
    if (completed) return 1;
    const matches = duels.filter((duel) => duel.round === round && !duel.bye);
    if (matches.length === 0) return 0;
    const won = matches.filter((duel) => duel.winnerSongId != null).length;
    return won / matches.length;
  });
}

/** 1-based index of the open match inside its stage. */
export function bracketMatchCounter(
  duels: BracketStageDuel[],
  round: number,
): { current: number; total: number } | null {
  const matches = duels.filter((duel) => duel.round === round && !duel.bye);
  if (matches.length === 0) return null;
  const done = matches.filter((duel) => duel.winnerSongId != null).length;
  const current = done < matches.length ? done + 1 : matches.length;
  return { current, total: matches.length };
}
