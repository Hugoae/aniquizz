import {
  evolvingPointsForStep,
  isEvolvingSettings,
  normalizeTimeBudgetSeconds,
  TIME_ATTACK_WRONG_TAX_MS,
  type AnswerType,
} from '@aniquizz/shared';
import type { MatchEngineHost } from './matchEngineHost';
import { isTimeAttackHost, timeAttackRemainingMs } from './matchEngineBudget';
import type { RaceLane } from './RaceLane';
import type { Room } from './Room';
import type { PlaylistItem, RecordedRound, RoomPlayer } from './types';

interface RaceSurface {
  playlist: PlaylistItem[];
  lanes: Map<string, RaceLane>;
  room: Room;
}

/** Stable 0–1 roll so the same player stays stronger than the next without a fixed pattern. */
function unit(key: string): number {
  let hash = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function accuracies(players: RoomPlayer[]): Map<string, number> {
  const humans = players
    .filter((player) => !player.isBot)
    .sort((a, b) => a.username.localeCompare(b.username));
  const rates = new Map<string, number>();
  humans.forEach((player, index) => {
    const base = humans.length === 1 ? 0.66 : 0.82 - index * 0.14;
    rates.set(player.userId, clamp(base, 0.28, 0.9));
  });
  for (const player of players) {
    if (player.isBot) rates.set(player.userId, player.botConfig?.accuracy ?? 0.5);
  }
  return rates;
}

function answerKind(responseType: string, roll: number): AnswerType {
  if (responseType === 'qcm') return 'qcm';
  if (responseType === 'typing') return 'typing';
  return roll < 0.3 ? 'qcm' : 'typing';
}

function commitPlayer(
  player: RoomPlayer,
  item: PlaylistItem,
  correct: boolean,
  points: number,
  answer: string,
  answerType: AnswerType,
  timeMs: number,
): void {
  player.hasAnswered = true;
  player.isCorrect = correct;
  player.roundPoints = points;
  player.currentAnswer = answer;
  player.answerType = answerType;
  player.answerTimeMs = timeMs;
  player.speedBonus = 0;
  player.speedRank = null;
  player.score += points;
  if (correct) {
    player.streak += 1;
    player.matchCorrectCount += 1;
    player.correctSongIds.add(item.id);
  } else {
    player.streak = 0;
  }
  player.maxStreak = Math.max(player.maxStreak, player.streak);
  player.matchTotalCount += 1;
}

function simulateStandardRound(
  host: MatchEngineHost,
  item: PlaylistItem,
  roundNumber: number,
): void {
  const players = [...host.room.players.values()];
  const rates = accuracies(players);
  const responseType = host.room.settings.responseType ?? 'mix';
  const evolving = isEvolvingSettings(host.room.settings);
  const answers: RecordedRound['answers'] = [];

  for (const player of players) {
    const rate = rates.get(player.userId) ?? 0.5;
    const roll = unit(`${host.room.id}:${item.id}:${player.userId}`);
    const correct = roll < rate;
    const timeMs = Math.round(
      1200 + unit(`${item.id}:${player.userId}:t`) * item.guessDuration * 800,
    );
    const kind = evolving
      ? 'typing'
      : answerKind(responseType, unit(`${item.id}:${player.userId}:k`));
    const step = Math.min(5, Math.floor(unit(`${item.id}:${player.userId}:s`) * (1.6 - rate) * 6));
    const points = correct
      ? evolving
        ? evolvingPointsForStep(step)
        : host.deps.scoring.scoreFor(kind, { timeMs, durationMs: item.guessDuration * 1000 })
      : 0;
    const other = host.playlist[(roundNumber + 2) % host.playlist.length];
    const answer = correct ? (item.validAnswers[0] ?? item.anime) : (other?.anime ?? '');
    commitPlayer(player, item, correct, points, answer, kind, timeMs);
    answers.push({
      userId: player.userId,
      answer,
      isCorrect: correct,
      answerType: kind,
      timeMs,
      pointsAwarded: points,
    });
  }

  const ranked = players
    .filter((player) => player.isCorrect === true && player.answerTimeMs != null)
    .sort((a, b) => (a.answerTimeMs ?? 0) - (b.answerTimeMs ?? 0))
    .map((player) => ({ userId: player.userId, timeMs: player.answerTimeMs ?? 0 }));
  const bonuses = host.deps.scoring.roundBonus(ranked);
  for (const player of players) {
    const bonus = bonuses.get(player.userId) ?? 0;
    const rank = ranked.findIndex((entry) => entry.userId === player.userId);
    player.speedRank = rank >= 0 ? rank + 1 : null;
    player.speedBonus = bonus;
    if (bonus > 0) {
      player.roundPoints += bonus;
      player.score += bonus;
    }
    const row = answers.find((entry) => entry.userId === player.userId);
    if (!row) continue;
    row.pointsAwarded = player.roundPoints;
    row.speedRank = player.speedRank;
    if (bonus > 0) row.speedBonus = bonus;
  }

  host.recordedRounds.push({ roundNumber, songId: item.id, answers });
}

/** Fills every round the live match has not played yet, using the real scoring rules. */
export function simulateMatchRemainder(host: MatchEngineHost): void {
  if (isTimeAttackHost(host)) {
    simulateTimeAttack(host);
    return;
  }
  for (let index = host.recordedRounds.length; index < host.playlist.length; index += 1) {
    const item = host.playlist[index];
    if (!item) break;
    simulateStandardRound(host, item, index + 1);
  }
}

function simulateTimeAttack(host: MatchEngineHost): void {
  const players = [...host.room.players.values()];
  const rates = accuracies(players);
  let remaining = timeAttackRemainingMs(host);
  for (
    let index = host.recordedRounds.length;
    index < host.playlist.length && remaining > 0;
    index += 1
  ) {
    const item = host.playlist[index];
    if (!item) break;
    const clipMs = Math.round((item.clipDurationSeconds ?? item.guessDuration) * 1000);
    const answers: RecordedRound['answers'] = [];
    let spent = 0;
    for (const player of players) {
      const rate = rates.get(player.userId) ?? 0.5;
      const roll = unit(`${host.room.id}:${item.id}:${player.userId}`);
      const think = Math.round(4000 + unit(`${item.id}:${player.userId}:t`) * 10000);
      spent = Math.max(spent, Math.min(clipMs, think));
      const correct = roll < rate;
      const answer = correct ? (item.validAnswers[0] ?? item.anime) : '';
      commitPlayer(player, item, correct, correct ? 1 : 0, answer, 'typing', think);
      if (!correct) remaining = Math.max(0, remaining - TIME_ATTACK_WRONG_TAX_MS);
      answers.push({
        userId: player.userId,
        answer,
        isCorrect: correct,
        answerType: 'typing',
        timeMs: think,
        pointsAwarded: correct ? 1 : 0,
      });
    }
    remaining = Math.max(0, remaining - spent);
    host.recordedRounds.push({ roundNumber: index + 1, songId: item.id, answers });
  }
}

function simulateLane(
  roomId: string,
  playlist: PlaylistItem[],
  lane: RaceLane,
  player: RoomPlayer,
  rate: number,
  remainingMs: number,
): void {
  let remaining = remainingMs;
  for (let index = lane.rounds.length; index < playlist.length && remaining > 0; index += 1) {
    const item = playlist[index];
    if (!item) break;
    const clipMs = Math.round((item.clipDurationSeconds ?? 20) * 1000);
    const think = Math.round(4000 + unit(`${item.id}:${player.userId}:t`) * 11000);
    const spent = Math.min(remaining, clipMs, think);
    remaining -= spent;
    const correct = unit(`${roomId}:${item.id}:${player.userId}`) < rate;
    if (!correct) remaining = Math.max(0, remaining - TIME_ATTACK_WRONG_TAX_MS);
    const answer = correct ? (item.validAnswers[0] ?? item.anime) : '';
    commitPlayer(player, item, correct, correct ? 1 : 0, answer, 'typing', think);
    if (correct) lane.found += 1;
    lane.rounds.push({
      roundNumber: index + 1,
      songId: item.id,
      answers: [
        {
          userId: player.userId,
          answer,
          isCorrect: correct,
          answerType: 'typing',
          timeMs: think,
          pointsAwarded: correct ? 1 : 0,
        },
      ],
    });
  }
  lane.finalRemainingMs = Math.max(0, remaining);
  lane.finalSkips = lane.budget.skips;
  lane.phase = 'done';
}

/** Each lane plays out its own budget. Stronger players find more titles. */
export function simulateRaceRemainder(engine: RaceSurface): void {
  const budgetMs = normalizeTimeBudgetSeconds(engine.room.settings.timeBudgetSeconds) * 1000;
  const rates = accuracies([...engine.room.players.values()]);
  for (const lane of engine.lanes.values()) {
    if (lane.removed) continue;
    lane.clearBotTimers();
    lane.clock.clear();
    if (lane.budget.isRunning) lane.budget.pause();
    const player = engine.room.players.get(lane.userId);
    if (!player) continue;
    const remaining = lane.budget.isArmed ? lane.budget.getRemainingMs() : budgetMs;
    simulateLane(
      engine.room.id,
      engine.playlist,
      lane,
      player,
      rates.get(player.userId) ?? 0.5,
      remaining,
    );
  }
}
