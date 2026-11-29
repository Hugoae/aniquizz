import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@aniquizz/database';
import type { BracketPreview, BracketState } from '@aniquizz/shared';
import { createServerBundle, type ServerBundle } from '../test/createServerBundle';
import { hasIntegrationEnv } from '../test/env';
import { getTestAccessToken, TEST_USER_IDS } from '../test/testJwt';
import { hashRateLimitKey } from '../core/httpRateLimit';

describe.skipIf(!hasIntegrationEnv)('personal song bracket', () => {
  let bundle: ServerBundle;
  let token: string;
  const createdIds: string[] = [];

  const auth = () => ({
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  });

  beforeAll(async () => {
    bundle = await createServerBundle();
    token = await getTestAccessToken('admin');
    await prisma.httpRateLimitBucket.deleteMany({
      where: { key: hashRateLimitKey('bracket:user', TEST_USER_IDS.admin) },
    });
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.songBracketPick.deleteMany({ where: { bracketId: { in: createdIds } } });
      await prisma.songBracketCreation.deleteMany({ where: { bracketId: { in: createdIds } } });
      await prisma.songBracket.deleteMany({ where: { id: { in: createdIds } } });
    }
    await bundle.close();
  });

  it('refuses a preview without a session', async () => {
    const response = await fetch(`${bundle.url}/library/brackets/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requested: 16,
        filters: { scope: 'catalogue', songTypes: [], difficulties: [], watched: false },
      }),
    });
    expect(response.status).toBe(401);
  });

  it('creates a draw, accepts one choice, undoes it, and abandons', async () => {
    const previewResponse = await fetch(`${bundle.url}/library/brackets/preview`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({
        requested: 16,
        filters: { scope: 'catalogue', songTypes: [], difficulties: [], watched: false },
      }),
    });
    expect(previewResponse.status).toBe(200);
    const preview = (await previewResponse.json()) as BracketPreview;
    expect(preview.eligible).toBeGreaterThanOrEqual(8);
    const draw = preview.offers.find((offer) => offer.kind === 'draw' && offer.frameSize === 8);
    expect(draw).toBeTruthy();

    const createdResponse = await fetch(`${bundle.url}/library/brackets`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({
        requested: 16,
        filters: { scope: 'catalogue', songTypes: [], difficulties: [], watched: false },
        offer: draw,
        variety: true,
      }),
    });
    expect(createdResponse.status).toBe(201);
    const created = (await createdResponse.json()) as BracketState;
    createdIds.push(created.id);
    expect(await prisma.songBracketCreation.count({ where: { bracketId: created.id } })).toBe(1);
    expect(created.frameSize).toBe(8);
    expect(created.current?.songA.id).toBeTruthy();
    expect(created.current?.songB?.id).toBeTruthy();
    expect(created.duels.some((duel) => duel.bye)).toBe(false);

    const songId = created.current?.songA.id as number;
    const choice = await fetch(`${bundle.url}/library/brackets/${created.id}/choice`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({ songId, revision: created.revision }),
    });
    expect(choice.status).toBe(200);
    const chosen = (await choice.json()) as BracketState;
    expect(chosen.revision).toBe(created.revision + 1);
    expect(chosen.completedDuels).toBe(1);
    const picks = await prisma.songBracketPick.findMany({ where: { bracketId: created.id } });
    expect(picks).toHaveLength(1);
    expect(picks[0]?.winnerSongId).toBe(songId);
    expect(picks[0]?.loserSongId).toBe(created.current?.songB?.id);

    const replay = await fetch(`${bundle.url}/library/brackets/${created.id}/choice`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({ songId, revision: created.revision }),
    });
    expect(replay.status).toBe(200);
    const replayed = (await replay.json()) as BracketState;
    expect(replayed.revision).toBe(chosen.revision);

    const stale = await fetch(`${bundle.url}/library/brackets/${created.id}/choice`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({ songId: created.current?.songB?.id, revision: created.revision }),
    });
    expect(stale.status).toBe(409);

    const undone = await fetch(`${bundle.url}/library/brackets/${created.id}/undo`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({ revision: chosen.revision }),
    });
    expect(undone.status).toBe(200);
    const afterUndo = (await undone.json()) as BracketState;
    expect(afterUndo.completedDuels).toBe(0);
    expect(afterUndo.current?.songA.id).toBe(songId);
    expect(await prisma.songBracketPick.count({ where: { bracketId: created.id } })).toBe(0);

    const abandoned = await fetch(`${bundle.url}/library/brackets/${created.id}/abandon`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({ revision: afterUndo.revision }),
    });
    expect(abandoned.status).toBe(200);
    const afterAbandon = (await abandoned.json()) as BracketState;
    expect(afterAbandon.status).toBe('ABANDONED');
  });

  it('deletes the bracket and keeps the choice', async () => {
    const previewResponse = await fetch(`${bundle.url}/library/brackets/preview`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({
        requested: 8,
        filters: { scope: 'catalogue', songTypes: [], difficulties: [], watched: false },
      }),
    });
    const preview = (await previewResponse.json()) as BracketPreview;
    const draw = preview.offers.find((offer) => offer.kind === 'draw' && offer.frameSize === 8);
    const createdResponse = await fetch(`${bundle.url}/library/brackets`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({
        requested: 8,
        filters: { scope: 'catalogue', songTypes: [], difficulties: [], watched: false },
        offer: draw,
        variety: false,
      }),
    });
    expect(createdResponse.status).toBe(201);
    const created = (await createdResponse.json()) as BracketState;
    createdIds.push(created.id);
    const songId = created.current?.songA.id as number;

    const choice = await fetch(`${bundle.url}/library/brackets/${created.id}/choice`, {
      method: 'POST',
      headers: auth(),
      body: JSON.stringify({ songId, revision: created.revision }),
    });
    expect(choice.status).toBe(200);

    const removed = await fetch(`${bundle.url}/library/brackets/${created.id}`, {
      method: 'DELETE',
      headers: auth(),
    });
    expect(removed.status).toBe(200);

    const missing = await fetch(`${bundle.url}/library/brackets/${created.id}`, {
      headers: auth(),
    });
    expect(missing.status).toBe(404);

    const picks = await prisma.songBracketPick.findMany({ where: { bracketId: created.id } });
    expect(picks).toHaveLength(1);
    expect(picks[0]?.winnerSongId).toBe(songId);
    expect(await prisma.songBracketCreation.count({ where: { bracketId: created.id } })).toBe(1);
    expect(await prisma.songBracket.count({ where: { id: created.id } })).toBe(0);
  });
});
