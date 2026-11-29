import { randomUUID } from 'node:crypto';
import { prisma, type Prisma } from '@aniquizz/database';
import {
  currentOpenDuel,
  latestDecidedDuel,
  roundWinners,
  type BracketState,
} from '@aniquizz/shared';
import { BracketError } from './bracketErrors';
import { dropUndonePicks, releaseBracketPicks, syncBracketPicks } from './bracketPicks';
import { presentOwned } from './bracketPresent';

type Tx = Prisma.TransactionClient;

const duelSelect = {
  id: true,
  round: true,
  indexInRound: true,
  songAId: true,
  songBId: true,
  winnerSongId: true,
  bye: true,
} as const;

const requireMutable = async (
  tx: Tx,
  id: string,
  ownerId: string,
  revision: number,
): Promise<{ id: string; ownerId: string; revision: number }> => {
  const bracket = await tx.songBracket.findFirst({
    where: { id, ownerId },
    select: { id: true, ownerId: true, revision: true, status: true },
  });
  if (!bracket) throw new BracketError(404, 'Tournoi introuvable.');
  if (bracket.status !== 'IN_PROGRESS') {
    throw new BracketError(400, 'Ce tournoi est déjà terminé.');
  }
  if (bracket.revision !== revision) {
    throw new BracketError(409, 'Ce tournoi a changé. La page a été rechargée.');
  }
  return bracket;
};

const finish = async (id: string, ownerId: string): Promise<BracketState> => {
  const state = await presentOwned(id, ownerId);
  if (!state) throw new BracketError(404, 'Tournoi introuvable.');
  return state;
};

export const chooseBracketSong = async (
  ownerId: string,
  id: string,
  songId: number,
  revision: number,
): Promise<BracketState> => {
  await prisma.$transaction(async (tx) => {
    const bracket = await tx.songBracket.findFirst({
      where: { id, ownerId },
      select: { id: true, ownerId: true, revision: true, status: true, testBracket: true },
    });
    if (!bracket) throw new BracketError(404, 'Tournoi introuvable.');
    if (bracket.status !== 'IN_PROGRESS') {
      throw new BracketError(400, 'Ce tournoi est déjà terminé.');
    }

    const duels = await tx.songBracketDuel.findMany({
      where: { bracketId: id },
      select: duelSelect,
    });
    if (bracket.revision !== revision) {
      const latest = latestDecidedDuel(duels);
      if (bracket.revision === revision + 1 && latest?.winnerSongId === songId) return;
      throw new BracketError(409, 'Ce tournoi a changé. La page a été rechargée.');
    }

    const current = currentOpenDuel(duels);
    if (!current) throw new BracketError(400, "Ce tournoi n'a pas de duel en cours.");
    if (songId !== current.songAId && songId !== current.songBId) {
      throw new BracketError(400, 'Ce son ne fait pas partie du duel.');
    }

    await tx.songBracketDuel.update({
      where: { id: current.id },
      data: { winnerSongId: songId },
    });
    const nextDuels = duels.map((duel) =>
      duel.id === current.id ? { ...duel, winnerSongId: songId } : duel,
    );
    await syncBracketPicks(tx, ownerId, id, bracket.testBracket, {
      round: current.round,
      indexInRound: current.indexInRound,
      songAId: current.songAId,
      songBId: current.songBId,
      winnerSongId: songId,
      bye: current.bye,
    });
    const winners = roundWinners(nextDuels, current.round);

    if (winners && winners.length === 1) {
      const countedPicks = bracket.testBracket
        ? 0
        : await tx.songBracketPick.count({ where: { bracketId: id, counted: true } });
      await tx.songBracket.update({
        where: { id },
        data: {
          revision: { increment: 1 },
          status: 'COMPLETED',
          championSongId: winners[0],
          completedAt: new Date(),
          countsTowardAggregates: countedPicks > 0,
        },
      });
      return;
    }

    if (winners && winners.length > 1) {
      if (winners.length % 2 !== 0) {
        throw new BracketError(500, 'Impossible de préparer le tour suivant.');
      }
      await tx.songBracketDuel.createMany({
        data: Array.from({ length: winners.length / 2 }, (_, index) => ({
          id: randomUUID(),
          bracketId: id,
          round: current.round + 1,
          indexInRound: index,
          songAId: winners[index * 2] as number,
          songBId: winners[index * 2 + 1] as number,
          bye: false,
        })),
      });
    }

    await tx.songBracket.update({
      where: { id },
      data: { revision: { increment: 1 } },
    });
  });

  return finish(id, ownerId);
};

