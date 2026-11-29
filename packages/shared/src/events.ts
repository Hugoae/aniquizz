// packages/shared/src/events.ts
// Typed Socket.io contract shared by client and server.
// Server:  Server<ClientToServerEvents, ServerToClientEvents, {}, SocketData>
// Client:  Socket<ServerToClientEvents, ClientToServerEvents>

import type { GamePlayer } from './types';
import type { UserRole } from './roles';
import type { AnimeSuggestion } from './utils';
import type { WatchedPoolStats } from './watchedPool';
import type { CataloguePoolStats, PlaylistPoolStats } from './playlist';
import type { Precision } from './game';
import type { DailyPlayErrorPayload, DailyPlayState } from './dailyTypes';
import type { PlayerPrefs, PlayerPrefsInput } from './playerPrefs';
import type { AppLocale } from './locale';
import type { AccountPrivacy, AccountPrivacyInput } from './privacyAudience';
import type {
  ListOperationError,
  ListOperationResult,
  ListsStatusPayload,
  WatchedListProvider,
} from './watchedList';
import type {
  AnswerType,
  ChatMessage,
  ErrorPayload,
  FriendPresencePayload,
  FriendsState,
  FriendSummary,
  GameStartedPayload,
  GameSyncState,
  LevelUpPayload,
  AchievementsUnlockedPayload,
  LobbyInvitePayload,
  LobbyJoinedPayload,
  AnsweredPayload,
  PlayersUpdatePayload,
  PreloadVideoPayload,
  PublicProfile,
  RecentPlayer,
  RoomListItem,
  RoomSettings,
  RoomUpdatedPayload,
  RoundRevealPayload,
  RoundStartPayload,
  SpeedLeaderboardPayload,
  TimeAttackBudgetPayload,
  RaceBoardPayload,
  RaceLaneDonePayload,
  GameReadyPayload,
  GameOverPayload,
  DuoChoicesPayload,
  RoundHistoryEntry,
  VictoryData,
  VoteUpdatePayload,
} from './game';

// --- CANONICAL IDENTITY (attached to every socket, server-side) ---
export interface SocketData {
  /** Supabase auth user id — the ONLY trusted identity. Null for guests. */
  userId: string | null;
  username: string;
  isAuthenticated: boolean;
  /** DB-resolved role (server-authoritative). Null for guests. */
  role: UserRole | null;
  /** ISO timestamp until which the user is muted, if any (server-resolved). */
  mutedUntil: string | null;
  /** Player level derived from lifetime XP (server-resolved). Null for guests. */
  level: number | null;
  /** Linked AniList username (server-resolved) or null. Used for Watched-mode gating. */
  anilistUsername: string | null;
  /** Linked MyAnimeList username (server-resolved) or null. Both may be set; one is active. */
  malUsername: string | null;
  /** Which linked list feeds Watched mode. Null when none is linked. */
  activeListProvider: WatchedListProvider | null;
}

// --- CLIENT → SERVER INPUT PAYLOADS ---
export interface CreateLobbyInput {
  roomName?: string;
  username: string;
  avatar: string;
  settings: Partial<RoomSettings>;
}

export interface JoinLobbyInput {
  roomId: string;
  username: string;
  avatar: string;
  password?: string;
  /**
   * Marks a join triggered from a friend invite / "Rejoindre" shortcut.
   * Purely informational — private rooms still require the password.
   */
  fromInvite?: boolean;
}

export interface RoomIdInput {
  roomId: string;
}

export interface AnswerInput {
  roomId: string;
  answer: string;
  answerType: AnswerType;
  /** Solo-only: reveal the round immediately after this answer is recorded. */
  revealAfterAnswer?: boolean;
  /** The player picked a catalogue suggestion, so the server skips the typing margin. */
  fromSuggestion?: boolean;
}

export interface DailyAttemptCommand {
  attemptId: string;
}

export interface DailyAnswerCommand {
  attemptId: string;
  selected: string | null;
}

// --- FRIENDS (Phase 7) ---
export interface FriendRequestInput {
  /** Exact username of the user to befriend (contextless add). */
  username?: string;
  /** OR the target profile id (contextual add from game-over/lobby). */
  userId?: string;
}

export interface FriendRequestActionInput {
  /** Friendship row id to accept / reject. */
  requestId: string;
}

export interface FriendRemoveInput {
  /** Profile id (userId) of the friend to remove. */
  userId: string;
}

export interface FriendUserIdInput {
  /** Profile id (userId) target of a block/unblock/invite/profile action. */
  userId: string;
}

