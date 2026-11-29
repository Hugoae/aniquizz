import type {
  GamePlayer,
  GameStatus,
  GameSyncState,
  RoomSettings,
  UserRole,
  WatchedListProvider,
} from '@aniquizz/shared';
import {
  evolvingOccupancyBlock,
  isTimeAttackRace,
  seatCapForSettings,
  timeAttackLaunchBlock,
  toClientRoomSettings,
} from '@aniquizz/shared';
import { BOT_PROFILES } from '@aniquizz/database';
import { logger } from '../../../utils/logger';
import type { TypedServer } from '../../../core/socketTypes';
import { MatchEngine } from './MatchEngine';
import { RaceEngine } from './RaceEngine';
import type { RoomMatchEngine } from './RoomMatchEngine';
import { MatchRepository } from './MatchRepository';
import { PlaylistBuilder } from './PlaylistBuilder';
import { scoringForSettings } from './ScoringStrategy';
import { toPublicPlayer, type AdminMatchProgress, type BotConfig, type RoomPlayer } from './types';

/**
 * A game room: owns the lobby (players keyed by `userId`), settings, host, and
 * the ready/return-to-lobby lifecycle. Delegates the running match to MatchEngine.
 */
export class Room {
  public readonly id: string;
  public readonly io: TypedServer;
  public settings: RoomSettings;
  /** Bumped on each host save so a late join cannot overwrite a newer edit. */
  public settingsRevision = 0;
  public hostId: string;
  public status: GameStatus = 'waiting';
  /** When the room was created — surfaced in the admin panel ("open since"). */
  public readonly createdAt = new Date();
  /** Last meaningful activity (lobby change, match progress, chat) — for idle cleanup. */
  public lastActivityAt = Date.now();
  /** When the running match entered pause, or null — for the max-pause guard. */
  private pausedAt: number | null = null;

  public readonly players = new Map<string, RoomPlayer>();
  public readonly returnedPlayers = new Set<string>();

  private engine: RoomMatchEngine | null = null;

  /**
   * Bind the live match engine. Production uses `startMatch`; the unit harness
   * attaches a pre-built engine so Room methods (skip, sync, disconnect) work.
   */
  attachEngine(engine: RoomMatchEngine): void {
    this.engine = engine;
  }

  /**
   * Cumulative song ids from every prior match in this lobby session.
   * Each new draw excludes them when the pool allows; relaxed automatically if too small.
   */
  private priorMatchSongIds = new Set<number>();

  constructor(id: string, io: TypedServer, hostId: string, settings: RoomSettings) {
    this.id = id;
    this.io = io;
    this.hostId = hostId;
    this.settings = settings;
  }

  // --- LOBBY MEMBERSHIP -----------------------------------------------------

