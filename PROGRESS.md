# Progress — AniQuizz

> Kept intentionally short (read on every onboarding). Detailed history is archived in
> [`docs/progress-archive/`](./docs/progress-archive/). Roadmap lives in [`PLAN.md`](./PLAN.md).

## Closed: **26.10** · Library, song of the day, personal bracket · 2026-12-08

Closed in the documents. Not tagged. Footer stays `v26.10`, news id 13 stays dated 30 November 2026, and there is no roadmap card. Song of the day stays unmounted. The personal bracket on the Play menu is the shipped stage 1. No open phase. 26.9 stays in the tree, untagged.

### Admin — daily match outcomes (2026-12-08)

The parties-per-day chart now stacks finished, abandoned, and still-open matches. The window is the selected period, or the last 30 days when the period is all-time. A line states the share of opened matches that never reach the end screen. Parties jouées, duration, and the popular mode stay on finished matches only. The tops still count every started title.

### 1. Library browsing and listening (2026-11-25)

The library now has a wide catalogue header, persistent search, three distinct browse modes, and a separate filter panel. Franchise, anime, and song views share one song row with consistent discovery, likes, title, artist, listen, and favorite details. Franchise covers are larger; anime cards no longer stretch their neighbors or display popularity. Selecting a row or its listen button opens a centered player and starts playback. Previous/next follows the active anime, franchise, or results, including page boundaries. Cached browse responses make view switches feel quicker. Browse state, filters, sorting, pagination, and the selected song are reflected in the URL and restored by browser history. Mobile filters use a dedicated dialog. Catalogue data and route shapes stay unchanged; page numbers are bounded and title sorting now has a unique tie-breaker. A text search ranks a name that starts with the query first, then a later word. Franchise, anime, and song views all use that order, and a franchise is listed once with its full matching count.

**Checked.** Connected local browser smoke with the admin test account on desktop and mobile: all three views, search, filters, favorites, active-filter clearing, browser history, panel open/close, autoplay, and previous/next across a page boundary. Follow-up browser checks confirmed the reader at 390×844 and mobile stats without horizontal overflow; the reader was also reviewed at 700×400. Library unit and integration tests passed, including page-bound validation and title ordering. Typecheck, lint, format, English copy check, and build passed. Full `pnpm test` has two reproducible failures in unrelated daily integration cases; the affected daily test file also fails in isolation. Lint reports 22 warnings in unrelated existing files. Graphify refreshed. Screenshots reviewed.

**Next:** no library follow-up is open.

### 2. Song of the day — parked

The work stays in the tree. The homepage card and the admin editor are unmounted, so nothing shows until they are mounted. See [`PLAN.md`](./PLAN.md) Update 26.10.

### 3. Personal song bracket — stage 1 in the tree for testing

Signed-in brackets live at `/play/bracket`. The Play menu opens the setup. The old library address redirects there. A bracket is HTTP and Postgres, not a match: no XP, medal, or SongHistory write. Filters are the catalogue or up to twelve franchises, plus type, difficulty, and the existing watched list. The screen shows the playable count and only the fitting choices: a draw of the selected size (8, 16, 32, 64, 128, or 256), every in-scope song with first-round byes when the count is not a power of two, or an explicit fill from outside the filters. Below 8 songs, the only path is that fill. Above 256, a draw of 256 is offered. A French round name counts the duels: 256 songs open on the 128èmes, and 128 songs open on the 64èmes.

The opening order is stored slot by slot. Variety tries to keep the first real pairs on different anime. The screen does not say when that separation was incomplete. Each lane plays its file from the start through the end. The two can play together, and mute and volume belong to that lane. A seek bar moves inside the song. Nothing loops. The server decides the open duel. A choice sends the song and the revision the screen showed; the same choice again is ignored, and a stale revision reloads the server state. Undo removes only the latest choice while the bracket is in progress and clears the round that depended on it. Three brackets can be in progress. One hundred creations count in a rolling 24 hours, including ones abandoned or deleted later. Cancelling the launch screen before any choice frees that creation slot. Abandon frees the in-progress slot and stays on the list.

A real choice is stored on its own row as soon as the player picks, and only that duel is written. Every non-test bracket counts toward the public rate, with no daily cap. A player can keep 3 brackets in progress and create 100 in a rolling day. Abandon keeps the rows and takes them out of the rate. The setup can hold up to twelve franchises, each as a chip under the search. Deleting a bracket removes it from the list and leaves the choice rows in place. A separate creation row keeps the 100-per-24h cap after that delete. Test brackets and byes write neither. Players do not see a rate. A staff top can be built from the counted rows later. The player cannot replace a song or widen the pool after the draw. Leaving the play screen returns to setup with that bracket's filters, size, and variety. A refresh keeps those choices only while the same server process is running. Restarting the server clears them. Launch uses the match loading screen: the bracket is created and the first clips warm during the five-second intro, and cancel before any choice deletes the bracket and frees the creation slot. French and English ship together. Community votes and the team tiebreak are not in this version.

The play screen is a match shell with padding on every side and an 1800px column. The site header is replaced by the match bar. Quit opens a confirm (cancel or leave) and leaves the bracket on the profile. The open duel is two equal large 16:9 players with a gap and a round VS between them. The stage name sits above the players. A 256-song bracket opens on “128èmes de finale”; a 128-song bracket opens on “64èmes de finale”. The header bar stays compact under the wordmark. Early rounds are wider than later ones, and the match index is the duel inside the current round. The reveal card sits flush under its player. Hovering that card grows the player and the card together, away from the VS, and brings the cover glow back. A click anywhere on the card, including the anime title, keeps the song. Play, the seek bar, and the top-right volume hide together one and a half seconds after the pointer leaves. The stage name uses the stage gradient, a short step below the header, with the players close under the buttons. The header match index is in the primary color. The play screen has no bracket tree and no share controls. Under the stage name, Undo turns both songs grayscale, shakes the screen, then blurs it with a red “Annulé” stamp. Random opens on a green stamp, alternates the two songs for three seconds, then grows the one it keeps and grays the other. A hand pick uses that same landing chord, pulse, and grayscale. The final choice holds a little longer, then the winner screen fades in: green title, replayable player, crown, and the same green and gold dots as a multiplayer victory. The champion clip is included in the owner payload so that player can start. Lobby and final-board actions sit on one row. The board draws classic accent connectors between rounds and stretches sideways. The crown and the champion circle stay gold. The champion shows the song title and the anime name on several lines, without the artist. A large tree opens zoomed on the champion so the outer rounds can leave the screen. The fit control, the wheel, and drag still reach the whole bracket. Share downloads that tree as a PNG, with catalogue covers and the AniQuizz mark. The winner card has no cover glow. The replay player keeps a light inset edge so a clip that is not 16:9 still shows its frame. A test match, in every mode, and a test bracket both have a red header action that finishes the run with a coherent random result so the end screen can be checked. The next duel fades in. Both play a short sound unless the player is muted. Abandon is not on this screen; it stays on the list.

The setup screen follows the match configuration page: the same gradient shell, section headers, pressed options, and a glow action under the playable count. Precision is two cards (catalogue, franchise). A single anime is not offered: every show with enough songs already sits in a franchise. Song type starts on Opening and can add Ending. Difficulty starts with all three. The glow button is the only launch. The bye sentence appears only when the selected size is larger than the pool and that size is the bye frame. An admin can arm Tournoi test, the same way as Partie test. The server stores `testBracket` and ignores the flag for anyone else. A test bracket does not use the three in-progress slots or the 100 creations, and never counts toward the public rate. The song card has the same like button as a match reveal. Liking does not choose the song. A match reveal keeps that heart, including a test match, and each recap row has one too. The Play card is the same size as Solo and Multiplayer, green, with the final-board mark and a New pill on the top-right corner. The header has an icon-only full-screen button. The list shows five compact cards: a status chip, the song count, the winner, and icon actions. An in-progress one is kept on that list even when newer finished brackets would otherwise push it off. An in-progress bracket can be abandoned from the list, and any bracket can be deleted from it.

**Checked.** Shared offer, bye, variety, and duel tests passed. The HTTP test created an 8-song catalogue draw, accepted a choice, ignored the repeated choice, rejected a stale one, undid it, shared it, and abandoned it. Server typecheck and the touched lint passed. The migration `20261125220000_song_bracket` is applied on the dev database. The restyled setup was opened signed in: the catalogue count, the draw action, and the abandon confirmation were on screen. The confirmation was cancelled, so the in-progress bracket was left as it was.

**Closed.** The bracket stage 1 stays as shipped. Song of the day stays unmounted. Not tagged.

## Still untagged: **26.9** · Succès and English

Footer `v26.9`. News id 12 covers the achievements, the English player site, and the faster last Suivant on the daily quiz. The public roadmap marks Succès and English done.

### 1. Succès

The profile collection sits full width under the history column. Cards show the goal, the XP, and a progress bar. Filters are Tous, À faire, and Obtenus. XP only, no cosmetics. Thresholds use counters the server already keeps, plus finished matches by mode (Standard, Contre-la-montre, Évolutif), an imported profile photo, and a linked AniList or MyAnimeList list. Harder tiers extend parties, victoires, réponses, séries, quiz du jour, titres, médailles, amis, and favoris. The catalogue lives in `packages/shared`. French titles stay in the client copy.

Opening a profile grants every success the counters already meet and that row does not own yet. The XP is added once. If a reward in the catalogue is raised later, the next open pays the difference once and does not toast again. A second open does not pay again. Locked cards stay visible. A catch-up of several successes is one toast. The grid is grouped: Parties, Quiz du jour, Modes, Collection, Profil.

Rewards were trimmed by about 10 to 15 percent onto round numbers (500 matches pay 35 000 XP, the full catalogue 45 000). Two staff accounts had already been paid the older tables and were settled by hand. Kirikou: 68 972 XP, level 37, down to 61 752 XP, level 35 (7 220 removed). The play XP underneath was 15 002, from 13 514 in finished matches and 1 488 in the daily quiz, plus 46 750 from the unlocked successes at the current table. admin_dev: 1 752 XP, level 6, down to 1 582 XP, level 6 (170 removed). A linked AniList and a linked MyAnimeList each count, so both show 2/1. Standard matches saved with the speed podium (`SPRINT`) count as Standard. Trying Standard, Contre-la-montre, Évolutif, and multijoueur each has its own success, plus the three modes together, a multiplayer win, and an Évolutif answer on the first excerpt. Distinct songs found sit next to songs heard. Fifty daily quizzes count separate days, not a streak. Catalogue complet tracks every playable song, so the goal moves when songs are added. The success stays once it has been granted.

A finished match, a finished daily quiz, a new friend, a like, an imported photo, or a linked list grants the success immediately and toasts it on whatever screen is open. Opening the profile still catches anything that was missed.

**Checked.** Shared threshold tests. The full-width grid was opened on a logged-in profile. The end-screen toast is wired. A live match was not required before calling the feature ready.

### 2. English

The player site is French and English. The player rechecked the main screens. How a new string is added, and what stays French, is in [`AGENTS.md`](./AGENTS.md) § Languages.

French is the source. English is the second language and is written in the same change. `i18next` reads catalogues with `tx()`. A one-off line uses `pick(french, english)` when the screen renders. Copy objects keep getters. Spreading one snapshots the language from boot, which is why some screens stayed French after the header already said EN. React state waits until `i18n.changeLanguage` has finished. A memo that builds labels depends on `i18n.language`.

Until the player chooses, the site follows the browser (`en` or `fr`; anything else stays French). That detection is not saved. A guest choice stays on the device (`aniquizz.locale`). A signed-in choice is `uiLocale` on the profile and wins over the device. Same URLs. The switch is a flag plus FR or EN, in the header and in settings.

Covered: home, auth, hub, both lobbies, match setup (including the pool card, difficulty, playlist merge, and the replay range), the match, both end screens, daily, library, profile (stats, history, public friends), leaderboard, settings, friends, legal, news, the roadmap, and the coming-soon heading. Shared medal and answer-type names stay French; the client translates them on screen. Anime titles, song names, usernames, and room names stay as stored. Admin stays French. Server errors stay French, so an English screen can still show a French toast.

**Next:** do not start the dropped found bar. HIBP stays parked. The daily last-Suivant fix ships with the 26.9 release.

## Previous phase: **26.8** · Config walkthrough and Évolutif · 2026-11-10

### 1. Config walkthrough (first brick)

A new game no longer launches from Général alone. Every time the form opens, the bottom button is **Suivant** on Général, **Suivant** on Source, and **Lancer la partie** (or **Créer le salon**) only on Avancée. A section stays locked until the walk reaches it during this visit. After that, clicking a visited section goes back. Once all three have been opened in this visit, the launch button stays available on each of them. The next opening starts the walk again. Nothing is stored on the device.

**Mettre à jour** on a room that already has players skips the walk. The host is editing, not discovering the form. Standard and Contre-la-montre share the same form, solo and multi. Settings → En partie has **Parcours de configuration**, on by default. Turning it off opens every section immediately and keeps the launch button on Général. The preference is `configWalkthrough` on the profile.

**Checked.** Wizard unit tests and the config form tests. Not replayed in the browser yet.

### 2. Évolutif (solo ladder)

Third mode, solo only, typing only. Not a modifier of Standard or Chrono. One excerpt start, random by default. The beginning stays in Avancée. The clip restarts from that point at **0.25 s, 0.5 s, 1 s, 3 s, 10 s, then 15 s**. Durations do not stack. A song that cannot grow stops the ladder. No guess clock. While Réécoute is infinite, the current step can be replayed freely. Time does not run until the guess, Passer, or abandon. A correct answer scores **6 / 5 / 4 / 3 / 2 / 1** by step, then the title stays up for **15 s** with the usual timer pill. A wrong answer or Passer loses the step and lengthens the same title. Abandon ends it at 0. No QCM, Mix, Vitesse, guess-duration slider, video choice, or instant reveal. Video stays hidden. Default **20** songs. The mode card reads « L'extrait s'allonge tant que tu ne trouves pas : 0,25 s, 0,5 s, 1 s, puis jusqu'à 15 s ». The wave icon is the mode mark. There is no « 6 → 1 pt » chip. Retour and Modifier les paramètres reopen the same solo config with Évolutif still selected.

In the match, one fill bar sits under the player, ticks inside the bar. Abandon is an icon on the left: it turns red on hover and says « Abandonner le titre ». Passer is on the right, without the next duration. The center control is a large violet play/pause. Play restarts the excerpt. The stage uses the usual background, with the wave and « Écoutez bien… ».

Medals sit below Standard. A solid game is about 3–4 pts a title. Medium Franchise on the 6-pt scale: **2 Bronze, 3 Silver, 4 Gold, 5 Platinum**. Difficulty and precision offsets still apply.

Réécoute sits in Général, above Précision. The title is **Réécoute**, not « Réécoute infinie ». Two buttons: **Infinie** (default) and **Limitée**. The 0–5 slider appears only when Limitée is on, with no extra title. 0 is one listen. 1–5 are extra replays after the first automatic listen. A pause does not spend a replay. At 0 remaining, play does not restart. The tooltip is locked: « Infinie, tu relances l’extrait autant que tu veux. Limitée, tu choisis combien de fois tu as le droit de réécouter l’extrait à chaque durée. » The blue lines under the sliders are gone in every mode, so Général ends at the same height. In the match, the count is a pill under « Écoutez bien… »: violet with the number while replays remain, amber « Plus de réécoute » when none remain. The header Pause button is hidden for the whole match, including the reveal. The center play button stays.

The lobby rules summary is the locked paragraph. Do not rewrite it. `GameMode.EVOLVING` is on the database.

**Checked.** Ladder tests, settings, and the match-engine ladder. Played: config, lobby return, the bar, the replay pill, and the hidden pause.

### 3. Mode colors

One color per mode, shared by every tag. Standard is violet (`primary`), Contre-la-montre is cyan (`aqua`), Évolutif is green (`success`), Quiz du jour is gold (`warning`). The map is `modeChrome.ts`. Do not pick a second palette for a new surface.

| Surface      | What takes the color                                                            |
| ------------ | ------------------------------------------------------------------------------- |
| Config       | Selected mode card: border, tint, and icon                                      |
| Ready screen | The pill above the avatar (`ÉVOLUTIF · SOLO`, and the same for the other modes) |
| Multi rooms  | Compact tag on the room list                                                    |
| Lobby        | Multi header pill                                                               |
| History      | `STD` / `CLM` / `EVO`, and the Quiz du jour chip                                |
| End of game  | The left rail of the settings strip, including the daily rail                   |

Vitesse stays a small cyan bolt on a Standard tag. It is a modifier, not a mode.

**Checked.** Config cards on the dev client: Standard violet, Chrono cyan, Évolutif green. The other surfaces use the same map.

### 4. History cards

The profile shows the **5** latest games. A card says **Victoire** or **Défaite** from `isWinner`, in green or red, including the left bar. That flag is the match rule: solo needs at least bronze, a small lobby crowns first place, a large lobby crowns the podium. The rank is not painted silver or bronze on the word.

The score (or the found count in Contre-la-montre) is the large number. A match then has a bar of correct answers. A solo card shows the medal icon next to the result when one was earned, and nothing when none was. A multi card puts the people icon and the square place pill on that same line, then `/ 8`. The pill is gold, silver, bronze, then grey from 4th. The written `2e` is not repeated, and the headcount under the card is gone. A daily card shows only the place pill, with no total. Its answer bar is the five vertical tracks from the quiz, one per song, in order.

Capsules sit under the score. The mode tag keeps its color. **Typing** is shown only on Standard, with **QCM** and **Mix**. The QCM mark is the four squares, including on the config button. Difficulty capsules (Facile, Moyen, Difficile) follow. The daily card has none. Contre-la-montre and Évolutif hide Typing, because that answer mode is forced.

**Rejouer** opens a solo config filled with that match's rules. The configuration walk still runs when the site option is on. The rules are a small JSON column on `Match`. It stays for the life of the match: the row is shared, so deleting it when it leaves one player's last five would remove the button for someone who still sees the game. Older matches have no snapshot and no button. The daily quiz has no Rejouer. Difficulty on an old card comes from the songs that were played.

**Checked.** History card tests. Profile on the dev client: red defeats, score, accuracy bar, mode tags.

### 5. Home starfield

The home backdrop is a sparse field of white points. They blink on their own clocks, then reappear somewhere else. Sizes vary. There are few of them. Reduced motion draws them once and stops.

A point never sits on the title, the subtitle, the buttons, the news, the header, the friends pill, the settings button, or the version tag. Those nodes carry `data-home-clear`. The canvas skips a point that overlaps one, including a small pad.

The cover wall was tried and removed. Do not put album or season covers back on the home background. There is no `GET /library/home-covers`.

**Checked.** Dev client home: points only, none on the title, the play button, or the news.

### 6. Solo medals in the match and on the result

Solo only. Standard, Contre-la-montre, and Évolutif. Not multi, not versus Chrono, not the daily quiz.

In the match they sit under the player card, centered on the video column. The header cue is gone. Do not put the four icons back in the Chrono header. Each column is the icon, the name in gray (Bronze, Argent, Or, Platine), then the **threshold**: the points, or the found count in Chrono, that unlock that medal. The icon and the number stay gray until the score reaches the threshold, then they take the medal color. The number is not “how many are left”. The live score is already on the card.

Chrono thresholds come from the server (`medalTargets`), from the songs actually heard, same inputs as the end medal. Standard and Évolutif are computed on the client from the round count, the best score per title (6 on Évolutif), the configured difficulties, and precision.

Only the next locked tier shows its number. Tiers further away show « ? ». An earned medal keeps its threshold, in the medal color. The end screen still lists every threshold: the hide is for the live rail only.

The end screen has no bar. The old bar put the thresholds on the fill, and close numbers overlapped. `SoloMasteryBar` is the same four columns, plus the existing hint sentence.

**Checked.** Played in solo: the rail under the card, and the result columns without the bar.

### 7. First paint

The first frame is no longer a fake Home. `#app-shell` is the site background and the logo, with a violet halo that pulses. When the real page is styled, the shell fades out. Reduced motion keeps the logo still and removes it at once. Do not rebuild the header, the hero, or the news into that shell. `sync:news` no longer writes teasers into `index.html`.

**Checked.** Dev client: the mark and the halo, then the home underneath.

### 8. In-match corner

Bottom right of the stage, one column, not a tall stack. The mode tag is the large pill (full name, mode color, Vitesse bolt when it applies). Under it, small chips: difficulty in its color (Facile, Moyen, Difficile, including mixes), then Openings and Endings when those song types are on, then the source and the precision. The daily quiz uses the gold daily pill.

The volume percent sits in the player pill. It shows only while the pointer or the keyboard is on that control, with a small gap between the slider and the number. Mute stays the icon. The number is the stored volume.

**Checked.** Corner on the dev client. Volume gap is the hover state of the player pill.

### 9. Room size follows the mode

Contre-la-montre versus holds 8 players. Évolutif holds one. The limit is the people already in the room, not the slider.

A Standard lobby of 16 cannot switch to Contre-la-montre. The host sees the notice, the form does not take the change, and **Mettre à jour** does not send it. The same refusal applies to Évolutif as soon as a second player is seated. The server rejects the update before it can clamp the cap back up to the headcount and apply the mode anyway. `canStartMatch` repeats the check, so a room already in that shape cannot launch. Joining and dev bots stop at the same cap, even if `maxPlayers` was left higher. A Chrono with several players that is still shaped as solo is refused too: a multiplayer Chrono is a race.