export interface FriendInviteInput {
  /** Friend to invite to the current lobby. */
  userId: string;
}

export interface FriendPrivacyInput {
  /** When false, refuse all incoming friend requests. */
  allow: boolean;
}

/** Live moderation state pushed to a user's sockets (mute/ban apply or lift). */
export interface SanctionUpdatePayload {
  bannedUntil: string | null;
  mutedUntil: string | null;
}

// --- SERVER → CLIENT ---
export interface ServerToClientEvents {
  // Lobby
  'lobby:joined': (payload: LobbyJoinedPayload) => void;
  rooms_update: (rooms: RoomListItem[]) => void;
  room_updated: (payload: RoomUpdatedPayload) => void;
  room_closed: (payload?: { reason?: string }) => void;
  password_required: (payload: { roomId: string }) => void;
  host_promoted: () => void;
  /** Admin forced the account to sign out (kick without ban). */
  force_logout: (payload?: { reason?: string }) => void;
  /** This connection is being replaced by a newer one for the same user. */
  session_replaced: () => void;
  update_players: (payload: PlayersUpdatePayload) => void;

  // Match lifecycle
  game_started: (payload: GameStartedPayload) => void;
  /** Round-1 only: intro done, UI up, 0.5s before audio + timer. */
  'game:ready': (payload: GameReadyPayload) => void;
  round_start: (payload: RoundStartPayload) => void;
  /** Duo pair for this socket only, after `game:use_duo` (or a reconnect replay). */
  'game:duo': (payload: DuoChoicesPayload) => void;
  'game:answered': (payload: AnsweredPayload) => void;
  /** Speed bonus — final top-3 correct times + personalized "you" row (reveal). */
  'speed:leaderboard': (payload: SpeedLeaderboardPayload) => void;
  'timeAttack:budget': (payload: TimeAttackBudgetPayload) => void;
  /** Versus: live lane board (found, budget left) for every player. */
  'race:board': (payload: RaceBoardPayload) => void;
  /** Versus: this player's own lane ended; others may still be playing. */
  'race:lane_done': (payload: RaceLaneDonePayload) => void;
  round_reveal: (payload: RoundRevealPayload) => void;
  /** Warm a clip's buffer ahead of playback (round 1 in intro, next during reveal). */
  'game:preload': (payload: PreloadVideoPayload) => void;
  game_over: (payload: GameOverPayload) => void;
  /** Sent to a player's own socket when a finished match levels them up. */
  level_up: (payload: LevelUpPayload) => void;
  /** Successes granted at the moment the counters moved. */
  'achievements:unlocked': (payload: AchievementsUnlockedPayload) => void;
  game_state_sync: (state: GameSyncState) => void;
  vote_update: (payload: VoteUpdatePayload) => void;
  game_paused: (payload: { isPaused: boolean }) => void;
  game_resuming: (payload: { duration: number }) => void;
  game_cancelled: (payload?: { reason?: string }) => void;
  'game:fallback_notification': (payload: { message: string }) => void;

  // Data
  /** Ranked autocomplete matches for one `anime:search` request (echoes `requestId`). */
  'anime:search_results': (payload: AnimeSearchResults) => void;
  /** Full catalogue name list for client-side instant autocomplete (fetched once). */
  'anime:all_names': (payload: AllAnimeNamesPayload) => void;
  /** Ranked artist autocomplete matches (echoes `requestId`). */
  'artist:search_results': (payload: AnimeSearchResults) => void;
  /** Deduped artist credits + units for client-side instant autocomplete. */
  'artist:all_names': (payload: AllArtistNamesPayload) => void;
  my_watched_list: (ids: number[]) => void;
  /** Size of the caller's AniList list + how many map to playable songs. */
  watched_count: (payload: { listSize: number; playableSongs: number }) => void;
  /** Resolved Watched pool stats (solo list or lobby union/intersection). */
  'watched:pool_stats': (payload: WatchedPoolStats) => void;
  /** A linked account/source changed; active lobby previews must be resolved again. */
  'watched:list_changed': () => void;
  /** Playlist source pool stats (pack ± Watched overlay). */
  'playlist:pool_stats': (payload: PlaylistPoolStats) => void;
  /** Random-source catalogue pool (OP/ED + difficulty). */
  'catalogue:pool_stats': (payload: CataloguePoolStats) => void;