  /** Add a new player or reconnect an existing one (identity = userId). */
  addOrReconnect(
    userId: string,
    username: string,
    avatar: string,
    socketId: string,
    opts: {
      asHost?: boolean;
      anilistUsername?: string | null;
      malUsername?: string | null;
      activeListProvider?: WatchedListProvider | null;
      role?: UserRole | null;
      level?: number | null;
    } = {},
  ): RoomPlayer {
    const safeUsername = username?.trim() || `Joueur ${userId.substring(0, 4).toUpperCase()}`;
    const existing = this.players.get(userId);

    if (existing) {
      existing.socketId = socketId;
      existing.isConnected = true;
      existing.username = safeUsername;
      existing.avatar = avatar || existing.avatar;
      if (opts.anilistUsername !== undefined) existing.anilistUsername = opts.anilistUsername;
      if (opts.malUsername !== undefined) existing.malUsername = opts.malUsername;
      if (opts.activeListProvider !== undefined)
        existing.activeListProvider = opts.activeListProvider;
      if (opts.role) existing.role = opts.role;
      if (opts.level != null) existing.level = opts.level;
      logger.info(`[Room ${this.id}] Reconnected: ${safeUsername} (${userId})`, 'Lobby');
      this.emitLobbyUpdate();
      return existing;
    }

    const player: RoomPlayer = {
      userId,
      username: safeUsername,
      avatar: avatar || 'player1',
      socketId,
      isConnected: true,
      isReady: opts.asHost === true || userId === this.hostId,
      anilistUsername: opts.anilistUsername ?? null,
      malUsername: opts.malUsername ?? null,
      activeListProvider: opts.activeListProvider ?? null,
      role: opts.role ?? 'USER',
      level: opts.level ?? 1,
      score: 0,
      streak: 0,
      maxStreak: 0,
      matchCorrectCount: 0,
      matchTotalCount: 0,
      correctSongIds: new Set(),
      hasAnswered: false,
      currentAnswer: null,
      isCorrect: null,
      roundPoints: 0,
      answerType: null,
      duoCommitted: false,
      answerTimeMs: null,
      speedRank: null,
      speedBonus: 0,
    };
    this.players.set(userId, player);
    // A genuinely new member counts as activity; reconnects of existing ones do not.
    this.touch();
    this.emitLobbyUpdate();
    return player;
  }

  /**
   * Bind a new socket to an existing member without treating them as back in
   * the lobby. `get_game_state` uses this after F5 so match broadcasts resume.
   * Do not call `markInLobby` from that path — it can abort a playing match.
   */
  reattachMatchSocket(userId: string, socketId: string): boolean {
    const existing = this.players.get(userId);
    if (!existing) return false;
    if (existing.socketId === socketId && existing.isConnected) return true;
    existing.socketId = socketId;
    existing.isConnected = true;
    logger.info(
      `[Room ${this.id}] Reattached match socket: ${existing.username} (${userId})`,
      'Game',
    );
    this.emitLobbyUpdate();
    return true;
  }

  /**
   * DEV-only: add a simulated player. Picks the next free bot profile from the
   * roster. Returns the created player, or null if the room is full / no bot
   * profile is available.
   */
  addBot(config: BotConfig): RoomPlayer | null {
    if (this.players.size >= seatCapForSettings(this.settings)) return null;
    const used = new Set(this.players.keys());
    const profile = BOT_PROFILES.find((b) => !used.has(b.id));
    if (!profile) return null;

    const player: RoomPlayer = {
      userId: profile.id,
      username: profile.username,
      avatar: profile.avatar,
      socketId: `bot:${profile.id}`,
      isConnected: true,
      isReady: true,
      anilistUsername: null,
      malUsername: null,
      activeListProvider: null,
      isBot: true,
      botConfig: config,
      score: 0,
      streak: 0,
      maxStreak: 0,
      matchCorrectCount: 0,
      matchTotalCount: 0,
      correctSongIds: new Set(),
      hasAnswered: false,
      currentAnswer: null,
      isCorrect: null,
      roundPoints: 0,
      answerType: null,
      duoCommitted: false,
      answerTimeMs: null,
      speedRank: null,
      speedBonus: 0,
    };
    this.players.set(profile.id, player);
    logger.info(`[Room ${this.id}] Bot added: ${profile.username}`, 'Dev');
    this.emitLobbyUpdate();
    return player;
  }

  /** Number of human (non-bot) players currently in the room. */
  get humanCount(): number {
    return [...this.players.values()].filter((p) => !p.isBot).length;
  }

  /**
   * Admin/kick removal of a player. Returns the removed player's socketId (for a
   * human) so the caller can force the socket out of the room, or null.
   */
  kickPlayer(userId: string): string | null {
    const player = this.players.get(userId);
    if (!player) return null;
    const socketId = player.isBot ? null : player.socketId;
    this.removePlayer(userId);
    return socketId;
  }

