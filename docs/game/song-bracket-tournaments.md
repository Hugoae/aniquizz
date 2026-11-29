# Song Bracket Tournaments

**Status:** Stage 1 is in the tree for testing (26.10). Stages 2 and 3 stay specified and are not part of that implementation.

## Product summary

Song brackets let a signed-in player create a personal single-elimination tournament from the playable music catalogue. The player listens to two excerpts, chooses the song they prefer, and repeats until one song wins. The result is saved to the player's profile and can be shared.

The feature has three planned stages:

1. **Personal bracket:** filters, draw, byes when the player keeps every in-scope song, unlimited replay, profile history, shareable result, and anonymous aggregate song statistics.
2. **Community tournament:** friends or a streamer community vote on the same locked bracket; the majority advances each song.
3. **Team tiebreak:** when a community vote ties, the two groups play a short five-song quiz. The winning team advances its supported song.

The personal bracket does not have correct answers or a universal winner. It records one player's taste. Community results describe a vote in a particular event.

## Confirmed product decisions

| Decision          | Locked rule                                                                                                                                                                                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account           | Stage 1 requires a signed-in profile. No guest play and no local-only history. A guest who starts one is sent through authentication and returned to the bracket flow. Do not tell a guest that a bracket was saved.                                                                                                                              |
| Viewed anime      | Reuse the existing Watched mapping: AniList includes Completed, Watching, On-Hold, Rewatching, and Dropped; MAL includes watching, completed, on_hold, and dropped. Planning/plan-to-watch is excluded. Do not add a Completed-only interpretation.                                                                                               |
| Filters           | Whole catalogue, one franchise, or one anime, plus difficulty and song type. Watched uses the active AniList or MAL list. Liked, heard, and found sources, and free-text search, are not draw sources. Always show the eligible playable count before the draw, including when the count is zero.                                                 |
| Random draw       | Draw individual songs uniformly from the eligible pool. Do not balance by anime by default.                                                                                                                                                                                                                                                       |
| Variety           | Optional. A deterministic swap tries to keep two songs from the same anime out of the same opening pair. It does not change the pool. If that cannot be fully done, keep the draw and say so. Disabled when the scope is a single anime.                                                                                                          |
| Sizes             | The player picks 8, 16, 32, 64, 128, or 256 songs. Default 16. No other sizes. A round name counts the duels: 256 songs open on the 128èmes, 128 songs on the 64èmes.                                                                                                                                                                             |
| Byes              | When the player wants every in-scope song and that count is not a power of two, prefer random first-round byes over padding with songs outside the filters. See below. Never duplicate a song.                                                                                                                                                    |
| Insufficient pool | Ask every time. State the exact counts. Never silently add out-of-scope songs, and never silently drop in-scope songs.                                                                                                                                                                                                                            |
| Listening         | Both excerpts use the same 15-second window, starting at the beginning. Replay is unlimited. Only one excerpt plays at a time. Nothing auto-advances to the other song. A clip shorter than 15 seconds plays through and stops. It does not loop.                                                                                                 |
| Game effects      | A bracket is not a match. It writes no match row, XP, medal, or `SongHistory` entry. Listening does not increment heard counters.                                                                                                                                                                                                                 |
| Order             | Persist the exact slot order. The draw seed is kept for diagnosis. Later algorithm changes must not reshuffle a saved bracket.                                                                                                                                                                                                                    |
| Undo              | One step, the latest choice only, and only while the bracket is `IN_PROGRESS`. A completed bracket is read-only.                                                                                                                                                                                                                                  |
| Lifecycle         | `IN_PROGRESS`, `COMPLETED`, `ABANDONED`. At most 3 in progress. Creating one counts against 100 creations per rolling 24 hours, including brackets later abandoned. Abandoning frees an active slot, stays on the profile as abandoned, and never enters public statistics.                                                                       |
| Aggregates        | Public rate is `duels won / duels entered`, every duel at equal weight, with the sample count. Hide the percentage until 30 distinct accounts have met that song in a counted duel. Every completed non-test bracket counts, with no daily cap. Byes are not duels. Abandoned brackets do not count.                                              |
| Unavailable song  | The draw only uses playable songs. The player cannot replace a song or widen the pool after the bracket starts. Do not store the player's AniList or MAL list.                                                                                                                                                                                    |
| Transport         | HTTP and Postgres. The client sends the chosen song id and the revision it displayed. The server checks the current duel, validates the choice, and commits the advance in one transaction. The same request is idempotent. A stale revision is a conflict, and the client reloads server state. The client does not decide which duel is active. |
| Routes            | Owner setup at `/play/bracket`. Owner play and resume at `/play/bracket/:id`. The old `/library/bracket` addresses redirect there. The Play menu is the door.                                                                                                                                                                                     |
| Sharing           | Removed from the player. The play screen does not create, copy, or revoke a public link.                                                                                                                                                                                                                                                          |
| Delivery order    | Personal bracket first, on 26.10. Community tournament second. Team tiebreak third.                                                                                                                                                                                                                                                               |

## Stage 1: personal bracket

### Creation flow

