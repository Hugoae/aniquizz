import type { Application, Response } from 'express';
import { enforceHttpRateLimit, HTTP_RATE_LIMITS } from '../core/httpRateLimit';
import { requireUser, type AuthedRequest } from '../core/httpAuth';

const MAX_BYTES = 1_500_000;

/** Catalogue art we are willing to re-serve for an authenticated export. */
const allowedHost = (hostname: string): boolean =>
  hostname === 's4.anilist.co' ||
  hostname.endsWith('.anilist.co') ||
  hostname === 'cdn.myanimelist.net';

/**
 * Same-origin cover bytes. The bracket PNG cannot read AniList images directly,
 * so the export fetches them here instead of opening a general proxy.
 */
export function registerCoverRoutes(app: Application): void {
  app.get('/library/covers', requireUser, (req: AuthedRequest, res: Response): void => {
    void serveCover(req, res);
  });
}

async function serveCover(req: AuthedRequest, res: Response): Promise<void> {
  if (!req.actor) return;
  const allowed = await enforceHttpRateLimit(req, res, {
    scope: 'cover:proxy',
    identity: req.actor.userId,
    ...HTTP_RATE_LIMITS.coverProxy,
  });
  if (!allowed) return;

  let current: URL;
  try {
    current = new URL(String(req.query.url ?? ''));
  } catch {
    res.status(400).end();
    return;
  }
  if (current.protocol !== 'https:' || !allowedHost(current.hostname)) {
    res.status(400).end();
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    for (let hop = 0; hop < 2; hop += 1) {
      const upstream = await fetch(current, { redirect: 'manual', signal: controller.signal });
      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get('location');
        if (!location) {
          res.status(404).end();
          return;
        }
        const next = new URL(location, current);
        if (next.protocol !== 'https:' || !allowedHost(next.hostname)) {
          res.status(400).end();
          return;
        }
        current = next;
        continue;
      }
      if (!upstream.ok) {
        res.status(404).end();
        return;
      }
      const type = upstream.headers.get('content-type') ?? '';
      if (!type.startsWith('image/')) {
        res.status(415).end();
        return;
      }
      const bytes = Buffer.from(await upstream.arrayBuffer());
      if (bytes.byteLength > MAX_BYTES) {
        res.status(413).end();
        return;
      }
      res.setHeader('Content-Type', type.split(';')[0] ?? 'image/jpeg');
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.send(bytes);
      return;
    }
    if (!res.headersSent) res.status(404).end();
  } catch {
    if (!res.headersSent) res.status(502).end();
  } finally {
    clearTimeout(timer);
  }
}