  /** Explicit leave. Returns true if the room is now empty. */
  removePlayer(userId: string): boolean {
    this.engine?.clearPlayerVotes(userId);
    this.engine?.onPlayerRemoved?.(userId);
    if (!this.players.delete(userId)) return this.humanCount === 0;
    this.returnedPlayers.delete(userId);

    // A room with only bots (or none) left has no reason to exist.
    if (this.humanCount === 0) {
      this.engine?.cancel();
      this.engine = null;
      return true;
    }

    if (userId === this.hostId) this.promoteNextHost();
    this.touch();
    this.settleLifecycle();
    this.emitLobbyUpdate();
    return false;
  }

  /** Mark the socket's player as disconnected (kept for reconnect). */
  markDisconnected(socketId: string): RoomPlayer | null {
    const player = [...this.players.values()].find((p) => p.socketId === socketId);
    if (!player) return null;
    player.isConnected = false;
    this.engine?.clearPlayerVotes(player.userId);
    this.settleLifecycle();
    this.emitLobbyUpdate();
    return player;
  }

  /**
   * Mark a player as being in the lobby (not in the match / game-over screen).
   * Called when a player (re)enters the lobby via join, so a refresh or navigation
   * back never leaves them stuck showing "in game".
   */
  markInLobby(userId: string): void {
    if (this.status === 'waiting') return;
    this.returnedPlayers.add(userId);
    const player = this.players.get(userId);
    if (player) player.isReady = userId === this.hostId;
    if (!this.abortMatchIfEveryoneInLobby()) {
      this.settleLifecycle();
    }
  }

  /**
   * Self-healing status recovery. Called after any membership/return change so the
   * room never stays stuck in `playing`/`finished` when the match is effectively
   * over: no active engine, nobody connected, or every connected player is back
   * in the lobby.
   */
  private settleLifecycle(): void {
    if (this.status === 'waiting') return;

    const connectedIds = [...this.players.values()]
      .filter((p) => p.isConnected && !p.isBot)
      .map((p) => p.userId);
    const allConnectedReturned =
      connectedIds.length === 0 || connectedIds.every((id) => this.returnedPlayers.has(id));

    if (this.status === 'playing' || this.status === 'paused') {
      // A running match with no live engine is impossible → recover.
      if (!this.engine) {
        this.resetToWaiting();
        return;
      }
      // Everyone who is still connected has navigated back to the lobby (e.g. a
      // solo host who quit mid-match). Nobody is playing → cancel and reset.
      // Note: `allConnectedReturned` is also true when nobody is connected, so
      // require at least one connected human to avoid killing a match during a
      // transient full disconnect (that path keeps the grace-period cleanup).
      const hasConnectedHuman = connectedIds.length > 0;
      if (hasConnectedHuman && allConnectedReturned) {
        this.engine.cancel();
        this.engine = null;
        this.resetToWaiting();
      }
      return;
    }

    // status === 'finished': match is over, resolve once everyone left the flow.
    if (allConnectedReturned) {
      this.engine = null;
      this.resetToWaiting();
    }
  }

  get hasConnectedPlayers(): boolean {
    // Bots never count: a room with only bots must still be cleaned up.
    return [...this.players.values()].some((p) => p.isConnected && !p.isBot);
  }

  getPlayerBySocket(socketId: string): RoomPlayer | undefined {
    return [...this.players.values()].find((p) => p.socketId === socketId);
  }

  private promoteNextHost(): void {
    const candidates = [...this.players.values()]
      .filter((p) => !p.isBot)
      .sort((a, b) => a.username.localeCompare(b.username));
    const next = candidates[0];
    if (!next) return;
    this.hostId = next.userId;
    this.settings.hostName = next.username;
    this.settings.hostAvatar = next.avatar;
    next.isReady = true;
    logger.info(`[Room ${this.id}] New host: ${next.username}`, 'Lobby');
    this.io.to(this.id).emit('host_promoted');
  }

