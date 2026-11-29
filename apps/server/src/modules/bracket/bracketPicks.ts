import { randomUUID } from 'node:crypto';
import type { Prisma } from '@aniquizz/database';

type Tx = Prisma.TransactionClient;

export interface BracketPickDuel {
  round: number;
  indexInRound: number;
  songAId: number;
  songBId: number | null;
  winnerSongId: number | null;
  bye: boolean;
}

const loserOf = (duel: BracketPickDuel): number | null => {
  if (duel.bye || duel.winnerSongId == null || duel.songBId == null) return null;
  return duel.winnerSongId === duel.songAId ? duel.songBId : duel.songAId;
};

/**
 * Store the choice that was just made.
 * Earlier duels of the same bracket are already rows. One query also marks
 * any row left uncounted by the old daily cap.
 */
export const syncBracketPicks = async (
  tx: Tx,
  ownerId: string,
  bracketId: string,
  testBracket: boolean,
  duel: BracketPickDuel,
): Promise<void> => {
  if (testBracket) return;
  const loserSongId = loserOf(duel);
  if (loserSongId == null || duel.winnerSongId == null) return;

  const now = new Date();
  await tx.songBracketPick.upsert({
    where: {
      bracketId_round_indexInRound: {
        bracketId,
        round: duel.round,
        indexInRound: duel.indexInRound,
      },
    },
    create: {
      id: randomUUID(),
      profileId: ownerId,
      bracketId,
      round: duel.round,
      indexInRound: duel.indexInRound,
      winnerSongId: duel.winnerSongId,
      loserSongId,
      counted: true,
      countedAt: now,
    },
    update: {
      winnerSongId: duel.winnerSongId,
      loserSongId,
      counted: true,
      countedAt: now,
    },
  });
  await tx.songBracketPick.updateMany({
    where: { bracketId, counted: false },
    data: { counted: true, countedAt: now },
  });
};

/** Undo removes the choice and any later round that depended on it. */
export const dropUndonePicks = async (
  tx: Tx,
  bracketId: string,
  round: number,
  indexInRound: number,
): Promise<void> => {
  await tx.songBracketPick.deleteMany({
    where: {
      bracketId,
      OR: [{ round: { gt: round } }, { round, indexInRound }],
    },
  });
};

/** Abandon keeps the rows and takes them out of the rate. */
export const releaseBracketPicks = async (tx: Tx, bracketId: string): Promise<void> => {
  await tx.songBracketPick.updateMany({
    where: { bracketId },
    data: { counted: false, countedAt: null },
  });
};
