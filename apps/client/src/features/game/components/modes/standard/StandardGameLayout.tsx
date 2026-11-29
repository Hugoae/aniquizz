import { useMemo, useState, memo, type ReactNode } from 'react';
import { SkipLinkTarget } from '@/components/a11y/SkipLink';
import type { GamePlayer, Precision, EvolvingRoundCue } from '@aniquizz/shared';
import type { VideoMode } from '@aniquizz/shared';
import { socket } from '@/lib/socket';
import { pick, tx } from '@/lib/i18n/text';
import { cn } from '@/lib/utils';
import type {
  CurrentSong,
  RaceBoardState,
  RecentTitle,
  StageFeedback,
} from '@/features/game/state/gameReducer';
import type { TimeAttackClock } from '@/features/game/hooks/useTimeAttackClock';
import { activeMatchPlayers } from '../../../utils/ranking';
import { StageFeedbackFrame } from './parts/StageFeedbackFrame';
import { RecentTitlesStrip } from './parts/RecentTitlesStrip';
import { RecentTitlesPills } from './parts/RecentTitlesPills';
import { RaceBoard } from './parts/RaceBoard';
import { RaceLaneDone } from './parts/RaceLaneDone';

const NO_RECENT_TITLES: RecentTitle[] = [];

import { SongInfoCard } from '../../shared/SongInfoCard';
import { GameSidebar } from '../../core/GameSidebar';
import { GameTopBar } from './parts/GameTopBar';
import { VideoStage } from './parts/VideoStage';
import { EvolvingLadder } from './parts/EvolvingLadder';
import { AnswerInput } from './parts/AnswerInput';
import { PlayersFloor } from './parts/PlayersFloor';
import { SoloMedalRail, type SoloMedalRailModel } from './parts/SoloMedalRail';
import { SpeedLeaderboard } from './parts/SpeedLeaderboard';
import { ConfigBadges, type ConfigBadgesData } from './parts/ConfigBadges';
import type { GamePhase, InputMode, MyProfile } from './parts/types';
import type { SpeedLeaderboardPayload } from '@aniquizz/shared';

interface StandardGameLayoutProps {
  phase: GamePhase;
  players: GamePlayer[];
  currentRound: number;
  totalRounds: number;
  phaseEndsAt: number;
  phaseDurationSeconds: number;
  volume: number;
  isMuted: boolean;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  videoRef: React.RefObject<HTMLVideoElement>;
  autoplayBlocked: boolean;
  onSafePlay: () => void;
  isGamePaused: boolean;
  isPausePending: boolean;
  resumeCountdown: number | null;
  onVotePause: () => void;
  pauseVotes: number;
  pauseRequired: number;
  skipVotes: number;
  skipRequired: number;
  onVoteSkip: () => void;
  currentSong: CurrentSong;
  videoMode: VideoMode;
  myWatchedIds: number[];
  inputMode: InputMode;
  submittedAnswer: string | null;
  choices: string[];
  onAction: (val: string, fromSuggestion?: boolean) => void;
  onSwitchCarre: () => void;
  onSwitchDuo: () => void;
  precision?: Precision;
  myProfile: MyProfile;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  onShowLeave: () => void;
  onShowProfile: () => void;
  onShowSettings: () => void;
  showPointsAnimation: boolean;
  pointsEarned: number | null;
  currentUserId: string;
  gameMode: 'solo' | 'multiplayer';
  roomId?: string;
  /** Room response mode — carré/duo switches only allowed when `mix`. */
  responseType?: 'typing' | 'qcm' | 'mix';
  configBadges?: ConfigBadgesData;
  speedBonusEnabled?: boolean;
  speedLeaderboard?: SpeedLeaderboardPayload | null;
  pointsBadge?: string | null;
  autofocusAnswer?: boolean;
  submitOnEnter?: boolean;
  showShortcutReminder?: boolean;
  /** Optional meter above the video + reveal card (daily five-track tape). */
  roundMeter?: ReactNode;
  /** Hide pause when the mode has no pause vote (daily HTTP). */
  showPause?: boolean;
  /** Extra lock on the answer slot (in-flight daily HTTP, etc.). */
  answerDisabled?: boolean;
  /** Solo "Révéler" — defaults to socket skip when `roomId` is set. */
  onSoloSkip?: () => void;
  /** Hide header Round N/M bar (daily uses its own track meter). */
  showRoundProgress?: boolean;
  /** Solo time-attack run clock (memoised). Null outside time-attack. */
  timeAttackClock?: TimeAttackClock | null;
  foundCount?: number | null;
  nextSkipTaxMs?: number | null;
  stageFeedback?: StageFeedback | null;
  recentTitles?: RecentTitle[];
  /** Versus time-attack: live lanes board, no pause and no skip vote. Null elsewhere. */
  race?: { board: RaceBoardState | null; laneDone: boolean } | null;
  /** Daily — no running score or +pts toast. */
  hideScores?: boolean;
  /** Admin test match. Shown next to the header title. */
  testMatch?: boolean;
  /** Évolutif ladder. Null outside that mode. */
  evolving?: EvolvingRoundCue | null;
  /** Null is unlimited. A number is extra replays after the first listen. */
  evolvingReplayLimit?: number | null;
  /** Solo medal ladder under the player card. Null in multi, daily, and versus. */
  medalRail?: SoloMedalRailModel | null;
}