Switching back to Standard stays allowed.

**Checked.** Shared occupancy tests, the config form (16 players does not select Chrono; an already-Chrono draft cannot be saved), and `Room.canStartMatch` plus the bot cap.

### Live bugs — timer, Suivant, anime precision, lobby snapshot (2026-11-14)

Four reports from the same session. Not a new phase.

**Quiz du jour clock.** The ring could sit on 0 while the server still had the full 15 s. The client compared the server ISO to the device clock, and the snapshot's `roundEndsAt` omitted the 500 ms tail the countdown subtracts. The snapshot now sends `serverNow` and a wall end that includes that tail. The client shifts the deadline by the clock difference once per snapshot.

**Suivant on the last instant.** In a duo, one vote ends the reveal. The reveal timer can already have opened the next guess when that vote arrives, and the vote then ended the new round. `vote_skip` and `game:skip_round` carry the round the click was looking at. The server drops the action when that round is no longer current, before recording the vote. A payload without a round still applies to the current round (solo recovery).

**Anime precision.** The similarity margin is for text the player types and sends as-is. A catalogue suggestion is already spelled, so picking one (click or Entrée on the highlighted row) compares that title exactly. "Tokyo Ghoul" picked for "Tokyo Ghoul:re", or "My Hero Academia" picked for season 2, is wrong. Typed text still has a margin, and that margin shrinks with the title. Up to 12 characters only one edit counts, so "Tokyo Ghoul" does not pass for "Tokyo Ghoul:re", while "narutoo" still passes for "Naruto". A longer title keeps the wider ratio, so one extra character on "My Hero Academia 2" still passes when it was typed. Anime precision still drops an alt that is only the saga or another season of the same stem, so the picked short title is not an exact accepted answer. Franchise precision still accepts the saga name. The send button sends the draft, not the highlighted row.

**Lobby return.** A late `lobby:joined` could paint older settings over a save that had already landed. Each settings apply bumps `settingsRevision`. The client ignores a snapshot older than the one it already applied. Switching Standard does not itself change precision; the host still sets Anime in the form, and that save is the one that sticks.

**Checked.** Shared answer and payload tests, the MatchEngine stale-vote test, the daily clock shift, and the revision helper. Server and client typecheck. Not replayed as two browsers on the skip race, or with a device clock 15 s ahead.

### 26.9 — Quiz du jour, last Suivant (2026-11-17)

A correction for **26.9**, not part of the 26.8 feature work. Current phase stays 26.8.

The end screen waited on the whole close. Each answer was inserted only then, one after another, and the handler also rewrote every finisher's rank and the song history before emitting. There is no built-in 3 s pause.

A guess lock now stores that one answer after the reveal is sent. The last Suivant still waits for the score, the XP, and the streak, then emits. Rank and song history follow. An admin reset waits for that follow-up so it does not rewind history that has not been written yet.

**Checked.** Played on the dev server 2026-11-17. The last Suivant now waits about half a second. That is the score, XP, and streak write, and it stays.

**Next:** do not start the dropped found bar. HIBP stays parked.

### Quiz du jour — same engine as a match (2026-11-10)

The quiz now runs like a match. One authenticated socket. The server holds the run in memory, owns both clocks, and pushes each snapshot. A click only stores the choice. Postgres is written when the attempt opens, when a clip starts, and when the run closes. The old play routes (`POST /daily/attempt`, answer, next, forfeit) are gone. Today and the leaderboard stay HTTP. Reopening the page, leaving, or dropping the socket still forfeits. There is no resume.

**Checked.** Socket integration 12, server and client typecheck, eslint on the touched files, English check. Played on 2026-11-10: the lag and the phase delay are gone. The feeling matches Standard.

Reveal on every mode keeps Suivant for 0.5 s after the countdown shows 0, so a late click does not land on the next round's Passer. Chrono medal bars move with the options: punitive skip asks for a little less, Prime de série asks for a little more, and a short streak with a large bonus asks for more still.

**Next:** no release note until asked. Do not start the dropped found bar. HIBP stays parked.

### Prime de série (2026-10-18)

Optional Contre-la-montre modifier, off by default. Solo and versus. Medals stay on the chosen duration. No extra XP. The in-match countdown was removed on purpose. Do not put it back. Public note: news id 10 (2026-10-18), Home footer `v26.7.1`. No roadmap card. The note covers the prime, the random Chrono start, the podium ties, and the solo Retour. It does not mention the admin tops.

| Piece        | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Place**    | Général, same height as Standard. Skip punitif stays two buttons. The prime is a switch with both sliders on that row. Sliders stay dimmed and disabled while the prime is off.                                                                                                                                                                                                                                                                                                                                                |
| **Sliders**  | Streak 3–10, step 1, default 5. Time +3 to +10 s, step 1, default +5.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Payout**   | Every multiple of the streak. The flame is not reset when it pays (shown from 3, pulse at 5). The streak moves only when the title ends. Skip and a clip-end miss reset it. A wrong guess still costs 3 s and does not.                                                                                                                                                                                                                                                                                                        |
| **Ceilings** | Two, both enforced. The sum of prime granted in a run is at most one extra starting budget (the last grant may be shorter). The live clock never reads higher than the chosen duration. A 3 min game at 2:58 with a +5 s prime adds +2 s, and the cue shows +2 s. At 3:00 it pays nothing. The total cap still stops a later refill once one extra budget has been granted, even if the clock is low. The clock cannot show 3:03. `timeAttackStreakGrantMs` takes the remaining time; `MatchBudgetClock.grant` clamps the add. |
| **Pool**     | The draw grows with the budget plus that cap, max 200 (`TIME_ATTACK_STREAK_MAX_POOL`). Prime off stays 20–80. A 3 min game draws 120, a 5 min game draws 200. Zod `soundCount` max is 200. Standard is clamped back to 5–100.                                                                                                                                                                                                                                                                                                  |
| **Cue**      | `+N s` on that player's stage only. Primary ring and solid primary chip, lift, flame chip, distinct sting. It holds about 3 s. The other answer cues stay about 1.1 s. No animation fill-forwards, so reduced motion does not snap the chip back. Versus: the cue stays on the lane. The board shows the clock and the streak, never the title. The history row that paid shows `+N s` in primary (strip and pills). `N` is the time actually added. A zero grant shows no cue.                                                |
| **Lobby**    | Chip only while the prime is on, solo and multi. Value `tous les N, +N s`, flame icon, primary chip. Solo: the Partie row hides its label, so the value stands alone. Multi: the chip sits after the Chrono chip.                                                                                                                                                                                                                                                                                                              |
| **Back**     | Solo ready Retour opens the config (one step). Config Retour from that path leaves the room for mode select. Modifier les paramètres still returns to the ready screen. Multi lobby Retour still leaves the room.                                                                                                                                                                                                                                                                                                              |
| **Start**    | Switching to Contre-la-montre sets the excerpt start to random. The server default was already random. Avancé can still pin the beginning. A room that already chose the beginning stays until the game type changes.                                                                                                                                                                                                                                                                                                          |
| **Card**     | The solo teaser under the mode card was removed. The card keeps « Entraînez-vous seul et améliorez vos scores ». The multi card keeps its live teaser.                                                                                                                                                                                                                                                                                                                                                                         |
| **Release**  | News id 10, « Mise à jour v26.7.1 - Prime de série », date 2026-10-18. `SITE_VERSION` is `26.7.1`. `sync:news` refreshes the home shell and `newsPreview.ts`. No roadmap card.                                                                                                                                                                                                                                                                                                                                                 |
| **Checked**  | English check, lint, typecheck, `pnpm test`, and `pnpm build` were green on the prime pass. Dev client: solo and salon Général, prime off then on, both sliders, pools 60 / 120 / 40 / 200, Aléatoire selected, lobby chips, solo card without the extra sentence. The 3 s cue and the display ceiling were covered by the grant tests (22) and the engine tests, not replayed in a live match.                                                                                                                                |

### Admin tops (2026-11-09)

The suspicion was half right. The numbers are a count of `MatchRound` rows, not a memory cache. Those rows were inserted only when a match reached **finished**. Until then the titles lived in memory, so a restart, a cancel, or a player leaving dropped the current match. A restart does not wipe the database. The dev server reads the AniQuizz database, and the finished history is still there. Render writes to whatever database its `DATABASE_URL` points at. Its disk is not used.

Animes and the popular difficulty were also derived from the top 30 songs only. A show spread across many tracks could be missing from the anime list.

**Now.** The first clip opens the match row. Each title that starts inserts one round (one row per match and index, so a versus lane does not count the shared title twice). A quit marks the match abandoned and keeps the rounds. A finish updates that same row and adds the players and the answers, without inserting the rounds a second time. If the opener never landed, finish still saves the match the old way. Test matches and bot-only rooms are not written. Cancelling during the intro writes nothing.

The two tops, and the popular difficulty, read every round in the selected period, including a quit or a match still open. Parties jouées, the per-day chart, the popular mode, and the average duration stay on finished matches only. Song discovery is still written at the end of a finished match. **Réinitialiser l'activité** remains the explicit wipe.

**Design.** The period filter sits directly above Activité de jeu and defaults to all-time. Anime rows show the cover, the name, the year, the format, and the studio. Song rows follow the reveal card: franchise with a star, anime, a music icon on the title, a person icon on the artist, then the type and the difficulty. Rows alternate shade. The count is a number with the word « écoutes », with no bar.

**Checked.** Server and client typecheck, eslint on the touched files, English check, MatchEngine and RaceEngine tests (80). The stats page was opened on the dev client (admin_dev). On 7 days the songs stay at 5 and the animes are no longer a copy of those songs. On all-time the covers, the year, the studio, the type, and the difficulty render, and the counts match the database.

**Next:** none until asked. News id 10 and footer `v26.7.1` ship with this commit. Do not start the dropped pokédex found bar. HIBP stays parked. Do not reopen the admin shell.

### Classement — ties on the podium (2026-11-09)

A tie stacked each player as a full block, so the step grew taller than first place. Tied faces now overlap on one row, the same way the end-of-match podium does. The step keeps one score. Names and level chips sit under the faces, because a chip on the portrait covered the next one. Each face still opens the profile. Players past the sample stay « +N ex-aequo ». A step with one player is unchanged.

**Checked.** Dev client, Parties (Kirikou and Falk at 13, Radenty at 17), desktop and a 390px width. Kirikou's face opens his profile. XP still shows three single steps. Victories, Pokédex, and accuracy have no tie on this database. Client eslint and the leaderboard test are green.

### Chrono — solo and versus closed (2026-11-08, dev server, not committed)

Playtest closed. Spec: `docs/game/time-attack.md`. Solo is on `main` (`9245d8e`). Versus and the fixes below are uncommitted. Do not reopen the mode.

| Piece        | Decision                                                                                                                                                                                                                                     |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Solo**     | Found/heard instead of points. Header medal cue is four icons. A zero budget still reveals the title, then the end screen. Heard is the round index, not the 5-title window.                                                                 |
| **Versus**   | `RaceEngine`, 2–8, shared playlist, Watched forbidden. Private round events. Board: found, heard, budget, streak, no titles. Rank = most found, then fewest heard. Humans only for the win, podium, and placement XP. Bots stay in the list. |
| **Playback** | Video mode stays the room setting. Song start defaults to the beginning; random may shorten the clip (8 s floor, reveal + 2 s margin). Pool stays `budget / 3` (20–80): that already covers an 8 s tail and a 5 s skip.                      |
| **Release**  | News id 9 (2026-10-11) and Home footer `v26.7`. No roadmap card. The found bar is not in that note.                                                                                                                                          |

### Admin console (2026-11-08, dev server, not committed)

Staff shell only. No new tool, no new sanction, no role change. Same working tree as the Chrono race: not committed.

| Piece       | Decision                                                                                                                                                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nav**     | Modération (users, rooms, journal), Contenu (catalogue, playlists, daily, suggestions), Lecture (stats), Dev (admin and local only). `?tab=` values are unchanged.                                                            |
| **Desk**    | One line: matches in progress (playing or paused), repair-queue size, open suggestions. Catalogue shows the repair count. Polls every 15 s and pauses while the tab is hidden.                                                |
| **Users**   | Denser list. Opens sorted by activity, newest visit first. A missing `lastSeenAt` stays last in both directions (`userListOrderBy`): Postgres otherwise treats that empty date as the newest, which put « jamais vu » on top. |
| **Copy**    | User filters, room filters, and row confirmations live in `adminCopy`. Actions, the user toolbar, and catalogue dialogs are split out.                                                                                        |
| **Preview** | The player preview uses `ProfilePokedexSection` and `border-border`. The white border and the purple bar glow are gone.                                                                                                       |
| **Crash**   | `AdminPanelBoundary` wraps the active tab, so one panel crash leaves the nav up.                                                                                                                                              |
| **Roles**   | MODERATOR stays bounded: no catalogue writes, no playlists, no daily, no dev tools.                                                                                                                                           |
| **Checked** | Client typecheck, admin eslint, nav / desk / role-confirm tests, server order test. A full logged-in pass of every tab was not done. The users tab was opened and the activity sort was corrected from that.                  |

### Pokédex — found bar (dropped 2026-11-09)

A second bar (`foundSongs` / `foundPercent`, `SongHistory.correctCount > 0`, same playable catalogue) was implemented on the profile and the admin preview, then removed on 2026-11-08. It was dropped from 26.7 on 2026-11-09. Medals stay on the heard percent. Do not start it.

### Answer cues, solo reveal, public name, licence (2026-11-08, dev server, not committed)

| Piece       | Decision                                                                                                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Cues**    | Standard plays the Chrono sting and stage animation. A submitted wrong answer is `wrong` with the chip « Faux ! » (no second tax). A timeout stays « Raté ». Chrono still shows `−N s` when a tax exists.    |
| **Mute**    | Site option `answerSounds`, default on. The global mute still cuts the stings. New `Profile.answerSounds` column, applied on the AniQuizz database.                                                          |
| **Reveal**  | « Révéler tout de suite » left the global settings. Solo Standard advanced config owns `soloInstantReveal` (default off). Multi and Chrono force it off. The daily quiz no longer uses the old preference.   |
| **Name**    | The public section is **Avis & bugs** (home, page title, first-paint shell). Route stays `/suggestions`. Shipped news articles keep their old wording.                                                       |
| **Licence** | `LICENSE` is all rights reserved, Hugo (Hugoae), 2026. Package fields are `UNLICENSED`. Copies already received under MIT keep that grant. GitHub shows the new file only after it is on the default branch. |

### Mode select (2026-11-08, dev server, not committed)

The home visual pass (live facts, live catalogue, « Nouveau » card, one news teaser) was reverted the same day. The landing stays the eyebrow « + de 3 000 sons », the two newest articles, and **Avis & bugs**.

| Piece     | Decision                                                                                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Modes** | Solo and Multijoueur are the two cards. Solo names Standard and Chrono. Compétitif is one quiet line. The daily quiz sits with that choice. |
| **Home**  | Dropped. Do not put the facts or the Nouveau card back unless that is the task. Footer is `v26.7`.                                          |

### Release note (2026-10-11)

News id 9 is the public 26.7 note: Contre-la-montre, Vitesse, answer cues, the solo reveal move, Avis & bugs, and the mode page. No roadmap card. The found bar is not announced.

**Next (historical, 2026-11-08):** the found bar was the open slice then. It was dropped on 2026-11-09. Current next is at the top of this file. Do not reopen the admin shell, the answer cues, the licence, the dropped home pass, or this news note.

### 26.7 — Release split: push without Chrono (2026-11-07)

Everything uncommitted since 26.6.2 was split in two on 2026-11-07:

| Where                       | What                                                                                                                                                                                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main` (pushed)             | Vitesse commit · ghost-rooms fix · Oct. 17 reviews (security, database, client) · P1/P2 hardening · C9 file splits (admin API / panels, lobby hooks) · migration `20261017193000_client_catalogue_grants`. **No time-attack code.**      |
| `feat/time-attack` (pushed) | Solo **Contre-la-montre** as of the split (closed later): shared helpers, `MatchBudgetClock`, `matchEngineBudget`, selector / clock / badge UI, migration `20260916200000_match_game_mode_time_attack`, spec `docs/game/time-attack.md`. |
| `5c0f777` (branch history)  | Raw snapshot of the whole working tree before the split (safety net).                                                                                                                                                                    |

Also fixed while splitting (they were already red in the tree): 8 client typecheck errors from the admin split (`CatalogueTree` name clash, `BOT_PRESETS`, `UserListFilter` / `UserListSort` imports, `RefObject` typing).

Chrono was fast-forwarded onto `main` the same evening (`9245d8e`) so solo playtests could run on aniquizz.com. Client and server both deploy from `main`. The mode was unfinished at this point; it closed on 2026-11-08 (top of this file).

**Next (historical):** playtest Chrono, then pokédex. Current next is at the top of this file.

### 26.7 — Ghost rooms fix (2026-11-07)

Rooms stayed open for days (« Terminé » solo rooms, a `waiting` lobby past 30 min). Root causes: the idle sweep had no `finished` / `starting` rule, and `emitLobbyUpdate()` called `touch()`, so reconnect loops kept lobbies alive.

| Item          | Outcome                                                                                                                                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Policy module | `roomIdlePolicy.ts`: pure `evaluateRoomIdle` + constants. `finished` closes after 15 min, `starting` cancels after 3 min, `waiting` 30 min, hard cap 3 h for non-running rooms. `GameManager.sweepIdleRooms` applies the verdict. |
| Activity      | `emitLobbyUpdate` no longer touches. Human events do: new member, leave, host transfer, ready, settings, return to lobby, match start/finish.                                                                                     |
| Tests         | `roomIdlePolicy.test.ts` (every status branch, regression for finished ghosts).                                                                                                                                                   |
| Client        | `useGamePage`: a solo room emits `leave_room` when the game-over page unmounts.                                                                                                                                                   |

Commit: `fix(server): close finished and stuck rooms, stop reconnects from resetting idle clock`.

### 26.7 — Reviews and corrections (2026-10-17)

Three read-only reviews, then the fixes. No `SITE_VERSION` bump. Do not reopen the parked rows.

#### Security — server game path

Nine findings. Mix scoring clamp and playback `nbf` were reviewed and deliberately not shipped.

| Item          | Outcome                                                                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Daily wall    | A guess POST past `DAILY_GUESS_WALL_MS` (15.5 s) is a stored miss. Inside that grace it still grades.                                                                                                                           |
| Mix scoring   | Honour system kept. The displayed correct label is `correctTarget`, so a choice string is indistinguishable from an honest typist. No clamp. A client that already knows the answer can still claim 5 pts instead of 2.         |
| Duo           | Pair is absent from `round_start`. Mix `game:use_duo` delivers `game:duo` to that socket and forces 1 pt, including an answer already sent. Claiming duo without the event is a 1 pt self-penalty. QCM never receives the pair. |
| nextVideo     | Preload URL stays playable during reveal. The Worker cannot tell a preload GET from playback, and `nbf` would break cold start. Head start is bounded to the reveal length.                                                     |
| Finish race   | Synchronous `finishing` flag, score snapshot before the XP await, `startMatch` refused while finishing.                                                                                                                         |
| One room      | `lobby:create` / `lobby:join` leave every other room through `removePlayer`. Disconnected players cannot answer.                                                                                                                |
| Private rooms | Empty password is stored and joined as public. Solo `isPrivate` + `password: ''` still creates (kept out of the public list by `maxPlayers === 1`).                                                                             |
| Admin kick    | `force_logout` then `disconnect(true)`. The JWT is not revoked.                                                                                                                                                                 |
| Role          | Production `dev:add_bots` re-reads `Profile.role`. A role PATCH updates live sockets and the lobby badge.                                                                                                                       |

#### Database — Prisma, grants, live Supabase

Review: N+1 queries, indexes, access rules. Prisma bypasses RLS; PostgREST is the client boundary.

| Item             | Outcome                                                                                                                                                                                                                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SongHistory      | Match and daily heard-song writes are one `INSERT … ON CONFLICT` (`gen_random_uuid()`, unknown songs skipped via `INNER JOIN "Song"`). `recordHeardSongs` logs and does not throw. Rewind is one update plus one delete and throws, so an admin reset rolls back. |
| Daily admin list | Exclusion lookback is one query for the horizon, sliced per day in memory (60-day songs, 14-day franchises). The target day itself is excluded.                                                                                                                   |
| Profile INSERT   | Revoked from `anon` / `authenticated`. Policy "Users can insert their own profile" dropped. Signup stays `handle_new_user()` (SECURITY DEFINER). A missing row could previously be inserted with `role = ADMIN`.                                                  |
| Song locators    | Table-level SELECT revoked, then column SELECT re-granted without `videoKey` / `sourceUrl`. A later table-level `GRANT SELECT` would re-expose them.                                                                                                              |
| Policies in git  | Catalogue read policies for Anime, Franchise, Song, Profile, and SongHistory live in `20261017193000_client_catalogue_grants` (applied on Supabase and marked applied). Franchise keeps a public SELECT policy and no client SELECT grant.                        |
| Index            | `DailyChallenge.reviewedById` — the only unindexed foreign key.                                                                                                                                                                                                   |

Left on purpose: do not `FORCE ROW LEVEL SECURITY` (forcing it without `BYPASSRLS` breaks Prisma). Do not drop the unused-index advisor hits (low traffic). No trigram indexes. Avatar bucket listing and HIBP stay deferred ([`docs/security/rls-audit.md`](./docs/security/rls-audit.md)). Advisors still report 18 “RLS enabled, no policy” tables — deny-by-default, expected.

#### Client — `src/components` and `src/pages`

Review: effects, re-renders, duplicated state, XSS. No `dangerouslySetInnerHTML`, `eval`, `javascript:`, `any`, or `ts-ignore` in that scope.

| Item       | Outcome                                                                                                                                                                                                                          |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JSON-LD    | `jsonLdScriptHtml` escapes `<`, `>`, `&`, U+2028, and U+2029 before Helmet copies script children into `innerHTML`. Callers today are static; the prop type is `Record<string, unknown>`.                                        |
| News hash  | Filter resets to "all" during render when the focused id changes and exists. The effect only scrolls. A later chip click is left alone.                                                                                          |
| Admin room | Highlight lives in `?room=` (`^[A-Za-z0-9]+$`, max 16). `goToSong` / `goToUser` delete `room`. Profile-return `location.state` seeds the query once. `RoomsPanel` still receives `highlightRoomId`.                              |
| Play hub   | Lobby, password, and home stats are three memoized contexts. `GameHubRoutes` is memoized. A 20 s `home_stats` tick does not redraw the room list or the closed password dialog. Typing a password does not redraw the room list. |

Left at the time: Admin lazy panels had no local error boundary. Closed by `AdminPanelBoundary` in the 2026-11-08 rework. `VirtualScroll`, `ResetPassword`, `NotFound`, and `DelayedRouteFallback` were reviewed and not rewritten.

**Next (historical):** this block was written while the found bar was still open. Current next is at the top of this file.

> **State:** **Vitesse**, **Contre-la-montre** (solo + versus), and the admin console rework (including the activity sort) are done. Solo Chrono is on `main` (`9245d8e`). Versus Chrono and the v26.7 note are on `main` (`0345c36`). **26.7.1** ships with this commit. The pokédex found bar was dropped from 26.7. **26.7.1** (top of this file) adds the streak prime, persistent admin play tops, and overlapping podium ties. Live `gameType` values are `'standard'` and `'timeAttack'`. News id 9 is the 26.7 note. News id 10 and the Home footer `v26.7.1` are in the tree. No roadmap card. Reviews of 2026-10-17 (security, database, client) are closed. **Dropped from 26.7:** heard / found / liked music sources, pokédex found bar. **Parked:** HIBP (Supabase Pro+) · Mix clamp · playback `nbf` · avatar bucket listing · unused-index drops · `FORCE ROW LEVEL SECURITY` · trigram indexes. Kickoff paste: [`docs/agents/kickoff.md`](./docs/agents/kickoff.md). Feature-audit prompt **requires** an end-to-end logged-in smoke (lens 10). `jsx-a11y` recommended is **error**.

**26.1** shipped · **26.2** shipped · **26.3** shipped · **26.4** shipped · **26.5** shipped · **26.6** shipped · **26.6.1** shipped · **26.6.2** shipped

### 26.7 — Audit hardening pass (P1/P2) (2026-10-17)

| Area              | What changed                                                                                                                                                                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Integration tests | `daily` no longer assumes an empty real-day board; `playerPrefs` resets `admin_dev` prefs to defaults in `beforeAll` (files already run serially).                                                                                                  |
| Socket validation | Zod schemas `friendRequestInputSchema`, `friendRequestActionInputSchema`, `friendUserIdInputSchema`, `addBotsInputSchema`; all friends handlers + `dev:add_bots` parse at the handler.                                                              |
| Rate limits       | New `RATE_LIMITS.lobbyAction` (kick/transfer/bots/ready/settings) and `profileRead` (`profile:get_stats`, watched reads, silent). `leave_room` stays unthrottled on purpose. IP buckets + invite cooldowns are now swept.                           |
| Lobby / admin     | `leave_room` ignores non-members. Room passwords in `/admin/rooms` are ADMIN-only (moderators get `''`). Suggestion staff routes use `staff()` (role + admin rate limit).                                                                           |
| Perf (server)     | Online count cached 5 s; socket instrumentation skips building log fields when the level is off; admin stats use `COUNT(DISTINCT)` + one `groupBy` for answer rate.                                                                                 |
| Perf (client)     | `useGameSocket` memoizes `actions`, syncs latest-value refs in a layout effect, lazy roster map; `useGamePage` stabilizes `myProfile` / `choices` / modal callbacks. Admin panels are lazy chunks; 1 s tickers isolated in `LiveClock`.             |
| Hygiene           | Catalogue loaders give up after 15 s; `lobby:joined` / reconnect-join listeners cleaned up; AniList logo self-hosted; CSP `sha256` + `jsonld-csp-hash.mjs` removed (JSON-LD is not executed); 3 `exhaustive-deps` warnings fixed; `redact.test.ts`. |
| Docs              | Server `CONTEXT.md`: single-instance assumption. `PLAN.md`: Mix honor-system clamp is a ranked prerequisite, not shipped.                                                                                                                           |

**C9 file splits (2026-10-17):** behaviour-neutral. `adminApi` is a folder (HTTP, types, endpoints). Rooms, catalogue, stats, and dev tools are split into section components. Edit dialogs are one file each. `useLobbyController` keeps socket state; emit actions live in `useLobbyActions`. No admin-panel rework in this pass.

### 26.7 — Contre-la-montre solo playtest log (2026-09-16 → 2026-11-08)

Historical log. The mode is closed; current state is at the top of this file. Spec: `docs/game/time-attack.md`.

| Item            | What changed                                                                                                                                                                            |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Contract**    | `GameType = 'standard' \| 'timeAttack'`. `timeBudgetSeconds`, `remainingMs` / `foundCount` on sync, event `timeAttack:budget`. Prisma `GameMode.TIME_ATTACK`.                           |
| **Server**      | `normalizeRoomSettings` solo-only + typing + beginning. `MatchBudgetClock` beside `RoundClock`. +1 / skip −5 s / wrong −3 s / EOF reveal 3 s. Persist `TIME_ATTACK`.                    |
| **Hub**         | Solo selector Standard \| Contre-la-montre. Duration chips 1/2/3/5 min. Hidden in multi. Pool size from `timeAttackPoolSize`.                                                           |
| **In-game**     | Top bar clock + « N trouvés ». Typing stays open after a miss. Skip = Passer. Pause freezes budget + clip, including skip/reveal mid-pause. Game-over titres + medals. History **CLM**. |
| **Copy / news** | Lobby intro + scoring lines. News + roadmap card removed (deferred to the end of 26.7). No `SITE_VERSION` bump.                                                                         |

**Playtest round 1 (2026-11-07):**

| Feedback          | Change                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Answers need feel | `StageFeedbackFrame` wraps the video: wrong = shake + red ring + « −3 s », skip = shake + amber ring + « −5 s », found = green ring + pop + « Trouvé ! », clip EOF = dim red ring + « Raté ». Unkeyed wrapper (the `<video>` must not remount); one-frame reset replays back-to-back cues. Cues stay visible, without motion, under reduced motion. `timeAttack:budget` now carries `tax` and, on skip, `skippedSong`. |
| Recent titles     | `RecentTitlesStrip` under the reveal card (desktop right column): last 5 titles, found / missed / skipped. Reducer `recentTitles`, skips included.                                                                                                                                                                                                                                                                     |
| Clock confusion   | Centre ring, blurred/peek bottom bar, and reveal badge show the **run budget** (m:ss, red under 10 s), not the 90 s clip. Header clock removed (keeps « N trouvés »). Interpolation moved into `MatchCountdownOverlays`, so the page no longer re-renders every 250 ms.                                                                                                                                                |

**Playtest round 2 (2026-11-07, not committed yet):**

| Feedback                   | Cause → change                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pause broke the run        | Client never replayed the `<video>` after a mid-phase pause (only a new `round_start` did) → `useVideoPlayback({ resumeAfterPause })`, and a skip landing while paused stays silent until resume. Server never pushed the frozen budget on pause (stale clock, then a jump) → `timeAttack:budget` on pause. Resume clicks during the 3 s countdown stacked timers → guarded. Answers while paused ignored. |
| 3 « Salon introuvable »    | The solo `leave_room` on unmount (ghost-rooms fix) also ran on « Retour Lobby », whose lobby re-joins the same room → `keepRoomRef` set by return-to-lobby / cancel.                                                                                                                                                                                                                                       |
| Streak badge stuck on skip | A skip has no `round_reveal`, so the reset streak was never broadcast → `emitLobbyUpdate()` before the next round starts.                                                                                                                                                                                                                                                                                  |
| Recent titles              | More air (`mt-8`), `#N` number, cover thumbnail, type chip (OP1…), difficulty chip, enter animation for the newest row and exit animation for the oldest.                                                                                                                                                                                                                                                  |

**Playtest round 3 (2026-11-07, not committed):** recent-title rows compacted (cover, type and difficulty stay) and the right column is capped to the viewport, so the 6th row exits inside the card instead of under the screen. Medal bars raised from 2/3/4/5 to **4/6/8/10 found per minute** (3 min, medium, franchise → 12/18/24/30).

**Playtest round 4 (2026-11-07, not committed):** history rows slightly larger and no longer stretched to the screen bottom; next medal shown beside « N trouvés »; procedural found / wrong / skip / missed stings (`playAnswerSting`, respects volume and mute); escalating skip tax 5/7/9 s capped at 15 s (`taxMs` in `timeAttack:budget`); new advanced option `timeAttackReveal` (off = no 3 s reveal, result delivered through `roundResult` in `timeAttack:budget`).

**Playtest round 5 (2026-11-08, not committed):** solo lobby uses the Timer icon. The reveal badge counts the 3 s reveal, not the run budget. A skip uses that reveal when the option is on. `nextMedal` and `nextSkipTaxMs` are server-authoritative (heard-song difficulties, same as game over) and the skip button shows « Passer · −N s ». Medal bars eased from 4/6/8/10 to **4/5/7/9** per minute (3 min, medium, franchise → 12/15/21/27). Mid-game refresh keeps the room (15 s disconnect grace). Explicit « Quitter le salon » emits `leave_room`: the last human cancels the engine (clocks cleared, no persist) and `removeRoom` drops it.

**Round 7 (2026-11-08, `cd2daf7` + news cleanup):** small screens get `RecentTitlesPills` (last 5 titles, below `lg`). `ErrorBoundary` always logs to the console and reloads once per 30 s on a stale lazy chunk (`Failed to fetch dynamically imported module`, which was the admin "Une erreur est survenue"). Chrono and Vitesse news articles and roadmap cards were removed on purpose and will be written at the end of 26.7. Versus was still a design note here; it shipped later the same day (top of this file): disconnect keeps the clock, ties are found then heard (time left does not split them), Watched forbidden, 2–8 players, bots ranked but not winners.

**Playtest round 6 (2026-11-08):** solo lobby edit keeps the Standard / Contre-la-montre selector. Budget is a full-width slider, 1–5 min step 30 s. General-tab option `timeAttackPunitiveSkip` (default on) can freeze the skip tax at 5 s. Skip button reads `Passer −N s`.

**Next (historical):** this log's open items were closed the same day. Current next is at the top of this file.

### 26.7 — Vitesse (Standard typing modifier) (2026-09-16)

First slice of **26.7**. Not a 26.6.3 patch. Sprint lives on as Prisma `GameMode.SPRINT` history only.

| Item            | What changed                                                                                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Contract**    | `GameType = 'standard'`. `speedBonusEnabled` on `GameConfig`. Shared module `speedBonus.ts` (`isSpeedBonusEnabled`, podium +3/+2/+1). Event `speed:leaderboard`. |
| **Server**      | Settings normalize QCM/Mix/solo off. One-release lift of `gameType: 'sprint'` → standard + typing + flag. Persist `Match.mode = SPRINT` iff the modifier was on. |
| **Hub**         | Vitesse switch in Général (multi, typing only). `GameTypeSelector` hidden (single type). Badge STD + trophy + accent lightning.                                  |
| **In-game**     | `SpeedLeaderboard`, round history breakdown, game-over + profile history use the same badge.                                                                     |
| **Copy / news** | Lobby rules podium lines when the flag is on. News + roadmap card removed (deferred to the end of 26.7). Spec: `docs/game/speed-bonus.md`.                       |

**Next (historical):** Chrono playtest. Current next is at the top of this file.

### 26.6.2 — volume persist + header XP (2026-09-16)

Patch after **26.6.1**. Comfort prefs and the site-header chip were lying after a session. No `SITE_VERSION` bump.

| Item               | What changed                                                                                                                                                                                                                                                                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Volume / prefs** | Logged-in reload used the Auth `Profile` SELECT (`audioVolume` default **20**) and wrote that over `aniquizz-player-prefs-v2`. Account sync often never landed (`socket.connected` ≠ ready). A device snapshot now wins and is pushed with `subscribeWhenSocketReady`; `profile:prefs` ACK patches Auth. Guests with no stored prefs still hydrate from the account. |
| **Header XP ring** | The chip is `levelProgress(profile.xp)`. `level_up` used to `fetchProfile` while `persistMatch` was still in flight (stale row). XP without a level-up never refreshed. `game_over` now adds `xpEarned`; `level_up` applies the payload total. No Profile SELECT on those events.                                                                                    |

**Next:** pokédex found bar, heard/found/liked sources, Admin panel rework (rest of **26.7**).

### Audit — method

Not a version bump. Walk the product after 26.6, encode the rules that already bit us, then audit each remaining feature with the same prompt.

| Piece                   | What it is                                                                                                                                                                                                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Prompt**              | [`docs/agents/feature-audit.md`](./docs/agents/feature-audit.md) — French deliverable; 10 lenses (code, split, project rules, security, perf, logic, design/a11y, tests, **phone/responsive**, **SEO/alt/links**). Code/commits stay English.                        |
| **Earlier global pass** | 26.5 product-audit hardening (canvas `full-product-audit`, 10–11 Sept.): Mix scoring, `skip_round`, SongHistory RLS, votes, peek, join rate-limit, etc. Still recorded under 26.5 below. Daily / leaderboard / suggestions were audited in their own 26.4–26.6 work. |
| **This phase**          | Closed: quality gates (waves 1–2.6) · feature-audit prompt · Auth → Lists · leftover pass (`ceec1bf`). **26.6.1** shipped (`52ce827`). Current ship is **26.7**.                                                                                                     |
| **Parked**              | HIBP leaked-password                                                                                                                                                                                                                                                 |

**Feature queue:** Auth + Home ✅ → Hub ✅ → Game ✅ → Profile ✅ → Library ✅ → Settings ✅ → Admin ✅ → **lists** ✅ (P1 + P2) → leftover pass ✅ → **26.6.1** ✅. Post-26.6 SPA audit queue is empty. Current ship: **26.7**.

### Audit — quality gates ✅

Playbook and CI now match what `AGENTS.md` claimed. Shipped on `main` as `0b0685c` (ahead of origin until this push). Wave 2 remaining for toolchain: none. `jsx-a11y` recommended is **error**.

#### Wave 1

| Gate                       | What changed                                                                                                                                                                                                                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Playbook in git**        | Stopped ignoring `AGENTS.md`, `PLAN.md`, `PROGRESS.md`, `docs/agents/`. `.cursor/rules/` is tracked; the rest of `.cursor/` stays ignored. `SCHEMA-TARGET.md` and `docs/progress-archive/` stay local.                                                                                    |
| **Client `tsc`**           | `aniquizz-client` `typecheck` script (`tsc -p tsconfig.app.json --noEmit`). CI runs `pnpm typecheck` after Prisma generate. Wave 1 kept `strict: false`; wave 2.6 flipped it.                                                                                                             |
| **ESLint server + shared** | `eqeqeq` (null ignored), `no-explicit-any`, `no-floating-promises`. `requireAuth` / `guard` settle listener promises (Socket.io never awaits).                                                                                                                                            |
| **Zod mutators**           | `socketPayloads.ts`: `game:answer`, `update_room_settings`, `start_game`, `vote_pause`, `vote_skip`, `game:skip_round`, plus lobby create/join/kick/transfer/leave/toggle_ready. Invalid payload → generic `Requête invalide.` Settings patches still go through `normalizeRoomSettings`. |

#### Wave 2.1 — format

One mechanical Prettier pass, then the gate. No style debate in review.

| Gate                  | What changed                                                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **`.prettierignore`** | Keep generated trees out of the check: `graphify-out`, Playwright artefacts, `skills-lock.json` (plus existing `dist` / `data` / migrations). |
| **CI**                | `pnpm format:check` after the English-code check, before lint.                                                                                |
| **Baseline**          | `pnpm format` on `**/*.{ts,tsx,js,jsx,json,md}` so a clone is green.                                                                          |

#### Wave 2.2 — package boundaries

ESLint `no-restricted-imports` so a stray import fails CI instead of rotting the monorepo.

| Package    | Forbidden                                                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| **client** | `apps/server`, `aniquizz-server`, `@aniquizz/database`, `@prisma/client`, `express`, `socket.io` (use `socket.io-client`) |
| **shared** | `react`, `express`, Prisma, `@aniquizz/database`, Socket.io runtime (`socket.io` / `socket.io-client`)                    |
| **server** | `react`, `apps/client`, `aniquizz-client`                                                                                 |

Relative `../server` / `../client` paths are also blocked. `@aniquizz/shared` stays the only legal cross-app import. Zod remains allowed in shared.

#### Wave 2.3 — shared watch

The SPA aliases `packages/shared/src`; the server requires `dist/`. A sentence in AGENTS was not enough.

| Piece                   | What changed                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **shared `dev`**        | `tsc --watch --preserveWatchOutput` so `pnpm dev` rebuilds `dist/` on every edit. Shared `turbo.json` waits for `build` before watch (no two `tsc` on the same `dist/`). |
| **server `turbo.json`** | `dev` `dependsOn: ["^build"]` so nodemon starts after shared + database `dist/` exist.                                                                                   |
| **nodemon**             | Watches `packages/shared/dist` (500 ms debounce) and restarts the server.                                                                                                |
| **`pnpm dev:server`**   | `turbo run dev --filter=aniquizz-server --filter=@aniquizz/shared` so the watch runs with the server, not nodemon alone.                                                 |

#### Wave 2.4 — lovable-tagger

Dropped the Lovable `componentTagger` Vite plugin (`mode === 'development'` only) and the `lovable-tagger` dependency. Production build was already tagger-free.

#### Wave 2.5 — jsx-a11y warn

`eslint-plugin-jsx-a11y` recommended on the SPA, **warn** not error. CI stays green. Baseline: **14** `jsx-a11y` warnings (plus 27 existing react-refresh / exhaustive-deps).

| Rule                             | Count |
| -------------------------------- | ----- |
| `click-events-have-key-events`   | 3     |
| `no-autofocus`                   | 3     |
| `label-has-associated-control`   | 2     |
| `no-static-element-interactions` | 2     |
| `media-has-caption`              | 2     |
| `anchor-has-content`             | 1     |
| `role-has-required-aria-props`   | 1     |

Hottest files: `FriendsPanel`, `GameSidebar`, `PlayerCardBase`. Promote to error after a dedicated cleanup — not this pass.

#### Wave 2.6 — SPA strict + lint

Measured a global `strict: true` flip: **10** errors, all hub/game-over. Per-folder tsconfigs would have been weaker for the same work.

| Gate                    | What changed                                                                                                                                                                                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`tsconfig.app.json`** | `strict: true`, `noFallthroughCasesInSwitch: true`. `noUnusedLocals` / `noUnusedParameters` stay false.                                                                                                                                                                |
| **Fixes**               | Duplicate JSX `key` spreads (`SettingChipItem`); `franchise: string \| null` in the anime prefix index; `checkWatchedPoolLaunch` accepts `undefined` stats; dead `players: []` before spread on `lobby:joined`; solo `GameConfig` vs `RoomConfig` on `PlayConfigPage`. |
| **Client ESLint**       | `eqeqeq` (`null` ignore) + `@typescript-eslint/no-explicit-any` as **error** (0 new findings). `no-unused-vars` stays off.                                                                                                                                             |

### Audit — Hub P1 ✅ (2026-09-14)

Canvas: `hub-feature-audit`. No P0. Server still owns join/start. P1 + P2 + follow-ups are closed.

| Item                       | What changed                                                                                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Join while playing**     | Shared `isLobbyOpenForNewPlayers` / `isRoomListJoinable`. `lobby:join` rejects new players unless `waiting` (reconnects still allowed). Room list CTA is `EN COURS` / disabled — no fake spectate. |
| **Config F5**              | Intent (+ edit `roomId`) lives in `/play/create?intent=…`. Refresh keeps solo vs create vs edit. Edit without a room id does not `lobby:create`. Socket rejoin runs if already connected.          |
| **Host actions on touch**  | `HOVER_REVEAL`: kick/transfer (and add-friend) stay `opacity-100` unless `(hover: hover)`. 36px tap targets.                                                                                       |
| **Socket listener rebind** | Hub socket effect binds once (`[]`). Identity/players/navigate live in refs so `game_started` is not dropped when `gameStatus` flips to `starting`.                                                |

### Audit — Hub P2 ✅ (2026-09-14)

