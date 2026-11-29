import {
  GAME_CONFIG,
  isAnswerCorrect,
  resolveEffectiveAnswerType,
  type AnswerType,
  type GameSyncState,
  type MatchSettingsSnapshot,
  type PeekWindow,
  type RoundHistoryEntry,
  type VictoryData,
} from '@aniquizz/shared';
import { RoundClock } from './RoundClock';
import { MatchBudgetClock } from './MatchBudgetClock';
import type { AdminMatchProgress, PlaylistItem, RecordedRound, RoomPlayer } from './types';
import type { Room } from './Room';
import {
  countActiveVotes,
  isHumanVoter,
  playerCanVote,
  requiredVoteCount,
} from './matchEngineVotes';
import type { EndRoundKind, EngineDeps, MatchEngineHost } from './matchEngineHost';
import { startMatch } from './matchEngineStart';
import {
  buildRoundStartPayload,
  emitSpeedLeaderboard,
  endRound,
  startRound,
} from './matchEngineRound';
import { finishMatch } from './matchEngineFinish';
import { replayDuoLifeline, useDuoLifeline } from './matchEngineDuo';
import { buildAdminProgress, buildMatchSyncState, heardSongIds } from './matchEngineSync';
import {
  applyTimeAttackRoundTax,
  emitTimeAttackBudget,
  isTimeAttackHost,
  onTimeAttackBudgetExpired,
  resumeFrozenTimeAttack,
  skipTimeAttackRound,
} from './matchEngineBudget';
import {
  abandonEvolvingRound,
  advanceEvolvingStep,
  evolvingPoints,
  isEvolvingHost,
} from './matchEngineEvolving';
import { abandonScheduledActivity } from './matchActivityLedger';
import { simulateMatchRemainder } from './testMatchFinish';

/** Runs a single Standard-mode match: the authoritative round loop. */
export class MatchEngine {
  private readonly room: Room;
  private readonly deps: EngineDeps;

  private playlist: PlaylistItem[] = [];
  private currentRoundIndex = -1;
  private phase: 'intro' | 'ready' | 'guessing' | 'reveal' | null = null;

  private readonly clock = new RoundClock();
  private readonly budget = new MatchBudgetClock();
  private pausedDuringPhase = false;
  private introTimer: NodeJS.Timeout | null = null;
  private readyTimer: NodeJS.Timeout | null = null;
  /** When `round_start` fires during the round-1 ready beat (for reconnect sync). */
  private readyStartsAt: number | null = null;
  private resumeTimer: NodeJS.Timeout | null = null;
  private botTimers: NodeJS.Timeout[] = [];

  private guessStartAt = 0;
  private isRoundLoading = false;
  private isRoundEnded = false;

  private readonly pauseVotes = new Set<string>();
  private readonly skipVotes = new Set<string>();
  private isPausePending = false;

  private startedAt = new Date();
  private readonly recordedRounds: RecordedRound[] = [];
  private finishedVictoryData: VictoryData | null = null;
  private finishedRoundHistoryByUserId: Record<string, RoundHistoryEntry[]> | null = null;
  private finishedMatchSettings: MatchSettingsSnapshot | null = null;
  /** Peek geometry for the active guessing round (reconnect sync). */
  private currentPeekWindow: PeekWindow | null = null;
  /** Set synchronously for the whole `finishMatch` await so a relaunch cannot wipe scores. */
  finishing = false;
  /** Stays set so a second finish on this engine cannot persist the match twice. */
  private finishStarted = false;
  /** Ladder index for the song currently on screen. */
  private evolvingStep = 0;
  /** See `matchActivityLedger`. Tests leave both null because the repo mock has no opener. */
  activityMatchId: string | null = null;
  activityOpen: Promise<string | null> | null = null;

  constructor(room: Room, deps: EngineDeps) {
    this.room = room;
    this.deps = deps;
  }

  private asHost(): MatchEngineHost {
    return this as unknown as MatchEngineHost;
  }

  async start(): Promise<boolean> {
    return startMatch(this.asHost());
  }

  private resetMatchState(): void {
    for (const p of this.room.players.values()) {
      p.score = 0;
      p.streak = 0;
      p.maxStreak = 0;
      p.matchCorrectCount = 0;
      p.matchTotalCount = 0;
      p.correctSongIds = new Set();
      p.isReady = p.isBot ? true : p.userId === this.room.hostId;
      this.resetRoundState(p);
    }
  }

  private resetRoundState(p: RoomPlayer): void {
    p.hasAnswered = false;
    p.currentAnswer = null;
    p.isCorrect = null;
    p.roundPoints = 0;
    p.answerType = null;
    p.duoCommitted = false;
    p.answerTimeMs = null;
    p.speedRank = null;
    p.speedBonus = 0;
  }

  private startRound(): void {
    startRound(this.asHost());
  }

  private buildRoundStartPayload(item: PlaylistItem) {
    return buildRoundStartPayload(this.asHost(), item);
  }

  useDuo(userId: string): void {
    useDuoLifeline(this.asHost(), userId);
  }

  replayDuo(userId: string): void {
    replayDuoLifeline(this.asHost(), userId);
  }