  transferHost(fromUserId: string, targetUserId: string): boolean {
    if (fromUserId !== this.hostId) return false;
    const target = this.players.get(targetUserId);
    if (!target) return false;
    this.touch();
    this.hostId = targetUserId;
    this.settings.hostName = target.username;
    this.settings.hostAvatar = target.avatar;
    target.isReady = true;
    if (target.socketId) this.io.to(target.socketId).emit('host_promoted');
    this.emitLobbyUpdate();
    return true;
  }

  toggleReady(userId: string): void {
    if (userId === this.hostId) return;
    const player = this.players.get(userId);
    if (!player) return;
    player.isReady = !player.isReady;
    this.touch();
    this.emitLobbyUpdate();
  }

  applySettings(userId: string, next: RoomSettings): boolean {
    if (userId !== this.hostId) return false;
    // Freeze once start validation/build has begun so a late settings patch
    // cannot swap the pool after `validateMusicSourceStart` / PlaylistBuilder.
    if (this.status === 'starting') return false;
    this.settings = next;
    this.settingsRevision += 1;
    this.touch();
    this.io.to(this.id).emit('room_updated', {
      roomSettings: toClientRoomSettings(this.settings),
      roomName: this.settings.name,
      players: this.toPublicPlayers(),
      settingsRevision: this.settingsRevision,
    });
    return true;
  }

  // --- PUBLIC PROJECTION ----------------------------------------------------

  toPublicPlayers(revealAnswers = false): GamePlayer[] {
    return [...this.players.values()].map((p) =>
      toPublicPlayer(p, {
        hostId: this.hostId,
        status: this.status,
        returned: this.returnedPlayers.has(p.userId),
        revealAnswers,
      }),
    );
  }

  /** Roster for one viewer: only their own round answer may be revealed (versus lanes). */
  toPublicPlayersFor(viewerId: string, revealOwnAnswer: boolean): GamePlayer[] {
    return [...this.players.values()].map((p) =>
      toPublicPlayer(p, {
        hostId: this.hostId,
        status: this.status,
        returned: this.returnedPlayers.has(p.userId),
        revealAnswers: revealOwnAnswer && p.userId === viewerId,
      }),
    );
  }

  /**
   * Broadcast the roster. Deliberately does NOT `touch()`: reconnect loops and
   * role/list refreshes also land here and must not keep an abandoned room alive.
   */
  emitLobbyUpdate(): void {
    this.io.to(this.id).emit('update_players', {
      players: this.toPublicPlayers(),
      hostId: this.hostId,
      status: this.status,
    });
  }

  /** Mark the room as active right now (resets the idle-cleanup countdown). Human-driven events only. */
  touch(): void {
    this.lastActivityAt = Date.now();
  }

  /** Called by the engine when the match enters/leaves pause. */
  markPaused(): void {
    this.pausedAt = Date.now();
  }
  markResumed(): void {
    this.pausedAt = null;
  }
  /** How long the match has been paused, in ms, or null when not paused. */
  get pausedForMs(): number | null {
    return this.pausedAt === null ? null : Date.now() - this.pausedAt;
  }

  get isSolo(): boolean {
    return this.settings.maxPlayers === 1;
  }

  /** Song ids from all prior matches in this lobby (cumulative exclusion). */
  getPriorMatchSongIds(): number[] {
    return [...this.priorMatchSongIds];
  }

  /** Remember a completed draw so the next match in this lobby can avoid repeats. */
  registerMatchPlaylistSongIds(songIds: number[]): void {
    for (const id of songIds) this.priorMatchSongIds.add(id);
  }

  /** Connected human players (bots excluded). */
  private connectedHumanIds(): string[] {
    return [...this.players.values()].filter((p) => p.isConnected && !p.isBot).map((p) => p.userId);
  }

  /**
   * True when every connected human has left the match UI and is back in the lobby.
   * Solo: host returned is enough. Multi: all connected humans must have returned.
   */
  private allConnectedHumansInLobby(): boolean {
    const ids = this.connectedHumanIds();
    if (ids.length === 0) return false;
    return ids.every((id) => this.returnedPlayers.has(id));
  }