| Item                      | What changed                                                                                                                                                                                       |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Partition**             | Socket listeners live in `useLobbySocketBindings`. Lobby chrome split into header / roster / footer / dialogs. Controller ~447 lines; `MultiplayerLobby` ~363.                                     |
| **Copy**                  | `hubCopy.ts`: `Solo de {pseudo}`, `Réinitialiser`, password dialog copy. Watched offline uses vousvoiement (`Lancez-le`).                                                                          |
| **Prefetch / poll**       | `DailyQuizCard` uses `routeIntentHandlers` (pointerdown). Hub `get_home_stats` only on `/play` mode-select. Pool hooks depend on `difficultyKey` / `typesKey`.                                     |
| **Auth list + Zod**       | `requireAuth` on `get_rooms` / `lobby:subscribe_list`. Zod create/join/kick/transfer/leave/toggle_ready. `roomName` / `password` length caps. Join catch emits `Impossible de rejoindre le salon.` |
| **Join / kick policy**    | Shared `evaluateLobbyJoin` / `canKickFromLobby`. Invites never skip the password. New players blocked while playing; returning players reconnect.                                                  |
| **start_game rate limit** | `guard(..., RATE_LIMITS.startGame)` — 5 / 10s.                                                                                                                                                     |
| **Responsive / design**   | Lobby `h-dvh` + safe-area. Chat `h-40 sm:h-48`. Mode select `min-h-dvh`. Password dialog description is no longer a label duplicate.                                                               |
| **Tests**                 | Shared join/kick + Zod schemas; lobby integration (normalize, password+invite, playing, kick, guest list); RoomList EN COURS/COMPLET; PlayConfig intent; pool-hook keys; `lobbySocketPolicy`.      |

### Audit — Hub follow-ups ✅ (2026-09-14)

Same shape as Auth + Home follow-ups: leftovers after P2, not a new severity wave.

| Item                        | What changed                                                                                                                                                                                  |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Copy leftovers**          | Toasts, SEO `/play`, fallbacks `Invité` / `Joueur` / `Salon de jeu` live in `hubCopy.ts`. SEO uses vousvoiement (`Configurez votre partie…`).                                                 |
| **SourceSection deps**      | Fallback auto-off effects keep `update` in a ref so eslint `exhaustive-deps` is clean without re-running on an unstable callback.                                                             |
| **Friends home_stats**      | Bubble still fetches once on connect. Interval poll only on `/` or while the panel is open — not every 10s on `/play` lobby.                                                                  |
| **`game:skip_round` Zod**   | Same `roomIdInputSchema` as `start_game` / votes. Neighbour Game hole closed so the mutating-event list matches AGENTS. `returnToLobby` / `cancelGame` / `get_game_state` closed in Game P1.  |
| **Left for Game / parking** | Controller still ~447 lines (cap ~400). `GameConfigForm` / `SourceSection` at the limit. 14 `jsx-a11y` warns. Logged-in lobby QA (tool cannot fill credentials). Landscape / physical iPhone. |

### Audit — Game P1 ✅ (2026-09-14)

Canvas: `game-feature-audit`. No P0. Server still owns score / skip / cancel. P2 is closed in the next section.

| Item                  | What changed                                                                                                                                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Zod match events**  | `game:return_to_lobby`, `game:cancel`, `get_game_state` go through `roomIdInputSchema` + `parseSocketPayload`. Missing payload emits `Requête invalide.` instead of throwing in `requireAuth`.                                  |
| **Return membership** | `Room.playerReturnToLobby` no-ops unless `players.has(userId)` — outsiders cannot pollute `returnedPlayers`.                                                                                                                    |
| **F5 `/game`**        | Identity in `/game?roomId=`. `parseGameNavState` prefers the query, then `location.state`. Hub `game_started` navigates with `gamePath`. Missing/invalid id shows `MissingGameRoom` (link `/play`) instead of infinite loading. |
| **Tests**             | `gameNavState` query/state; `Room.playerReturnToLobby`; `parseSocketPayload(undefined)`; anticheat integration missing payload on sync/return/cancel.                                                                           |

### Audit — Game P2 ✅ (2026-09-14)

Canvas: `game-feature-audit`. Game audit is **closed** (P1 + P2). Do not start 26.7.

| Item                  | What changed                                                                                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vote rate limits**  | `vote_pause` / `vote_skip` / `game:skip_round` use `guard(..., RATE_LIMITS.vote)` — 8 / 5s.                                                                            |
| **Chat Zod**          | `chat:sendMessage` parsed with `chatSendMessageInputSchema` (roomId + trimmed content, max 200). Membership + mute unchanged.                                          |
| **Copy**              | `gameCopy.ts`: loading, leave dialogs, toasts, config badges. Vousvoiement tests.                                                                                      |
| **Partition**         | Pool stats → `poolStatsHandlers.ts`. MatchEngine bots / reveal / vote helpers extracted. `Game.tsx` leave dialogs + loading overlay split out.                         |
| **Socket rebind**     | `useGameSocket` match subscription deps `[roomId]`; `currentUserId` / `isSolo` live in refs (solo skip recovery still never runs in multi).                            |
| **Reducer tests**     | SYNC lobby `videoMode` fallback; peekWindow kept when a later sync omits it; GAME_STARTED client fallback.                                                             |
| **a11y (Game-owned)** | Sidebar toggle 44px; player rows / `PlayerCardBase` only interactive when a click handler exists; loading `h1`; `media-has-caption` documented skip on the music clip. |
| **Responsive (CSS)**  | Match shell `safe-area-inset-*`; answer column `overflow-y-auto`; game-over `min-h-dvh`. Video stage stays `max-h-[42vh]` on desktop (bare `landscape:` crushed it).   |
| **handleAction deps** | `useCallback` lists `actions` so exhaustive-deps is clean.                                                                                                             |

**Left over on purpose:** `MatchEngine.ts` (~954) and `Game.tsx` (~430) stay above the ~400 soft cap. Extracting `getSyncState` / finish+XP without touching that code is not worth the coupling.

**Not in this pass:** FriendsPanel / remaining jsx-a11y backlog · HIBP · 26.7 · physical iPhone.

### Audit — Game follow-up ✅ (2026-09-14)

Hub Zod on `lobby:create` / `lobby:join` capped `avatar` at 64 chars. Custom avatars are Supabase public URLs (~137 chars). Solo « Lancer la partie » emits `lobby:create` with `profile.avatar`, so every uploaded-avatar account got `Requête invalide.` before `start_game` ran — independent of room settings.

| Item             | What changed                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Avatar cap**   | `GAME_CONFIG.LIMITS.MAX_AVATAR_LENGTH` = 512. `createLobby` / `joinLobby` Zod use it. Tests: URL accepted, `userId` stripped, oversized rejected. |
| **Logged-in QA** | Blocked until this hotfix: guest `/game` still redirects to AuthModal. Pause/skip/F5/chat/iOS keyboard need a session after Render picks this up. |

### Audit — Game follow-up (layout) ✅ (2026-09-14)

P2 added `landscape:max-h-[min(28vh,11rem)]` on `VideoStage`. Tailwind `landscape:` is `(orientation: landscape)` — every desktop monitor matches, so the clip became a ~176px strip. Cap is now `max-h-[42vh]`, with a tighter `36vh` only when landscape **and** `max-height: 500px` (phone on its side). Safe-area + column scroll stay.

**Next:** Admin audit. Do not start 26.7.

### Audit — Profile P1 ✅ (2026-09-14)

Canvas: `profile-feature-audit`. No P0. Server still owns username / avatar URL / privacy writes / GDPR delete.

| Item                          | What changed                                                                                                                                                                                               |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Zod mutators**              | `update_profile_data`, `profile:update_prefs`, `profile:update_privacy`, `profile:delete_account` go through `socketPayloads.ts` + `parseSocketPayload`. Missing / empty / oversized → `Requête invalide.` |
| **Username cap**              | Server trims and caps at `MAX_USERNAME_LENGTH` (16). UI `maxLength` uses the same constant.                                                                                                                |
| **Rate limit**                | `update_profile_data` uses `guard(..., RATE_LIMITS.updateProfile)` — 8 / 10s.                                                                                                                              |
| **Public profile errors**     | `profile:get_public` failures emit `profile:error`. The public page no longer navigates home on `friends:error`.                                                                                           |
| **Privacy `everyone` invite** | Invalid `lobbyInviteAudience: 'everyone'` is rejected at Zod (no silent coerce).                                                                                                                           |

**Left for P2:** god files, copy isolation, guest returnTo, unbounded stats queries. **Not started:** 26.7. Library P1/P2 closed 2026-09-15.

### Audit — Profile P2 ✅ (2026-09-14)

Canvas: `profile-feature-audit`. Profile audit is **closed** (P1 + P2 + smoke). Do not start 26.7.

| Item                   | What changed                                                                                                                                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Partition**          | `Profile.tsx` is a thin page. Data in `useProfilePage`; chrome in `ProfilePageShell` / unavailable / avatar / username / own menu / pokédex / achievements stub / pinned row. Pinned-favorites dialog uses `usePinnedFavoritesDialog`. |
| **Copy**               | `profileCopy.ts` — vousvoiement (toasts, delete, pokédex, favorites).                                                                                                                                                                  |
| **Guest returnTo**     | `ProtectedRoute` stores a same-origin path (`authReturnTo.ts`). After login, `App` consumes it. `/profile` and `/play` deep links survive the auth modal.                                                                              |
| **Career queries**     | Match multi/solo/playtime via SQL (`profileMatchCareer.ts`). Daily career from Prisma aggregates + `summarizeDailyCareerFromAggregates` — no `findMany` of every finished match/attempt into Node.                                     |
| **Unavailable public** | Missing user id returns `unavailablePublicProfile` (no `computeRichStats` throw). Client shows `ProfileUnavailable`, does not navigate home.                                                                                           |
| **Tests**              | View-model, returnTo, copy, socket-ready, canonical strip; mutators / cascade / privacy unknown-id integration.                                                                                                                        |

**Not in this pass:** FriendsPanel jsx-a11y · HIBP · 26.7 liked-songs playlist (spec only in `PLAN.md`).

### Audit — Profile follow-up (logged-in smoke) ✅ (2026-09-14)

First audit domain walked signed-in in the browser (`admin_dev` on local Vite + server). Auth/Home/Hub/Game used guest UI, CSS viewports, and unit/integration tests. Hub parked "Logged-in lobby QA (tool cannot fill credentials)". Game logged-in pause/skip/F5/chat is still open.

Socket.io does not auto-reconnect after `io server disconnect`. A same-tab overlapping handshake (`connect` → `session_replaced` → kill) dropped `profile:get_stats` / `friends:list` / `profile:get_public` on the dying socket. Stats stayed on `INITIAL_OWN_PROFILE_STATS` (pokédex « Total disponible : 0 ») while XP in the header still came from Auth.

| Item                   | What changed                                                                                                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Settle + reconnect** | `subscribeWhenSocketReady` waits 80 ms after `connect` and emits only if still connected. `registerSessionReplacementReconnect` calls `connect()` for same-tab ghosts. Feature hooks never own handshake. |
| **Friends spinner**    | Snapshot request on the live socket; 8 s timeout clears `loading` if `friends:state` never arrives.                                                                                                       |
| **Canonical leftover** | Static `index.html` canonical is `/`. `SeoHead` + `stripUnmanagedCanonicalLinks` leave a single `https://aniquizz.com/profile` (Helmet `data-rh`).                                                        |
| **Browser**            | Own `/profile`: pokédex denominator 3002, friends list (not infinite spinner). Unknown UUID: « Profil indisponible » without home redirect. `/play` → solo config still works signed-in.                  |

**Next:** Admin audit. Optional later: Hub/Game logged-in smoke with the same test account. Do not start 26.7.

### Audit — Library P1 ✅ (2026-09-15)

Canvas: `library-feature-audit`. No P0. Identity stays JWT `userId`. Browse stays HTTP (`optionalAuth` / `requireRole`). Server still owns likes / pins / playable `COMPLETED`.

| Item                 | What changed                                                                                                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Deep-link page**   | `nextDebouncedLibraryQuery` only `setPage(1)` when the trimmed `q` actually changes. Initial query is set from the URL (no 300 ms wipe). Smoke: `/library?view=songs&page=3` stays page 3, `aria-current` 3.                         |
| **Likes race**       | `mergeLikedIdsFromServer` keeps in-flight optimistic ids. GET `/likes/ids` errors no longer empty the set. `resolveSongLikedState` does not fall back to `initialLiked` while a toggle is pending. Undo re-likes via `likeSong`.     |
| **Personal filters** | Shared `libraryBrowseNeedsActor`. Client waits `authReady` before fetching liked/discovered. Without an actor the server returns an empty page (not the 3002-song catalogue). Guest `?liked=liked` drops the filter after authReady. |
| **Skip link**        | Library `<main id="main-content" tabIndex={-1}>`. Skip « Aller au contenu principal » focuses the catalogue.                                                                                                                         |

**Left for leftover P2:** (closed 2026-09-15 follow-up) nested cap, unlike COMPLETED, 429 likes, prerender copy, phone viewport. **Not started:** 26.7.

### Audit — Library P2 ✅ (2026-09-15)

Canvas: `library-feature-audit`. Library audit is **closed** (P1 + P2 + logged-in smoke). Do not start 26.7.

| Item                 | What changed                                                                                                                                                                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Copy / i18n**      | Remaining FR strings in `LIBRARY_COPY` (`retry`, `backHome`, pagination, preview Pause/Fermer, `filtersAria`, `animeSongCount`, `typeInsert`, `emptyPersonalHint`). `HTTP_AUTH_ERROR.missingBearer` in French. Dialog close: `Fermer`.                                                                                   |
| **Partition**        | URL parse / debounce / `pageHref` in `libraryBrowseParams.ts`. Hook ~407 lines (was 421). `libraryTree` popularity no longer loads every franchise in JS (~409). `routes/library.ts` ~351. TreeView / Filters stay under the soft cap.                                                                                   |
| **Popularity SQL**   | Tree `sort=popularity` uses `Franchise.maxPopularity` `orderBy` + skip/take. Nested songs capped at `MAX_NESTED_SONGS_PER_ANIME` (24) with honest `songCount` + « N sons de plus » link.                                                                                                                                 |
| **Likes read / ids** | `library:read` rate limit on GET likes/ids and pinned. `getLikedSongIds` filters `COMPLETED` and caps at `MAX_LIKED_IDS` (5000). Pin of a song that is not liked → `NOT_FOUND` → HTTP 400.                                                                                                                               |
| **A11y / UX**        | Like `sm` target 36px (`h-9`). Pagination page numbers are real `/library?...` hrefs. Drawer chrome uses `bg-background`. INSERT chip in type filters.                                                                                                                                                                   |
| **SEO**              | `stripUnmanagedSeoMeta` drops leftover Home description / og:title. `collectionPageJsonLd` on `/library`. Description = `LIBRARY_COPY.heroSubtitle`.                                                                                                                                                                     |
| **Tests**            | Shared `libraryBrowseNeedsActor` + `capNestedSongs`. Client debounce/page href + likes merge + SEO strip + prerender copy ≡ heroSubtitle. Server empty personal browse. Integration: guest liked empty, 401 FR, JWT liked-only, unknown like 404, pin-not-liked 400, nested cap, unlike non-COMPLETED 404, PUT like 429. |

**Browser (admin_dev, localhost:8083):** page=3 holds; skip focuses `#main-content`; like stays « Retirer des favoris » after ~2.6 s; `/library?liked=liked` shows 4 songs (not 3002). Guest like still opens AuthModal. Follow-up: One Piece nested list caps at 24 + « 28 sons de plus »; PUT like burst → 429 `Trop de requêtes.` ; 390×844 overflowX false, like 36px, first anime row ~666px (was below the fold); landscape 700×400 overflowX false. Compact hero + hide stats under `md`.

**Not in this pass:** jsx-a11y backlog · HIBP · 26.7 · physical iPhone (emulation only). Prod prerender `/library` still has the pre-inserts sentence until the next client deploy.

### Audit — Library follow-up (animeId, row hit, prerender, like, virt) ✅ (2026-09-15)

Canvas: `library-feature-audit`. Nested cap 24 stays. Do not start 26.7.

| Item                     | What changed                                                                                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **See-all `animeId`**    | `libraryAnimeSongsHref(id)` → `/library?view=songs&animeId=N`. URL builder prefers `animeId` over `q`. Typing a new search clears the id. Songs page size 96 for one anime (`LIBRARY_ANIME_SONGS_PAGE_SIZE`). |
| **Anime row hit target** | Vue Anime: whole header is the expand button (`min-h-11`, ~768×65). Tree already had a full-width row; added `aria-label` + `min-h-11`.                                                                       |
| **Prerender from copy**  | `scripts/library-copy.mjs` reads `heroTitle` / `heroSubtitle` from `LIBRARY_COPY`. `prerender-routes.mjs` no longer duplicates the sentence.                                                                  |
| **Concurrent like**      | `createMany({ skipDuplicates: true })` then increment `likeCount` only if inserted. No P2002 on overlapping PUT.                                                                                              |
| **Virtual songs view**   | `LibrarySongsGrid` uses `VirtualScroll` (threshold 12, `min(70dvh, 48rem)`). Tree still caps nested songs at 24.                                                                                              |

**Browser:** One Piece row click expands. See-all href `/library?view=songs&animeId=21`. Songs view: 52 found, no `q`, ~11 DOM rows (virtualized). Integration: `GET /library/songs?animeId=` only that anime; likes 429 suite still green.

**Next:** Admin audit. Do not start 26.7.

### Audit — Settings P1 ✅ (2026-09-15)

Canvas: `settings-feature-audit`. Overlay, not `/settings`. Identity stays JWT `userId`. Prefs = `profile:update_prefs` + localStorage v2. Privacy = `profile:update_privacy` (Zod). No P0.

| Item                        | What changed                                                                                                                                                                                                                                                            |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Guest login keeps local** | Guest → account no longer hydrates the profile snapshot over this device’s comfort prefs. `wasGuestRef` / `keepLocalOnAccountRef` / `skipAccountHydrateRef` push local (`profile:update_prefs`) instead. Test: guest volume 70 + mute vs account 20 → stay 70 and sync. |
| **Prefs ACK**               | `pending` stays until `profile:prefs`. Sync/rate-limit `error` rolls back to `lastAcked` (except while still pushing guest-local) and toasts `SETTINGS_COPY.prefsSyncError`.                                                                                            |
| **Friend-request Zod**      | Legacy `friends:set_privacy` parses `friendPrivacyInputSchema` (`allow: z.boolean()`, fail-closed). Empty payload no longer re-opens requests. UI no longer emits that event (see follow-up).                                                                           |

### Audit — Settings P2 ✅ (2026-09-15)

| Item              | What changed                                                                                                                                                                                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Copy / i18n**   | Remaining FR chrome in `SETTINGS_COPY` (open/close/panel, legal, Annuler, sign-in CTA). Match `GameTopBar` aria-label uses the same open string.                                                                                              |
| **A11y**          | FAB `role=dialog` + `aria-modal` when open. `cycleTabWithin` traps Tab/Shift+Tab. Mute `h-9 w-9` (36px). Tabs `h-12`. `useMotionReduced` extracted (clears react-refresh on the provider). PrefVolumeVideo caption eslint same as VideoStage. |
| **FAB surface**   | One `FloatingSettingsButton` in `App.tsx`. Removed per-page FABs (Home, Hub, Profile, PlayJoin, ProfileUnavailable). `suppressFloatingSettings` on `/game` and DailyPlay so the match/daily overlay keeps its own panel.                      |
| **Guest CTA**     | `SettingsSignInHint` opens AuthModal from Général (copy already said to sign in).                                                                                                                                                             |
| **Safe-area**     | FAB `bottom/right: max(1.5rem, env(safe-area-inset-*))`. Panel `max-h` accounts for the header on short landscape.                                                                                                                            |
| **Privacy ACK**   | `profile:privacy` + `error` + 8 s timeout; toast + `refreshProfile` on failure.                                                                                                                                                               |
| **Rate limit**    | `RATE_LIMITS.updatePrefs` 24 / 10 s (700 ms debounce ≈ 14 emits).                                                                                                                                                                             |
| **Single import** | `SettingsPrivacySection` one React import.                                                                                                                                                                                                    |

### Audit — Settings follow-up (privacy unify, toaster, smoke) ✅ (2026-09-15)

| Item                      | What changed                                                                                                                                                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`allowFriendRequests`** | Settings Social + profile « Demandes » emit `profile:update_privacy` only. Deleted `SettingsFriendRequestsRow`. `profile:update_privacy` also pushes `friends:state` so FriendsPanel stays in sync. `friends:set_privacy` stays a Zod server alias and emits `profile:privacy`. |
| **Toaster vs FAB**        | Sonner `offset` / `mobileOffset` `{ bottom: 96 }` so toasts sit above the 56px FAB.                                                                                                                                                                                             |
| **Tests**                 | Shared `friendPrivacyInputSchema` fail-closed. Client `cycleTabWithin` wrap. Integration: `profile:update_privacy` patches `allowFriendRequests`.                                                                                                                               |
| **Docs**                  | Client CONTEXT: UI must not emit `friends:set_privacy`. Server CONTEXT + AGENTS: alias remains Zod-parsed.                                                                                                                                                                      |

**Browser (admin_dev, localhost:8080 + API :3001):** guest volume 40 survives login (slider `aria-valuenow` 40). Tab from « Fermer les paramètres » wraps to Général (`wrapped: true`). Hide « titres favoris » → own profile **Masqué**; guest `GET /library/users/00000000-0000-4000-8000-000000000001/favorites` `{ visible: false }`. Restored public favorites after the check.