  handleAnswer(
    userId: string,
    answer: string,
    answerType: AnswerType,
    options?: { revealAfterAnswer?: boolean; fromSuggestion?: boolean },
  ): void {
    if (this.phase !== 'guessing' || this.isRoundEnded) return;
    // Frozen clocks: an answer now would score (or tax) against a stopped round.
    if (this.room.status === 'paused') return;
    const player = this.room.players.get(userId);
    const item = this.playlist[this.currentRoundIndex];
    if (!player || !item || !player.isConnected) return;
    // Players may change their answer until the round ends — bots answer once,
    // so guard only their re-entry (their timer fires a single time anyway).
    if (player.isBot && player.hasAnswered) return;

    const host = this.asHost();
    if (isTimeAttackHost(host) && this.budget.getRemainingMs() <= 0) {
      onTimeAttackBudgetExpired(host);
      return;
    }

    const trimmed = answer.trim();
    if ((isTimeAttackHost(host) || isEvolvingHost(host)) && trimmed.length === 0) return;
    const timeMs = Math.max(0, Date.now() - this.guessStartAt);

    if (isEvolvingHost(host)) {
      const correct = isAnswerCorrect(answer, item.validAnswers, {
        exact: options?.fromSuggestion === true,
      });
      player.hasAnswered = true;
      player.currentAnswer = answer;
      player.answerType = 'typing';
      player.answerTimeMs = timeMs;
      player.isCorrect = correct;
      player.roundPoints = correct ? evolvingPoints(host) : 0;
      this.channel.emit('game:answered', { userId });
      if (correct) {
        this.endRound('reveal');
        return;
      }
      advanceEvolvingStep(host);
      return;
    }

    // Anti-cheat: never trust the client's claimed type beyond the room mode.
    // Typing-only always scores as typing; QCM-only never awards typing. Mix
    // honours the claim — the correct title is always a QCM label, so the
    // old "string matches a button → qcm" clamp made honest Mix typing worth 2.
    // Spending Duo sets `duoCommitted` first, which overrides that honour system
    // so the 50/50 cannot be answered at typing or QCM points.
    const effectiveType = player.duoCommitted ? 'duo' : this.effectiveAnswerType(answerType);

    const isCorrect = isAnswerCorrect(answer, item.validAnswers, {
      exact: options?.fromSuggestion === true,
    });

    player.hasAnswered = true;
    player.currentAnswer = answer;
    player.answerType = effectiveType;
    player.answerTimeMs = timeMs;
    player.isCorrect = isCorrect;
    player.roundPoints = isCorrect
      ? this.deps.scoring.scoreFor(effectiveType, { timeMs, durationMs: item.guessDuration * 1000 })
      : 0;

    this.channel.emit('game:answered', { userId });

    if (isTimeAttackHost(host)) {
      if (isCorrect) {
        this.endRound('reveal');
        return;
      }
      const remaining = applyTimeAttackRoundTax(host, 'wrong');
      if (remaining <= 0) onTimeAttackBudgetExpired(host);
      return;
    }

    if (options?.revealAfterAnswer === true && this.room.isSolo) {
      this.forceEndRound();
    }
  }

  private endRound(kind?: EndRoundKind): void {
    endRound(this.asHost(), kind);
  }

  private async finish(): Promise<void> {
    await finishMatch(this.asHost());
  }

  votePause(userId: string): void {
    if (this.isRoundLoading) return;
    if (this.room.status !== 'playing' && this.room.status !== 'paused') return;
    if (!playerCanVote(this.room.players.get(userId))) return;
    if (this.room.status === 'paused') {
      this.resume();
      return;
    }
    if (this.pauseVotes.has(userId)) this.pauseVotes.delete(userId);
    else this.pauseVotes.add(userId);

    const required = this.requiredVotes();
    const count = countActiveVotes(this.pauseVotes, this.room.players);
    this.isPausePending = count >= required;
    this.channel.emit('vote_update', {
      type: 'pause',
      count,
      required,
      isPending: this.isPausePending,
    });
    if (
      this.isPausePending &&
      isTimeAttackHost(this.asHost()) &&
      (this.phase === 'guessing' || this.phase === 'reveal')
    ) {
      this.pausedDuringPhase = true;
      this.pause();
    }
  }

  voteSkip(userId: string, expectedRound?: number): void {
    if (this.room.status !== 'playing' || this.isRoundLoading) return;
    if (!playerCanVote(this.room.players.get(userId))) return;
    // A Suivant click that arrives after the reveal clock already advanced
    // would otherwise count as a skip of the new guess.
    if (expectedRound != null && expectedRound !== this.currentRoundIndex + 1) return;
    this.skipVotes.add(userId);
    const required = this.requiredVotes();
    const count = countActiveVotes(this.skipVotes, this.room.players);
    this.channel.emit('vote_update', { type: 'skip', count, required });

    if (count < required) return;
    const host = this.asHost();
    if (isTimeAttackHost(host) && !this.isRoundEnded) {
      skipTimeAttackRound(host);
      return;
    }
    this.clock.clear();
    if (this.isRoundEnded) {
      if (this.isPausePending) this.pause();
      else this.startRound();
    } else {
      this.endRound();
    }
  }