/** Resolves every remaining duel at random. Test brackets only, so the preview can open. */
export const finishTestBracket = async (ownerId: string, id: string): Promise<BracketState> => {
  await prisma.$transaction(
    async (tx) => {
      const bracket = await tx.songBracket.findFirst({
        where: { id, ownerId },
        select: { id: true, status: true, testBracket: true },
      });
      if (!bracket) throw new BracketError(404, 'Tournoi introuvable.');
      if (!bracket.testBracket) {
        throw new BracketError(403, 'Ce raccourci est réservé aux tournois de test.');
      }
      if (bracket.status !== 'IN_PROGRESS') {
        throw new BracketError(400, 'Ce tournoi est déjà terminé.');
      }

      const duels = await tx.songBracketDuel.findMany({
        where: { bracketId: id },
        select: duelSelect,
      });
      for (let guard = 0; guard < 512; guard += 1) {
        const current = currentOpenDuel(duels);
        if (!current) break;
        const songId =
          current.songBId == null || Math.random() < 0.5 ? current.songAId : current.songBId;
        await tx.songBracketDuel.update({
          where: { id: current.id },
          data: { winnerSongId: songId },
        });
        current.winnerSongId = songId;
        const winners = roundWinners(duels, current.round);
        if (winners && winners.length === 1) {
          await tx.songBracket.update({
            where: { id },
            data: {
              revision: { increment: 1 },
              status: 'COMPLETED',
              championSongId: winners[0],
              completedAt: new Date(),
              countsTowardAggregates: false,
            },
          });
          return;
        }
        if (winners && winners.length > 1) {
          if (winners.length % 2 !== 0) {
            throw new BracketError(500, 'Impossible de préparer le tour suivant.');
          }
          const created = Array.from({ length: winners.length / 2 }, (_, index) => ({
            id: randomUUID(),
            bracketId: id,
            round: current.round + 1,
            indexInRound: index,
            songAId: winners[index * 2] as number,
            songBId: winners[index * 2 + 1] as number,
            bye: false,
            winnerSongId: null,
          }));
          await tx.songBracketDuel.createMany({ data: created });
          duels.push(...created);
        }
      }
    },
    { timeout: 20_000 },
  );
  return finish(id, ownerId);
};

export const undoBracketChoice = async (
  ownerId: string,
  id: string,
  revision: number,
): Promise<BracketState> => {
  await prisma.$transaction(async (tx) => {
    await requireMutable(tx, id, ownerId, revision);
    const duels = await tx.songBracketDuel.findMany({
      where: { bracketId: id },
      select: duelSelect,
    });
    const latest = latestDecidedDuel(duels);
    if (!latest) throw new BracketError(400, 'Rien à annuler.');
    await dropUndonePicks(tx, id, latest.round, latest.indexInRound);
    await tx.songBracketDuel.deleteMany({
      where: { bracketId: id, round: { gt: latest.round } },
    });
    await tx.songBracketDuel.update({
      where: { id: latest.id },
      data: { winnerSongId: null },
    });
    await tx.songBracket.update({
      where: { id },
      data: { revision: { increment: 1 } },
    });
  });
  return finish(id, ownerId);
};

export const deleteOwnedBracket = async (ownerId: string, id: string): Promise<void> => {
  const existing = await prisma.songBracket.findFirst({
    where: { id, ownerId },
    select: { id: true },
  });
  if (!existing) throw new BracketError(404, 'Tournoi introuvable.');
  await prisma.songBracket.delete({ where: { id } });
};

/** Undo a launch that never received a choice. The creation slot is freed too. */
export const cancelBracketLaunch = async (ownerId: string, id: string): Promise<void> => {
  const existing = await prisma.songBracket.findFirst({
    where: { id, ownerId },
    select: { id: true, status: true },
  });
  if (!existing) return;
  if (existing.status !== 'IN_PROGRESS') {
    throw new BracketError(409, 'Ce tournoi a déjà commencé.');
  }
  const decided = await prisma.songBracketDuel.count({
    where: { bracketId: id, bye: false, winnerSongId: { not: null } },
  });
  if (decided > 0) throw new BracketError(409, 'Ce tournoi a déjà commencé.');
  await prisma.$transaction([
    prisma.songBracket.delete({ where: { id } }),
    prisma.songBracketCreation.deleteMany({ where: { bracketId: id, ownerId } }),
  ]);
};

export const abandonBracket = async (
  ownerId: string,
  id: string,
  revision: number,
): Promise<BracketState> => {
  await prisma.$transaction(async (tx) => {
    await requireMutable(tx, id, ownerId, revision);
    await releaseBracketPicks(tx, id);
    await tx.songBracket.update({
      where: { id },
      data: {
        status: 'ABANDONED',
        abandonedAt: new Date(),
        revision: { increment: 1 },
      },
    });
  });
  return finish(id, ownerId);
};