  /**
   * Abort a stale in-progress match when everyone is back in the lobby (solo or multi).
   * Prevents relaunch from resuming the same playlist via game_state_sync.
   */
  private abortMatchIfEveryoneInLobby(): boolean {
    if (!this.engine || (this.status !== 'playing' && this.status !== 'paused')) {
      return false;
    }
    if (this.isSolo) {
      if (!this.returnedPlayers.has(this.hostId)) return false;
    } else if (!this.allConnectedHumansInLobby()) {
      return false;
    }
    this.forceCancel();
    return true;
  }

  /** Whether the host may start a match now, with a user-facing reason if not. */
  canStartMatch(userId: string): { ok: boolean; reason?: string } {
    if (userId !== this.hostId) {
      return { ok: false, reason: "Seul l'hôte peut lancer la partie." };
    }
    if (this.status === 'starting' || this.engine?.finishing) {
      return { ok: false, reason: 'Préparation de la partie en cours.' };
    }
    if (this.status === 'playing' || this.status === 'paused') {
      if (!this.allConnectedHumansInLobby()) {
        return { ok: false, reason: 'Une partie est déjà en cours.' };
      }
      // Everyone is back in the lobby — host may start a fresh draw.
    }
    const connected = [...this.players.values()].filter((p) => p.isConnected);
    if (!this.isSolo && connected.length < 2) {
      return { ok: false, reason: 'En attente de joueurs (2 minimum).' };
    }
    if (!this.isSolo) {
      const unready = [...this.players.values()].filter(
        (p) => p.isConnected && !p.isBot && !p.isReady,
      );
      if (unready.length > 0) {
        return { ok: false, reason: 'Tous les joueurs doivent être prêts.' };
      }
    }
    const chronoBlock = timeAttackLaunchBlock(this.players.size, this.settings);
    if (chronoBlock) return { ok: false, reason: chronoBlock };
    if (this.settings.gameType === 'evolving') {
      const block = evolvingOccupancyBlock(this.players.size);
      if (block) return { ok: false, reason: block };
    }
    return { ok: true };
  }

  // --- MATCH LIFECYCLE ------------------------------------------------------

  async startMatch(onRoomsChanged?: () => void): Promise<void> {
    // Re-entrancy guard: `startMatch` is async (the playlist build awaits), so
    // flip to `starting` synchronously and broadcast before any await so double
    // clicks and late joiners see the room as busy.
    if (this.status === 'starting' || this.engine?.finishing) return;

    if (
      (this.status === 'playing' || this.status === 'paused') &&
      !this.allConnectedHumansInLobby()
    ) {
      return;
    }

    // Always tear down any previous engine so the next match runs a full new draw.
    this.engine?.cancel();
    this.engine = null;
    if (this.status === 'finished' || this.status === 'playing' || this.status === 'paused') {
      this.resetToWaiting();
    }

    this.status = 'starting';
    // Starts the stuck-start watchdog clock (see roomIdlePolicy).
    this.touch();
    this.returnedPlayers.clear();
    this.emitLobbyUpdate();
    onRoomsChanged?.();

    const deps = {
      builder: new PlaylistBuilder(),
      repo: new MatchRepository(),
      scoring: scoringForSettings(this.settings),
    };
    const engine: RoomMatchEngine = isTimeAttackRace(this.settings)
      ? new RaceEngine(this, deps)
      : new MatchEngine(this, deps);
    this.engine = engine;
    const started = await engine.start();

    // If start bailed (empty playlist / build error), it reset status to
    // "waiting" — drop the dead engine so a retry can start cleanly.
    if (!started) {
      this.engine = null;
      this.emitLobbyUpdate();
      onRoomsChanged?.();
    }
  }