1. The player chooses a pool scope: the whole catalogue, or up to twelve franchises. A single anime is not offered on the setup.
2. The player may add song difficulty and song-type filters. A Watched filter uses their active AniList or MAL list with the statuses above.
3. The server shows the eligible playable-song count. The player picks a size (default 16) and whether variety is on. Variety is disabled for a single anime.
4. If the count cannot fill that size without leaving the filters, or the player wants every in-scope song and the count is not one of the five sizes, the server shows the prompt below. Nothing is drawn until the player confirms.
5. The server freezes the slot order and the draw seed, then opens the first real duel. The client shows the match loading screen for the intro delay while that create runs and the first two clips warm. Cancel before any choice deletes the bracket and frees the creation slot. Quit from the play screen returns to setup with the filters, size, and variety of that bracket. A refresh keeps those choices while the same server process is running. Restarting the server drops them.

Selected filters are combined as restrictions. If several difficulty levels or song types are selected, a song matching any selected value for that filter is eligible; it must still satisfy the other selected filters. A franchise or anime choice remains a strict boundary unless the player explicitly accepts a wider pool in the prompt.

### Bracket sizes, byes, and duration

A bracket frame is always 8, 16, 32, 64, 128, or 256 slots. The default request is 16. There is no 24-song or 100-song frame. The French round name is the number of duels in that round: 256 songs open as the 128èmes de finale, and 128 songs open as the 64èmes.

When the eligible count is exactly the requested size, every slot is a song and round 1 has no byes.

When the player wants to keep every song inside the filters and that count is not a frame size, use the next frame size at or above the count, up to 256, and give the empty slots as first-round byes. Example: 49 One Piece songs become a 64-slot bracket. Fifteen songs, chosen at random from those 49 and stored in the slot order, skip round 1. The other 34 play 17 duels. No song from outside One Piece is added. A bye is not a duel and does not count in the public rate.

The prompt must state the counts. For 49 eligible songs and a requested size of 64:

> 49 playable songs match these filters. A 64-song bracket needs 64. Use all 49 and give 15 of them a first-round bye, play a 32-song bracket drawn from these 49, add 15 songs from outside these filters, or cancel.

Rules for that prompt:

- The largest frame that fits without a bye is offered when it is at least 8. With 49 songs that is 32.
- The bye frame is offered when the next frame at or above the eligible count is at most 256. With 49 songs that is 64, with 15 byes.
- Filling the requested size from outside the filters is offered only as an explicit choice, with the exact number of outside songs.
- Below 8 eligible songs there is no bye frame and no duplicate songs. The player widens the filters or cancels.
- Above 256 eligible songs, the player can still run a 256-song bracket drawn from that pool. They cannot place every song. Say so. Do not invent a larger frame.
- Byes exist only in round 1. Later rounds are filled by winners.

A full frame has one fewer duel than songs. Byes reduce the number of real duels. Show the real duel count before the start. Unlimited listening means there is no reliable time estimate. A 256-song bracket must keep saving after every choice.

### Pool eligibility and draw

- Use only songs the catalogue considers playable (`downloadStatus: COMPLETED`). Do not duplicate a `Song.id` in the slots or in the reserve.
- For a whole-catalogue draw, each eligible song has equal selection probability. Several songs from the same anime may appear.
- Variety, when on, runs after the shuffle and only repairs opening pairs. It does not promise one song per anime.
- Persist the ordered slot list, the bye positions, and the draw seed. Reopening restores that order even if the catalogue or the player's list changes later.
- A song that cannot be played does not advance on its own. The player retries, or picks a reserve song. The swap is stored on that slot. If the reserve is empty, ask before leaving the original filters.

### Duel interaction

- Present two song cards with enough metadata to distinguish them: title, anime, song type, and artist.
- Each side plays at most 15 seconds from the start of the library excerpt. Starting one side stops the other. Replay starts again at the beginning. A shorter file ends and does not loop, so a short song is not heard more often than a long one.
- The player chooses one song. There is no skip and no draw. Replay is how they decide.
- The song card has the same like button as a match reveal. Liking does not choose the song.
- The choice is saved immediately. Undo removes only the latest choice, and only while the bracket is in progress. The dependent next pairing is cleared with it. A finished bracket cannot be edited.
- This screen is not the library catalogue player. Do not reuse its previous/next walk or its autoplay into the next catalogue row.

### Result and profile history

Each tournament record keeps enough to show the path without redrawing:

- owner, status, revision, timestamps, requested frame size, selected filters, variety setting, and draw seed;
- the ordered song ids, bye slots, every matchup, each choice, and the champion;
- whether this completed bracket counts toward the public aggregate.

Closing or refreshing the page reloads the server revision. Profile history reopens an in-progress bracket on `/play/bracket/:id` and lets the player inspect a completed or abandoned one. There is no public share page.

### Advancement request

The client submits `{ songId, revision }` for the bracket it is showing. The server loads the current duel, rejects a song that is not one of the two, and ignores a repeat of the choice already stored. A revision that is behind the database returns a conflict and the current bracket. The client replaces its screen with that payload. It does not compute the next pairing locally and then send it.

