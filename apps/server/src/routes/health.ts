import { randomUUID } from 'node:crypto';
import type { Application, Request, Response } from 'express';
import type { Server } from 'socket.io';
import type { GameManager } from '../modules/game/gameManager';

/** Changes on each process start. The bracket setup draft is valid only for this id. */
export const SERVER_BOOT_ID = randomUUID();

export type HealthStats = {
  uptimeSeconds: number;
  activeRooms: number;
  activeMatches: number;
  connectedSockets: number;
  playersInRooms: number;
};

export function collectHealthStats(io: Server, gameManager: GameManager): HealthStats {
  const { activeRooms, activeMatches, playersInRooms } = gameManager.getStats();

  return {
    uptimeSeconds: Math.floor(process.uptime()),
    activeRooms,
    activeMatches,
    connectedSockets: io.engine.clientsCount,
    playersInRooms,
  };
}

export function registerHealthRoute(
  app: Application,
  io: Server,
  getGameManager: () => GameManager,
): void {
  app.get('/health', (_req: Request, res: Response) => {
    const stats = collectHealthStats(io, getGameManager());
    res.json({
      status: 'ok',
      bootId: SERVER_BOOT_ID,
      ...stats,
    });
  });
}