  // Chat / profile / general
  'chat:message': (message: ChatMessage) => void;
  'profile:stats': (stats: unknown) => void;
  'profile:error': (payload: ErrorPayload) => void;
  /** Sanction applied or lifted — keeps client profile/badge in sync without a reload. */
  'profile:sanction_updated': (payload: SanctionUpdatePayload) => void;
  user_profile: (payload: { success: boolean }) => void;
  /** Stored (and server-clamped) player prefs after `profile:update_prefs`. */
  'profile:prefs': (payload: PlayerPrefs) => void;
  /** Stored privacy audiences after `profile:update_privacy`. */
  'profile:privacy': (payload: AccountPrivacy) => void;
  /** Linked list status after get/link/unlink/set_active/refresh. */
  'lists:status': (payload: ListsStatusPayload) => void;
  /** Correlated success for one list mutation. */
  'lists:result': (payload: ListOperationResult) => void;
  /** Correlated failure for one list mutation. */
  'lists:error': (payload: ListOperationError) => void;
  /** Account permanently deleted — client should sign out and leave. */
  'profile:account_deleted': () => void;
  home_stats: (stats: {
    animes: number;
    users: number;
    songs: number;
    online: number;
    inMultiplayer: number;
  }) => void;

  // Friends (Phase 7)
  'friends:state': (state: FriendsState) => void;
  /** A new incoming request arrived (for a toast, on top of the state refresh). */
  'friends:request_received': (payload: { from: FriendSummary }) => void;
  'friends:presence': (payload: FriendPresencePayload) => void;
  /** Recent non-bot players the user played with, offered for a 1-click add. */
  'friends:recent': (payload: { players: RecentPlayer[] }) => void;
  /** A friend invited the user to their lobby. */
  'friends:invite_received': (payload: LobbyInvitePayload) => void;
  /** Lightweight success ack (e.g. "invitation envoyée"). */
  'friends:info': (payload: { message: string }) => void;
  'friends:error': (payload: ErrorPayload) => void;

  // Public profile (Phase 7)
  'profile:public': (payload: PublicProfile) => void;

  // Quiz du jour (same connection as a match; one snapshot per step)
  'daily:state': (payload: DailyPlayState) => void;
  'daily:error': (payload: DailyPlayErrorPayload) => void;

  // Misc
  error: (payload: ErrorPayload) => void;
}

export interface DeleteAccountInput {
  /** Must match the profile username exactly (case-sensitive). */
  confirmUsername: string;
}

// --- CLIENT → SERVER ---
export interface ClientToServerEvents {
  // Lobby
  'lobby:create': (payload: CreateLobbyInput) => void;
  'lobby:join': (payload: JoinLobbyInput) => void;
  get_rooms: () => void;
  /** Join the lobby list fan-out room (multiplayer room browser). */
  'lobby:subscribe_list': () => void;
  /** Leave the lobby list fan-out room. */
  'lobby:unsubscribe_list': () => void;
  transfer_host: (payload: { roomId: string; targetId: string }) => void;
  /** Host removes another player from the lobby. */
  'lobby:kick': (payload: { roomId: string; targetId: string }) => void;
  /** DEV-only: host adds simulated players to the lobby to test multiplayer. */
  'dev:add_bots': (payload: { roomId: string; count: number }) => void;
  leave_room: (payload: RoomIdInput) => void;
  toggle_ready: (payload: RoomIdInput) => void;
  update_room_settings: (payload: { roomId: string; settings: Partial<RoomSettings> }) => void;

  // Match
  start_game: (payload: RoomIdInput) => void;
  'game:answer': (payload: AnswerInput) => void;
  /** Mix only. Spends the Duo lifeline for the current round (server scores it as duo). */
  'game:use_duo': (payload: RoomIdInput) => void;
  vote_pause: (payload: RoomIdInput) => void;
  vote_skip: (payload: RoomIdInput & { round?: number }) => void;
  'game:skip_round': (payload: RoomIdInput & { round?: number }) => void;
  /** Evolving: drop the current title. Same room check as a solo skip. */
  'game:abandon_round': (payload: RoomIdInput) => void;
  'game:return_to_lobby': (payload: RoomIdInput) => void;
  'game:cancel': (payload: RoomIdInput) => void;
  /** Test match only. The server plays the rest and emits the real game over. */
  'game:finish_test': (payload: RoomIdInput) => void;
  get_game_state: (payload: RoomIdInput) => void;

