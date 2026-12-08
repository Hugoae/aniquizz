# AniQuizz — Roadmap

Versioning: **year-based** (`26.x` = 2026). Patch = small fixes; minor = planned updates.

| Version    | Status         | Summary                                                                                                                                                                                                        |
| ---------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **26.0**   | 🚀 Launch      | Full refactor shipped (Phases 0–10). Standard mode, friends, XP, admin, perf, legal/SEO baseline.                                                                                                              |
| **26.1**   | ✅ Shipped     | Account + AniList UX + lobby depth (video modes, song start, rules panel, admin lobby bots). Tag `26.1` (2026-07-10).                                                                                          |
| **26.2**   | ✅ Shipped     | Librairie + MyAnimeList + UX/perf polish. Tag `26.2` (2026-07-12).                                                                                                                                             |
| **26.3**   | ✅ Shipped     | Engine tests + doc · GameForm full-screen · **Sprint** · release content                                                                                                                                       |
| **26.4**   | ✅ Shipped     | Song likes, suggestions, library views, community leaderboard                                                                                                                                                  |
| **26.5**   | ✅ Shipped     | Endings, staff playlists, product-audit hardening — tag `26.5`, commit `89c7627`                                                                                                                               |
| **26.6**   | ✅ Shipped     | Quiz du jour · player settings · Ko-fi · artist precision — tag `26.6` (2026-09-15)                                                                                                                            |
| **26.6.1** | ✅ Shipped     | Reveal answer-type icon · reveal = min(guess, 15s) — `52ce827`. Home / menu life dropped.                                                                                                                      |
| **26.6.2** | ✅ Shipped     | Volume persist across reload · header XP ring after matches. No `SITE_VERSION` bump.                                                                                                                           |
| **26.7**   | 🔄 In progress | **Vitesse** ✅ · **Chrono** ✅ · **Admin rework** ✅ · answer cues + licence ✅ · news id 9 (2026-10-11) + footer `v26.7` ✅. Pokédex found bar dropped.                                                       |
| **26.7.1** | 🔄 In progress | **Prime de série** on Contre-la-montre (solo + versus). Admin play tops persist per title. Podium ties overlap. News id 10 (2026-10-18), footer `v26.7.1`.                                                     |
| **26.8**   | 🔄 In progress | Config walkthrough on every setup, plus solo Évolutif: the excerpt grows 0.25 s → 15 s.                                                                                                                        |
| **26.9**   | 🔄 In progress | Succès and English closed. News id 12, footer `v26.9`. Not tagged. The library refresh moved to 26.10.                                                                                                         |
| **26.10**  | ✅ Shipped     | Library browsing refresh. Song of the day stays hidden. Personal song bracket is on the Play menu. News id 13 dated 30 November, footer `v26.10`, no roadmap card. Closed in documents 2026-12-08. Not tagged. |
| **26.x+**  | 🔮 Backlog     | Competitive, user playlists, profile charts, etc.                                                                                                                                                              |

**Conventions:** code/docs/commits in English · player UI French and English (French is the source; see `AGENTS.md` § Languages) · admin and server errors stay French · player identity = JWT `userId` · review at each update boundary.

**References:** `ARCHITECTURE.md` · `SCHEMA-TARGET.md` (historical schema notes) · package `CONTEXT.md` files.

---

## Update 26.1 — Account, AniList UX & lobby depth

Goal: polish the core Standard experience before bigger features (librairie, charts, MAL).

### 1. Delete account (RGPD)

- Profile action **« Supprimer mon compte »** with explicit confirmation.
- Server-authoritative: Supabase Auth delete + Prisma cascade (`Profile`, `MatchPlayer`, `RoundAnswer`, `SongHistory`, `Friendship`) + avatar in Storage.
- Aligns with privacy policy (right to erasure).

### 2. AniList — minimum intersection threshold