**Not in this pass:** jsx-a11y backlog · HIBP · 26.7 · physical iPhone (emulation only).

**Next:** Admin audit. Do not start 26.7.

### Audit — Admin P1 ✅ (2026-09-15)

Canvas: `admin-feature-audit`. HTTP `/admin/*`, not a socket channel. Identity stays JWT `userId`. No P0. P2 (god files, copy, rate limit, a11y) not started.

| Item                     | What changed                                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Owner lock on role**   | `PATCH /admin/users/:id/role` now calls `guardProtectedTarget` (same as mute/ban/kick). Self-role stays 400.                                                                     |
| **Confirm before PATCH** | Role `<select>` opens the existing AlertDialog (`Changer le rôle de … ?`). Controlled value snaps back until confirm.                                                            |
| **Tests**                | Unit `isProtectedProfile` (kirikou). Integration: self 400, kirikou 403, disposable USER→MODERATOR 200 then delete. Client: select does not call `setRole` until pending action. |
| **Docs**                 | `docs/admin/moderation.md` — role change is an owner-protected action.                                                                                                           |

**Browser (admin_dev):** artus USER→MODERATOR → dialog → Annuler, still USER. Kirikou ADMIN→USER → Confirmer, still ADMIN (403).

**Next:** Admin P2 if asked. Do not start 26.7.

### Audit — Admin P2 ✅ (2026-09-15)

Canvas: `admin-feature-audit`. Admin audit is **closed** (P1 + P2). Do not start 26.7.

| Item                         | What changed                                                                                                                                                                                                         |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Self mute/ban/disconnect** | Server 400 `Vous ne pouvez pas appliquer cette action à votre propre compte.` UI already disabled mute/ban; disconnect is now disabled for `isSelf`. Mute integration tests mute a disposable player, not admin_dev. |
| **Rate limit + bulk cap**    | `/admin` staff routes consume `HTTP_RATE_LIMITS.adminStaff` (90/min per JWT). `POST /catalogue/songs/bulk` `ids.max(200)`. `claim-admin` is not in that bucket.                                                      |
| **Owner emails / claim**     | `PROTECTED_ACCOUNT_EMAILS` CSV in env (username `kirikou` stays in code). `ALLOW_DEV_CLAIM_ADMIN=true` required with `NODE_ENV !== production` for first-admin bootstrap.                                            |
| **Partition**                | `adminRoutes` split (user/room/catalogue/stats/playlist/dev/daily + `adminHttp`). `adminService` split (user/stats/catalogue). Client: `UsersPagination`, `StatsMatchesChart`, `adminCopy`.                          |
| **Copy / tokens / a11y**     | `adminCopy.ts` (Mute→Muet, In game→En partie, Dev Tools→Outils dev, PENDING/EASY labels). Chart fills `hsl(var(--primary))`. `DailySongSearch` `aria-selected`; room chips keyboard; Dev Tools switch labelled.      |
| **Nav / SEO / polls**        | Header Admin is a real `Link` (min 36px). Tabs `?tab=` allowlist. Users list starts `loading`. Users/Stats/Rooms polls pause when `document.hidden`. Banned/muted counts folded into `listUsers`.                    |
| **Errors / SEO**             | Removed unused `GET /me` + `adminApi.me`. French generic admin errors. Staff `SeoHead` description; unmanaged JSON-LD stripped on `noindex`.                                                                         |

**Browser (admin_dev):** `/admin?tab=users` — Header Admin is a `Link`; Retour accueil is a `Link`; self mute/ban/disconnect disabled; labels Muet / Bannir / Outils dev. Tabs write `?tab=rooms|stats|dev`. Meta description is staff copy; JSON-LD count 0. Switch « Boucle (soak) » labelled. No mute/ban/reset/seed.

**Next:** Staff operator console (audit journal, repair queue, spectator). Do not start 26.7.

### Admin — staff operator console ✅ (2026-09-15)

Follow-up to the Admin audit (P1 + P2). Do not start 26.7.

| Item                 | What changed                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Journal d’audit**  | `StaffAuditLog` (mute / unmute / ban / unban / rôle / déconnexion). `GET /admin/audit`. Tab Journal. Usernames snapshotted; RLS server-only.                       |
| **File catalogue**   | `GET /admin/catalogue/repair` — ERROR, vidéo manquante (PENDING/PROCESSING/SKIPPED), lock oublié (son non locké sous parent locké). Clic → `?tab=catalogue&song=`. |
| **Spectateur salon** | `GET /admin/rooms/:id` + clip (videoKey, offset) + scores. Dialog lecture seule, sans join socket.                                                                 |
| **MODERATOR borné**  | Catalogue PATCH/bulk/anime/franchise writes → ADMIN. UI: pas d’édition catalogue, pas de Reset (déjà ADMIN). Playlists / daily / dev déjà masqués.                 |
| **Recherche UUID**   | `listUsers` exact id (filtre ignoré). Placeholder « pseudo, email ou identifiant ». Journal → clic cible ouvre `?tab=users&user=`.                                 |

**Browser (admin_dev):** Journal lists mute/role from tests; catalogue « À réparer » (2 missing video) → `?song=11215` focuses Pride of Tomorrow; users `?user=` UUID returns only admin_dev. Spectateur not clicked (0 live rooms). No mute/ban/reset/seed.

### Audit — Game in-match smoke ✅ (2026-09-15)

Logged-in `admin_dev` on local Vite `:8080` + API `:3001`. Closes the pause / skip / F5 hole left after Game P2. Canvas: `game-feature-audit` (smoke also copied on `lists-feature-audit`).

| Result    | What                                                                                                                                                                                                  |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pause** | PASS — guessing vote → « Pause en fin de round » → Reprendre overlay → next guessing.                                                                                                                 |
| **Skip**  | PASS — reveal « Suivant » `vote_skip` 13:27:47 UTC round 10 → 11 (`Toilet-bound Hanako-kun` → `Kemono Jihen`).                                                                                        |
| **F5**    | PASS — reload `/game?roomId=BF11UO` restored round 12/20 guessing.                                                                                                                                    |
| **Chat**  | PARTIAL — solo has no sidebar (by design). Lobby + 1 bot (`DEDZJZ`): « smoke chat lobby » + `chat:sendMessage`. In-match Chat tab opened; send not confirmed (match ended).                           |
| **Note**  | JWT ~1 h: SPA still showed logged-in while socket got `Rejected socket with invalid token`. Relogin + Home settle required before `lobby:create`. Socket.io does not auto-reconnect after disconnect. |

Do not start 26.7.

### Audit — Lists (findings only) ✅ (2026-09-15)

Canvas: `lists-feature-audit`. No P0. **No patch** until asked. Identity stays JWT `userId`. Status on Profile usernames + in-memory AniList/MAL caches (`PlayerAnimeList` unused at runtime). Overlay Paramètres → Compte, not `/settings`.

| Sev | Finding                                                                                                                                                                                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | `lists:link` / `set_active` / `refresh` / `unlink` have no Zod `parseSocketPayload`. Username after normalize is uncapped (`Profile.anilistUsername` / `malUsername` are unbounded `String`). Same class as pre-Settings `friends:set_privacy`.                                     |
| P2  | `verifyAnilistUser` / MAL `unverified` still persist a link. `listHandlers.ts` 448 lines. Tu vs vousvoiement. `ListsContext` skips `subscribeWhenSocketReady`. `get_status` drops `animeCount`. Dead `PlayerAnimeList`. Watched pool `requireAuth` without `RATE_LIMITS.poolStats`. |

**Browser (admin_dev):** AniList stays unlinked after fake username `aniquizz_no_such_user_xyz`. MAL `Hugo_ae` sync 15:42:39 → 196 catalogue animes (254 MAL entries). Own `/profile` badge `Hugo_ae · Source active`. First Watched after `/play` nav: false « serveur :3001 » (`session_replaced`). Retry: **129 sons / 196 animes**, Lancer enabled. 390×844 and 700×400: `overflowX` false; list buttons 36 px. Did not unlink `Hugo_ae`. No dual-link `set_active`.

**Follow-up:** P1 + P2 closed in the next two sections. Do not start 26.7.

### Audit — Lists P1 ✅ (2026-09-15)

Canvas: `lists-feature-audit`. No P0. Identity stays JWT `userId`. Overlay Paramètres → Compte, not `/settings`.

| Item             | What changed                                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Zod mutators** | `listLinkInputSchema` / `listProviderOpInputSchema` in `socketPayloads.ts`. Handlers `parseSocketPayload` on `lists:link` / `set_active` / `refresh` / `unlink`. Invalid → generic `Requête invalide.` |
| **Username cap** | Raw input ≤ 200 (`MAX_WATCHLIST_USERNAME_INPUT_LENGTH`, MAL URL paste). Normalized handle ≤ 64 (`MAX_WATCHLIST_HANDLE_LENGTH`) before Prisma. Dialog `maxLength` 200.                                  |
| **AGENTS**       | Mutating-event list includes `lists:link` / `set_active` / `refresh` / `unlink`.                                                                                                                       |
| **Tests**        | Shared: URL paste, bogus provider, oversized username/`requestId`. Integration: invalid `lists:set_active` does not write.                                                                             |

**Next:** Lists P2 (closed in the next section). Do not start 26.7.

### Audit — leftover pass (a11y error, PlayerAnimeList, splits, chat, lists) ✅ (2026-09-15)

Follow-up after Lists P1/P2. Do not start 26.7. Identity stays JWT `userId`.

| Item                | What changed                                                                                                                                                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **jsx-a11y error**  | Client plugin recommended is `error`. Pagination renders `{children}`; FriendsPanel `Demandes` uses `aria-labelledby` + Switch (no native `<label>` wrap); add-friend and answer inputs focus via ref, not `autoFocus`.             |
| **PlayerAnimeList** | Dropped from Prisma schema, seed/reset scripts, GDPR docs. Migration `20260915180000_drop_player_anime_list` applied on Supabase (`migrate status` up to date). Lists stay on Profile usernames + in-memory caches.                 |
| **File cap**        | `MatchEngine.ts` 292 lines (`matchEngineStart` / `Round` / `Finish` / `Sync`). `Game.tsx` 101 lines; logic in `useGamePage.ts` (336).                                                                                               |
| **Chat**            | Server echoes `chat:message` to the sender (`socket.emit` + `socket.to`); membership miss returns a French `error`. Client optimistic local row + merge/dedupe (GameSidebar + LobbyChat). Integration: echo UUID + reject `ZZZZZZ`. |
| **Lists pool**      | `lists:set_active` and `lists:unlink` emit `watched:list_changed` so Hub refetch uses the new active source. Integration: dual-link switch in a lobby notifies the pool; unlink MAL falls back to AniList.                          |

**Browser (`admin_dev`, :8080):** Compte still shows AniList **Non lié** / MAL `Hugo_ae · Source active`. AniList link `Hugo_ae` did not persist (handle is not an AniList user). Hub Watched with the existing session hit `Rejected socket with invalid token` then the vousvoiement offline card. Logout succeeded (fresh-JWT path); password fill in the login modal was not automated. Relogin is needed locally. Dual-link + unlink + pool notify are covered by integration tests with a fresh token. Watched MAL `Hugo_ae`: 254 entries → 196 catalogue animes.

**Next:** Relogin on :8080 if you were logged out. `pnpm db:generate` if the Prisma engine was locked by `pnpm dev`. **26.6.1** shipped; next is **26.7**.

### 26.6.1 — shipped (2026-09-15)

`52ce827` on `main`. Kickoff paste: [`docs/agents/kickoff.md`](./docs/agents/kickoff.md). No news / no `SITE_VERSION` bump.

| Item                 | Status                                                                                                                                                                                                                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Answer-type icon** | ✅ Lucide on the Standard reveal bubble (green/red), from `GamePlayer.answerType` at reveal only. Guessing Check badge stays type-free. Sprint reuses `PlayerCard` → same bubble.                                                                                                                  |
| **Reveal duration**  | ✅ `revealDurationSeconds` / `revealDurationMs` in shared (`min(guess, 15s)`, floor 1s). Wired in `matchEngineRound`, `matchEngineSync`, `PlaylistBuilder.pickStartTime`, `estimateMatchMinutes`. Removed leftover `GAME_CONFIG.TIMERS.GUESS_REVEAL` (fixed 10s). Daily quiz clock stays separate. |
| **Home / menus**     | Dropped. Tried and reverted; not shipped.                                                                                                                                                                                                                                                          |

**Next ship:** **26.7** — pokédex found bar + heard/found/liked sources + **Admin panel rework**.

### Audit — Lists P2 ✅ (2026-09-15)

Canvas: `lists-feature-audit`. Lists audit is **closed** (P1 + P2). Do not start 26.7. Do not drop Prisma `PlayerAnimeList` in this pass.

| Item                        | What changed                                                                                                                                                                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Persist only `exists`**   | `listLinkRejectMessage`: `unverified` / `not_found` / `unconfigured` → `lists:error`, no Profile write. AniList JSDoc matches.                                                                                                                               |
| **Partition**               | `listHandlers.ts` 289 lines. Extracted `listLinkVerify.ts`, `listPublish.ts` (queue, sync, publish).                                                                                                                                                         |
| **Vousvoiement**            | Server: « Liez… », « Vérifiez… », « Un pseudo est requis. ». `SETTINGS_COPY` listServerOffline/Timeout. Hub `PLAYLISTS_COPY.loadErrorOffline`.                                                                                                               |
| **`get_status` counts**     | `peekCachedCatalogues` (AniList gate + `peekMalListCache`) — no extra remote fetch. Both providers can show `animeCount`.                                                                                                                                    |
| **Reconnect / a11y / pool** | `ListsContext` waits `subscribeWhenSocketReady`; spinner clears if `!connected && !active`. Watched offline only if `!connected && !active`. `guardSilent` + `RATE_LIMITS.poolStats` on watched + catalogue. Watchlist dialog `Label` + `DialogDescription`. |
| **Parked**                  | `PlayerAnimeList` still unused at runtime — drop later, not a P1.                                                                                                                                                                                            |

**Browser (admin_dev, :8080 + :3001):** Compte — AniList stays **Non lié** after `aniquizz_no_such_user_xyz`; dialog `Pseudo` + hint. MAL `Hugo_ae · Source active`. Did not unlink. Did not click Synchroniser. Hub Watched after `/play/create?intent=solo`: true socket-offline (JWT stale), vousvoiement « Lancez-le avec pnpm run dev », Lancer disabled — not the false `session_replaced` alert. Relogin for a live pool count was not done in this pass.

**Next:** Post-26.6 feature-audit queue is empty. Do not start 26.7.

### Audit — logged-in smoke Auth + Home + Hub + Game (2026-09-14)

Canvas: `auth-hub-game-smoke`. Account `admin_dev` on local Vite + server. Feature-audit prompt lens 10 (smoke e2e) added in `docs/agents/feature-audit.md`.

| Result      | What                                                                                                                                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **OK**      | Logout → AuthModal. Guest Jouer → login → `/play`. News, Admin, settings, friends bubble, Home 390px + 700×400, join list, F5 `intent=create`.                                                                         |
| **P1**      | Hub « Créer le salon » / « Lancer la partie » stay on the form. No server `lobby:create`. Catalogue pool stuck on Analyse…. Same ghost-socket class as profile stats; Hub hooks do not use `subscribeWhenSocketReady`. |
| **Skipped** | In-match pause / skip / F5 / chat — never reached `/game`.                                                                                                                                                             |
| **P2**      | Skip link click hit the fixed header. Pool a11y “son s”. Profile carousel pages all `aria-current`.                                                                                                                    |

### Audit — Hub logged-in P1 + P2 hotfix ✅ (2026-09-14)

Same ghost-socket class as profile stats. Hub pool hooks and lobby mutators now wait `subscribeWhenSocketReady` / `onceWhenSocketReady` (80 ms settle, no `connect()` from Hub). Skip link is `fixed z-[200]` (not `sr-only` under the header). Pool card hides the unit while the count is `…`. Carousel dots use `aria-current="page"` only on the active page.

Do not start 26.7. Next: Admin audit (or Game logged-in pause/skip/F5/chat after a match actually starts).

### Audit — Auth + Home ✅ (2026-09-14)

Canvas: `auth-home-feature-audit`. No P0. Scores after fix: Auth security/logic 8.5 · Home perf/design 8.5 · tests 7.5. Already industrial (kept): JWT `getUser`, Prisma role/ban, guest vs `INVALID_TOKEN` vs `BANNED`, RLS Profile own, `SeoHead` + JSON-LD + prerender, Ko-fi `noopener`, SkipLink, design tokens.

#### P1

| Item                    | What changed                                                                                                                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Profile fetch race**  | `createProfileFetchGate` in `profileFetchGate.ts`. Generation counter; skip duplicate SELECT. `TOKEN_REFRESHED` must not refetch/retry.                                                                                                           |
| **Header skeleton**     | `headerAuthSlot`: `'loading' \| 'profile' \| 'degraded' \| 'sign-in'`. Failed Profile SELECT no longer looks like logged-out. `/profile` own-load failure has retry UI.                                                                           |
| **Socket display name** | `resolveAuthenticatedUsername` / `resolveLobbyUsername` in `displayUsername.ts`. `authMiddleware` loads `username`; rename updates `socket.data.username`. Authenticated lobby **ignores** the client-sent username. Identity stays JWT `userId`. |
| **Home short viewport** | Outer `h-[100dvh] overflow-hidden`; `<main>` `flex-1 min-h-0 overflow-y-auto`; inner `my-auto`. Header stays `fixed` (`pt-16`). Short / landscape can reach CTAs and news.                                                                        |

#### P2

| Item                  | What changed                                                                                                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Home news bundle**  | `newsTypes.ts` + slim `latestNewsPreview` (no `content`) so eager `/` does not pull `newsData.ts`. `NewsSection` reads the preview only.                                                                                                          |
| **Dead badge**        | Deleted `HomeNewBadge.tsx` and `.home-new-badge*` CSS.                                                                                                                                                                                            |
| **Home CTAs + news**  | Copy in `HOME_COPY`. Hero CTAs and news cards are `<Link>` via `Button asChild` (middle-click). `findHomePlayCta` prefers `a[href="/play"]` (shell dismiss still needs Jouer ≥ 56px, flex, non-transparent bg).                                   |
| **SuspensionBadge**   | `setInterval` only while ban/mute is active.                                                                                                                                                                                                      |
| **Passwords**         | Shared `isPasswordValid` in `passwordPolicy.ts`. AuthModal uses `PasswordField`. Signup validates full complexity, not HTML `minLength={8}` only.                                                                                                 |
| **Auth errors**       | `mapAuthErrorMessage` — never return raw English Supabase strings.                                                                                                                                                                                |
| **`/reset-password`** | `resolveResetPasswordAccess`: a normal logged-in visit → `already-signed-in` (go to `/profile`), not the recovery form without the current password. Module-level `passwordRecoverySignal` in `supabase.ts` so `PASSWORD_RECOVERY` is not missed. |

#### Follow-ups (after P1/P2)

| Item                      | What changed                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Single-source teasers** | `allNews` is canonical. `scripts/news-teasers.mjs` (`pnpm --filter aniquizz-client sync:news`) writes `newsPreview.ts` and patches `index.html` app-shell (version + two cards, `<!--app-shell-news-->` markers). Vite plugin runs on `dev`/`build`; prerender `/news` uses the same parser. Test: preview ≡ `allNews.slice(0, 2)` and `sync:news --check`. For v26.7: add the article, bump `SITE_VERSION`, run `dev` or `sync:news`. |
| **Honest degraded chip**  | Profile SELECT failure: no XP conic ring, no fake level 1. Label « Profil indisponible » (dashed border). Session name is avatar initials only. Click retries and opens `/profile`.                                                                                                                                                                                                                                                    |
| **AuthModal copy**        | Titles, toasts, fields, switch, legal strings live in `authCopy.ts` (`AUTH_COPY.modal.*`).                                                                                                                                                                                                                                                                                                                                             |
| **Touch prefetch**        | `routeIntentHandlers`: `pointerenter` + `focus` + `pointerdown` on Home CTAs (Jouer also warms `dailyApi.today()`). `warmLikelyRoutes` still idles play + profile.                                                                                                                                                                                                                                                                     |

**Not in this pass:** Hub audit · jsx-a11y backlog · HIBP · 26.7.

**Next:** Hub feature audit with the French prompt (phone + SEO lenses). Do not start 26.7.

### 26.6 — Quiz du jour ✅

Five globally identical songs per Paris day. Not a `Match`: no `gamesPlayed` / wins / guesses / win streak. Heard clips upsert `SongHistory` (pokédex). Doc: `docs/game/daily-quiz.md`.