  /** Drop this player's skip/pause votes on disconnect or leave. */
  clearPlayerVotes(userId: string): void {
    const hadSkip = this.skipVotes.delete(userId);
    const hadPause = this.pauseVotes.delete(userId);
    if (!hadSkip && !hadPause) return;

    const required = this.requiredVotes();
    if (hadSkip) {
      this.channel.emit('vote_update', {
        type: 'skip',
        count: countActiveVotes(this.skipVotes, this.room.players),
        required,
      });
    }
    if (hadPause) {
      const count = countActiveVotes(this.pauseVotes, this.room.players);
      this.isPausePending = count >= required;
      this.channel.emit('vote_update', {
        type: 'pause',
        count,
        required,
        isPending: this.isPausePending,
      });
    }
  }

  abandonRound(): void {
    abandonEvolvingRound(this.asHost());
  }

  forceEndRound(_userId?: string, expectedRound?: number): void {
    if (expectedRound != null && expectedRound !== this.currentRoundIndex + 1) return;
    const host = this.asHost();
    if (isEvolvingHost(host)) {
      if (this.phase === 'guessing' && !this.isRoundEnded && !this.isRoundLoading) {
        advanceEvolvingStep(host);
        return;
      }
      if (this.isRoundEnded) {
        this.clock.clear();
        if (this.isPausePending) this.pause();
        else this.startRound();
      }
      return;
    }
    if (isTimeAttackHost(host)) {
      skipTimeAttackRound(host);
      return;
    }
    if (!this.isRoundEnded && !this.isRoundLoading) this.endRound();
  }

  private pause(): void {
    if (this.pausedDuringPhase) {
      this.clock.pause();
      this.budget.pause();
      // Without this the client keeps the budget from the last tax / round start,
      // shows a stale clock while paused, then jumps when play resumes.
      emitTimeAttackBudget(this.asHost());
    } else {
      this.clock.clear();
    }
    this.room.status = 'paused';
    this.room.markPaused();
    this.isPausePending = false;
    this.pauseVotes.clear();
    this.channel.emit('game_paused', { isPaused: true });
  }

  private resume(): void {
    // A second click during the 3 s countdown must not stack another resume
    // (it would double-start the clocks and the next round).
    if (this.resumeTimer) return;
    this.room.markResumed();
    this.channel.emit('game_resuming', { duration: 3 });
    this.resumeTimer = setTimeout(() => {
      this.resumeTimer = null;
      if (this.room.status !== 'paused') return;
      this.room.status = 'playing';
      this.channel.emit('game_paused', { isPaused: false });
      if (this.pausedDuringPhase) {
        this.pausedDuringPhase = false;
        resumeFrozenTimeAttack(this.asHost());
      } else {
        this.startRound();
      }
    }, GAME_CONFIG.TIMERS.RESUME_COUNTDOWN);
  }

  getSyncState(): GameSyncState {
    return buildMatchSyncState(this.asHost());
  }

  getAdminProgress(): AdminMatchProgress {
    return buildAdminProgress(this.asHost());
  }

  private heardSongIds(): number[] {
    return heardSongIds(this.asHost());
  }

  async finishTest(): Promise<boolean> {
    if (this.room.settings.testMatch !== true) return false;
    if (this.finishing || this.finishStarted) return false;
    if (this.playlist.length === 0) return false;
    this.clock.clear();
    this.budget.pause();
    this.clearBotTimers();
    if (this.introTimer) clearTimeout(this.introTimer);
    if (this.readyTimer) clearTimeout(this.readyTimer);
    if (this.resumeTimer) clearTimeout(this.resumeTimer);
    this.introTimer = null;
    this.readyTimer = null;
    this.resumeTimer = null;
    this.phase = null;
    simulateMatchRemainder(this.asHost());
    await this.finish();
    return true;
  }

  cancel(): void {
    abandonScheduledActivity(this.asHost());
    this.clock.clear();
    this.budget.clear();
    this.pausedDuringPhase = false;
    this.clearBotTimers();
    if (this.introTimer) clearTimeout(this.introTimer);
    if (this.readyTimer) clearTimeout(this.readyTimer);
    if (this.resumeTimer) clearTimeout(this.resumeTimer);
    this.introTimer = null;
    this.readyTimer = null;
    this.readyStartsAt = null;
    this.resumeTimer = null;
    this.phase = null;
  }

  private clearBotTimers(): void {
    for (const t of this.botTimers) clearTimeout(t);
    this.botTimers = [];
  }

  private requiredVotes(): number {
    const humans = [...this.room.players.values()].filter(isHumanVoter).length;
    return requiredVoteCount(humans);
  }

  private effectiveAnswerType(claimed: AnswerType): AnswerType {
    return resolveEffectiveAnswerType(claimed, this.room.settings.responseType);
  }

  private get channel() {
    return this.room.io.to(this.room.id);
  }

  private emitSpeedLeaderboard(): void {
    emitSpeedLeaderboard(this.asHost());
  }
}