- When **Watched + intersection** yields fewer than **X** playable songs, **block start** or offer an explicit host choice (« compléter avec l'aléatoire ? ») — no silent fallback to the global pool.
- Clear lobby UX: why Watched is disabled, playable count hint.

### 3. Règles du mode (lobby)

- **« Règles »** tab/button in the lobby: objective, scoring per answer type, solo medals vs multi podium, pause/skip voting, active modifiers.
- Content adapts to the room's `RoomSettings`. Player copy is French and English (see § Languages below).

### 4. Video display modes

- Room option for guessing-phase presentation: **hidden** (default — black stage, audio only) · **blurred** (full frame obscured) · **peek** (22 % square on short side, ≥ 8 % margin from edges; random position per round at `round_start`, server-seeded).
- `RoomSettings.videoMode` · `GameConfigForm` tabs **Général** | **Avancé** (picker in Avancé, above sons/timer row) · `VideoStage` rendering · reveal always full video · **no scoring change**.
- See `docs/game/video-display-modes.md`.

### 5. Song start position

- Advanced lobby option: clip starts **from the beginning** (`videoStartTime = 0`) or **random offset** (current `PlaylistBuilder.pickStartTime` behaviour).
- `RoomSettings.songStartMode: 'beginning' | 'random'` · zod in `settings.ts` · wired on `round_start` as today.

### 6. Admin lobby bots (production)

- Reuse the existing **« Ajouter un bot »** host control in `MultiplayerLobby` (today: `canAddBots={import.meta.env.DEV}` only).
- On the **live server**: show the same button when the host has role **ADMIN** (socket `dev:add_bots` is already gated server-side — non-dev requires `ADMIN`).
- No new UI or dev-tools panel; lobby-only, host-only, waiting state only — parity with local dev for staff testing or filling lobbies.

### 26.1 checklist (at boundary)

- [x] All six items shipped.
- [x] Integration tests for delete-account and AniList threshold paths.
- [x] `pnpm build` + `pnpm test` green · `PROGRESS.md` updated.
- [x] Tag `26.1` (commit `874c0f3`, 2026-07-10).

---

## Update 26.2 — Discovery & integrations

Goal: catalogue browsing and second list provider.

### 1. Librairie

- Replace Coming Soon placeholder with a **browse** experience (catalogue search/filter: anime, franchise, OP/ED, difficulty).
- v1 scope: discovery + links (tree browse, filters, video preview).

### 2. MyAnimeList

- Link MAL account (public API + client id) · sync watched list · use in **Watched** mode as an alternative to AniList (union/intersection in multi).
- Mirror existing AniList patterns: `Profile.malUsername`, server-side fetch, lobby warm-up, `PlaylistBuilder` filter.

### 26.2 checklist (at boundary)

- [x] Librairie + MAL link/sync working end-to-end.
- [x] Docs updated (`ARCHITECTURE.md`, profile/list integration).
- [x] `PROGRESS.md` updated.
- [x] Tag `26.2` (commit `41ec7ee`, 2026-07-12).

---

## Update 26.3 — Engine hardening, config UX & Quick Draw

Goal: harden the scoring engine, move room config to a proper full-screen surface, then land the
first new multiplayer mode on top of it.

Order is deliberate: tests first (safety net before touching scoring), then the config UX rework
(the surface that will host mode selection), then the new mode.

### 1. Polish — engine tests & docs (buffer)

- **`MatchEngine` unit tests** — cover the current Standard scoring path before it changes for Quick Draw:
  standard round (typing / qcm / mix), anti-cheat `effectiveAnswerType` clamp, answer-change before
  round end, streak/`maxStreak`, multi timer (26.2.1 regression), reveal → next round.
- **Autocomplete doc** — update `docs/perf/baseline.md` to reflect the real 26.2.1 fix: catalogue
  fetched once via `anime:get_all` → `anime:all_names`, then **local** fuzzy matching in `useAnimeSearch`
  (replace the stale server-side warmup/debounce description).
- Catalogue curation is **out of scope** here (already cleaned; a larger re-fetch is a later data pass).

### 2. GameForm — full-screen route (config UX rework)

- Move room/solo configuration out of the modal (`DialogContent`) into a **dedicated full-screen route**
  (e.g. `/play/create`, `/play/join`) — the modal is already cramped with 6 sections and cannot host a
  mode selector + per-mode options comfortably.
- **Reuse** every existing section component (`./config/*`: `RoomSettingsSection`, `RulesSection`,
  `SourceSection`, `FiltersSection`, `VideoDisplaySection`, `SongStartSection`) — only the container and
  layout change (multi-column / section nav), not the config logic or types.
- Introduces a place for a **mode selector** (Standard vs Sprint) so step 3 slots in cleanly.

### 3. Sprint — new multiplayer speed mode ✅

Renamed **Quick Draw → Sprint** in code and UI (`gameType: 'sprint'`, label « Sprint »).

- **Rules:** Standard match, **typing only** (no QCM / mix), **multiplayer only** (podium bonus is
  meaningless solo).
- **Scoring:** base = correct typing answer (`GAME_CONFIG.SCORING.TYPING`, 5 pts) **plus** a speed
  podium bonus scaled to the number of **correct** answerers this round (not lobby size):

  | Correct answerers this round | Bonus (fastest → slowest)    |
  | ---------------------------- | ---------------------------- |
  | 1                            | **+0** (you outraced nobody) |
  | 2                            | **+2 / +1**                  |
  | 3+                           | **+3 / +2 / +1**             |

- **Architecture (required):** the podium bonus depends on the relative rank of all correct players,
  which is only known once the round ends — it **cannot** be computed in `handleAnswer` (as today).
  Extend the `ScoringStrategy` interface with a second, round-level step, e.g.
  `roundBonus(rankedCorrect: { userId: string; timeMs: number }[]): Map<string, number>`:
  - `handleAnswer` computes only the **base** points.
  - `endRound` sorts correct players by `answerTimeMs` ascending, calls `roundBonus`, and adds the bonus.
  - Standard mode's `roundBonus` returns empty → behaviour unchanged.
- **UX:** reveal shows arrival order (1st / 2nd / 3rd) so the speed race is legible. Copy FR isolated.

**Data prep (shipped, no UI):** match snapshots persisted at game-over (`Match.responseType`,
`Match.precision`, `MatchPlayer.soloMedal`) — schema from migration `20260712193000`; wired in
`MatchRepository` for future profile charts (UI deferred to 26.x+ backlog).

### 26.3 checklist (at boundary)

- [x] `MatchEngine` unit tests green in CI · `docs/perf/baseline.md` autocomplete section updated.
- [x] GameForm served as a full-screen route; sections reused; parity with old modal.
- [x] Sprint playable in multi: typing-forced, relative podium bonus, arrival order at reveal.
- [x] `ScoringStrategy` extended with round-level bonus; Standard unchanged (guarded by step 1 tests).
- [x] Match setting snapshots persisted (`responseType`, `precision`, `soloMedal`) — data layer only.
- [x] `pnpm build` + `pnpm test` green · `PROGRESS.md` updated · release content (news, roadmap, Home tag).
- [x] Tag `26.3`.

---

## Update 26.4 — Song likes, library views, suggestions & leaderboard

Goal: let players favorite songs at reveal, browse the catalogue in three views, propose / vote on community ideas, and compare lifetime stats on a public leaderboard.

### 1. Song likes — data + API + in-game + library

- **`SongLike` schema** — `profileId` + `songId` unique, cascade on Profile/Song delete (RGPD).
- **REST API** — `PUT/DELETE /library/songs/:id/like`, `GET /library/likes/ids`; enrich library rows with `liked?: true`.
- **Library filter** — `?liked=liked|unliked` (auth); badge « Favori » on tree + drawer.
- **In-game UX** — heart button on `SongInfoCard` at **reveal only** (no guessing-phase leak).
- **`SongLikesProvider`** — prefetch liked ids, optimistic toggle + toast FR.

### 2. Scope added during the phase (shipped)

- **Profile showcase** — « Titres favoris » section, up to 5 pinned + reorder, `Profile.showFavoriteSongs`
  privacy toggle, public read via `GET /library/users/:userId/favorites`.
- **`Song.likeCount`** — denormalized counter (± in the same transaction as the like), backfilled.
- **Library browse views** — Franchise / Anime / Sons toggle, `sort=likes|liked_recent`, URL-persisted.
- **Defense-in-depth** — `SongLike` RLS enabled, client grants revoked (`20260715210000_song_like_rls`).

### 3. Community suggestions board (shipped)

- **Public board** — `/suggestions`, Top / recent sorts, category filters; read without account,
  create and vote with authentication.
- **Structured feedback** — improvement, song request, catalogue correction (song + field + proposed
  value), other. No user comments in v1; official team reply only.
- **Voting** — unique `SuggestionVote`, denormalized `voteCount` updated transactionally, open
  suggestions only, 5 creations per rolling 24 hours.
- **Admin** — Suggestions tab for status (Open / Planned / Done / Rejected), official reply, delete.
- **Home** — third secondary « Idées » button, lazy route prefetch, public prerender.
- **Security** — server-only `Suggestion` / `SuggestionVote`, RLS deny-by-default + client grants
  revoked; staff-treated ideas stay anonymized (`authorId` SET NULL) when an account is deleted.

### 4. Community leaderboard (shipped)

- **Five lifetime tabs** — XP (level + total XP), victories, games played, musical Pokédex
  (`SongHistory` distinct songs), accuracy after 50 played rounds (unanswered rounds count as misses).
  Equal victories share a rank; win rate then games played break remaining ties.
- **Public GET `/leaderboard`** — optional auth for « Votre position », competition ranks (1-2-2-4),
  top 25 plus the signed-in viewer if they sit outside that cut, bots and active bans excluded,
  Postgres-backed public-read rate limit.
- **Integrity** — `computeVictory` receives human competitors only so bot-filled lobbies no longer
  inflate the multiplayer podium.

### 26.4 checklist (at boundary)

- [x] Migrations applied (local + prod): `song_likes`, `profile_pinned_favorites`,
      `profile_show_favorite_songs`, `song_like_count`, `song_like_rls`.
- [x] Integration tests `songLikes.integration.test.ts` green (8).
- [x] `pnpm build` + `pnpm test` green (292 tests: shared 130, server 82 + 1 skipped, client 80) · `PROGRESS.md` updated.
- [x] Release content (news id 6 dated 2026-09-02, roadmap Classement 2 sept. 2026, `v26.4` tag on Home + app-shell).
- [x] Suggestions board migrations + integration tests + public/client/admin surfaces.
- [x] Suggestions hardening: concurrent votes, Postgres rate limits, staff lock, anonymized
      treated ideas, ranked paginated song search, accessible combobox, stale-request guards.
- [x] Community leaderboard: five metrics, indexes, integration + client tests, Coming Soon replaced.
- [x] Commits `8b027e6` + `4e32022` on `origin/main` (feature complete, pushed). CI / Vercel / Render green.
- [x] Tag `26.3` then `26.4`.

---

## Update 26.5 — Endings, staff playlists & hardening

Shipped on `main` in commit `89c7627`; CI, Vercel, and Render are healthy. Release tags `26.3`, `26.4`, and `26.5` were created at the closure boundary.

See [`docs/game/thematic-playlists.md`](./docs/game/thematic-playlists.md) and [`docs/security/rls-audit.md`](./docs/security/rls-audit.md).

### 1. Catalogue — endings + credits

- AnimeThemes step 2: live AniList top N, exact ids, all-input, unlocked-only; `SONG_TYPES=OP,ED`; dry-run; locked-row backfill without overwrite.
- Client OP/ED filter; Watched rules copy follows selected types.
- Prod: **1185 OP + 1814 ED COMPLETED** (2999 playable) + 2 SKIPPED = **3001** songs. All Franchise/Anime/Song `isLocked`.
- Artist pass: MAL title-match + manual research; **1** Unknown left (Death March ED2, empty title).
- R2 key-level 1:1 with COMPLETED at the 2990 snapshot; two orphans deleted. Full ffmpeg `r2:scan` not run (optional).

### 2. Staff thematic playlists

Unlock Source **Playlists**: hybrid **recipe + frozen snapshot**; Watched combinable in v1.

- Prisma `ThematicPlaylist` + snapshot rows + GIN on `Song.tags` / `Franchise.genres`.
- Shared recipe membership + Zod `playlistId` / `decadePlaylistId` / `playlistWatched`.
- Draw + QCM inside the snapshot; Watched overlay; fallback = rest of pack only; start gates.
- Client picker, pool banner, overlay, rules copy, room chips.
- Admin preview / publish / refresh + seed of staff packs (genres, tags, decades).
- Polish before tag: extra packs, decade overlay, AniList copy, Union/Commun only with 2+ players.

User-created playlists / ladder / library-by-pack stay in **26.x+ backlog**.

### 3. Product-audit hardening

P0/P1/P2 useful from the 10 Sept. 2026 audit (see `PROGRESS.md`): Mix clamp, skip/votes membership, SongHistory RLS, ready/QCM/stale AniList, difficulty toast, Helmet, join IP. HIBP remains disabled by decision because Supabase Pro+ is unavailable; the advisor WARN is accepted.

### 26.5 checklist (closed)

- [x] Targeted AnimeThemes selection + validation + dry-run.
- [x] Locked-anime ending backfill path documented for PowerShell.
- [x] Endings selectable in the game form; Watched rules copy follows selected types.
- [x] Production ED catalogue present; key-level R2 integrity; artist credits imported.
- [x] Staff playlists: schema, draw, client picker, admin, seed, polish.
- [x] Product-audit P0/P1 + useful P2. HIBP explicitly deferred while Pro+ is unavailable.
- [x] Release content: news id 7 (full 26.5) · roadmap Endings + Playlists · Home + app-shell `v26.5`.
- [x] Commit `89c7627` deployed; CI, Vercel, and Render healthy.
- [x] Release tags `26.3`, `26.4`, and `26.5` created and pushed.
- [x] Retired staff playlist `easy-hits` removed from production.

---

## Update 26.6 — Quiz du jour, settings & donations

Player settings, **Artiste** precision, Ko-fi, and **Quiz du jour** shipped as tag
`26.6` (`ed82c96`, public launch 2026-09-15) — see [`PROGRESS.md`](./PROGRESS.md).

### 1. New answer precision — Artiste ✅

Product chose **Artiste**, not song title. `Precision` is `franchise` | `anime` | `artist`.

- Typing accepts any billed `artistNames` unit (full `Song.artist` still as free-type). Title / anime do not count.
- Autocomplete and QCM/Duo use **units only**. QCM correct option = first billed unit (`artistNames[0]`), not a composite `A, B`.
- Medals: `PRECISION_OFFSET.artist = -0.08`. Catalogue field `Song.artistNames`. Doc: [`docs/game/artist-precision.md`](./docs/game/artist-precision.md).
- Lobby rules + config tooltip: one credited artist/group is enough.

**Deferred to 26.x+:** song-title precision, OP/ED sequence as an answer axis.

### 2. Donations ✅

Header outline CTA **Soutenir** → `https://ko-fi.com/aniquizz` (new tab). Left of **Admin** for staff; same slot otherwise. Icon-only on small screens. Pays hosting (Render, R2, list-provider quotas) without changing the product contract: voluntary, one-time, no perks, site stays free and ad-free.

**Not in this version:** Ko-fi embed/script, backend/webhook, donor identity on AniQuizz, public badge or leaderboard, memberships, gameplay advantage.

CGU §5 and the privacy policy cover the external Ko-fi / PayPal flow and the absence of tax-deductible receipts.

### 3. Player settings ✅

Comfort prefs (audio, motion, gameplay, notifications) + privacy + dual AniList/MAL. Volume/mute apply to matches, library, profile previews, admin preview, and notification chimes.

### 4. Quiz du jour ✅

Globally shared five-song QCM (precision **anime**), one official attempt per profile,
midnight `Europe/Paris`. Each round is 15s guess + 15s reveal — not a 15-minute budget.
Leaving, refreshing, or closing the tab **forfeits** remaining rounds as unanswered —
there is no resume. HTTP + Postgres so a Render restart does not lose a live attempt;
the client still forfeits on leave.

Dedicated daily streak (including `0/5`) and XP: participation (`3` × active songs) +
`12` per correct, plus `20` on recap victory (≥ 3 found) and `10` extra for a perfect day.
Does **not** increment ordinary match aggregates (`gamesPlayed`, wins, guesses, win streak).
Heard clips **do** upsert `SongHistory` (pokédex). Ranking: correct desc,
then cumulative time (ties `1-2-2-4`). Launch numbering **#1 = 2026-09-15**.

**Public:** landing, QCM play on `StandardGameLayout`, reveal likes (catalogue song id),
recap, daily leaderboard, profile history merge.

**Admin:** 14-day horizon, replace / franchise-uniform shuffle / clip reshuffle, type-aware
catalogue search (`bleach ED5`), lineup warnings, void a live round, reset a player’s
today (attempt + XP + daily streak + pokédex rows from that run). Doc: [`docs/game/daily-quiz.md`](./docs/game/daily-quiz.md).

### 26.6 checklist (at boundary)

- [x] Player settings (audio, motion, gameplay, notifications, privacy, dual lists).
- [x] Artist precision playable (typing + Mix/QCM/duo) with tests; song title / OP-ED sequence explicitly deferred.
- [x] Ko-fi support, copy FR, no gameplay advantage.
- [x] Quiz du jour (5 QCM anime, one attempt, per-round 15s, forfeit-on-leave, Paris reset, dedicated streak/XP, admin horizon + review tools).
- [x] Release copy: news id 8 · roadmap Quiz du jour + paramètres + Artiste · Home + app-shell `v26.6`.
- [x] `pnpm build` + `pnpm test` green · git tag `26.6`.

---

## Update 26.6.1 — Match UX polish (shipped)

Goal: make multi reveal readable at a glance, and keep the post-guess window proportional
to the guess clock (capped so long guesses do not drag). Post-26.6 SPA audit is closed;
this is the patch after tagged `26.6` (`52ce827`). Do not rewrite shipped **26.6**
history. No `SITE_VERSION` bump and no news article — git tag `26.6.1` is GitHub-only.
The Home footer stays `v26.6`.

Home / menu life was tried and **dropped** (reverted, not shipped).

### 1. Answer-type icon on the reveal bubble ✅

In multi, the green (and red) answer bubble above the player card should show **how**
that player submitted: typing, carré (QCM), or duo. Useful in Mix so the table can see
who typed vs who picked a square.

- Surface: `StandardPlayerCard` reveal bubble (`showResult`), not the guessing-time
  Check badge (that badge stays content-free / anti-cheat).
- Data: `GamePlayer.answerType` is already sent at reveal (`toPublicPlayer` with
  `revealAnswers`) and **nulled while guessing** — keep that split. Do not add the type
  to `game:answered` (`{ userId }` only).
- Icons (Lucide, design tokens, decorative `aria-hidden` or a short French label):
  keyboard → `typing`; 2×2 squares (`LayoutGrid`) → `qcm` / carré; two columns
  (`Columns2`) → `duo`. Show the **effective** type they submitted, never `mix`.
- Check Sprint / other cards only if they reuse the same bubble pattern.

### 2. Reveal duration = min(guess, 15s) ✅

`GAME_CONFIG.TIMERS.GUESS_REVEAL` (fixed 10s) is gone. Reveal is derived:

`revealSeconds = min(guessDurationSeconds, 15)` (floor at 1s like the current round
helper).

Examples: 5s guess → 5s reveal; 15s guess → 15s reveal; 20s+ guess → **15s reveal**
(do not let a 30s guess become a 30s reveal).

**Must stay in sync** — one shared helper in `packages/shared` (e.g.
`revealDurationSeconds` / `revealDurationMs`), used by:

| Consumer                                                           | Why                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MatchEngine` round / sync (`matchEngineRound`, `matchEngineSync`) | Actual reveal clock                                                                                                                                                                                                                                                     |
| `PlaylistBuilder.pickStartTime`                                    | Random clip start: `maxStart = total − (guess + reveal + 2s safety)`. A shorter reveal **widens** the random window; a longer reveal (15s vs today's 10s on a 15s+ guess) **narrows** it. Using a leftover 10s constant would start audio too late and clip the reveal. |
| `estimateMatchMinutes` (`formOptions.ts`)                          | Lobby « ≈ N min » hint                                                                                                                                                                                                                                                  |
| `MatchEngine` tests                                                | `advanceTimersByTimeAsync` must follow the room's guess duration, not a global 10s                                                                                                                                                                                      |

Daily quiz stays on its own 15s-per-round clock — do not fold it into this helper unless
a later pass explicitly unifies them. Beginning-of-song start mode (`videoStartTime = 0`)
is unchanged.

### 26.6.1 checklist (at boundary)

- [x] Reveal bubble answer-type icons (typing / carré / duo), guessing badge unchanged.
- [x] Shared reveal-duration helper; MatchEngine + `pickStartTime` + lobby estimate + tests.
- [x] Home / menu life dropped (not shipped).
- [x] Shipped on `main` as `52ce827`. Git tag `26.6.1` later is GitHub-only.

---

## Update 26.6.2 — Prefs persist & header XP (shipped)

Goal: keep the last player volume after a refresh, and make the header chip move when a
match awards XP. This is the patch after **26.6.1**. Do not rewrite shipped **26.6** /
**26.6.1** history. No `SITE_VERSION` bump and no news article — git tag `26.6.2` is
GitHub-only. The Home footer stays `v26.6`.

### 1. Volume / comfort prefs persist ✅

- Device `localStorage` (`aniquizz-player-prefs-v2`) must win on a logged-in reload so
  the Prisma default **20 %** cannot clobber a session that ended at 50 %.
- Push that snapshot with `subscribeWhenSocketReady` (connected ≠ handshake ready).
- `profile:prefs` ACK patches Auth. Guests with no stored prefs still hydrate from the
  account (do not push the 20 % default over a real account row).

### 2. Header XP ring after a match ✅

- The chip is `levelProgress(profile.xp)`. Do not `fetchProfile` on `level_up` while
  `persistMatch` is still in flight (stale SELECT).
- `game_over` adds `xpEarned`; `level_up` applies the payload total. XP without a
  level-up still refreshes the ring.

### 26.6.2 checklist (at boundary)

- [x] Device prefs snapshot wins on refresh; socket-ready account sync; Auth patch on ACK.
- [x] Header / in-game chip XP from `game_over` + `level_up` payloads, no stale SELECT.
- [x] Focused prefs + XP helper tests green.

---

## Update 26.7 — Vitesse, Chrono solo, then pokédex & Admin rework (2026-10-11)

Goal: demote the old Sprint `gameType` into a Standard multi **Vitesse** checkbox, ship
**Contre-la-montre** (solo and versus), show found songs beside heard songs on the
profile pokédex, and rebuild the staff console so the tools shipped in the
post-26.6 audit (journal, repair queue, spectator, bounded MODERATOR) sit in a
coherent panel.

**26.6.2** is closed. **Vitesse**, **Chrono** (solo + versus), and the admin console
rework are done. Chrono solo is on `main` (`9245d8e`); the versus race, the later
playtest fixes, and the admin rework are in the working tree and not committed. The
pokédex found bar was started, then reverted on 2026-11-08, and **dropped** from
26.7. Do not start it. Do not start HIBP. Do not reopen the admin shell. Heard /
found / liked music sources were removed from this update. Answer cues, the solo
reveal move, the public section rename, and the proprietary licence shipped on
2026-11-08 (working tree, not committed). **Prime de série** is 26.7.1 (below).

### 1. Vitesse — Standard multi typing modifier ✅

Sprint is no longer a `GameType`. Live `gameType` values are `'standard'` and `'timeAttack'`.

- Flag `speedBonusEnabled` (not `speedBonus`, which is podium **points** on the player).
- Switch in Général after response type; multi create/edit only; disabled unless typing;
  QCM/Mix clear it. Server `isSpeedBonusEnabled()` is the authority.
- Badge: STD + trophy, accent lightning overlay when on. Prisma `GameMode.SPRINT` stays
  the persisted value for speed-bonus matches (`docs/game/speed-bonus.md`).
- Socket event `speed:leaderboard`. One-release lift of legacy `gameType: 'sprint'`.
- News id 9 is published and the Home footer is `v26.7`. No roadmap card.

### 1b. Contre-la-montre — solo and versus ✅ (playtest closed 2026-11-08)

Spec: `docs/game/time-attack.md`. Solo is on `main` (`9245d8e`). The versus race and the
playtest fixes after that commit are in the working tree, not committed.

Do not reopen these decisions:

- Typing only. Vitesse stays off. Song start defaults to the beginning; random is optional
  and can shorten the clip (never under 8 s). The pool (`budget / 3`, clamp 20–80) already
  covers a run of those tails and of 5 s skips.
- Solo uses `MatchEngine` + `MatchBudgetClock`. Medals are 4/5/7/9 found per minute.
  Header and the player card show found/heard. A zero budget still reveals the title.
- Versus uses `RaceEngine`: 2–8 players, one shared playlist, Watched forbidden. Round
  events are per socket. The board shows found, heard, budget, and streak, never titles.
  Rank is most found, then fewest heard. The same pair shares a rank; time left does not
  split it. Bots stay in the list and do not take the win, the podium, or placement XP.
  Disconnect keeps the lane; an explicit leave removes it. No pause, no skip vote.
- News id 9 covers Chrono and Vitesse. No roadmap card. Home footer is `v26.7`.

### 2. Profile pokédex — found bar

Dropped from 26.7 on 2026-11-09. A first pass was reverted on 2026-11-08. Do not start it.

- The discovery bar stays unique songs heard / playable catalogue. Medals stay on that percent.

### 3. Rework Admin panel ✅ (2026-11-08)

Staff shell on `/admin`. No new sanctions, no role change.

- Nav groups: Modération (users, rooms, journal), Contenu (catalogue, playlists, daily, suggestions), Lecture (stats), Dev only for an admin in local dev. `?tab=` values are unchanged.
- Desk line: live matches (playing or paused), repair-queue size, open suggestions. The catalogue tab shows the repair count.
- Denser user list. It opens sorted by activity, newest visit first. A missing `lastSeenAt` stays last in both directions (`userListOrderBy`): Postgres otherwise treats that empty date as the newest.
- Filter and row copy lives in `adminCopy`. User actions and catalogue dialogs are split out.
- Admin player preview uses the profile pokédex card and `border-border` (the purple glow is gone).
- Each tab sits in `AdminPanelBoundary`, so one panel crash leaves the nav up.
- MODERATOR stays bounded. No mute / ban / reset / seed in the smoke.

### 4. Answer cues, solo reveal, public name, licence ✅ (2026-11-08)

- Standard uses the same answer sting and stage cue as Chrono. A submitted wrong answer is `wrong` (no time chip). A timeout stays `missed`. Chrono still shows `−N s` when there is a tax.
- Site setting `answerSounds` (default on) mutes those stings. The global mute still wins. Column `Profile.answerSounds`.
- « Révéler tout de suite » left the global settings. Solo Standard advanced config owns `soloInstantReveal` (default off). Multi and Chrono force it off. The daily quiz no longer reads the old preference.
- Public home link and suggestions page title are **Avis & bugs**. The route stays `/suggestions`. Old news articles keep their original wording.
- `LICENSE` is all rights reserved, Hugo (Hugoae), 2026. Package `license` fields are `UNLICENSED`. Copies already received under MIT keep that grant.

### 26.7 checklist (at boundary)

- [x] Vitesse: `speedBonusEnabled`, STD+lightning badge, `speed:leaderboard`, persist `SPRINT`. Covered by news id 9. No roadmap card.
- [x] Chrono solo + versus: `timeAttack`, `TIME_ATTACK`, budget clock, CLM badge, `RaceEngine`. Covered by news id 9. No roadmap card. Playtest closed 2026-11-08. Versus and the later fixes are uncommitted.
- [x] Admin panel rework (grouped nav, desk line, denser users, activity sort with never-seen last, copy, file splits, per-tab error boundary, role bounds unchanged).
- [x] Standard answer cues + `answerSounds` mute. Solo instant reveal is a Standard room setting. Public section renamed Avis & bugs. Proprietary licence (not MIT).
- [x] Mode select is Solo + Multi, with Chrono named on Solo and Compétitif as a quiet line. Home facts and the Nouveau card were tried and dropped.
- [x] Release copy: news id 9 (2026-10-11). No roadmap card. Home + app-shell `v26.7`.
- [x] `pnpm build` + `pnpm test` green · `PROGRESS.md` updated.

---

## Update 26.7.1 — Prime de série (2026-10-18)

Optional Contre-la-montre modifier, solo and versus. Off by default. Medals stay on the chosen duration. News id 10 (2026-10-18) and Home footer `v26.7.1`. No roadmap card. The public note skips the admin tops.

- Général: **Skip punitif** and **Prime de série** sit side by side, at the same height as Standard.
- Sliders: streak **3–10** (step 1, default 5), time **+3 to +10 s** (step 1, default +5).
- The prime pays on every multiple. The flame is not reset. Skip and clip-end reset it. A wrong guess on the current title still costs 3 s and does not.
- Cap: at most one extra starting budget, and the live clock never reads higher than the chosen duration. The draw grows with that cap (max **200** titles).
- Stage cue `+N s`, primary ring and chip, lift, and a distinct sting. Versus: the cue stays on the lane; the board shows the clock and the streak only.
- Lobby recap shows the prime (`tous les N, +N s`) on the solo Partie row and in the multi chip row.
- Switching to Contre-la-montre sets the excerpt start to random. Avancé can still choose the beginning.
- The stage `+N s` and the history chip both use the primary color.
- No extra XP.
- Admin tops: each title is stored when its clip starts, so a restart or a quit keeps the count. Anime rows show the cover. Song rows show the type and the difficulty. Dev and production each persist in their own database.
- Podium ties overlap on one row, like the end-of-match faces. One score per step. Level chips sit by the names.
- Solo ready Retour opens the config. Config Retour from that path leaves for mode select.

### 26.7.1 checklist

- [x] Prime playable in solo and versus, server-authoritative, tests on the grant, the cap, and the cue.
- [x] `pnpm build` + `pnpm test` green · `PROGRESS.md` updated.
- [x] Admin tops count a title when it starts, including a match that does not finish.
- [x] Release copy: news id 10 (2026-10-18). No roadmap card. Home + app-shell `v26.7.1`.

---

## Update 26.9 — Succès, then English

### 1. Succès (in tree, not tagged)

XP-only profile collection. No cosmetics. The catalogue and the thresholds live in `packages/shared`. French titles and descriptions live in the client copy.

- Full-width grid under the history column. Groups: Parties, Quiz du jour, Modes, Collection, Profil. Filters: Tous, À faire, Obtenus. Locked cards stay visible. The bar caps at 100 %. The label shows the real current, so two linked lists read 2/1.
- A finished match, a finished daily quiz, an accepted friend, a like, an imported photo, or a linked list grants the success immediately and toasts it. Opening the profile still catches anything missed, without a second toast.
- AniList and MyAnimeList each count. Standard matches stored as `SPRINT` (speed podium) count as Standard. Distinct songs found sit next to songs heard. The three modes, a multiplayer win, and an Évolutif answer on the first excerpt each have a success.
- Rewards were cut about 10 to 15 % onto round numbers. 500 matches pay 35 000 XP. The full catalogue pays 45 000 XP. Raising a reward later pays the difference once. Lowering one does not take XP back by itself.
- Staff accounts that had already been paid the older tables were settled by hand. Kirikou: 68 972 XP / level 37 → 61 752 XP / level 35 (7 220 removed). Play XP before succès was 15 002 (13 514 from 36 finished matches + 1 488 from the daily quiz), then 46 750 from the unlocked successes at the current table. admin_dev: 1 752 XP / level 6 → 1 582 XP / level 6 (170 removed).
- The daily last-Suivant latency fix (~0.5 s left, the XP write) ships in the same 26.9 release.

### 26.9 succès checklist

- [x] Catalogue, groups, grant paths, and the profile grid.
- [x] Shared threshold tests. Grid opened on a logged-in profile.
- [x] Kirikou and admin_dev settled onto the current rewards.
- [x] Commit, with the daily last-Suivant fix in the same release.
- [ ] Not tagged.

### 2. English (player-checked)

The player site is French and English. Until the player chooses, the site follows the browser. An unsupported browser language falls back to French. An explicit choice on the device or on the account wins over the browser, and the account wins over the device. The detected language is not written back onto the profile or the device, so a later change of browser language still applies until the player picks one.

How to add a string, and what must stay French, is in [`AGENTS.md`](./AGENTS.md) § Languages. Short version: French is the source, English is added in the same change (`tx()` or `pick()` read at render time), missing English falls back to French, and a getter must not be snapshotted.

- **Library.** `i18next` + `react-i18next`. No compiler. Plurals and interpolation stay in the catalogue.
- **Locales.** `fr` is the source. `en` is the second language. Missing English falls back to French, never to a key name.
- **Switch.** A control in the header and at the top of the general settings. A guest keeps the choice on the device (`aniquizz.locale`). A logged-in player also stores `uiLocale` on the profile, next to the other comfort prefs. Null means "not chosen".
- **URLs.** Same routes. `<html lang>` follows the resolved language. No `/en` prefix on this pass.
- **Scope.** The player site: home, auth, hub, lobby (solo and multi), match, both end screens, daily, library, profile (including the public friends list), leaderboard, settings, friends, legal, SEO, news articles, and the roadmap. The coming-soon heading follows the language. Admin stays French. Anime titles, song names, usernames, and room names stay as stored.
- **Server sentences.** Socket and HTTP errors stay French. An English screen can still show a French error toast. A later pass replaces them with stable codes.
- **Shared constants.** Medal names and answer-type names stay French in `packages/shared`. The client translates them where they are shown.
- **Check.** French vouvoiement stays. English uses "you". The player rechecked the main screens in English.

### 26.9 English checklist

- [x] Scope agreed (library, browser language until a choice, admin left in French, server errors left in French).
- [x] Header and settings switch. `uiLocale` on the profile. Settings and home catalogues in both languages.
- [x] Player pages, news, roadmap, lobby, match, end screens, and the last hardcoded labels (difficulty, playlist merge, replay range, public friends, coming soon).
- [x] Commit.
- [ ] Not tagged.

---

## Update 26.10 — Library browsing, song of the day, personal bracket

### 1. Library browsing refresh (2026-11-25)

Moved here from 26.9. The library keeps its existing catalogue and player data. The refresh makes it feel like one music library: a wide catalogue header and search, three clear browse modes (Franchise, Anime, Songs), and filters kept in a separate panel. Franchise, anime, and song listings share the same song row actions and metadata. Selecting a title or its listen action opens the centered player and starts playback. The player can move through the current anime, franchise, or search results, including across result pages. Search, view, filters, sorting, pagination, and the selected song stay reflected in the URL, with browser back and forward restoring the browse state. View responses are cached for quick switching.

- [x] Desktop and mobile browsing layouts, including a dedicated mobile filters dialog.
- [x] Consistent song rows and actions across views, larger franchise artwork, and non-stretching anime cards without popularity metadata.
- [x] Centered player with automatic playback and previous/next navigation through the active anime, franchise, or results.
- [x] Remove the old inline preview player and cache browse responses for faster view switches.
- [x] French and English copy, removable active filters, and search-result heading.
- [x] Keep player details and navigation available in short landscape windows, wrap mobile hero stats, and bound pagination with stable title ordering.
- [x] Connected browser smoke on desktop and mobile: browse modes, filtering, search, favorites, history navigation, panel open/close, automatic playback, and previous/next navigation at a page boundary.
- [x] Scoped client checks, build, graph refresh, and review screenshot.

### 2. Song of the day

Built during 26.9 and pulled from that release. The code stays. The homepage card and the admin editor are not mounted, so nothing shows until this version.

A discovery card on the right side of the home page, in the empty margin, from the `lg` breakpoint. It does not sit in the news flow. One clip for everyone until midnight, Paris time. The reveal strip shows the anime, title, artist, type, season, and difficulty. Playback starts only from the listen button, and the clip source stays empty until that click. Like and volume sit on the player. The same song is excluded from that day's quiz, including an admin swap onto a quiz round. Staff can set or redraw today and the horizon days; a past day stays locked, and a song already in that day's quiz or on another horizon day is refused. A signed-in listen adds the song to the collection once; opening the page does not. The card does not say so. Guests can listen.

### 26.10 song of the day checklist

- [x] Shared pick prefers a lesser-known song and never returns an excluded id.
- [x] Daily generation removes that song before drawing the five. Admin replace is refused.
- [x] Side card, French and English. Heard mark only after playback starts. No autoplay.
- [x] Admin can set or redraw the clip for today and the horizon. Past days stay locked.
- [x] Homepage card and admin editor stay unmounted. 26.10 closes without mounting them.
- [x] Commit, hidden. The homepage card and the admin editor stay unmounted.
- [x] Closed in documents on 2026-12-08. Not tagged. The public card stays hidden.

### 3. Personal song bracket

Stage 1 is in the tree and opened from the Play menu at `/play/bracket`. Spec: [`docs/game/song-bracket-tournaments.md`](./docs/game/song-bracket-tournaments.md). Community votes and the five-song team tiebreak stay later stages in that document.

- [x] Signed-in HTTP bracket. No XP, medal, or SongHistory write.
- [x] Catalogue or up to twelve franchises, openings and optional endings, difficulties, watched list, sizes 8–256.
- [x] One database write per choice. Three brackets in progress, 100 creations per rolling day. Abandoned and test brackets stay out of the public rate.
- [x] Full playback, per-lane mute and volume, undo, random, final board, and a PNG of that board.
- [x] Like on the song card. A like does not choose the song. The same heart is on a match reveal, including a test match, and on each recap row.
- [x] Setup choices survive a refresh only for the current server process. A restart clears them.
- [x] Play-menu card with the bracket mark, a green tile, and a New pill. The old library address redirects.
- [x] Closed in documents on 2026-12-08. Not tagged. News id 13 stays dated 30 November 2026. Footer `v26.10`. No roadmap card. Song of the day stays unmounted.

---

## Backlog (26.x+, timing TBD)

Order within backlog **not fixed**. Shipped 26.6 items are **not** duplicated here.

### Social & retention

| Item                   | Notes                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Leaderboard global** | **Shipped in 26.4** — XP / victoires / parties / Pokédex / précision. Period and friends filters remain backlog. |
| **Le saviez-vous ?**   | Rotating trivia widget; curated `triviaData` or admin entries; carousel + reduced-motion.                        |
| **Achievements**       | **In tree for 26.9.** XP-only profile grid. See Update 26.9.                                                     |

### Game modes (new engines or major variants)

| Item                                        | Notes                                                                                                                    |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Compétitif + ladder saisonnier**          | Ranked mode; strict anti-cheat (must clamp Mix honor-system claims); seasons reuse leaderboard infra.                    |
| **Mode AMQ / speed (Quick Draw)**           | **Shipped in 26.3** as Sprint. Demoted in **26.7** to Standard **Vitesse** (`speedBonusEnabled`).                        |
| **Challenger / Time Trial / Battle Royale** | Removed in Phase 4. **Contre-la-montre** solo and versus shipped in **26.7** (spec `docs/game/time-attack.md`).          |
| **Song-title precision**                    | Deferred from 26.6 (Artiste shipped instead). Same plumbing: `validAnswers`, autocomplete, QCM pool, medals, lobby copy. |
| **OP/ED sequence as answer**                | Deferred from 26.6.                                                                                                      |

### Product & UX

| Item                                 | Notes                                                                                                                                                                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Traduction EN**                    | **Shipped in 26.9.** Player UI is French and English. Rules for new strings: `AGENTS.md` § Languages. Admin and server errors stay French.                                                                       |
| **Light mode**                       | Removed Phase 8 (dark-only); re-add requires token audit + `UserAvatar`/game surfaces.                                                                                                                           |
| **Franchise catalogue cleanup**      | Data pass: DBZ, Naruto, AOT spin-offs → canonical franchises.                                                                                                                                                    |
| **Playlists — player packs**         | Staff packs are **26.5**. Heard / found / liked game sources were dropped from **26.7**. User playlists, sharing, fork, per-pack ladder remain here.                                                             |
| **Graphiques statistiques (profil)** | Visual breakdown on profile · period filter · Recharts lazy on `/profile`. DB snapshots already persist (`Match.responseType`, `Match.precision`, `MatchPlayer.soloMedal`); UI + aggregation API still deferred. |

### Infra & quality (as needed)

- Sentry on `errorReporter.ts` · expanded e2e · spectator mode.
- Supabase HIBP is not planned while the project remains below Pro+; the advisor WARN is accepted.
- Split remaining god-files (admin) when a feature touches them. `MatchEngine` / `Game.tsx` were split in the post-26.6 leftover pass.
- Audit leftovers: friend invites without friendship, public profile `roomId`, admin PATCH role without `guardProtectedTarget`, `claim-admin` outside production.

**Quality gates — wave 1 (done in tree):** playbook committed (`AGENTS.md`, `PLAN.md`, `PROGRESS.md`, `docs/agents/`, `.cursor/rules/`) · client `tsc` in CI · ESLint on server + shared (`eqeqeq`, `no-explicit-any`, `no-floating-promises`) · Zod on mutating socket events (`game:answer`, settings, start, votes).

**Quality gates — wave 2.1 (format, in tree):** one Prettier baseline + `pnpm format:check` in CI (after English-code check).

**Quality gates — wave 2.2 (package boundaries, in tree):** ESLint `no-restricted-imports` — client ↛ server/database; shared ↛ react/express/prisma/socket.io; server ↛ react/client.

**Quality gates — wave 2.3 (shared watch, in tree):** `tsc --watch` on `@aniquizz/shared` in `pnpm dev`; nodemon restarts on `dist/` changes; `dev:server` uses Turbo so the watch is included.

**Quality gates — wave 2.4 (SPA tooling, in tree):** removed `lovable-tagger` from Vite (dev-only Lovable leftover).

**Quality gates — wave 2.5 (jsx-a11y, in tree):** `eslint-plugin-jsx-a11y` recommended as **error** on the client (leftover pass, 2026-09-15). Do not demote to warn.

**Quality gates — wave 2.6 (SPA strict + lint, in tree):** client `tsconfig.app.json` `strict: true` (global — per-folder was unnecessary after measuring 10 errors). ESLint `eqeqeq` + `no-explicit-any` on the SPA. `no-unused-vars` stays off.

**Quality gates — leftover pass (in tree, `ceec1bf`):** jsx-a11y error · drop Prisma `PlayerAnimeList` · MatchEngine / `Game.tsx` under the file cap · in-match chat echo · Watched pool notify on `set_active` / `unlink`. Post-26.6 SPA feature-audit queue is empty. **26.6.1** shipped (`52ce827`). **26.6.2** shipped (volume persist + header XP). **26.7** shipped Vitesse, Chrono (solo + versus), the admin console rework, Standard answer cues, and a proprietary licence. The pokédex found bar was reverted and dropped from 26.7. Heard / found / liked sources were dropped. **26.7.1** adds the Chrono streak prime.

---

## v26.0 — Launch scope (shipped)

What **26.0** includes (refactor Phases 0–10, July 2026):

- **Stack:** React/Vite client (Vercel) · Express/Socket.io server (Render) · Supabase Auth/Postgres · Cloudflare R2 videos · Prisma · monorepo pnpm/Turbo.
- **Game:** Standard mode only · solo + multi lobby · fixed scoring (typing/QCM/duo) · solo medals · Watched (AniList) · server-side autocomplete · anti-cheat baseline.
- **Social:** Friends (requests, presence, invites, block) · XP/level · profile + public profile.
- **Admin:** Users, rooms, catalogue, dev bots/scenarios · live mute/ban + sanction sync.
- **Compliance:** RGPD pages, cookie consent, robots/sitemap, JSON-LD, prerender public routes.
- **Perf:** Lazy routes, delayed Suspense fallback, route prefetch, CWV/caching pass, socket throttling, virtualized admin lists.
- **Data:** ETL pipeline (AniList + AnimeThemes → R2), lock/exclusion guards, R2 integrity scan/repair.
- **Placeholders at launch:** Daily (shipped 26.6), Compétitif (still backlog).

Pending **before tag 26.0** (working tree, not yet committed): anime dedup per game · nav flash fix · SEO/favicon/OG cleanup · delete `og-image.jpg`.

---

## Archive — Refactor phases 0–10

Historical execution plan (completed). Kept for context only; **do not extend** unless explicitly reviving an item in backlog.

<details>
<summary>Phase map (collapsed)</summary>

| Phase | Topic                  | Outcome                                                                     |
| ----- | ---------------------- | --------------------------------------------------------------------------- |
| 0     | New repo & foundations | Monorepo, docs, Prisma migrations, English-code rule                        |
| 1     | Infra & R2             | Bucket, pipeline → R2, dev seed, deployments                                |
| 2     | Security & identity    | JWT sockets, login required, rate limits, RLS cleanup                       |
| 3     | Observability          | Pino, socket instrumentation, error reporter, `/health`                     |
| 4     | Code cleanup           | Standard-only; schema enums; drop dead modes/votes                          |
| 5     | Engine rewrite         | `MatchEngine`, `PlaylistBuilder`, typed events, client reducer              |
| 6     | Dev tooling & admin    | Bots, test auth, full admin panel                                           |
| 7     | Features               | XP/level, solo medals, friends + enhancements                               |
| 8     | UI/UX                  | Dark redesign, hub/profile/game polish, lazy routes, dead code purge        |
| 9     | Tests, CI, legal, SEO  | Integration tests, Playwright, GA workflow, RGPD, a11y pass                 |
| 10    | Performance & polish   | Bundle, CWV, sockets, server-side search, admin UX, docs hygiene, R2 repair |

**Original engine problems (why rewrite):** `socket.id` identity · god `GameCore`/`Game.tsx` · answer leak before reveal · biased shuffle · untyped socket strings · memory leaks on finished matches.

</details>

<details>
<summary>Phase boundary protocol (unchanged)</summary>

1. Checklist every item (done / partial / deferred).
2. Verify: `pnpm install` · `pnpm build` · `pnpm test` · smoke test.
3. Git commit when requested (`feat(26.x): …` or `fix(26.x): …`).
4. Update `PROGRESS.md` · pause before next update.

</details>
