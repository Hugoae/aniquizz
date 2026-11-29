import type { Application, Response } from 'express';
import {
  bracketChoiceSchema,
  bracketCreateSchema,
  bracketPreviewSchema,
  bracketRevisionSchema,
  isAdmin,
} from '@aniquizz/shared';
import { enforceHttpRateLimit, HTTP_RATE_LIMITS } from '../core/httpRateLimit';
import { requireUser, type AuthedRequest } from '../core/httpAuth';
import { logger } from '../utils/logger';
import { BracketError } from '../modules/bracket/bracketErrors';
import { createBracket, previewBracket } from '../modules/bracket/bracketCreate';
import {
  abandonBracket,
  cancelBracketLaunch,
  chooseBracketSong,
  finishTestBracket,
  deleteOwnedBracket,
  undoBracketChoice,
} from '../modules/bracket/bracketPlay';
import { listOwnedBrackets, presentOwned } from '../modules/bracket/bracketPresent';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const wrap =
  (fn: (req: AuthedRequest, res: Response) => Promise<void>) =>
  (req: AuthedRequest, res: Response): void => {
    fn(req, res).catch((error: unknown) => {
      if (error instanceof BracketError) {
        if (error.status === 409 && req.actor) {
          const id = String(req.params.id ?? '');
          void presentOwned(id, req.actor.userId)
            .then((bracket) => {
              if (!res.headersSent) res.status(409).json({ error: error.message, bracket });
            })
            .catch((presentError: unknown) => {
              logger.error('Bracket conflict reload failed', 'Bracket', presentError);
              if (!res.headersSent) res.status(409).json({ error: error.message, bracket: null });
            });
          return;
        }
        if (!res.headersSent) res.status(error.status).json({ error: error.message });
        return;
      }
      logger.error('Bracket route failed', 'Bracket', error);
      if (!res.headersSent) res.status(500).json({ error: 'Impossible de traiter le tournoi.' });
    });
  };

const limitUser = (req: AuthedRequest, res: Response, userId: string): Promise<boolean> =>
  enforceHttpRateLimit(req, res, {
    scope: 'bracket:user',
    identity: userId,
    ...HTTP_RATE_LIMITS.bracketPlay,
  });

const bracketId = (req: AuthedRequest): string | null => {
  const id = String(req.params.id ?? '');
  return UUID_RE.test(id) ? id : null;
};

export function registerBracketRoutes(app: Application): void {
  app.post(
    '/library/brackets/preview',
    requireUser,
    wrap(async (req, res) => {
      if (!req.actor) return;
      if (!(await limitUser(req, res, req.actor.userId))) return;
      const parsed = bracketPreviewSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Filtres invalides.' });
        return;
      }
      res.json(await previewBracket(req.actor.userId, parsed.data.filters, parsed.data.requested));
    }),
  );

  app.post(
    '/library/brackets',
    requireUser,
    wrap(async (req, res) => {
      if (!req.actor) return;
      if (!(await limitUser(req, res, req.actor.userId))) return;
      const parsed = bracketCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Requête invalide.' });
        return;
      }
      res
        .status(201)
        .json(
          await createBracket(
            req.actor.userId,
            parsed.data.filters,
            parsed.data.requested,
            parsed.data.offer,
            parsed.data.variety,
            parsed.data.test === true && isAdmin(req.actor.role),
          ),
        );
    }),
  );

  app.get(
    '/library/brackets',
    requireUser,
    wrap(async (req, res) => {
      if (!req.actor) return;
      if (!(await limitUser(req, res, req.actor.userId))) return;
      res.json({ brackets: await listOwnedBrackets(req.actor.userId) });
    }),
  );

  app.get(
    '/library/brackets/:id',
    requireUser,
    wrap(async (req, res) => {
      if (!req.actor) return;
      if (!(await limitUser(req, res, req.actor.userId))) return;
      const id = bracketId(req);
      if (!id) {
        res.status(404).json({ error: 'Tournoi introuvable.' });
        return;
      }
      const bracket = await presentOwned(id, req.actor.userId);
      if (!bracket) {
        res.status(404).json({ error: 'Tournoi introuvable.' });
        return;
      }
      res.json(bracket);
    }),
  );

  const postAction = (
    path: string,
    run: (userId: string, id: string, body: { revision: number }) => Promise<unknown>,
  ): void => {
    app.post(
      path,
      requireUser,
      wrap(async (req, res) => {
        if (!req.actor) return;
        if (!(await limitUser(req, res, req.actor.userId))) return;
        const id = bracketId(req);
        if (!id) {
          res.status(404).json({ error: 'Tournoi introuvable.' });
          return;
        }
        const parsed = bracketRevisionSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Requête invalide.' });
          return;
        }
        res.json(await run(req.actor.userId, id, parsed.data));
      }),
    );
  };

  postAction('/library/brackets/:id/undo', (userId, id, body) =>
    undoBracketChoice(userId, id, body.revision),
  );
  postAction('/library/brackets/:id/abandon', (userId, id, body) =>
    abandonBracket(userId, id, body.revision),
  );

  app.post(
    '/library/brackets/:id/cancel-launch',
    requireUser,
    wrap(async (req, res) => {
      if (!req.actor) return;
      if (!(await limitUser(req, res, req.actor.userId))) return;
      const id = bracketId(req);
      if (!id) {
        res.status(404).json({ error: 'Tournoi introuvable.' });
        return;
      }
      await cancelBracketLaunch(req.actor.userId, id);
      res.json({ cancelled: true });
    }),
  );

  app.post(
    '/library/brackets/:id/finish-test',
    requireUser,
    wrap(async (req, res) => {
      if (!req.actor) return;
      if (!(await limitUser(req, res, req.actor.userId))) return;
      const id = bracketId(req);
      if (!id) {
        res.status(404).json({ error: 'Tournoi introuvable.' });
        return;
      }
      res.json(await finishTestBracket(req.actor.userId, id));
    }),
  );

  app.post(
    '/library/brackets/:id/choice',
    requireUser,
    wrap(async (req, res) => {
      if (!req.actor) return;
      if (!(await limitUser(req, res, req.actor.userId))) return;
      const id = bracketId(req);
      if (!id) {
        res.status(404).json({ error: 'Tournoi introuvable.' });
        return;
      }
      const parsed = bracketChoiceSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Requête invalide.' });
        return;
      }
      res.json(
        await chooseBracketSong(req.actor.userId, id, parsed.data.songId, parsed.data.revision),
      );
    }),
  );

  app.delete(
    '/library/brackets/:id',
    requireUser,
    wrap(async (req, res) => {
      if (!req.actor) return;
      if (!(await limitUser(req, res, req.actor.userId))) return;
      const id = bracketId(req);
      if (!id) {
        res.status(404).json({ error: 'Tournoi introuvable.' });
        return;
      }
      await deleteOwnedBracket(req.actor.userId, id);
      res.json({ deleted: true });
    }),
  );
}