  // Quiz du jour
  'daily:start': () => void;
  'daily:answer': (payload: DailyAnswerCommand) => void;
  'daily:lock': (payload: DailyAttemptCommand) => void;
  'daily:next': (payload: DailyAttemptCommand) => void;
  'daily:forfeit': (payload: DailyAttemptCommand) => void;
  /** Fetches the caller's AniList watched ids (server resolves username from profile). */
  get_my_watched: () => void;
  /** Asks how many playable songs the caller's AniList list yields (lobby hint). */
  get_watched_count: () => void;
  /** Resolves Watched pool stats for a room or the caller's solo list. */
  'watched:get_pool_stats': (payload?: {
    roomId?: string;
    soundCount?: number;
    difficulty?: string[];
    types?: string[];
    watchedMode?: 'union' | 'intersection';
    precision?: string;
  }) => void;
  /** Resolves playlist pool stats (snapshot ± decade overlay ± lobby filters ± Watched). */
  'playlist:get_pool_stats': (payload: {
    playlistId?: string | null;
    decadePlaylistId?: string | null;
    roomId?: string;
    soundCount?: number;
    difficulty?: string[];
    types?: string[];
    playlistWatched?: boolean;
    watchedMode?: 'union' | 'intersection';
    precision?: string;
    allowFallback?: boolean;
    requestId?: number;
  }) => void;
  /** Resolves random-source catalogue counts for current OP/ED + difficulty. */
  'catalogue:get_pool_stats': (payload?: {
    soundCount?: number;
    difficulty?: string[];
    types?: string[];
    requestId?: number;
  }) => void;
  /** Server-side anime autocomplete search (legacy per-keystroke path). */
  'anime:search': (payload: AnimeSearchInput) => void;
  /** Request the full catalogue name list once for client-side matching. */
  'anime:get_all': () => void;
  /** Server-side artist autocomplete while the client catalogue is warming. */
  'artist:search': (payload: ArtistSearchInput) => void;
  /** Request the deduped artist name list once for client-side matching. */
  'artist:get_all': () => void;

  // Chat / profile / general
  'chat:sendMessage': (payload: { roomId: string; content: string }) => void;
  'profile:get_stats': () => void;
  update_profile_data: (payload: { username?: string; avatarUrl?: string }) => void;
  /** Persist player comfort prefs. Rate-limited; omitted keys keep the stored value. */
  'profile:update_prefs': (payload: PlayerPrefsInput & { uiLocale?: AppLocale }) => void;
  /** Persist account privacy audiences. Rate-limited; omitted keys keep the stored value. */
  'profile:update_privacy': (payload: AccountPrivacyInput) => void;
  'profile:delete_account': (payload: DeleteAccountInput) => void;
  get_home_stats: () => void;

  // List integrations (AniList / MAL)
  'lists:get_status': () => void;
  'lists:link': (payload: {
    requestId: string;
    provider: WatchedListProvider;
    username: string;
  }) => void;
  'lists:set_active': (payload: { requestId: string; provider: WatchedListProvider }) => void;
  'lists:refresh': (payload: { requestId: string; provider: WatchedListProvider }) => void;
  'lists:unlink': (payload: { requestId: string; provider: WatchedListProvider }) => void;

  // Friends (Phase 7)
  'friends:list': () => void;
  'friends:request': (payload: FriendRequestInput) => void;
  'friends:accept': (payload: FriendRequestActionInput) => void;
  'friends:reject': (payload: FriendRequestActionInput) => void;
  'friends:remove': (payload: FriendRemoveInput) => void;
  'friends:block': (payload: FriendUserIdInput) => void;
  'friends:unblock': (payload: FriendUserIdInput) => void;
  'friends:invite': (payload: FriendInviteInput) => void;
  'friends:recent': () => void;
  'friends:set_privacy': (payload: FriendPrivacyInput) => void;

  // Public profile (Phase 7)
  'profile:get_public': (payload: FriendUserIdInput) => void;
}

/** One server-side autocomplete request. `requestId` lets the client drop stale answers. */
export interface AnimeSearchInput {
  requestId: number;
  query: string;
  precision: Precision;
}

export interface ArtistSearchInput {
  requestId: number;
  query: string;
}

/** Ranked matches for a single `anime:search` request (≤ SUGGESTION_LIMIT, scrollable dropdown). */
export interface AnimeSearchResults {
  requestId: number;
  results: AnimeSuggestion[];
}

/** One catalogue entry for client-side fuzzy autocomplete. */
export interface AnimeNameEntry {
  name: string;
  franchise: string | null;
  altNames: string[];
}

/** Full catalogue name list, sent once so the client can match locally (instant). */
export interface AllAnimeNamesPayload {
  animes: AnimeNameEntry[];
}

export interface AllArtistNamesPayload {
  artists: AnimeNameEntry[];
}

export type { GamePlayer };