| Surface             | What shipped                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Contract**        | QCM, precision anime, one official attempt. Play clock is **per round** (15s guess + 15s reveal), not a 15-minute budget. Leave / refresh / tab close **forfeits** remaining rounds (no resume). `GET /daily/today` does not start the next song. Midnight `Europe/Paris`. Launch **#1 = 2026-09-15**. No medals, no match points, no share card.                                                                                                                                                                                                                                                                                  |
| **Score**           | Found `/N` (usually `/5`). Recap victory from 3 found (`DAILY_WIN_MIN_CORRECT`). Ranking: correct desc, then cumulative response time (`1-2-2-4`). Daily has no points.                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Streak / XP**     | Dedicated `DailyPlayerStats` (including `0/5`). XP once: `3` × active songs + `12` per correct + `20` on victory + `10` perfect (15 at 0/5, 105 at 5/5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **Public**          | `/daily` landing (rules, streak, leaderboard before play), QCM on `StandardGameLayout`, reveal likes (catalogue id, same `SongLikeButton` as solo/multi), recap, profile history merge (`kind: 'daily'`).                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Play loop**       | HTTP only. `GET /today` does not return a playable round. Guessing never leaks title/anime. Player may change the QCM until the visual 15s (Standard margins). Clip start is random (`guess + reveal + 2s` tail).                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Generation**      | Rolling 14-day horizon. Mix 2 easy / 2 medium / 1 hard, OP/ED 3+2 alternating, popularity bands, franchise uniqueness + lookbacks, documented relaxation. Slim OP/ED pool cached ~15 min.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Admin**           | Horizon review. Replace song. Shuffle: uniform **franchise** then OP/ED, downweight high AniList popularity (not the first catalogue ids). « Nouveau passage » re-rolls clip start. Search uses library matching + type tokens (`bleach ED5`). Suggestions portal + flip **above** the field when there is no room below. Lineup warnings (dup franchise, missing video, recent song/franchise, mix). Void a **live** broken round (today, after first attempt). Reset a player’s **today**: delete attempt + answers, revert XP/level, rewind daily streak/completions **and pokédex rows from that run**, recompute day’s ranks. |
| **Search (shared)** | `parseCatalogueSearchQuery` strips `OP`/`ED`/`ED5`/`opening 3` from library, daily admin, and suggestion song search. Standalone `in` is never INSERT.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Decisions:** forfeit-on-leave over resume · recap victory ≠ medals · leaderboard public before you play · admin shuffle must not lock to mainstream openings · likes at reveal only.

### 26.6 — Pokédex musical ✅

Daily heard clips upsert `SongHistory` (started rounds only; leftover forfeit skips). Match `game_over` uses the same rule (`matchHeardSongIds` from recorded + in-progress clips, not the leftover playlist). Admin daily reset rewinds those rows. Profile / leaderboard / admin counts filter `COMPLETED` songs. Collection medals on the profile use design tokens (`text-medal-bronze` / `text-silver` / `text-warning` / `text-aqua`), not hex.

**Next after this release:** 26.7 in `PLAN.md` (found bar on the profile pokédex; heard / found playlists).

**Known nits (non-blocking):** admin reset can decrement `longestStreak` when today only _tied_ an older record; mid/low popularity bands can still surface well-known titles.

### 26.6 — artist precision ✅

`Precision` includes `'artist'`. Product chose **Artiste**, not song title (title + OP/ED sequence → 26.x+ backlog). Doc: `docs/game/artist-precision.md`.

| Surface                      | What shipped                                                                                                                                                                |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Answers**                  | Typing: any billed `artistNames` unit + full display as extra free-type. Title/anime never count. Unicode via `answerIdentityKey`.                                          |
| **QCM / Duo / autocomplete** | Billed units only (atomic comma-in-name bands stay one label). Correct QCM = first billed unit. Same-song units excluded from distractors. Pool gate counts distinct units. |
| **Medals**                   | `PRECISION_OFFSET.artist = -0.08`.                                                                                                                                          |
| **Copy**                     | Config « Un artiste suffit » + tooltip / lobby: one credited artist/group is enough.                                                                                        |
| **Audio follow-up**          | Player volume/mute on library, profile, admin previews (same prefs as in-match).                                                                                            |

**Decisions:** `artistNames[0]` = first billed (catalogue-verified), not a curated lead vocalist. No random-per-round QCM target. Composite credits never appear as buttons or suggestions.

### 26.6 — player settings ✅

Full settings panel (tabs **Général / Social / Compte**) replaces the legal/cookies-only placeholder. Room config stays host-scoped; player prefs are per user.

| Tab         | What shipped                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Général** | Volume + mute persist and apply **everywhere** (match, library, profile previews, admin preview, notification chimes). Storage `aniquizz-player-prefs-v2` (v1 migrated). Motion Auto / Réduit / Complet (`data-motion`; Complet overrides OS; Réduit — or Auto + OS reduce — cuts CSS transitions including the settings morph). Gameplay: autofocus, Entrée, révélation solo immédiate, rappel de raccourcis. |
| **Social**  | Internal notification matrix (toasts + chime, sounds off by default, no browser push). Friend-request privacy. Blocked-account list.                                                                                                                                                                                                                                                                           |
| **Compte**  | Privacy audiences (status / history / invites). Dual AniList + MAL with one active Watched source. Profile badges + settings cards share `ListsProvider`.                                                                                                                                                                                                                                                      |

| Layer      | Detail                                                                                                                                                                                                                                                                                                                                               |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shared** | `playerPrefs`, `privacyAudience`, `notificationFeedback`, `resolveActiveListProvider`. Presence `hidden`. Public profile `unavailable` / `historyRedacted`. Correlated `lists:*` request ids.                                                                                                                                                        |
| **DB**     | Audio `20260912140000`. Comfort `20260912160000`. Privacy + `activeListProvider` / per-provider last-sync `20260912161000`. `lastListSync` kept. No RLS change.                                                                                                                                                                                      |
| **Socket** | `profile:update_prefs` / `profile:update_privacy`. `lists:get_status` is immediate (idle until resolved). Mutations serialize per user and answer via `lists:result` / `lists:error`. `watched:list_changed` refreshes lobby pool previews. Invites: friends-only, not blocked, audience, host-only, dedicated limit + per-target cooldown.          |
| **Client** | Local-first comfort prefs, account-synced when signed in. Privacy and lists are account-only. Segmented controls fill the track (no grey halo on the selected pill). Floating settings morphs open/close in 500ms (content stays mounted so height retracts to the 56px chip); `data-motion=reduced` (Réduit, or Auto + OS) snaps with no animation. |

**List hardening:** both providers may stay linked; linking/switching commits before any fetch; unlink of the active source falls back atomically; MAL private 404 ≠ missing profile; outages are not cached as a successful sync; inactive linked sources stay `idle`, never a fake `ok`. Legacy list writes through `update_profile_data` were removed.

**Decisions:** sounds off by default · visual = toasts only · hidden status is never fake offline · no `PlayerAnimeList` persistence · no browser push · no language selector (i18n stays backlog).

**Verify:** shared/server/client typechecks · focused prefs, privacy, list resolver, and socket integration tests · `pnpm check:english` · lint · build · `pnpm test`.

### 26.6 — voluntary Ko-fi support ✅

Header outline CTA **Soutenir** (`☕` + label, icon-only below `sm`) links to `https://ko-fi.com/aniquizz` in a new tab. It sits left of **Admin** for staff, and in that slot for everyone else. A light `border` divider separates it from the profile chip when signed in. The Game route has no header, so the CTA never appears in a match.

**Out of scope (kept out):** Ko-fi script / iframe, backend, webhook, donor account link, public badge, leaderboard, gameplay perk.

**Legal:** CGU §5 (optional, no consideration, no tax receipt) · privacy (Ko-fi / PayPal as processors, accounting retention). AniQuizz stays free and ad-free.

**Next:** close 26.6 (commit, CI, tag). Proposed commit when asked: `feat(26.6): quiz du jour, player settings, artist precision, and Ko-fi support`.

### 26.5 — what’s in the tree

| Pillar                                         | Status                                                                                          |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **Catalogue endings + credits + OP/ED filter** | Prod data 2026-09-05                                                                            |
| **Staff thematic playlists**                   | Done (picker, decade overlay, Watched overlay, admin, seed, audit, polish)                      |
| **Product-audit hardening**                    | P0/P1/useful P2 shipped; HIBP deferred by plan-tier decision                                    |
| **Release copy**                               | News id 7 (full 26.5, 11 Sept.) · roadmap Endings + Playlists `done` · Home + app-shell `v26.5` |

### 26.5 — product-audit hardening (2026-09-10 → 2026-09-11)

Full-product audit (canvas `full-product-audit`) then two fix waves. Canvas after P0/P1: integrity 5.5 → 8 · RLS 6.5 → 8.5 · auth 8 → 8.5 · principes 6.5 → 7 · tests 7 → 7.5.

#### P0 — exploitable (10 Sept.)

| Item               | What changed                                                                                                                                 | Notes                                                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Mix honor system   | `resolveEffectiveAnswerType` clamps Mix typing: a QCM/Duo **button label** claimed as typing scores as qcm (3 pts), not typing (6).          | Server no longer trusts `answerType` from the wire when the string is on the round’s choices/duo.                        |
| `game:skip_round`  | `Room.forceEndRound(userId)` requires membership + `isSolo` (`maxPlayers === 1`).                                                            | Client recovery skip is solo-only. Custom client cannot force-end a multi match.                                         |
| SongHistory INSERT | Live RLS: drop `"Add to history"`; revoke INSERT/UPDATE/DELETE/TRUNCATE on `SongHistory` (and Profile TRUNCATE) from `anon`/`authenticated`. | Prisma `20260910194500_songhistory_server_writes` applied + `migrate resolve --applied`. Client SELECT of own rows kept. |

#### P1 (10 Sept.)

| Item                           | What changed                                                                                                       | Notes                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Votes skip/pause               | Membership (`canVote`) + clear that player’s vote on disconnect/leave.                                             | Outsider ignored. `requiredVotes` follows connected humans.                                                              |
| Pool stats IDOR                | `watched:get_pool_stats` / playlist stats: foreign `roomId` → caller’s solo stats, not the other lobby’s lists.    | `room.players.has(userId)`.                                                                                              |
| `get_game_state`               | `requireAuth` + membership.                                                                                        | No anonymous sync. Answers still stripped until reveal.                                                                  |
| Reconnect game-over / starting | `Room.getSyncState` delegates `playing` / `paused` / `finished` / `starting`.                                      | `victoryData` survives refresh; frozen peek while starting.                                                              |
| Peek window                    | Server `generatePeekWindow` **once per round**; client reducer does not invent a new square.                       | Guessing sync reuses `currentPeekWindow`.                                                                                |
| Join + room password           | `RATE_LIMITS.joinLobby` 8/60 s per socket; `toClientRoomSettings` strips password for guests (host still gets it). | Password still compared in memory (plaintext). Per-socket bucket reset on handshake — fixed later the same wave with IP. |
| Delete account                 | `isFreshReauth(last_sign_in_at, 10 min)`.                                                                          | Password never hits our API. Stolen JWT without a recent sign-in is blocked. Docs: `docs/security/delete-account.md`.    |
| `socket.id` in UI              | GameHub / GameSidebar / lobby mapping use `user.id` only.                                                          | Server was already JWT `userId`.                                                                                         |

#### P2 useful (11 Sept.)

| Item                 | What changed                                                                                                                             | Notes                                                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Ready serveur        | `Room.canStartMatch` requires every connected non-bot human `isReady`.                                                                   | Host already ready; bots already ready; solo unchanged. Reason: `Tous les joueurs doivent être prêts.`                            |
| Watched QCM          | Same `hasEnoughQcmNames` (≥ 4 distinct names) as playlists. `distinctNames` on pool stats. Lobby + `validateWatchedStart` block Mix/QCM. | Typing skips the gate. Doc `docs/game/watched-qcm-choices.md`. Duo-only threshold (&lt; 2) not added (Mix/QCM already cuts at 4). |
| AniList stale        | `listError: 'anilist_blocked'` when `blocked` **or** `stale`, even if a cached list is served.                                           | Start still allowed if `playableSongs > 0`. UI warns: liste peut dater de quelques minutes. Empty + down still blocks.            |
| Difficulty cascade   | `fetchWithFallback` sets `difficultyRelaxed`; MatchEngine toasts via `game:fallback_notification`.                                       | Same channel as Watched fallback; second toast delayed ~2.5 s if both fire. No-op when all difficulties already selected.         |
| Helmet               | `helmet` on Express **before** CORS. CSP + COEP off (JSON + Socket.io API).                                                              | `trust proxy` still production-only. Needs Express process restart.                                                               |
| Join by IP           | Sliding window 8/60 s **per IP** in addition to per-socket. `handshakeClientIp`: `X-Forwarded-For` first hop in production only.         | In-memory per process (same as other socket guards). Reconnect no longer resets the IP bucket.                                    |
| HIBP leaked-password | **Intentionally disabled.** Advisor `auth_leaked_password_protection` remains WARN.                                                      | Supabase Pro+ is unavailable; the warning is accepted and is not a 26.5 blocker. See `docs/security/rls-audit.md`.                |

#### Out of scope for 26.5 (backlog)

- Client `tsconfig` `strict` / `noImplicitAny` — enable by `features/` later.
- God-files (`MatchEngine`, `adminRoutes` / `adminService`, Profile, MultiplayerLobby).
- Room password still plaintext in server memory.
- Other audit leftovers: `claim-admin` outside production, admin PATCH role without `guardProtectedTarget`, friend invites without friendship, public profile `roomId`, Mix Duo in a qcm room (intentional lifeline), QCM answer not required to be in `choices`, XP persist best-effort, public health, public R2 catalogue, hex in medals/charts.

#### Key decisions

- Identity stays JWT `userId` — no `socket.id` fallbacks.
- Mix scoring is server-authoritative from offered labels, not the client `answerType` claim.
- Watched QCM reuses the playlist gate rather than inventing a second threshold.
- Stale AniList lists remain **playable** (better than emptying the pool) but must surface `listError`.
- Helmet must not set CSP/COEP on this API or Socket.io polling breaks.
- Join IP limit is in-process memory (fail-open, no extra DB quota) — same honesty as existing socket buckets.

#### 26.5 closure record

- Commit `89c7627` is on `origin/main`; CI, Vercel, and Render are healthy.
- Tags `26.3`, `26.4`, and `26.5` were created and pushed.
- `easy-hits` was deleted from production on 2026-09-12; its snapshot rows cascaded.
- HIBP is intentionally deferred while Supabase Pro+ is unavailable.
- SEO: genuine JSON-LD aliases (`AniQuiz`) + library SearchAction; do not keyword-stuff schema. Search Console after deploy.
- Not blocking: Death March ED2 Unknown Artist, full ffmpeg `r2:scan`, client `strict`, god-file splits.

#### Verification

Scoped tests: Mix clamp, skip solo, votes, peek/sync, reauth, Room ready, Watched QCM launch, handshake IP, IP buckets, difficulty toast. `pnpm --filter @aniquizz/shared build` · server `typecheck` · `pnpm check:english` · `graphify update .`. SongHistory grants confirmed live. HIBP advisor WARN accepted by product decision.

### 26.5 — staff thematic playlists

| Surface    | Delivered                                                                                                                                                                                                                                                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Schema** | `ThematicPlaylist` + `ThematicPlaylistSong` snapshot, nullable `Match.playlistId` / `Match.decadePlaylistId`, GIN on `Song.tags` / `Franchise.genres`. Manual migrations `20260905180000_thematic_playlists` + `20260911180000_match_decade_playlist`.                                                                                                    |
| **Shared** | Recipe membership (AND across dimensions, include/exclude, year = song anime `seasonYear`). `playlistId` / `decadePlaylistId` / `playlistWatched` on `GameConfig`. QCM min 4 distinct names. Staff seed: Shonen, Seinen, Slice of Life, Mecha, Fantasy, Romance, Supernatural, Sci-Fi, Sports, Isekai, 1990s–2020s. Retired slugs: `movies`, `easy-hits`. |
| **Draw**   | Playlist membership (`thematicPlaylists.some`, AND when combined) in `PlaylistBuilder` / `buildSongWhere`. Watched overlay inside the pack. Fallback = rest of snapshot, never global. Pack too small → block start. QCM distractors from the same universe.                                                                                              |
| **Client** | Playlists tab: pack picker + decade overlay, pool banner, Watched overlay + « Compléter avec le pack ». Union/Commun only when `isRoom && playerCount > 1`. AniList down/stale copy aligned with Watched. Pack blurbs = famous-anime examples. Rules copy + lobby start gates.                                                                            |
| **Admin**  | Preview (year histogram), publish/refresh snapshot, seed staff packs.                                                                                                                                                                                                                                                                                     |
| **Docs**   | `docs/game/thematic-playlists.md`. News id 7 + roadmap Playlists `done` (11 Sept.).                                                                                                                                                                                                                                                                       |

**State:** shipped in 26.5. Future player-created playlists remain in the 26.x+ backlog.

#### Playlist audit — majors (11 Sept.)

| Item                      | What changed                                                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **M1 Pool stats races**   | `requestId` + 250 ms debounce on `usePlaylistPoolStats`; `soundCount` no longer refetches (client `withPlaylistPoolSoundCount`). `guardSilent` 20/10 s. Room path is host-only. |
| **M2 Recipe vs snapshot** | Recipe edit unpublishes (`nextPlaylistPublishState`). `isPublished` on upsert is honored only when the recipe is unchanged and `snapshotCount > 0`.                             |
| **M3 Start TOCTOU**       | `applySettings` frozen while `status === 'starting'`. `startGame` aborts if `room.settings` identity changed during `validateMusicSourceStart`.                                 |
| **M4 `id IN` blow-up**    | Draw/stats filter by `ThematicPlaylistSong` membership. Pack meta cached 30 s, invalidated on refresh.                                                                          |

#### Playlist audit — minors (11 Sept.)

| Item                  | What changed                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| **m1 Prisma HTTP**    | `wrap` maps P2002→409, P2025→404 via `handlePrismaError`. Snapshot `createMany` uses `skipDuplicates`. |
| **m2 Recipe Zod**     | Caps + positive constraint + `yearMin <= yearMax`. `/playlists/preview` parses the same schema.        |
| **m3 Preview query**  | One `findMany` with `buildPlaylistMembershipWhere` (no id-list round-trip).                            |
| **m4 GET /playlists** | Drop `optionalAuth`. `Cache-Control` 60s + SWR 300s. Client module cache 60s; retry forces refresh.    |
| **m5 Decade persist** | `Match.decadePlaylistId` + `matchPlaylistPersistence` (intersection no longer collapses onto genre).   |
| **m6 Stale count**    | Pack meta + snapshot load in a transaction. Combined `staleDropped` is primary pack only.              |
| **m7 Admin panel**    | Load generation cancel; draft fields use functional `setDraft`.                                        |
| **m8 API base**       | `serverApiBase()` shared by playlist/admin/library/suggestions/leaderboard/socket.                     |
| **m9 Lobby source**   | Create/update (and bot scenarios) require published packs with `snapshotCount > 0`.                    |

#### Playlist polish (11 Sept.)

| Item           | What changed                                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Extra packs    | Fantasy, Romance, Surnaturel, Science-fiction, Sports, Isekai + decades 1990s–2020s. `movies` / `easy-hits` are retired seed slugs. |
| Decade overlay | Combinable with a genre pack; picker keeps both slots independently.                                                                |
| Union / Commun | Hidden unless salon **and** 2+ humans (`showWatchedFusionMode`). Solo rules omit fusion copy.                                       |
| AniList copy   | Playlist overlay uses the same down / stale messages as Watched.                                                                    |
| Pack blurbs    | Famous-anime examples in picker flair (and seed descriptions).                                                                      |

Staff snapshot counts (prod, 2026-09-11): Shonen 287 · Seinen 24 · Tranches de vie 809 · Mecha 81 · Fantasy 1100 · Romance 979 · Surnaturel 838 · Science-fiction 472 · Sports 165 · Isekai 95 · Années 1990 105 · 2000 452 · 2010 1447 · 2020 970. `easy-hits` and `movies` are absent from production.

### 26.5 — endings + catalogue credits + release content ✅ (2026-09-05)

| Surface            | Delivered                                                                                                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pipeline**       | AnimeThemes scopes (top N / exact ids / all / unlocked-only), `SONG_TYPES=OP,ED`, dry-run, locked-row backfill without overwrite. Client OP/ED filter + Watched rules copy.                                           |
| **Prod catalogue** | **1185 OP + 1814 ED COMPLETED** (2999 playable) + 2 SKIPPED = **3001** songs. 433 franchises, 869 animes, all `isLocked`.                                                                                             |
| **R2**             | Key-level 1:1 with COMPLETED at the 2990 snapshot; two orphans deleted. Later rows brought the completed count to 2999.                                                                                               |
| **Artists**        | `manual_edits.json` Unknown Artist pass: MAL title-match (~628) + manual leftover research + spelling unification (7 same-artist duplicates). Imported 2026-09-05. **1** Unknown left (Death March ED2, empty title). |
| **Locks**          | All 2042 previously unlocked songs set `isLocked: true` then imported. DB: 433 / 869 / 3001 locked.                                                                                                                   |
| **Release**        | News id 7 (full 26.5, 11 Sept.) · roadmap Endings `done` (5 Sept.) + Playlists `done` (11 Sept.) · Home + app-shell tag **v26.5**.                                                                                    |

**Artist pass notes:** match by title not OP/ED sequence (Gintama / Naruto mismatches). Reused dump spellings (`THE RAMPAGE`, `Atari Kousuke`, `Faylan`, …). Did **not** merge BoA (Fairy Tail) with BOA (Lain _Duvet_).

**State:** shipped and tagged. Optional full ffmpeg `r2:scan` remains non-blocking.

### 26.5 — targeted endings backfill + playable filter ✅ (code)

- **Pipeline:** AnimeThemes step 2 now supports live AniList top N, exact ids,
  all-input, and historical unlocked-only scopes. Targeted scopes include locked
  anime without changing lock state; missing/excluded top entries are reported
  and replaced by the next eligible AniList rank.
- **Safety:** `ANIMETHEMES_INPUT_FILE=manual_edits.json` uses the exported DB
  snapshot; `ANIMETHEMES_DRY_RUN=1` previews selected ids without AnimeThemes,
  cache, or `data_step2.json` writes. Invalid/conflicting selectors fail early.
  R2 `SKIPPED` rows can now be explicitly requeued by video key or in bulk while
  preserving deliberate `WORKER_SKIP_VIDEO_KEYS` exclusions.
- **Client:** Endings are selectable alongside Openings. Watched rules copy
  reflects opening-only, ending-only, or mixed filters.
- **Docs:** `packages/database/README.md` and `.env.example` contain exact
  PowerShell commands, manual-edit import ordering, and every supported scope.
- **Verification:** live dry-run selected 100 anime; four excluded/absent higher
  ranks were transparently replaced. `check:english` ✅ · lint 0 errors /
  21 pre-existing warnings ✅ · build 4/4 ✅ · tests 327 green + 1 skipped ✅.
  Graphify updated.

**Prod verification (2026-09-05, key-level, no ffmpeg decode):** the documented
top-100 ED import does **not** need to be re-run. Postgres already has
playable endings at scale (see table above). Top-100 AniList-popularity anime
in the catalogue had OP **and** ED at the 2990 snapshot.

R2 bucket `aniquizz-videos`: key-level scan (2026-09-05) found two orphans;
deleted the same day via `delete_r2_keys.ts`: `DGrayman-1482-ED2.mp4` (song
11215 _Pride of Tomorrow_ stays `SKIPPED`) and `KiminoNawa-21519-OP2.mp4`
(no Song row). Full `pnpm r2:scan` (download + ffmpeg decode) was **not** run.

**Follow-up:** 26.6 shipped (tag `26.6`). Next is 26.7 in `PLAN.md`.

### 26.4 — community leaderboard ✅ (2026-09-02)

Public lifetime rankings replace the Coming Soon page. Five tabs, all modes (Standard + Sprint,
solo + multi) feeding existing `Profile` aggregates and `SongHistory`.

| Surface       | Delivered                                                                                                                                                                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shared**    | `packages/shared/src/leaderboard.ts` — metric union, discriminated entries, pagination, podium groups, viewer (`ranked` / `ineligible` / `unranked`), `LEADERBOARD_ACCURACY_MIN_ROUNDS = 50`. Internal name `accuracy` to avoid clashing with game `Precision`. |
| **DB**        | Migration `20260902190000_leaderboard_indexes` — `gamesPlayed` DESC, `maxStreak` DESC, partial expression index for eligible accuracy. Pokédex stays `COUNT(SongHistory)` (unique `(profileId, songId)`); no denormalized counter. Applied to prod.             |
| **API**       | `GET /leaderboard` — Zod + `optionalAuth` + `publicRead` limiter. `RANK()` over the primary metric, `ROW_NUMBER()` for stable paging, page + podium sample + viewer from one snapshot.                                                                          |
| **Integrity** | `MatchEngine.finish()` passes **human competitors only** into `computeVictory` (prospective; bots were never persisted). Unfinished matches, guests, and bots stay unranked.                                                                                    |
| **Client**    | Lazy `features/leaderboard/` — five accessible tabs, arena podium + full list, abort-safe hook, French help copy, Home prefetch. Logged-out browse; profile clicks still go through the auth gate.                                                              |

**Product rules:** competition ranks `1-2-2-4` over the full eligible population · page size 25 (max 50) · URL `?metric=&page=` · no period/friends/season filters · bots and **currently** banned accounts excluded (expired bans re-enter) · accuracy eligibility at 50 played rounds (unanswered = miss) · Pokédex = unique songs heard (replays do not count; catalogue delete drops the discovery) · victory ties share rank and sort by `gamesPlayed` desc.

**Polish (2026-09-02):** streak tab removed · XP shows lobby `Nv` badge + total XP · podium reuses game-over gold/silver/bronze rings, crown, and glow · tab icons match profile (`Zap` / `Trophy` / `Target` / `Disc` / `Check`).

**Known historical limitation:** bot-filled-lobby podium inflation is fixed going forward only. Profile aggregates are treated as authoritative; `report-leaderboard-consistency.ts` is **read-only** (reports drift vs `MatchPlayer`, does not overwrite).

**Tests:** shared `leaderboard.test.ts` · `victory.test.ts` bot-omission regression · `leaderboard.integration.test.ts` (ties across pages, unique discoveries, song cascade, 49/50 rounds, bans/bots, viewer, validation, rate limit) · client URL / hook / list / login-gating tests.

**Integrity check (read-only):** `report-leaderboard-consistency.ts` sampled 7 profiles with match activity — **0 drifted fields**. EXPLAIN on `discoveries` / `accuracy` is a Seq Scan at current volume (8 profiles, ~631 `SongHistory` rows); no TTL cache added.

Final CI pre-flight: `check:english` ✅ · `lint` 0 error / 21 pre-existing warnings ✅ ·
`build` 4/4 ✅ · `test` **292 green** (shared 130, server 82 + 1 skipped, client 80). Graphify updated (`graphify update .`).

**Release content:** news id 6 + roadmap « Classement global » `done` · prerender `/leaderboard` live copy · app-shell news card.

**Shipped to origin (2026-09-02 / 03):** `8b027e6` then `4e32022` on `origin/main`. CI, Vercel, and Render all on that tip.

**Historical outcome:** v26.5 endings shipped. Decide on `skills-lock.json` separately.

### 26.4 — Song likes system (complete feature doc)

User-curated favorites (`SongLike`), distinct from `SongHistory` (“heard in a match”). Product surface: library filter/like, in-game reveal heart, profile showcase (pinned + privacy).

#### Schema / migrations

| Migration                                    | What                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `20260715160000_song_likes`                  | Table `SongLike` (`profileId`, `songId`, `likedAt`) · unique `(profileId, songId)` · indexes · cascade Profile/Song |
| `20260715180000_profile_pinned_favorites`    | `SongLike.pinOrder` (1–5 showcase) · unique `(profileId, pinOrder)`                                                 |
| `20260715190000_profile_show_favorite_songs` | `Profile.showFavoriteSongs` (public profile visibility toggle)                                                      |
| `20260715200000_song_like_count`             | `Song.likeCount` denormalized counter + **backfill** from `SongLike`                                                |
| `20260715210000_song_like_rls`               | Defense-in-depth: `SongLike` RLS enabled + client grants revoked                                                    |

#### Shared (`packages/shared`)

- `LibraryLikedFilter` (`liked` \| `unliked`) · `liked?: boolean` · **`likeCount: number`** on `LibrarySong`
- `likedCount` on `LibraryMetaResponse` (likes of **current user**, not per-song)
- Toggle/ids/pinned types · favorites browse fields: `curated`, `totalLikes`, `visible`, `publicVisible`
- Socket profile update payload includes `showFavoriteSongs`

#### Server

| Piece              | Behavior                                                                                                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `songLikeService`  | `likeSong` / `unlikeSong` (transaction: create/delete like **+** `likeCount` ±1, idempotent re-like) · `getLikedSongIds` · `countLikedSongs` · `resolveLikedIds` · pinned get/set (max 5)    |
| Routes             | `PUT/DELETE /library/songs/:id/like` · `GET /library/likes/ids` · `GET/PUT /library/likes/pinned` · `GET /library/users/:userId/favorites` · library `?liked=` filter · rate limit mutations |
| Favorites endpoint | Pinned first, else recent likes (max 5) · respects `showFavoriteSongs` for public viewers · owner always sees own                                                                            |

#### Client

| Area        | Delivered                                                                                                                                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Library** | Filtre « Mes favoris » · `SongLikeButton` tree/drawer · hero liked count · drawer (pas de CTA « Lancer une partie »)                                                                                                  |
| **In-game** | Cœur sur `SongInfoCard` **au reveal seulement** · `SongLikesProvider` (optimistic + toast FR + **undo unlike**)                                                                                                       |
| **Profile** | Section **Titres favoris** · play inline · badge type / accent cover · modale **Choisir mes favoris** (ordre ↑↓, toggle public, pagination 20, recherche) · compteur affichés/total · badges Sélection perso / Masqué |

#### Tests / deploy notes

- Integration: `songLikes.integration.test.ts` (8) — like/unlike, `likeCount` increment/decrement, filter, meta, pinned, privacy
- **Prod:** all 5 migrations applied ✅ · release content shipped ✅ · **pushed to `origin/main`**
- Counters: **per-song** = `Song.likeCount` · **per-user total** = `COUNT(SongLike)` / `likedCount` on meta

### 26.4 — audit & release boundary ✅ (2026-09-02)

CI pre-flight on the uncommitted tree: `check:english` ✅ · `lint` 0 error / 21 pre-existing warnings ✅ ·
`build` 4/4 ✅ · `test` **248 green** (shared 123, server 59 + 1 skipped, client 66).

| Area                | Change                                                                                                                                                                                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Audit fix**       | `SongLikesContext.tsx` was double-spaced (176 blank lines / 322) — reformatted to 154 lines, logic unchanged                                                                                                                                                                     |
| **Audit fix**       | `App.tsx` — `SongLikesProvider` import moved out of the middle of the `lazy()` block into the top import group                                                                                                                                                                   |
| **Audit fix**       | `ProfilePinnedFavoritesDialog` — visibility toggle leaked socket listeners: `once('user_profile')` + `once('error')` with no cross-cleanup meant a later unrelated `error` silently reverted the toggle. Now a single `settle()` removes both listeners, with an 8 s ack timeout |
| **DB hardening**    | `SongLike` had RLS disabled (unlike `Profile` / `Song` / `SongHistory`). Not exploitable — the table has **zero** `anon`/`authenticated` grants, so PostgREST cannot reach it — but migration `20260715210000_song_like_rls` aligns it with the `phase9_rls_hardening` posture   |
| **Data check**      | Counter consistency verified in prod: 28 `SongLike` rows · 28 songs with `likeCount > 0` · `SUM(likeCount) = 28` · 4 pinned — no drift                                                                                                                                           |
| **Release content** | News id 6 dated 2026-09-02: classement (top 25, 5 metrics), favoris, idées, Librairie 3 vues · roadmap Classement `2 septembre 2026, v26.4` · `v26.4` tag on Home + app-shell                                                                                                    |

**Migration history findings (no action needed):**

- The `finished_at IS NULL` row for `20260712200000_profile_mal_username` also carries `rolled_back_at` — it was properly resolved via `migrate resolve --rolled-back` and Prisma skips it. Deleting it would only lose the audit trail.
- `supabase_migrations.schema_migrations` lags behind on purpose: there is no `supabase/` dir and no Supabase CLI usage in the repo. **`_prisma_migrations` is the single source of truth**; mirroring further would create a false dual source.

**Known debt raised (remaining):**

- 5 pre-existing double-spaced files: `FinalRanking.tsx`, `MultiPodium.tsx`, `SoloLobbyRecap.tsx`, `LibraryTreeView.tsx`, `ScoringStrategy.ts`.
- `SongHistory` grants `INSERT/UPDATE/DELETE/TRUNCATE` to `anon` + `authenticated` (RLS-policy-protected only) — much looser than `Song` (`SELECT` only). Pre-26.4, worth a hardening pass.

### 26.4 — debt pass: service split, lazy likes, shared likes feature ✅ (2026-09-02)

| Area                     | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Server split**         | `libraryService.ts` (1070 lines) **deleted**, replaced by 5 modules in `modules/catalogue/`: `librarySongQuery.ts` (227 — where/select/mapping/user flags, shared), `libraryBrowse.ts` (272 — song by id, flat songs, animes, liked_recent), `libraryTree.ts` (434 — franchise tree + search tree + orphan pagination), `libraryMeta.ts` (72 — cached meta + `clearLibraryMetaCache`), `libraryFavorites.ts` (120 — public favorites + `UserFavoritesError`). Code moved verbatim; only imports changed (`routes/library.ts` + 2 integration tests). |
| **Lazy liked ids**       | `SongLikesProvider` stays above the router (state shared across routes) but no longer fetches eagerly: `GET /library/likes/ids` fires only when a like-aware surface mounts (`useSongLikes` consumers auto-call `requestLikedIds()`). Home no longer triggers the request. A `toggleVersionRef` re-fetches if a toggle races the in-flight ids fetch, so optimistic state is never clobbered.                                                                                                                                                        |
| **Shared likes feature** | New `apps/client/src/features/likes/` — `context/SongLikesContext.tsx`, `components/SongLikeButton.tsx`, `copy/likesCopy.ts` (6 keys moved out of `libraryCopy.ts`). `game` no longer imports from `library`; both import from `likes`. 8 import sites updated.                                                                                                                                                                                                                                                                                      |

### 26.4 — community suggestions board ✅ (2026-09-02)

| Area           | Delivered                                                                                                                                                                                                                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Data**       | `Suggestion` + `SuggestionVote` · categories Improvement / Song request / Correction / Other · status rank Open → Planned → Done → Rejected · unique vote · transactional `voteCount` · optional Song `SetNull`                                                                                          |
| **Security**   | Server-only RLS on both tables, all `anon` / `authenticated` grants revoked · auth required to create/vote/delete · moderator update, admin delete · 5 creations per rolling 24 h · Postgres-backed HTTP rate limits                                                                                     |
| **Public API** | `GET /suggestions[/:id]` public + optional `myVote` · `POST /suggestions` · `PUT/DELETE /:id/vote` · owner delete of untreated ideas · Top/recent, multi-word text search, category/status, pagination · `GET /suggestions/song-options`                                                                 |
| **Public UI**  | Lazy `/suggestions` page · 20-item pagination · debounced full-text search + category/status filters · vote rail + optimistic vote · category/status badges · official team reply · structured song correction · accessible paginated song combobox · owner delete while unlocked · public SEO prerender |
| **Home**       | Third secondary « Idées » button + intent prefetch; HTML app-shell kept in parity                                                                                                                                                                                                                        |
| **Admin**      | New Suggestions tab · filters category/status · status update · official response · admin-only deletion                                                                                                                                                                                                  |
| **Tests**      | `suggestions.integration.test.ts` (13) + client validation/combobox/stale-search tests                                                                                                                                                                                                                   |

### 26.4 — suggestions release hardening ✅ (2026-09-02)

| Area               | Change                                                                                                                                                                            |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Votes**          | `SELECT … FOR UPDATE` + `createMany({ skipDuplicates })` — concurrent PUT from the same user returns 200 with `voteCount === 1`                                                   |
| **Rate limits**    | `HttpRateLimitBucket` (hashed key, sliding window, `Retry-After`) shared by suggestions + library; daily create quota is the same persistent bucket (delete does not free a slot) |
| **Staff lock**     | `staffTreatedAt` set on first non-OPEN status or official reply · author DELETE then 403                                                                                          |
| **Account delete** | Untreated ideas removed · treated ideas kept with `authorId` null · votes of the deleted user decremented then dropped                                                            |
| **Song search**    | Ranked SQL pagination (`/suggestions/song-options`) · client loads one page then « Afficher plus »                                                                                |
| **React**          | `AbortController` on board, admin panel, and song search so only the latest response applies                                                                                      |
| **A11y / copy**    | WAI-ARIA combobox · all French UI strings in `suggestionsCopy.ts` · create dialog split under the file-size cap                                                                   |
| **DB**             | Migrations `20260902180000_suggestions_hardening` + `20260902181000_http_rate_limit_rls` applied                                                                                  |

Final CI pre-flight: `check:english` ✅ · `lint` 0 error / 21 pre-existing warnings ✅ ·
`build` 4/4 ✅ · `test` **267 green** (shared 123, server 72 + 1 skipped, client 72).

### 26.4 — news & roadmap aligned with shipped idées board ✅ (2026-09-02)

Player-facing v26.4 copy now matches the live board (no internals):

| Surface   | Change                                                                                                                                                                                                |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| News id 6 | Section **La boîte à idées** : bouton Home **Idées**, vote (connexion), recherche + filtres, **5 / 24 h**, statuts **En cours / Prévue / Réalisée / Refusée**, réponses officielles, picker catalogue |
| App-shell | Description de la carte actualité alignée (vote + idées)                                                                                                                                              |
| Roadmap   | « Boîte à idées » `done` — description board public + statuts FR                                                                                                                                      |
| PLAN      | 26.4 marked feature-complete; pushed to `origin/main`                                                                                                                                                 |

### 26.4 — library browse views (Franchise / Anime / Sons) ✅ (2026-07-15)

| Area      | Delivered                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------ |
| **Views** | Toggle Franchise (tree) · Anime (expand list) · Sons (flat grid) · défaut Franchise                    |
| **URL**   | `?view=songs&sort=likes` · auto `view=songs` si filtre Favoris · clear favoris → Franchise             |
| **Sorts** | `likes` (likeCount desc) · `liked_recent` (SongLike.likedAt, auth) · matrice tri↔vue (options grisées) |
| **Meta**  | `anime.popularity` exposé · badges compact (`12.4k`) · `likeCount` toujours affiché (y compris 0)      |
| **API**   | `GET /library/animes` · `/library/songs?sort=likes\|liked_recent`                                      |
| **Tests** | library integration +2 (sort likes, animes pagination)                                                 |

### 26.4 — chantier 1 (historical short list) ✅ — superseded by section above

### 26.3 — release content shipped (2026-07-14)

**26.1** shipped (2026-07-10) · **26.2** shipped (2026-07-12)

### 26.3 — chantier 1: engine tests + autocomplete doc ✅

| Area                       | Delivered                                                                                                                                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MatchEngine unit tests** | 18 tests in `MatchEngine.test.ts` — standard scoring (typing/qcm/duo/mix), `effectiveAnswerType` clamp, answer change before reveal, streak/`maxStreak`, solo/multi guess-timer parity (26.2.1 regression), reveal anti-leak, reveal → next round |
| **Test harness**           | `matchEngineTestHarness.ts` — mock io, playlist factory, `advanceToGuessing()` with fake timers                                                                                                                                                   |
| **Doc**                    | `docs/perf/baseline.md` Axis 1 updated — documents 26.2.1 client-side fuzzy (`anime:get_all` → local `useAnimeSearch`) vs stale 10.8 server-per-keystroke description                                                                             |

### 26.3 — chantier 2: GameForm full-screen routes ✅

| Area             | Delivered                                                                                                                                                                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Routes**       | `/play/create` (solo · créer salon · édition lobby) · `/play/join` (liste + code) · `/play/*` nested sous `GameHub`                                                                                                                                 |
| **Layout**       | `PlayConfigPage` plein écran — modes en haut (`GameTypeSelector`), sidebar + panneau `glass-card`                                                                                                                                                   |
| **Nav sections** | **Général** (règles + sélection musicale) · **Source** · **Avancée** (vidéo + départ son) — plus d’onglets Salon / Filtres / Vidéo / Départ son                                                                                                     |
| **Multi salon**  | Paramètres salon (nom, privé, mdp, joueurs max) en bloc compact **au-dessus** de la nav — pas de catégorie dédiée                                                                                                                                   |
| **Form**         | `GameConfigForm` refactoré — `configSections.ts`, sections `config/*` réutilisées                                                                                                                                                                   |
| **Controller**   | `LobbyControllerContext` — socket unique sur tout `/play/*` ; modals config supprimées                                                                                                                                                              |
| **UX polish**    | Retour unique · pas de sous-titre descriptif · titre de section dans le panneau · Sprint typing actif (violet) · erreur mdp privé · retour lobby en édition (`returnTo`) · précision en primary · padding resserré · scroll-spy testé puis rollback |
| **Parité**       | Solo, création multi, édition lobby (draft), Watched gates, mot de passe privé                                                                                                                                                                      |

**Historical outcome:** chantier 3 — Sprint shipped (see below).

### 26.3 — chantier 3: Sprint (ex Quick Draw) ✅

| Area              | Delivered                                                                                                                                                                                                                                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shared**        | `gameType: 'standard' \| 'sprint'` · `sprint.ts` (`computeSprintPodiumBonus`, `sprintSpeedRank`, `formatSprintTimeSeconds`, `maxSprintPointsPerRound`, `gameTypeFromStoredMode`) · `GAME_TYPE_LABELS.sprint` (« Sprint »)                                                                                                     |
| **Engine**        | `ScoringStrategy.roundBonus()` · `sprintScoring` · bonus at `endRound` on **final** correct answer (`answerTimeMs` updatable until chrono ends) · `speedRank` / `speedBonus` at reveal · `sprint:leaderboard` event (reveal-only, per socket)                                                                                 |
| **Settings**      | Zod Sprint: typing forced · min 2 joueurs · solo config hides Sprint (`GameTypeSelector.soloOnly`)                                                                                                                                                                                                                            |
| **Client config** | `GameTypeSelector` · RulesSection typing-only · lobby rules copy Sprint                                                                                                                                                                                                                                                       |
| **In-game UX**    | Typing forcé · barre de saisie **reste active** après envoi (changement de réponse autorisé) · badge **`Jusqu'à +8 pts`** (5 base + 3 max podium) · classement vitesse **au reveal seulement** (suspense) · panel sous card anime (aligné player cards) · top 3 + ligne **Vous** séparée · croix rouge si faux (pas de temps) |
| **Game over**     | `MatchConfigHeader` badge SPR/éclair · `RoundHistoryList` Sprint : temps, rang (`1er correct`…), points `+8` avec breakdown `5+3` · bandeau récap podiums + meilleur temps                                                                                                                                                    |
| **Persistance**   | `Match.mode = SPRINT` en DB (migration `20260713160000_match_game_mode_sprint`) · historique profil badge Sprint (warning) · `RecordedAnswer` + `RoundHistoryEntry` : `answerTimeMs`, `speedRank`, `speedBonus`                                                                                                               |
| **Tests**         | MatchEngine Sprint (3+) · shared `sprint.test.ts` (120 tests shared total)                                                                                                                                                                                                                                                    |

**Product rules (locked):**

- Sprint = **multi uniquement** (podium bonus meaningless solo).
- Classement vitesse = **bonnes réponses finales** triées par `answerTimeMs`, pas « premier essai correct ».
- Stats profil **multi** = au moins **1 autre humain** persisté (`MatchPlayer` count) — lobby + bots only compte solo.

### 26.3 — release content ✅

| Area        | Delivered                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------- |
| **News**    | Actualité v26.3 (`newsData.ts`, id 5) — Sprint, config plein écran, polish · date 14 juillet 2026 |
| **Roadmap** | Sprint coché · graphiques profil en planned · Mode Rapidité retiré (remplacé par Sprint)          |
| **Home**    | Tag version `v26.3` · app-shell aligné (actualités + version)                                     |
| **CI**      | `check:english` · `lint` · `build` · `test` verts en local                                        |

### 26.3 — data prep: match snapshots for future profile charts ✅

| Area            | Delivered                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------- |
| **Schema**      | Migration `20260712193000` — `Match.responseType`, `Match.precision`, `MatchPlayer.soloMedal` |
| **Persistance** | `MatchRepository` écrit les snapshots à la fin de partie (aucune UI)                          |

**Deferred (26.x+ backlog):** graphiques profil — API d’agrégation, Recharts, section `/profile`.

### 26.3 — polish: Solo lobby recap (Option A) ✅

| Area          | Delivered                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| **Recap**     | `soloLobbyRecapGroups.ts` — groupes Partie / Réponse / Musique / Vidéo · badge mode dynamique              |
| **UI**        | `SoloReady` + `SoloLobbyRecap` — Header site, coupe Standard, Retour hors carte, Règles discret (`subtle`) |
| **Fix**       | Renommage `soloLobbyRecapGroups.ts` (collision Windows `.ts` / `.tsx`)                                     |
| **Solo-only** | Pas d’estimation `≈ X min` · ligne Vidéo (`VIDEO_MODE_LABELS`)                                             |
| **Tests**     | `soloLobbyRecapGroups.test.ts` (6 tests)                                                                   |

### 26.3 — polish: setting chips unifiés + mode badges ✅

| Area                 | Delivered                                                                                                             |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Composant**        | `SettingChip.tsx` + `SETTING_CHIP_NEUTRAL` — `rounded-lg`, `h-7`, style neutre partout                                |
| **Source de vérité** | `roomSettings.ts` — `buildLobbySettingChips()` (Diff + Sons + Temps + Précision + Réponse + Source + **Vidéo**)       |
| **Difficulté**       | Couleur seule sémantique : 1 tier (success/warning/destructive) · 2 tiers = dégradé moitié-moitié · 3 = triple        |
| **Icônes**           | `Gauge` (diff), `Keyboard` (réponse), `Eye` (vidéo), `Target` (précision), etc.                                       |
| **Mode badge**       | `GameModeBadge.tsx` — Standard (coupe) / Sprint (éclair) · compact STD/SPR en liste salons                            |
| **Surfaces**         | Lobby multi · `RoomList` · solo recap · modal Règles · game-over `MatchConfigHeader` · overlay in-game `ConfigBadges` |
| **Config**           | `GameTypeSelector` — coupe à la place de Sparkles pour Standard                                                       |
| **API liste salons** | `RoomListSettingsSummary` + `toRoomListSettings` — expose `gameType` + `videoMode`                                    |
| **Tests**            | `roomSettings.test.ts` · `soloLobbyRecapGroups.test.ts`                                                               |

**Historical outcome:** the v26.3 release boundary was completed and tagged.

### 26.3 — fix: typing autocomplete perf ✅

| Area       | Change                                                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Cause**  | Chaque frappe mettait à jour `answer` dans `Game.tsx` → re-render de tout l’arbre (vidéo, joueurs, sidebar) + fuzzy sur tout le catalogue + `buildFranchiseCounts` recalculé à chaque fois |
| **Fix**    | Draft isolé dans `AnswerInput` · debounce adaptatif · index préfixe · `startTransition`                                                                                                    |
| **UX**     | Barre de typing **conservée** après envoi (pill + champ « Modifier votre réponse… ») — requis pour Sprint et parité solo/multi                                                             |
| **Shared** | `getFuzzySuggestions(..., franchiseCountsCache?)` · export `buildFranchiseCountsMap`                                                                                                       |

### 26.3 — fix: admin catalogue tree search / refresh ✅ (2026-07-15)

Admin → onglet **Catalogue** : recherche / refresh peu fiable (« je tape un anime, ça sort pas »).

| Area              | Change                                                                                                                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cause**         | Courses de `load()` sans abort · UI gardait l’ancien arbre sans feedback · search sans `altNames` · sons non filtrés par query · N+1 Prisma par franchise                                                                    |
| **Client**        | `AbortController` sur `catalogueTree` · ignore réponses périmées · overlay « Actualisation… » + grisé pendant refresh · « Aucun résultat » seulement hors loading · debounce ne reset `page` que si la query commitée change |
| **Server search** | Match `Anime.altNames` via SQL `unnest` + `ILIKE` · sons : titre/artiste **ou** identité anime (name / franchise / altNames) — sinon uniquement le(s) son(s) matching                                                        |
| **Server load**   | Batch page : 1 query franchises → 1 animes → 1 songs (plus de boucle `loadAnimesWithSongs` par franchise)                                                                                                                    |
| **Files**         | `CataloguePanel.tsx` · `adminApi.ts` · `adminService.ts` (`catalogueTree`)                                                                                                                                                   |

### 26.3 — fix: lobby settings stuck after socket replace ✅ (2026-07-15)

| Area       | Change                                                                                                                                                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cause**  | Après `server namespace disconnect` (1 session / user), le nouveau socket n’était plus dans le channel Socket.IO `roomId` → `update_room_settings` OK mais pas de `room_updated` → pas de retour `/play` |
| **Fix**    | Re-`lobby:join` au `connect` si `currentRoomId` + waiting · navigate immédiat après save paramètres · reconnect host same room → `onRoomJoined` (pas kick hors édition)                                  |
| **Commit** | `7acf18a` · `useLobbyController.ts`                                                                                                                                                                      |

---

## Shipped history

### v26.2 — boundary closed ✅ (2026-07-12)

### 26.2 — chantier 1: Librairie musicale ✅

| Area       | Delivered                                                                                                |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| **API**    | `GET /library/meta`, `/library/tree`, `/library/songs`, `/library/song/:id` · optional auth · rate limit |
| **Server** | `libraryService.ts` · search-mode pagination when `q` set                                                |
| **DB**     | Migration `20260712180000_library_franchise_popularity`                                                  |
| **Shared** | `packages/shared/src/library.ts` · `animeMatchesLibrarySearch()`                                         |
| **Client** | `/library` full browse UI                                                                                |
| **Tests**  | 8 integration tests `library.integration.test.ts`                                                        |

### 26.2 — chantier 2: MyAnimeList (Watched) ✅

| Area              | Delivered                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **API MAL**       | Official v2 `GET /users/{name}/animelist` · header `X-MAL-CLIENT-ID` only (no OAuth) · `malService.ts`                                      |
| **List statuses** | `watching`, `completed`, `on_hold` → internal catalogue ids via `Anime.idMal`                                                               |
| **Resolver**      | `listResolver.ts` + `watchedPoolResolve.ts` — one provider per profile (AniList **XOR** MAL); cross-provider union/intersection OK in multi |
| **DB**            | `Profile.malUsername` · index `Anime.idMal` — migration `20260712200000_profile_mal_username`                                               |
| **Shared**        | `watchedList.ts` (`hasWatchedListLink`, `watchedListProvider`) · socket `malUsername` on `GamePlayer` / `SocketData`                        |
| **Server**        | Profile link mutual exclusivity · warm lobby · Watched gates · `validateWatchedStart`                                                       |
| **Client**        | Profil : deux boutons **Lier** + logo AniList / MAL · `WatchlistLinkDialog` · hub Watched gates · copy FR (On-Hold)                         |
| **Admin**         | Stats `watchedListLinked` + breakdown AniList/MAL · `ProfileView` / `RoomsPanel` affichent MAL                                              |
| **Config**        | `MAL_CLIENT_ID` local + Render (`apps/server/.env.example`)                                                                                 |
| **Tests**         | `malService.test.ts` in CI · `watched.integration.test.ts` (no-list + MAL pool) · `watchedList` / `watchedSource`                           |

**Bugfix (MAL mapping):** `mapMalIdsToCatalogueIds` must **not** filter `isLocked: false` — `isLocked` is an ETL freeze flag, not a playability gate. Without this fix, MAL lists mapped to 0 catalogue animes locally.

### 26.2 — polish: first-paint / load UX ✅

| Area                 | Delivered                                                                            |
| -------------------- | ------------------------------------------------------------------------------------ |
| **Home eager**       | `Home` import synchrone — plus de lazy/Suspense skeleton sur `/`                     |
| **App-shell**        | HTML shell hors `#root`, overlay jusqu'au paint React (`dismissAppShell` même frame) |
| **Skeleton**         | `AppSuspenseFallback` + `RouteSkeletonFallback` → `null` sur `/`                     |
| **Header**           | Placeholder profil (`ProfileButton loading`) dès session, sans attendre `profile`    |
| **Motion cold load** | `isFirstLandingPaint()` — pas de `fade-in` / `slide-up` au premier paint             |
| **Shell parity**     | `app-shell.css` aligné sur vraie Home (actualités, polices self-hosted, chip profil) |

### 26.2 — polish: in-game performance ✅

| Area           | Delivered                                                                                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Timer**      | `useMatchCountdown` + `MatchCountdownOverlays` (`apps/client/src/features/game/`) — progress 100ms, chiffres 250ms ; `Game.tsx` ne re-render plus à chaque tick |
| **Visualizer** | `AudioVisualizer` CSS-only (`.eq-bars` in `index.css`) — zéro `setState` pendant la manche                                                                      |
| **GPU**        | `backdrop-blur` retiré des surfaces in-game (cartes joueurs, top bar, overlays, timers…) → `bg-*/95` opaques                                                    |
| **Profiler**   | `DevRenderProfiler` (`components/dev/`) — dev only, log commits React > 8ms sur layout + countdown                                                              |
| **Tests**      | `useMatchCountdown.test.ts` (pure `computeMatchCountdown`)                                                                                                      |

**Symptôme ciblé :** ralentissements / animations saccadées en partie (ex. MacBook Air M1) — cause principale : timer 100ms sur tout l'arbre `Game` + visualizer 100ms + `backdrop-blur` GPU.

**Vidéo floutée :** blur live `blur-xl` (24px) → `blur-[25.2px]` (+5%) pour masquer davantage l'image (`VideoStage.tsx`).

### 26.2 — tweak: blurred video concealment ✅

| Change       | Detail                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------- |
| **Blur +5%** | Mode `videoMode: 'blurred'` — `blur-xl` (24px) → `blur-[25.2px]` in `VideoStage.tsx`      |
| **Why**      | Slightly stronger hide of the anime frame during guessing without changing mode behaviour |

### 26.2 — gameplay: solo guess phase aligned with multi ✅

**Problem (before):** en solo, la manche passait immédiatement en révélation dès la première réponse — le joueur ne pouvait ni profiter du chrono complet ni modifier sa réponse.

**Behaviour (after):** le solo suit le même déroulement que le multijoueur pendant la phase `guessing` :

| Moment             | Solo                                                           | Multi (inchangé)                                                                        |
| ------------------ | -------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Réponse soumise    | Score mis à jour, badge « réponse envoyée », input reste actif | Idem                                                                                    |
| Changer de réponse | Autorisé (même mode : typing / carré / duo)                    | Autorisé jusqu'à la fin du chrono                                                       |
| Fin de manche      | Chrono écoulé **ou** clic **Révéler**                          | Chrono **ou** tous les connectés ont répondu **ou** vote skip majoritaire en révélation |

**Bouton Révéler (solo uniquement) :**

- Libellé **Révéler** (ex-**Passer**), icône œil.
- Visible seulement si `submittedAnswer !== null` et `phase === 'guessing'`.
- Réutilise l'événement existant `game:skip_round` → `MatchEngine.forceEndRound()` — **aucun nouvel event socket**.

**Fichiers :**

| Layer  | File                                                                             | Change                                                                     |
| ------ | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Server | `apps/server/src/modules/game/engine/MatchEngine.ts`                             | Retrait du `endRound()` anticipé quand `isSolo && allConnectedAnswered()`  |
| Client | `apps/client/src/features/game/components/modes/standard/parts/VideoStage.tsx`   | Bouton Révéler (condition + copy)                                          |
| Client | `apps/client/src/features/game/components/modes/standard/StandardGameLayout.tsx` | `handleSoloSkip` → `socket.emit('game:skip_round')` (inchangé)             |
| Client | `apps/client/src/pages/Game.tsx`                                                 | `submittedAnswer` + placeholder « Changer votre réponse… » (déjà en place) |

**Tests :** pas de test unitaire `MatchEngine` dédié (setup lourd) ; lint client OK · suite serveur 28 passés (working tree).

### 26.2 — release content ✅

| Area        | Delivered                                                                          |
| ----------- | ---------------------------------------------------------------------------------- |
| **News**    | Actualité v26.2 (`newsData.ts`) — Librairie, MAL, solo Révéler, perf               |
| **Roadmap** | Librairie + MAL cochées (`12 juillet 2026 — avec la v26.2`) · dates Q3/Q4 ajustées |
| **Home**    | Tag version `v26.2` · app-shell aligné                                             |

## Boundary 26.2 — closed ✅ (2026-07-12)

| Item                           | Statut                    |
| ------------------------------ | ------------------------- |
| Code + push `main`             | ✅                        |
| CI GitHub                      | ✅                        |
| Migrations prod                | ✅ (schéma déjà en place) |
| `MAL_CLIENT_ID` Render         | ✅ (configuré)            |
| `ARCHITECTURE.md`              | ✅                        |
| Tags `26.1` + `26.2`           | ✅                        |
| Historique migrations Supabase | ✅ aligné                 |

**Historical outcome:** v26.3 shipped after this boundary.

Full 26.1 write-ups: [`docs/progress-archive/v26.1.md`](./docs/progress-archive/v26.1.md).

## Recent key decisions

- **Quiz du jour (26.6):** not a Match. One attempt, forfeit-on-leave, Paris midnight, dedicated streak/XP. Admin shuffle is franchise-uniform and must not lock to openings. Reveal likes use the catalogue song id.
- **Player settings (26.6):** comfort prefs are local-first + account-synced; privacy audiences and list links are account-only and server-enforced. Sounds off by default; hidden status is never fake offline. Volume/mute apply to every preview surface, not only in-match.
- **Artist precision (26.6):** guess the performer, not the song title. QCM/autocomplete use billed units; first billed unit is the QCM target. Song-title / OP-ED sequence deferred to backlog.
- **List integrations (26.6):** AniList and MAL may stay linked together; one canonical `activeListProvider` drives Watched and falls back atomically when unlinked.
- **MAL cross-provider multi:** each player's pool resolved separately (AniList ids or MAL→`idMal`), then union/intersection on catalogue `Anime.id`.
- **MAL statuses:** `on_hold` included alongside Completed/Watching (product choice 26.2).
- **Librairie (26.2):** playable = `downloadStatus: COMPLETED` only. Tree paginated by franchise; search (`q`) switches to flat song pagination.
- **Graphiques profil:** deferred to 26.x+ backlog (`PLAN.md` backlog) — DB snapshots persist at match end; UI/API removed from 26.3 scope.
- **Quick Draw → Sprint (26.3):** renommé `sprint` partout ; typing-only multi ; podium bonus relatif aux **corrects** ; config + in-game + game-over + historique profil ; classement vitesse reveal-only ; re-réponse autorisée jusqu’au chrono.
- **GameForm (26.3):** full-screen `/play/create` ; nav Général/Source/Avancée ; salon en sidebar multi ; modes en haut ; scroll-spy rejeté.
- **Watched mode:** QCM distractors use the same `watchedIds` as songs; global fallback **opt-in only**. See `docs/game/watched-qcm-choices.md`, `watched-pool-threshold.md`.
- **Playlist (lobby):** cumulative **song-id** exclusion across matches in the same salon (`Room.priorMatchSongIds`); auto-relaxation when the filtered pool is too small; stale-match abort on lobby return.
- **Playlist order (fix A, 26.2):** removed `smartShuffle` « largest franchise first » opener bias. After franchise-diverse pick (`pickBestCandidates`), round order is a uniform Fisher-Yates shuffle (`shuffleArray`). Diversity at pick time unchanged; adjacent same-franchise rounds possible only when pass 2 had to duplicate franchises (small pool).
- **First-paint UX (26.2):** app-shell HTML conservé jusqu'au commit React; Home eager; header profil placeholder; animations landing désactivées au cold load. Shell aligné pixel-par-pixel sur Home (fonts + actualités).
- **In-game perf (26.2):** countdown isolé (`MatchCountdownOverlays`), visualizer CSS-only, suppression `backdrop-blur` in-game, `DevRenderProfiler` en dev. Mode vidéo floutée : blur +5% (24px → 25.2px).
- **Solo guess phase (26.2):** même chrono que le multi — pas de révélation instantanée à la réponse ; bouton **Révéler** actif après la première réponse (`game:skip_round`).
- **Lobby edit stuck after socket replace (26.3 fix):** après `server namespace disconnect`, re-`lobby:join` au reconnect + exit config au submit — voir § _26.3 — fix: lobby settings stuck_.
- **Admin catalogue tree (26.3 fix):** abort + loading overlay · `altNames` ILIKE · filter sons par query · batch animes/songs — voir § _26.3 — fix: admin catalogue tree search_.
- **Song likes (26.4):** `SongLike` is server-only (Express API + Prisma owner connection, no PostgREST grants, RLS on as defense-in-depth). Per-song counter is denormalized in `Song.likeCount` and written **in the same transaction** as the like — never recomputed on read.
- **Migration source of truth (26.4):** `_prisma_migrations` only. `supabase_migrations.schema_migrations` is left to dashboard-applied SQL (RLS, storage); no Supabase CLI in the repo, so do not mirror Prisma migrations into it.

## Roadmap (see `PLAN.md`)

| Version    | Scope                                                                                                                                                                      |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **26.1**   | Delete account · AniList pool + opt-in · lobby rules · video modes · song start · admin lobby bots — ✅ all shipped                                                        |
| **26.2**   | Librairie ✅ · MAL Watched ✅ · polish UX/perf ✅ · solo guess + Révéler ✅ · shipped 2026-07-12                                                                           |
| **26.3**   | Engine tests + doc ✅ · GameForm ✅ · Sprint ✅ · polish ✅ · snapshots data ✅ · release content ✅ · lobby reconnect fix ✅ · admin catalogue search fix ✅ · tag `26.3` |
| **26.4**   | Song likes full ✅ · library views ✅ · **boîte à idées** ✅ · **classement global** ✅ (5 metrics) · release content aligned ✅ · tag `26.4`                              |
| **26.5**   | Endings catalogue ✅ · OP/ED filter ✅ · artist credits + locks imported ✅ · staff playlists ✅ · hardening ✅ · tag `26.5`                                               |
| **26.6**   | Quiz du jour ✅ · player settings ✅ · Artiste precision ✅ · Ko-fi ✅ · news/roadmap/Home ✅ · close: commit, CI, tag                                                     |
| **26.6.1** | Reveal answer-type icon ✅ · reveal = min(guess, 15s) ✅ · Home/menu life dropped · `52ce827`                                                                              |
| **26.6.2** | Volume persist across reload ✅ · header XP ring after matches ✅ · no `SITE_VERSION` bump                                                                                 |
| **26.7**   | **Vitesse** ✅ · **Chrono** solo + versus ✅ · pokédex found bar ✅ · Admin panel rework remaining · heard / found / liked sources dropped                                 |
| **26.x+**  | Period/friends leaderboard filters, saviez-vous, achievements, competitive, user playlists, EN i18n, light mode, …                                                         |

## Conventions

- End each **26.x** update: checklist in `PLAN.md` · condense the phase here · archive detail
  under `docs/progress-archive/` · propose a Conventional Commits message when requested.
- One chantier at a time per `PLAN.md`; document decisions and test status.
- Engineering playbook (CI, typing, tokens, graphify): [`AGENTS.md`](./AGENTS.md).

## Shipped commits (v26.4)

`PLAN.md` / `PROGRESS.md` are gitignored, so they never appear in a commit. The planned five-way split was folded into two commits on `origin/main`:

| SHA       | Message                                                          |
| --------- | ---------------------------------------------------------------- |
| `8b027e6` | `feat(26.4): ship likes, ideas board, and public leaderboard`    |
| `4e32022` | `fix(26.4): date the roadmap 2 September and flag new home CTAs` |

**Still open:** `skills-lock.json` (graphify skill pin) — commit as `chore(tooling)` or add to `.gitignore`.