  /** Test matches only: jump to the real end screen with a full simulated run. */
  async finishTest(): Promise<'ok' | 'not_test' | 'not_ready'> {
    if (this.settings.testMatch !== true) return 'not_test';
    if (!this.engine) return 'not_ready';
    if (this.status !== 'playing' && this.status !== 'paused' && this.status !== 'starting') {
      return 'not_ready';
    }
    const ok = await this.engine.finishTest();
    return ok ? 'ok' : 'not_ready';
  }

  handleAnswer(
    userId: string,
    answer: string,
    answerType: GamePlayer['answerType'],
    options?: { revealAfterAnswer?: boolean; fromSuggestion?: boolean },
  ): void {
    this.engine?.handleAnswer(userId, answer, answerType ?? 'typing', options);
  }

  useDuo(userId: string): void {
    this.engine?.useDuo(userId);
  }

  replayDuo(userId: string): void {
    this.engine?.replayDuo(userId);
  }

  votePause(userId: string): void {
    this.engine?.votePause(userId);
  }

  voteSkip(userId: string, expectedRound?: number): void {
    this.engine?.voteSkip(userId, expectedRound);
  }

  forceEndRound(userId: string, expectedRound?: number): void {
    if (!this.players.has(userId)) return;
    if (!this.isSolo && !isTimeAttackRace(this.settings)) return;
    this.engine?.forceEndRound(userId, expectedRound);
  }

  abandonRound(userId: string): void {
    if (!this.players.has(userId) || !this.isSolo) return;
    this.engine?.abandonRound?.(userId);
  }

  cancelMatch(userId: string): void {
    if (userId !== this.hostId) return;
    this.forceCancel();
  }

  /** Admin/system cancel of the running match (no host check). */
  forceCancel(reason?: string): void {
    this.engine?.cancel();
    this.engine = null;
    this.resetToWaiting();
    this.io.to(this.id).emit('game_cancelled', reason ? { reason } : undefined);
    this.emitLobbyUpdate();
  }

  playerReturnToLobby(userId: string): void {
    if (!this.players.has(userId)) return;
    this.touch();
    this.returnedPlayers.add(userId);
    const player = this.players.get(userId);
    if (player) player.isReady = userId === this.hostId;
    if (!this.abortMatchIfEveryoneInLobby()) {
      this.settleLifecycle();
    }
    this.emitLobbyUpdate();
  }

  resetToWaiting(): void {
    this.status = 'waiting';
    this.pausedAt = null;
    this.touch();
    this.returnedPlayers.clear();
    for (const p of this.players.values()) {
      p.score = 0;
      p.streak = 0;
      p.maxStreak = 0;
      p.matchCorrectCount = 0;
      p.matchTotalCount = 0;
      p.correctSongIds = new Set();
      p.hasAnswered = false;
      p.currentAnswer = null;
      p.isCorrect = null;
      p.roundPoints = 0;
      p.answerType = null;
      p.answerTimeMs = null;
      // Bots come straight back to the lobby ready to play — they never need to
      // click "return to lobby", so they should not linger in a "waiting" state.
      if (p.isBot) p.isReady = true;
    }
  }

  getSyncState(userId?: string): GameSyncState {
    if (
      this.engine &&
      (this.status === 'playing' ||
        this.status === 'paused' ||
        this.status === 'finished' ||
        this.status === 'starting')
    ) {
      return this.engine.getSyncState(userId);
    }
    return {
      status: this.status,
      currentRound: 0,
      totalRounds: this.settings.soundCount ?? 0,
      players: this.toPublicPlayers(),
      phase: null,
      round: null,
      reveal: null,
    };
  }

  /** Admin-only live match progress, or null when not in a match. */
  getAdminProgress(): AdminMatchProgress | null {
    if (!this.engine || (this.status !== 'playing' && this.status !== 'paused')) return null;
    return this.engine.getAdminProgress();
  }

  dispose(): void {
    this.engine?.cancel();
    this.engine = null;
  }
}