## Song tournament statistics

“Popularity” here is a tournament statistic, not song likes or objective quality.

### Personal-bracket metric

For each song:

`duels won / duels entered`

A bye is neither a win nor an entry. Every real duel has the same weight, including a final and an opening match. Show the percentage with the duel count, such as **“Won 72% of 846 bracket duels.”** Hide the percentage until **30 distinct accounts** have met the song in a counted duel. Until then, say there is not enough tournament data. One account cannot publish its own rate by playing the song 30 times.

Only `COMPLETED` non-test brackets with `countsTowardAggregates` set contribute. Every finished non-test bracket counts, with no daily cap. Abandoned brackets never do. Personal results stay separate from later community votes. Do not reveal who chose what. Do not label the rate as a ranking.

## Stage 2: community tournament

Not in the 26.10 implementation. An organizer creates a private friends event or a shareable community event. The event freezes its bracket before the first poll; songs cannot be rerolled after voting starts.

### Voting rules

- Each duel presents the same two songs to all participants. One effective vote per participant per duel; a participant may change their vote before the poll closes, but not after.
- When the timer closes, the song with more valid votes advances. New arrivals may vote in the current open duel and future duels, never in closed duels.
- Show the vote split only after a participant has voted or the poll has closed.
- A host may pause and resume an event. Reconnects must restore the event and the participant's already-recorded vote without counting it twice.
- Use authenticated `userId` as the identity for signed-in voters, never `socket.id`. If guest voting is supported, it needs a separate event-scoped identity and abuse controls; a socket connection alone is not a vote identity.
- A duel with no votes should be extended once or explicitly resolved by the host. The event must define a minimum turnout before starting a team tiebreak.

The bracket's song set, current duel, vote deadline, tally, and advancement are server-authoritative. A public stream event is an audience tournament, not thousands of players in an ordinary small game room. Large audiences need their own voting path, reconnect behaviour, rate limits, and capacity testing.

### Tied vote

An exact tie does not select a winner by bracket position. It starts Stage 3 when the event has enough participants and a valid tiebreak pool. Otherwise the host uses the fallback announced before the tournament starts.

## Stage 3: five-song team tiebreak

Not in the 26.10 implementation. When an exact tie has enough voters, freeze the sides from the votes already cast. Those teams answer five separate playable songs. The winning team advances its supported song.

- Reserve the tiebreak songs before the event begins, from the event's declared pool where possible. Exclude the two songs being decided and the bracket songs. If five suitable songs cannot be reserved, tell the host before launch.
- Keep the quiz rules fixed for all five questions. Each correct answer earns one point. Compare each team's correct-answer rate against its frozen roster size.
- Lock team membership when the poll closes.
- If the quiz remains tied, use a predeclared sudden-death rule with a cap. The final fallback after that cap is still open.
- A very small tie uses the event's short fallback instead of a five-song quiz. The minimum side size is still open.

The tie quiz is not a normal Standard match with another label. Team scoring and audience scale need their own server-authoritative path.

## Integration boundaries

- Stage 1 is a Library activity on its own routes. It does not grant match XP or medals, alter match-history counters, or require a game room.
- Reuse library media delivery. Do not expose raw storage locators or add signed library media URLs. Do not reuse the catalogue player's previous/next behaviour.
- The player UI ships in French and English in the same change. Anime titles, song titles, artist credits, and usernames remain as stored.
- Records belong to the authenticated `userId`. A draw or a choice is never stored against `socket.id`.
- Stage 2 and Stage 3 are separate lifecycles. Do not model a large public audience as ordinary `Room` players.
- Schema changes follow the manual Supabase migration and Prisma generation process.

## Privacy, integrity, and persistence

- History belongs to the profile owner. Public sharing is opt-in and uses an opaque id, not a user id.
- Do not persist the player's AniList or MAL list. Persist the frozen slots, the reserve, and the filter summary needed to explain the draw.
- Validate every choice against the current duel and the displayed revision.
- Keep the draw and the revision server-authoritative.
- Public statistics never include a voter identity.
- Rate limits are the two stage-1 caps above: 3 in progress, and 100 creations per rolling 24 hours. Finished non-test brackets all count toward the public rate.

## Delivery boundaries

| Stage                       | Included                                                                                                                                                                        | Explicitly deferred                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **1. Personal bracket**     | Signed-in play, the five frame sizes, byes, filters and counts, reserve, 15-second excerpts, resume, undo of the last choice, profile history, revocable share link, aggregates | Live votes, team tiebreak, share image, XP, guest history |
| **2. Community tournament** | Frozen event, links, private or public audience, timed votes, majority, host pause and resume, event percentages                                                                | Five-song team tiebreak, mass matchmaking                 |
| **3. Team tiebreak**        | Supporter teams, five-question quiz, team score, a published fallback                                                                                                           | Ordinary small-room scoring for an unlimited audience     |

## Still open (stages 2 and 3 only)

1. Community poll duration, guest-vote policy, minimum tiebreak turnout, and the no-vote fallback.
2. The five-song answer format, the minimum side size, and the rule if the tiebreak itself stays tied.