export const StandardGameLayout = memo(StandardGameLayoutInner);

function StandardGameLayoutInner({
  phase,
  players,
  currentRound,
  totalRounds,
  phaseEndsAt,
  phaseDurationSeconds,
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
  videoRef,
  autoplayBlocked,
  onSafePlay,
  isGamePaused,
  isPausePending,
  resumeCountdown,
  onVotePause,
  pauseVotes,
  pauseRequired,
  skipVotes,
  skipRequired,
  onVoteSkip,
  currentSong,
  myWatchedIds,
  inputMode,
  submittedAnswer,
  choices,
  onAction,
  onSwitchCarre,
  onSwitchDuo,
  myProfile,
  sidebarCollapsed,
  setSidebarCollapsed,
  onShowLeave,
  onShowProfile,
  onShowSettings,
  showPointsAnimation,
  pointsEarned,
  currentUserId,
  gameMode,
  roomId,
  responseType = 'mix',
  configBadges,
  videoMode,
  precision = 'franchise',
  speedBonusEnabled = false,
  speedLeaderboard = null,
  pointsBadge,
  autofocusAnswer = true,
  submitOnEnter = true,
  showShortcutReminder = true,
  roundMeter,
  showPause = true,
  answerDisabled = false,
  onSoloSkip,
  showRoundProgress = true,
  timeAttackClock = null,
  foundCount = null,
  nextSkipTaxMs = null,
  stageFeedback = null,
  recentTitles = NO_RECENT_TITLES,
  race = null,
  hideScores = false,
  testMatch = false,
  evolving = null,
  evolvingReplayLimit = null,
  medalRail = null,
}: StandardGameLayoutProps) {
  const laneOver = race?.laneDone === true;
  const timeAttack = timeAttackClock != null;
  const raceHeard =
    race?.board?.entries.find((entry) => entry.userId === currentUserId)?.heardCount ?? null;
  // recentTitles is only the last five rows. The round index is every title
  // started, including the one on screen, so found cannot outrun heard.
  const soloHeard = phase === 'guessing' || phase === 'revealed' ? currentRound : 0;
  const heardCount = race ? raceHeard : timeAttack ? soloHeard : null;
  const revealSong =
    phase === 'revealed' && currentSong && 'anime' in currentSong ? currentSong : null;
  const activeRosterCount = useMemo(() => activeMatchPlayers(players).length, [players]);

  // Bumped on each "open roster" request; a change while already open triggers a
  // shake on the panel to draw attention instead of a no-op.
  const [rosterAttention, setRosterAttention] = useState(0);

  const handleSoloSkip = () => {
    if (onSoloSkip) {
      onSoloSkip();
      return;
    }
    if (roomId) socket.emit('game:skip_round', { roomId, round: currentRound });
  };

  const handleAbandonTitle = () => {
    if (roomId) socket.emit('game:abandon_round', { roomId });
  };

  const handleOpenRoster = () => {
    if (sidebarCollapsed) setSidebarCollapsed(false);
    else setRosterAttention((n) => n + 1);
  };

  const songInfoProps = revealSong
    ? {
        animeName: revealSong.anime,
        songTitle: revealSong.title,
        artist: revealSong.artist,
        type: revealSong.type,
        difficulty: revealSong.difficulty,
        franchise: revealSong.franchise ?? undefined,
        year: revealSong.year ?? undefined,
        season: revealSong.season,
        format: revealSong.format,
        episodeRange: revealSong.episodeRange,
        coverColor: revealSong.coverColor,
        coverImage: revealSong.cover ?? undefined,
        siteUrl: revealSong.siteUrl,
        tags: revealSong.tags,
        isWatched: revealSong.animeId ? myWatchedIds.includes(revealSong.animeId) : false,
        songId: revealSong.id,
        showLikeButton: phase === 'revealed',
      }
    : null;

  const showSpeedBoard = speedBonusEnabled && phase === 'revealed' && speedLeaderboard != null;

  return (
    <div className="fixed inset-0 flex h-[100dvh] w-screen flex-col overflow-hidden overscroll-none bg-background pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]">
      <GameTopBar
        currentRound={currentRound}
        totalRounds={totalRounds}
        isGamePaused={isGamePaused}
        isPausePending={isPausePending}
        pauseVotes={pauseVotes}
        pauseRequired={pauseRequired}
        myProfile={myProfile}
        onShowLeave={onShowLeave}
        onVotePause={onVotePause}
        onShowProfile={onShowProfile}
        onShowSettings={onShowSettings}
        showPause={showPause && race == null}
        showRoundProgress={showRoundProgress}
        foundCount={timeAttack ? foundCount : null}
        heardCount={timeAttack ? heardCount : null}
        testMatch={testMatch}
        showFinishTest={testMatch && phase !== 'ended'}
        onFinishTest={() => {
          if (roomId) socket.emit('game:finish_test', { roomId });
        }}
      />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <main
          id={SkipLinkTarget}
          className={cn(
            'relative flex min-w-0 flex-1 flex-col items-center overflow-x-hidden overflow-y-auto p-4',
            // Reserve room for the always-present collapsed rail so opening the
            // overlay panel never reflows `main` (which caused a scroll jump).
            gameMode !== 'solo' && 'pr-14',
          )}
        >
          {configBadges && (
            <ConfigBadges
              data={configBadges}
              positionClassName={gameMode !== 'solo' ? 'right-16' : 'right-4'}
            />
          )}

          <div className="relative flex h-full min-h-0 w-full max-w-[1400px] animate-fade-in flex-col items-stretch justify-center gap-3">
            {roundMeter ? <div className="flex shrink-0 justify-center">{roundMeter}</div> : null}
            <div className="relative flex min-h-0 w-full flex-1 flex-col items-stretch justify-center gap-5 lg:flex-row lg:justify-center">
              {/* Left stack: video, answer slot, players floor. */}
              <div className="flex h-full w-full min-h-0 flex-1 flex-col items-center justify-start overflow-y-auto overflow-x-hidden">
                {laneOver ? (
                  <>
                    <RaceLaneDone
                      foundCount={foundCount ?? 0}
                      players={players}
                      board={race?.board ?? null}
                      currentUserId={currentUserId}
                      onOpenRoster={handleOpenRoster}
                    />
                    <RecentTitlesPills titles={recentTitles} className="mt-3 lg:hidden" />
                  </>
                ) : (
                  <>
                    <StageFeedbackFrame feedback={stageFeedback} enabled>
                      <VideoStage
                        videoRef={videoRef}
                        phase={phase}
                        currentSong={currentSong}
                        videoMode={videoMode}
                        autoplayBlocked={autoplayBlocked}
                        onSafePlay={onSafePlay}
                        isGamePaused={isGamePaused}
                        resumeCountdown={resumeCountdown}
                        isMuted={isMuted}
                        volume={volume}
                        onToggleMute={onToggleMute}
                        onVolumeChange={onVolumeChange}
                        phaseEndsAt={phaseEndsAt}
                        phaseDurationSeconds={phaseDurationSeconds}
                        gameMode={gameMode}
                        isPausePending={isPausePending}
                        submittedAnswer={submittedAnswer}
                        onSoloSkip={handleSoloSkip}
                        soloSkipAlways={timeAttack}
                        soloSkipLabel={
                          timeAttack
                            ? pick(
                                `Passer −${Math.round((nextSkipTaxMs ?? 5000) / 1000)} s`,
                                `Skip −${Math.round((nextSkipTaxMs ?? 5000) / 1000)} s`,
                              )
                            : pick('Révéler', 'Reveal')
                        }
                        playersCount={activeRosterCount}
                        skipVotes={skipVotes}
                        skipRequired={skipRequired}
                        onVoteSkip={onVoteSkip}
                        timeAttackClock={timeAttackClock}
                        race={race != null}
                        evolvingMode={evolving != null}
                        evolvingReplayLimit={evolvingReplayLimit}
                        evolvingClipSeconds={evolving?.clipSeconds ?? 0}
                        evolvingStep={evolving?.stepIndex ?? 0}
                      />
                    </StageFeedbackFrame>

                    {evolving && phase === 'guessing' && !isGamePaused ? (
                      <EvolvingLadder
                        cue={evolving}
                        onSkip={handleSoloSkip}
                        onAbandon={handleAbandonTitle}
                      />
                    ) : null}

                    {/* Slot under the video: answer input while guessing; on small screens
                  the reveal info shows here as a band (the big side card is hidden). */}
                    <div className="z-50 mb-2 mt-2 flex w-full max-w-[850px] shrink-0 justify-center overflow-visible">
                      {phase === 'guessing' || phase === 'ready' ? (
                        <AnswerInput
                          responseType={responseType}
                          inputMode={inputMode}
                          submittedAnswer={submittedAnswer}
                          choices={choices}
                          onAction={onAction}
                          onSwitchCarre={onSwitchCarre}
                          onSwitchDuo={onSwitchDuo}
                          precision={precision}
                          roundKey={
                            evolving ? `${currentRound}-${evolving.stepIndex}` : currentRound
                          }
                          disabled={phase === 'ready' || answerDisabled}
                          pointsBadge={pointsBadge}
                          autoFocusEnabled={autofocusAnswer}
                          submitOnEnter={submitOnEnter}
                          showShortcutReminder={showShortcutReminder}
                        />
                      ) : songInfoProps ? (
                        <div className="flex w-full flex-col gap-3 lg:hidden">
                          <SongInfoCard variant="band" isRevealed {...songInfoProps} />
                          {showSpeedBoard && speedLeaderboard && (
                            <SpeedLeaderboard
                              data={speedLeaderboard}
                              currentUserId={currentUserId}
                              myAvatar={myProfile.avatar}
                              compact
                            />
                          )}
                        </div>
                      ) : (
                        <div className="flex h-[72px] w-full animate-pulse items-center justify-center text-muted-foreground">
                          {pick('Chargement de la réponse…', 'Loading the answer…')}
                        </div>
                      )}
                    </div>

                    {timeAttack && (
                      <RecentTitlesPills titles={recentTitles} className="mb-2 lg:hidden" />
                    )}

                    {race ? (
                      <RaceBoard
                        players={players}
                        board={race.board}
                        currentUserId={currentUserId}
                        onOpenRoster={handleOpenRoster}
                      />
                    ) : (
                      <PlayersFloor
                        players={players}
                        currentUserId={currentUserId}
                        showResult={phase === 'revealed'}
                        showPointsAnimation={!hideScores && showPointsAnimation}
                        pointsEarned={hideScores ? null : pointsEarned}
                        showRank={gameMode !== 'solo'}
                        onOpenRoster={handleOpenRoster}
                        hideScore={hideScores}
                        ratio={
                          timeAttack && !race ? { found: foundCount ?? 0, heard: soloHeard } : null
                        }
                      />
                    )}
                    {medalRail ? <SoloMedalRail rail={medalRail} /> : null}
                  </>
                )}
              </div>

              {/* Right column: song info while the lane is live; history only once it is done. */}
              <div className="hidden h-full min-h-0 shrink-0 flex-col overflow-hidden lg:flex lg:w-[440px] xl:w-[520px]">
                {!laneOver && (
                  <div className={cn('shrink-0', timeAttack ? 'h-[28vh]' : 'h-[34vh]')}>
                    <SongInfoCard
                      variant="card"
                      isRevealed={phase === 'revealed'}
                      {...(songInfoProps ?? {
                        animeName: '',
                        songTitle: '',
                        artist: '',
                        type: '',
                        difficulty: '',
                      })}
                    />
                  </div>
                )}
                {showSpeedBoard && speedLeaderboard && (
                  <div className="mt-[calc(8vh+4.25rem)]">
                    <SpeedLeaderboard
                      data={speedLeaderboard}
                      currentUserId={currentUserId}
                      myAvatar={myProfile.avatar}
                    />
                  </div>
                )}
                {timeAttack && (
                  <RecentTitlesStrip
                    titles={recentTitles}
                    className={laneOver ? 'shrink-0' : 'mt-6 shrink-0'}
                  />
                )}
              </div>
            </div>
          </div>
        </main>

        {gameMode !== 'solo' && (
          <>
            {/* The panel is always an overlay (absolute) so toggling it never
                resizes `main`. A backdrop closes it when open. */}
            {!sidebarCollapsed && (
              <button
                type="button"
                aria-label={tx('game', 'closePanel')}
                onClick={() => setSidebarCollapsed(true)}
                className="absolute inset-0 z-30 bg-background/80"
              />
            )}
            <div className="absolute inset-y-0 right-0 z-40 flex">
              <GameSidebar
                players={players}
                isCollapsed={sidebarCollapsed}
                onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
                phase={phase}
                roomId={roomId || ''}
                currentUserId={currentUserId}
                attentionSignal={rosterAttention}
                raceBoard={race?.board ?? null}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
