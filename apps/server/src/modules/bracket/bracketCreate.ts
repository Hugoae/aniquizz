import { randomUUID } from 'node:crypto';
import { prisma, type Prisma } from '@aniquizz/database';
import {
  BRACKET_MAX_CREATES_PER_DAY,
  BRACKET_MAX_IN_PROGRESS,
  BRACKET_CREATE_WINDOW_MS,
  bracketFranchiseIds,
  buildBracketPreview,
  buildOpeningPlan,
  previewContainsOffer,
  rngFromSeed,
  shuffleInPlace,
  type BracketFilters,
  type BracketFrameSize,
  type BracketPreview,
  type BracketState,
} from '@aniquizz/shared';
import { countBracketPool, listOutsideSongs, loadBracketPool } from './bracketPool';
import { BracketError } from './bracketErrors';
import { presentOwned } from './bracketPresent';

const filtersToStore = async (filters: BracketFilters): Promise<BracketFilters> => {
  const ids = bracketFranchiseIds(filters);
  if (filters.scope === 'franchise' && ids.length > 0) {
    const rows = await prisma.franchise.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });
    if (rows.length !== ids.length) {
      throw new BracketError(400, 'Une franchise choisie est introuvable.');
    }
    const names = new Map(rows.map((row) => [row.id, row.name]));
    const franchiseLabels = ids.map((id) => names.get(id) ?? '');
    return {
      ...filters,
      franchiseId: undefined,
      franchiseIds: ids,
      franchiseLabels,
      label: franchiseLabels.join(' · ').slice(0, 200),
    };
  }
  if (filters.scope === 'anime' && filters.animeId !== undefined) {
    const row = await prisma.anime.findUnique({
      where: { id: filters.animeId },
      select: { name: true },
    });
    return row ? { ...filters, label: row.name } : filters;
  }
  return filters;
};

export const previewBracket = async (
  userId: string,
  filters: BracketFilters,
  requested: BracketFrameSize,
): Promise<BracketPreview> => {
  const pool = await countBracketPool(userId, filters);
  return buildBracketPreview(pool.eligible, requested, pool.listError);
};

export const createBracket = async (
  userId: string,
  filters: BracketFilters,
  requested: BracketFrameSize,
  offer: BracketPreview['offers'][number],
  varietyRequested: boolean,
  testBracket: boolean,
): Promise<BracketState> => {
  const variety = filters.scope === 'anime' ? false : varietyRequested;
  const pool = await loadBracketPool(userId, filters);
  const preview = buildBracketPreview(pool.songs.length, requested, pool.listError);
  if (!previewContainsOffer(preview, offer)) {
    throw new BracketError(400, "Ce choix de tableau n'est plus valable. Rechargez le compte.");
  }

  const seed = randomUUID();
  const rng = rngFromSeed(seed);
  let placed = pool.songs;

  if (offer.kind === 'draw') {
    placed = shuffleInPlace([...pool.songs], rng).slice(0, offer.frameSize);
  } else if (offer.kind === 'byes') {
    placed = pool.songs;
  } else {
    const outside = await listOutsideSongs(pool.songs.map((song) => song.id));
    if (outside.length < offer.outsideCount) {
      throw new BracketError(400, 'Pas assez de sons en dehors de ces filtres.');
    }
    const extra = shuffleInPlace(outside, rng).slice(0, offer.outsideCount);
    placed = [...pool.songs, ...extra];
  }

  const plan = buildOpeningPlan(placed, offer.frameSize, variety, rng);
  const storedFilters = await filtersToStore(filters);
  const bracketId = randomUUID();
  const since = new Date(Date.now() - BRACKET_CREATE_WINDOW_MS);

  await prisma.$transaction(async (tx) => {
    const counted = { ownerId: userId, testBracket: false };
    const [activeCount, createdCount] = await Promise.all([
      tx.songBracket.count({ where: { ...counted, status: 'IN_PROGRESS' } }),
      tx.songBracketCreation.count({ where: { ownerId: userId, createdAt: { gte: since } } }),
    ]);
    if (activeCount >= BRACKET_MAX_IN_PROGRESS) {
      throw new BracketError(
        429,
        'Vous avez déjà 3 tournois en cours. Terminez-en un ou abandonnez-le.',
      );
    }
    if (createdCount >= BRACKET_MAX_CREATES_PER_DAY) {
      throw new BracketError(
        429,
        `Vous avez créé ${BRACKET_MAX_CREATES_PER_DAY} tournois ces dernières 24 heures.`,
      );
    }

    await tx.songBracket.create({
      data: {
        id: bracketId,
        ownerId: userId,
        frameSize: offer.frameSize,
        byeCount: plan.pairs.filter((pair) => pair.bye).length,
        filters: JSON.parse(JSON.stringify(storedFilters)) as Prisma.InputJsonValue,
        variety,
        seed,
        testBracket,
        slots: {
          create: plan.slots.map((slot, index) => ({
            id: randomUUID(),
            slotIndex: index,
            songId: slot.songId,
            bye: slot.bye,
          })),
        },
        duels: {
          create: plan.pairs.map((pair, index) => ({
            id: randomUUID(),
            round: 0,
            indexInRound: index,
            songAId: pair.songAId,
            songBId: pair.songBId,
            winnerSongId: pair.bye ? pair.songAId : null,
            bye: pair.bye,
          })),
        },
      },
    });
    if (!testBracket) {
      await tx.songBracketCreation.create({
        data: { id: randomUUID(), ownerId: userId, bracketId },
      });
    }
  });

  const state = await presentOwned(bracketId, userId);
  if (!state) throw new BracketError(500, 'Impossible de créer le tournoi.');
  return state;
};
