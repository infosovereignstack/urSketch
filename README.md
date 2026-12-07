# urSketch for Urbit

A multiplayer drawing game hosted on Urbit ships. One Gall agent owns rooms,
checks guesses, awards points, and synchronizes vector drawings over Ames.
The browser uses Eyre channels directly, with no npm dependencies or external
services. All browser assets are embedded and served by the ship.

## Install from the publisher

urSketch 0.49.0 is published from `~dister-dozzod-sarhut`.
On another ship, run:

```hoon
|install ~dister-dozzod-sarhut %ursketch
```

You can also browse that ship in Landscape’s app discovery and select urSketch.
After installation, open its tile or `/apps/ursketch` for the animated intro.
Choose **Play now** to enter the username screen at `/apps/ursketch/connect`.
Choose a display name and press **Connect** to enter the room browser at
`/apps/ursketch/play`. The
publisher must be online for a new ship to download the desk and updates.
The published desk currently targets Zuse 408.

Existing installations can change their update source by running the same
`|install ~dister-dozzod-sarhut %ursketch` command. This updates the existing
desk without uninstalling the app. The former comet update bridge is retired.
Public Free Draw discovery also runs on `~dister-dozzod-sarhut`; the Lounge and
Gallery remain on `~sarhut`. Public game servers are listed automatically;
English US 1 runs on `~habryl-ragdus-dozzod-sarhut`.

Voicemail is the asynchronous telephone mode. Its threads and private turn data
live on `~picter-dozzod-sarhut`; open its tab and choose **Open Voicemail Browser**.
Each player claims and completes one contribution, with the timer starting after
the previous contribution loads. Timed-out claims reopen without submission.
Unfinished threads use sealed covers; albums become visible only when complete.
See [the 0.58.0 release notes](docs/releases/0.58.0.md) for limits and validation.


## Install from source

Use a **new dedicated desk** on each participating ship. In the Dojo:

```hoon
|new-desk %ursketch, =gall &
|mount %ursketch
```

In your computer’s terminal, from this directory:

```sh
python3 scripts/build.py
python3 scripts/install.py /absolute/path/to/your/pier/ursketch
```

Back in the Dojo:

```hoon
|commit %ursketch
|install our %ursketch
```

Log into the ship’s web interface, then open `/apps/ursketch` on that same origin.
The installer preserves the runtime version and standard mark files created by
`|new-desk`, so it does not copy a stale kernel version from another project.

To update source later, rerun the two Python commands and `|commit %ursketch`.

The desk and agent are both `%ursketch`. `/apps/ursketch` is the animated intro;
`/apps/ursketch/play` opens the lobby directly.
Install this desk on every participating ship. Existing rooms and browser
preferences from another app are separate; create new rooms.

## Play

- Search a host ship with the **Search →** button, then select a room.
- Save or select a display name in **Who’s playing?** on the landing page.
  Profiles stay in your browser, while names in a room are synchronized by its
  host. Urbit ship identity still authenticates actions.
- The game fits laptop viewports; the players and game log are on the left,
  conversation is below, and the canvas is on the right. The timer uses a grey dial that turns red for the final 20 seconds.
- Create a room on your own ship. It supports 2–10 players.
- Friends install urSketch on their ships, open their own `/apps/ursketch/play`, and
  enter your ship in the search box above the room list.
  Search and join each show progress until the host responds.
- Invitations are currently disabled. Players join from the room browser on their own ship.
- The owner starts the first game by clicking the yellow banner above the canvas. At least two players must be present. Each artist is assigned a word and immediately has 120 seconds to draw. The first correct guess starts a full 20-second finish window. Guessers use the input under the Game log.
- Correct guesses earn 10, 9, 8, 7, 6, then 5 points each. The drawer earns
  10 points for the first solve and 1 for each additional solve. Hints reduce
  that initial artist reward to 5, then 4, then 3 points. No solves means
  no drawer points. A turn ends when everyone guesses,
  time expires, or the artist passes. The result is logged and the next artist starts immediately.
- Before anyone guesses correctly, the drawer can press **Give hint** at most
  three times. The first shows the word's letter count and blanks. The next
  two reveal one random, previously hidden letter position each. Spaces stay
  visible, and revealed letters last through the turn and refresh/rejoin.
  Give hint closes after the first correct guess; Skip becomes Done.
- Open the game screen's **⚙ Settings** for volume, mute, audio output,
  a test sound, theme, reduced motion, and larger chat text. Preferences are
  saved in this browser. Classic is the default; Blingee adds pink glitter, hearts and black velvet chrome. The previous Default theme is hidden. Classic uses the supplied drawer/
  guesser layouts, floating palettes, compact panes, and original control sprites. Grubbery
  Theme is a coming-soon placeholder. Game effects honor the same master volume, mute, and output device.
  Output selection depends on [browser support](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/setSinkId);
  unsupported browsers use system default. Microphone permission is not requested.
- A game contains exactly 10 drawing turns total, one artist per round. The owner can start another game afterward.
- The drawer has Pen (**P**), Brush (**B**), Spray (**Y**), Eraser (**E**),
  Rectangle (**S**), Circle (**C**), Line (**L**), Fill, Zoom (**Z**), and Clear,
  following the reference drawing controls.
  Brush is translucent; selecting a shape again toggles filled/outline.
  Shift constrains shapes; Shift+Clear clears with the selected color.
- Use **1–8**, **9**, **0** for widths 1–8, 16, 32; left/right arrows adjust
  width and up/down arrows adjust brightness. **D** toggles black/white,
  **Alt+click** samples a color, **Space+drag** pans, and **+ / −** zoom.
  Space+Alt+click zooms in; Space+Command+click or Shift+Zoom zooms out.
  Double-click Zoom to reset zoom and pan. **Tab** switches between Game and Chat inputs.
- There are 24 reference colors including browns, an advanced color picker,
  width preview, and palettes whose grip allows rearrangement or double-click
  rotation. Their placement is saved on your ship.
- After a refresh or interrupted connection, the lobby expands the previous room with **Reconnect** and
  **Forget** for two minutes. The host retains your archived identity and score. Connected players renew their place automatically. Temporary heartbeat failures
  retry within that window instead of immediately returning you to the lobby.
  Recovery state is synchronized between tabs. An expired lobby recovery card
  never sends a leave request for a game active in another tab. Departure
  messages distinguish leaving from a two-minute disconnect timeout.

One identity per ship prevents a browser from claiming another ship’s score or
artist permissions. Correct guesses are replaced with a success message.
The game log and conversation are separate. Chat messages containing the
answer are rejected during a drawing turn. Guessers receive no word length or letters until the drawer gives a hint.
The full answer remains private until the turn is revealed.
Returning to a room restores the authoritative drawing and scores.

## Source and checks

```text
desk/app/ursketch.hoon       Gall, HTTP, private per-ship views, JSON actions
desk/lib/ursketch-game.hoon      Pure turn and timer rules; 100 drawing prompts
desk/lib/ursketch-types.hoon     Versioned state’s shared data types
desk/lib/ursketch-wire.hoon      Compact vector codec and stream proxy cache
desk/lib/ursketch-assets.hoon    Generated browser bundle
desk/gen/ursketch-rules.hoon Rules regression checks
desk/gen/ursketch-wire.hoon  Codec, bounds, and snapshot cache checks
desk/gen/ursketch-bandwidth.hoon Encoded-payload benchmark
web/drawing.js             Drawing tools and deterministic command replay
web/settings.js            Local audio, theme, and accessibility preferences
web/logo.svg               Header logo and browser favicon
web/tile.png               Centred intro wordmark on the light blue app tile
web/                       HTML, CSS, and JavaScript source
scripts/                   Asset builder and dedicated-desk installer
tests/                     Browser integration checks
```

Run the Hoon rules checks from a Dojo with the urSketch desk selected:

```hoon
=dir /=ursketch=
+ursketch-rules
```

`python3 scripts/build.py` regenerates the embedded browser bundle. JavaScript
can be checked with `node --check web/app.js` and `node --check web/drawing.js` and `node --check web/settings.js`. See `tests/README.md` for the
browser integration checks and verification record.

## Current scope

Rooms live on the host ship; browse a known host to find its rooms. There is no
global directory, password room, spectator role, moderation panel, or imported
external word list. urSketch code and branding are original. Third-party Classic
control graphics are credited in [NOTICE.md](NOTICE.md).

Drawings travel as lossless vector commands, with up to 12,000 commands per
turn and 80 commands per batch. Updated clients use compact numeric tuples
and indexed drawing deltas. Ordinary drawing updates send only new commands;
chat, guesses, scores, and other room metadata do not resend drawing history.
Joining, reload, and recovery use complete snapshots. Missing deltas trigger
an automatic snapshot request; duplicates are ignored. Proxy ships maintain
a complete cached view for additional local tabs.

## Animated introduction and audio

Landscape opens the supplied animation with the selected original PNG wordmark.
The original video stream is preserved rather than recreated. The real Play
now target follows its button frame by frame; Instructions opens the rules.
Play now opens the separate username screen; Connect saves the display name
and opens the room browser. Direct invitations still open the game.

The music is `desk/media/audio/music/theme_song.mp3`. Game cue files live
in `desk/media/audio/cues/` and play from confirmed room events. The theme starts
immediately without waiting for video loading, subject to browser autoplay
permissions and saved mute preferences. If autoplay is blocked, the first real
click or key retries it; there is no bottom control bar.

The intro's top-right gear opens the same Settings menu as the game. **Theme
song at 25% volume** applies one quarter of its normal level after master volume;
**Disable theme song** stops only the music. Both are saved in this browser.
Master mute, volume, and selected audio output still apply. Each animation loop
resets the song to the video’s local playhead so music, logo brightness and moving
buttons repeat together. Reduced motion
pauses visuals independently of music. Leaving or hiding the intro pauses audio.

The animation displays at 90% of the 0.8.0 size (72% of its original size).
Decoded footage is rendered on one sRGB canvas, with compression noise in the
two flat blues normalized to the sampled colours. Screenshot pixels at the
scene boundary match the page, including fades. The entire original-logo
rectangle is rebuilt from the blue background and circle, removing all baked
lettering beneath the new logo.
The selected PNG stays unchanged; rendering removes faint low-alpha halo pixels
while preserving the opaque lettering. See `desk/media/README.md` for media
storage/build details and `NOTICE.md` for source credits.

## Username screen

`/apps/ursketch/connect` follows the supplied silver login reference, without
people or a password field. The welcome text is owner-supplied. Username is
prefilled with the full authenticated ship's @p, including comet names, and can
be replaced with a display name. Connect opens the native ship channel, saves
the profile, then navigates to the room browser. A failed connection leaves the
form available for retry. No room browsing starts until Connect is pressed.

The old player editor is replaced in the room browser with the current name
and a Change name link. Saved player names remain local to this browser/ship.
Native profile validation allows at most 96 UTF-8 bytes; the form uses the same
limit instead of truncating long ship IDs. Select a player's name in a room by
click or keyboard to inspect their display name and permanent Urbit ID.

`web/connect-logo.svg` is a separate silver-gradient variant of the canonical
logo, using sampled colours from the reference. The original PNG, intro logo
and Landscape tile are unchanged. `web/connect.css` keeps the desktop reference
geometry and stacks the form for small screens.

## Classic room browser

The /play lobby follows the owner's 1280×720 reference: compact urSketch logo
with a v-prefixed version in small black text below it, beveled controls, pale welcome
panel, blue scroll rails and a right-hand room table. Instructions, Settings and
Create Room remain functional. There is no Studio or language selector. The
bottom field sends Global Chat messages. Ship search is above the
room list; successful searches clear the field and show room names, or None found.
Known hosts remain remembered for the player count without a ship-name dropdown. The existing game-screen theme and drawing layout are independent.

The room heading counts distinct Urbit IDs across reachable known host ships,
including players in rooms hidden by either filter. Known hosts are stored per
browser/ship (up to 20) and watched for live lobby updates. A ship in multiple
rooms or hosts counts once. The title tooltip reports reachable/known scope.
Older hosts without player IDs contribute a conservative minimum, marked ≥.
Unreachable hosts are excluded rather than presenting stale counts as live.

Full means the room’s configured capacity (normally 25); empty means zero.
The two filters are independent and saved on your ship. Point to a room name for its phase/capacity, or its player count
for names and ship IDs. Click a room name to join. Recovery expands the matching room row.
The invitation UI is disabled.

## Discovery and Lounge chat

Public Free Draw hosts advertise room metadata to `~dister-dozzod-sarhut`.
`web/discovery-config.json` and `desk/lib/ursketch-social-config.hoon` must agree;
the build checks this. Local canvases open independently of remote discovery.
Multiple browser tabs share one native proxy subscription and receive cached
metadata; failed browser discovery retries without concurrent duplicate requests.
Friends Only metadata stays between friends and is not sent to the public directory.

The server-browser feed uses the Groups Lounge channel on `~sarhut`. The former
Global Chat endpoint/action is removed in 0.47.0. Upgrade discards its old message
history and closes old subscriptions. The legacy state slot remains empty solely
so existing rooms, profiles, preferences and other saved data migrate safely.
Older browsers must update and refresh; no comet compatibility service remains.

## Game sounds (0.12.0)

The nine provided cues cover joining, new drawing turns, your turn to draw,
private close guesses, your correct guess, another player’s correct guess,
accepted hints, player rules reminders, and the finish timer. The player menu
offers **Warn about game rules**; reminders appear in the bottom room Chat.

Close guesses are checked on the host using normalized edit distance (including
transposed letters) and substantial contiguous matches. Only the sender receives
the “guess is close!” response; the answer stays on the host.

Drawing turns last 120 seconds. The first solve starts a full 20-second finish
window; later solves do not reset it. When everyone has solved, the round ends immediately. Solve order and the finish window survive a correct guesser leaving. Saved
rooms upgrade to state 7 while preserving drawings, scores, names, hints, and
shared chat. Four ticks per
second are scheduled on the Web Audio clock. Leaving, muting,
or ending the turn stops scheduled ticks. The remaining ticks are scheduled
in advance so background-tab timer throttling cannot change their tempo;
turn alerts can also sound while the game is in a background tab. Snapshot history does not replay cues.
A browser interaction enables game audio; browsers enforce this autoplay rule.

`scripts/clean_turn_audio.py` subtracts the aligned SomeoneElseGotTheWord reference
from YourTurnToDraw using fractional delay and a smoothly varying gain. It keeps
all 92,160 stereo samples (44.1 kHz) and does not crop the clip. The original is
kept in `assets/audio-originals/`; the reproducible report is
`artifacts/turn-audio-cleanup.json`. Rerunning requires NumPy, SciPy, and ffmpeg.

## Classic and Blingee update (0.13.0)

Classic is selected for fresh browsers and replaces any saved former Default
selection. Both Classic and Blingee share the full 1000×700 drawing surface,
fit without cropping. The display fills the entire drawing panel, mapping pointer coordinates to the shared vector surface. Changing themes
resets zoom while retaining drawing commands. Every new drawing turn resets
the artist to a black pen. Create-room and word-choice menus use Classic
controls, and the room header uses the current urSketch wordmark. The browser
favicon uses the blue app tile.

The room browser lists configured public game servers. Public Free Draw
discovery uses `~dister-dozzod-sarhut`. Creating a room uses your own ship.

NewRound plays when the automatically assigned drawing turn begins. Close guesses never enter the public room log and only their
sender receives the close feedback. Select Game or Chat by clicking its title,
log or input; the selected log is yellow and the other is white.

A signal timeout is a browser request deadline (normally 30 seconds), distinct
from the host-action acknowledgement deadline (normally 60 seconds). Local room
creation allows 180 seconds for HTTP and 240 seconds for acknowledgement, shows
progress after 30 seconds, and retains the room ID for safe explicit retries.
Creating a room only contacts your own ship; browsing or shared-chat availability
does not gate it. A timed-out action may
still have reached the ship; mutations are not retried automatically. Host
rejections mean a native rule/permission check failed; action-specific messages
now describe likely causes. The old acknowledgement contains no detailed error,
so these explanations do not identify a past incident's exact cause.

[GlueWear PR #1 source review](docs/gluewear-pr-1-review.md) records compatibility
issues and recommended fixes. The embedding PR has not been merged.

## Immediate rounds update (0.14.0)

Words are assigned automatically with no prep or reveal pause. Artists see a
yellow word/rules banner until their first mark. The canvas clears between
rounds and remains visible after the tenth round. Game logs retain ordered
results, with private artist prompts and private solver word/score messages.
The guessing field receives focus on joining and after drawing.

A normal tab close sends a room leave immediately; refreshing or navigating
away does too. Crashes, offline devices and browsers that discard the final
request still use the existing two-minute presence timeout.

Countdown ticks have fixed, unique slots per turn, preventing an exhausted
audio queue from re-arming after clock divergence. The intro circle repair
uses its measured blue palette instead of sampling a pixel obscured by the
animated exclamation mark and lightbulb.

## Canvas and name-page update (0.14.1)

The canvas fills the drawing panel in both themes, including its top and
bottom edges, instead of leaving letterbox bands. Shared 1000×700 vector
coordinates and zoom/pan remain compatible with existing drawings. The Name
page now explains permanent Urbit IDs and editable display names; its text
panel expands to contain the longer copy.

## End-of-game celebration (0.15.0)

The tenth round starts a host-timed 40-second celebration. The drawing panel
turns black with local fireworks, synthesized boom/crackle audio, and white/red
captions around a larger gold winner name. Tied leaders appear together. The
Game log announces the final winner and score in bold red text; the dial is
blank. There is no social-sharing button.

The host saves the winning names/score after final-round points are awarded,
so leaving, changing names or refreshing cannot change that outcome. Rejoining
uses the remaining celebration time. Restart is blocked until the 40 seconds
expire, then the owner can start a new ten-round game. The last drawing remains
stored beneath the celebration and returns afterwards. State-7 rooms migrate
to state 8 with existing drawings, scores and private messages intact.

Fireworks use the existing volume, mute and output-device preferences. Reduce
motion keeps the winner art on black without moving particles. Animation is
local; particles and audio data are never broadcast between ships.

## Continuous games and player removal (0.16.0)

Only the first game requires Start game. After the 40-second celebration the
host resets scores and immediately assigns the next game's first word. If
there are fewer than two players, the room waits and resumes automatically
when someone joins. The final drawing is cleared before the fireworks begin.
State-8 rooms migrate to state 9 with a persistent started flag.

Click a player's name and choose **Remove player** to remove them when you
are the room owner. The host enforces the permission, removes their presence
lease, and returns their active clients to the lobby. Removal is not a ban;
they can deliberately join again. Refresh/history restoration of a room URL
now offers **Rejoin** instead of automatically joining from a stale tab.
Normal newly opened invite links still join directly. Heartbeats never add
missing room members. This closes one reproducible ghost-rejoin path without
claiming it proves the cause of a past network incident.

Tool buttons use state-neutral icons with one pressed selection and contained
rectangular hit areas. Selecting a tool cancels unfinished gestures, and tool
keyboard focus follows the selected tool. Returning from Fill to Pen restores
the pen cursor and stroke commands without keeping a second highlighted tool.

## Character builder and manual discovery (0.17.0)

Connect now follows the supplied character-builder reference, retaining the
current high-resolution logo and current wording. Body, face and hat arrows
compose the original SVG artwork, with six bodies, nine faces, ten hats and a
no-hat option. The layout fits laptop and phone screens.

Characters save under the player's Urbit identity on their ship when Connect
succeeds; a browser draft also survives reopening the page. Stable IDs persist
choices independently of catalog order, added parts and renamed labels. An
older client preserves unknown IDs while previewing a fallback instead of
silently overwriting a newer character. State 9 migrates to state 10, retaining
rooms, scores and names and adding a separate avatar map. The authenticated
`/apps/ursketch/character` endpoint restores the local ship's saved character
without opening a channel on the Connect page. Peer room snapshots carry their
chosen parts for the upcoming game-room character layout.

The room browser starts idle. Global Chat still connects, but no host-room
subscriptions or discovery requests run until Search or Rejoin is selected.
New invite links can still join their named room directly. Known-host counts
start loading after a deliberate search.

To add character parts, keep existing IDs in `web/characters.json`, append a
new part with its stable ID and alignment, and place its SVG under
`desk/media/characters/{body,face,hat}/`. Never reuse IDs for different art.
The build supplies content-addressed URLs automatically.

## Character roster and supplied fireworks (0.20.0)

The game roster follows the supplied mockup: proportional SVG characters, the
existing game font, local-player name in green, other names in black, red point
totals and the supplied pencil beside the current artist. Rows keep a stable
order while the pencil follows the native drawing turn. Ten rows fit the desktop
and laptop panel; narrow phones stack names and points beside each portrait.

The original `Fireworks.mp3` replaces synthesized bursts. Its decoded buffer
loops continuously through the 40-second celebration, resumes at the proper
offset after mute, audio-context suspension or rejoin, and stops at the deadline
or on leaving. Master volume, mute and output-device preferences still apply.
The supplied pencil SVG is also the favicon on the intro, Connect and Play pages.

## Expanded word bank (0.20.1)

The approved 400 additions expand the native word bank from 100 to 500 unique
words and phrases. Original entries remain included; the new bank is used for
subsequent automatically assigned drawing turns.

## Additional themes (0.21.0)

Settings → Theme now includes Frutiger Aero, Milady, Terminal, Dark Souls,
Kitty Cat, Pikachu and Garfield alongside Classic and Blingee. The choice
saves locally and applies to Connect, the room browser, dialogs and game
chrome. Classic remains the default. Terminal uses monospace fonts and dark
green chat panels; other themes retain yellow selected and white inactive
game chats. Drawing pixels, palette colors and character proportions stay
unchanged across themes.

Editable original badges and repeating motifs live in `web/theme-art/`;
`web/themes.css` defines materials and palettes. The build embeds these SVGs
without external requests. Milady takes its pastel Y2K direction from the
[official Milady aesthetic description](https://miladymaker.net/).

## More themes (0.22.0)

Settings → Theme adds Snoopy and Woodstock (cream paper, inked borders and
a doghouse/bird badge), Mountain Dew (citrus-green can chrome and diagonal
motifs), and M1A1 Abrams (riveted olive crew-compartment panels, amber controls
and a sight emblem). These use original local SVG decoration. M1A1 uses dark
selected/unselected chat panels and monospace controls. Canvas pixels,
characters, tools and gameplay retain their existing behavior.

## Settings, audio and resilience (0.23.0)

Settings fills 85% of the viewport, with Sound/Theme song on the left and
Appearance/accessibility on the right. Small screens stack the two sections
inside a scrolling dialog. Intro and game clients share the same layout.
Fireworks play at half their previous gain during the first 20 seconds of the
40-second celebration. A late arrival or unmute cannot restart that audio
window; the visual sequence and other cue levels are unchanged.

Room watches retry automatically without rejoining, preserving the canvas.
Closed Eyre channels restore their watches, slow heartbeat errors no longer
locally evict members, and authoritative membership updates take priority over
canvas repair. Ordinary guesses/chat/hints no longer rebroadcast the room
browser. See [capacity and connection details](docs/SCALING.md) for exact limits,
500-player planning, measured payloads and what has not been load-tested.

## Ranked players and word history (0.24.0)

The roster sorts by score, highest first, retaining its previous order for ties.
The pencil follows the current artist independently of rank. Player names are
black except the local player, who stays green, and correct guessers, who turn
green for the remainder of the drawing round. This applies across every theme.

Each room saves its last 100 assigned words. The next word is chosen only from
words outside that history, including across games and saved-state reloads.
Skipped words count too. Upgrading an existing room seeds its history with the
current answer; older answers cannot be reconstructed because previous versions
did not save them. Deleting an empty room also deletes its word history.

## Spider-Man theme (0.25.0)

Settings → Theme adds **Spider-Man · Tobey Maguire**. The supplied film artwork,
burgundy and midnight-blue panels, silver webbing, warm ivory fields and custom
mask badge follow the Raimi-era suit references. Green Goblin appears only as a
small cameo in the settings preview. Connect, the room browser, dialogs and game
chrome share the theme; the existing logo, game font, drawing colors and player
name colors remain intact. The selection saves with the other themes.

Artwork sources and editable vector files are documented in
[the theme notes](web/theme-art/spider-man.md). All media is served by the ship.

## Matching player colors (0.25.1)

Names and scores now use the same status color across every theme: black for
other players, green for the local player, and red for anyone who has guessed
correctly during the round, including the local player. Round end clears the
correct-guess red and restores black/green. Score sorting remains unchanged.

## Room admin, undo, reconnect and mobile (0.26.0)

See the [release behavior](docs/releases/0.26.0.md) for owner controls, whole-action
undo, the three-second artwork hold, saved scores/turn positions on reconnect,
mobile Send/layout settings, theme rendering improvements and bounded finale
audio. [Word-bank notes](docs/WORDLISTS.md) link the 2,000 default words and the
500-entry Easy, Hard and Urbit lists, also posted to Notebook2.

## Lobby and canvas prompts (0.26.1)

Invitation buttons, code entry and automatic joining from invite URLs are
removed for now. Ship search, room selection and the most-recent-room reconnect
banner remain available. The host starts the first game from the same yellow
canvas banner used for the artist's word prompt. Multiword hints use blank
spaces between words, without slash separators.

## Finale audio (0.26.2)

The supplied fireworks clip now forms a finite 20-second audio track, rather
than a native looping source. Its existing half-volume level is preserved.
Afterward the audio output rests for the silent half of the 40-second finale
and wakes for the next game cue. Completed finale IDs cannot restart audio
when room updates repeat. Both wall and monotonic clocks enforce the cutoff.

## Friends, shared room and larger games (0.27.0)

Click a player's cat or name to request friendship. Friends and DMs shows
persisted incoming requests, approval status, friends' display names and rooms,
and links to preselected conversations in your own Groups app. Requesting or
accepting installs Pals from `~paldev` if needed; stopped installations resume.
The recipient can receive and deny a request in urSketch without Pals. The
urSketch Lounge button joins the public group hosted by `~sarhut`.

Public rooms now appear as ordinary rows in the browser. English US 1 is a
persistent room on `~habryl-ragdus-dozzod-sarhut`, using the Default word bank.
It remains available with zero players; the server ship is not a participant.
The first player gets host controls, which pass to another player when they
leave. The old first-joiner shared-room allocation is retired. Rooms support
25 players, with a minimum of ten rounds that increases to the game's peak
player count. Normal room search, saved score/drawing-seat rejoining, and
manual joining remain available.

The bottom chat has its own input and never scores answers; close/exact answers
are private warnings. NewRound plays when drawing ends, before the screenshot
hold. Display names and cat selections restore on the next visit. See the
[release notes](docs/releases/0.27.0.md) for integration and validation details.

0.27.1 fixes first-time DM opening by preparing the selected conversation
through Groups' New Message flow. The button waits for the target's composer
and reports popup/loading errors; it never sends a message automatically.

## Local room creation and header (0.27.3)

Friends and DMs uses Pals' native `/pals` route. Until Pals is installed, its
explainer shows installation guidance instead of a dead link. Opening the menu
does not install Pals. Game-room navigation occupies a separate centered band
above the drawing palettes; restored and dragged palettes stay below it.

Current and recovered historical wordlists are documented in
[wordlists/history/README.md](wordlists/history/README.md). Historical lists
are archives and do not change the active word banks.

## Intro hair repair (0.27.4)

The intro's logo cleanup follows the lower logo contour so it preserves the
orange-haired woman's original crown and outline. `tests/intro-hair.py` compares
all 442 source frames with the rendered animation; video and audio assets are
unchanged.

## Shared typing field and tagged friends (0.28.0)

Click Game or Chat to choose the destination of the single game-room typing
field. The selected log turns yellow. Desktop Tab changes channels; each keeps
its draft. Chat messages never award guessing points, and secret-word matches
there retain private close-guess warnings.

Friendships made through urSketch carry the Pals tag `urSketch`, preserving
other tags. Friends and DMs defaults to that category; All Friends removes the
filter. Existing mutual urSketch friendships are tagged during the state upgrade.
The compact list keeps portraits in View Profile and offers Join for current
friend room presence. The Lounge link opens the supplied public ~sarhut invite.

## Reference header and direct Lounge joining (0.29.0)

The game header places two equal button stacks beside the larger logo and tiny
version label. Room notices live in Chat; waiting instructions sit in the yellow
canvas banner. Profiles keep full Urbit IDs on one line and include Copy. Friends
already in the same room show In your room instead of an active Join game button.

The Lounge action joins `~sarhut/v1ptuanl` through Groups on the player's own ship
and opens that group, reusing an existing membership. It sends no chat message.
Intro and Connect styling remain unchanged.

## Tabbed settings and movable tools (0.30.0)

Settings separates General, Drawing Tools, Sound and Themes. Drawing tool
choices and custom positions are remembered by default; turn this off to start
each drawing turn with the black pen and your default stroke width. Visual
Default, Top and Bottom presets sit beside a Custom indicator for manual
arrangements. All palette grips support mouse/touch movement over the canvas
and rotation, with positions constrained only by the browser window.

## Ship preferences and shared pre-game drawing (0.31.0)

Settings, player/character choices, drawing preferences and previous-room
references are saved on the player's ship and restored on other devices.
Existing browser values migrate without replacing saved ship values. General
settings can skip either opening page, change the display name, restore the
Urbit ID, or open character editing.

Updated room hosts offer a shared vector canvas before the first game. The
host's Start clears it and restores the normal drawing turn. Older hosts keep
their existing pre-game behavior. Rename notices appear in Chat only.

## Public servers (0.34.0)

`web/servers.json` is the public room catalog. Add a host, stable room ID,
title and wordList (`default`, `easy`, `hard` or `urbit`), rebuild, and publish.
Install urSketch from the distribution moon on every room host. Each host
provisions only its own configured rooms; provisioning preserves existing
rooms and game state. Public rooms remain listed when empty.

Each browser watches the public hosts and any ships the player has searched,
merges rooms by host plus ID, and counts distinct players across hosts. Lobby
updates refresh occupancy live. Failed subscriptions retry with backoff; an
unreachable public host is shown as unavailable, never as a joinable empty
room. No automatic room join or remote room-creation request is made.

## Play-test refinements (0.35.0)

Guesses clear from the input immediately and can be submitted while earlier
requests are awaiting confirmation. Failed/unconfirmed requests identify the
submitted text without overwriting a newer draft. The Game log preserves a
reader’s scroll position across updates, then returns to the latest messages
after ten seconds without scrolling interaction.

Global game admins are `~sarhut` and `~tansyr-tilbus`. Permanent room admins are
`~macrep-racdec` and `~lormun-timfer-tildex-tagtyv--midnyx-racrys-macmyn-wanzod`.
Game admins can revoke/restore room-admin access in the current room; this
survives reloads until restored. Game-admin privileges cannot be revoked.
The ordinary room owner retains admin rights unless explicitly revoked.
All permissions are enforced on the host using authenticated ship identities.

English US 1 defaults to the Default word bank through the selectable-list
setting. Room admins can change the bank or difficulty. When the final player
leaves a public room, it returns to a fresh waiting lobby with shared free draw
and a Start button for its first player/admin; the hosting moon is not a player.

Settings update ship-backed preferences immediately and flush when closed,
including Escape. No Save settings button is required. Each of the five volume
categories has 0–100% steps of ten and a custom percentage input. The intro
includes a small iSketch tribute/non-affiliation notice.

## Host-routed word feedback (0.36.0)

New drawing defaults use stroke width 5. Saved default widths and remembered
tool widths are preserved, including a previously selected width of 6.

Word feedback keeps the last ten disclosed words with their original room and
host on the player's ship. Submitting feedback asks that host to queue a native
Groups DM to `~sarhut`; no email client or Groups browser tab is involved.
Messages contain Date, Time (UTC), User (display name and authenticated @p),
Room, Room host, and Feedback (selected word plus reason/custom text). Custom
text is plain text, limited to 500 Unicode characters. The separate support
email and support-DM options remain available.

The host must have Groups running. Private receipts distinguish queued and
failed submissions; retries reuse a stable DM identity to prevent duplicates.
Reports are rate limited and stored in a bounded host queue. Existing word-only
history cannot establish an original host; new observed rounds fill in that
context. Feedback does not join rooms or alter game state.

Room names are independent of difficulty. English US 1 retains its name when
admins change its difficulty or word lists.

## Admin Panel and word-list refinement (0.37.0)

Room controls now live in Settings → Admin Panel, after Feedback. The shield
launcher and separate admin dialog are removed. Game admins can grant room-admin
rights by entering any ship ID or selecting a current player, and revoke or
restore those rights in the same panel. Grants apply only to that room and
survive reloads until revoked; game-admin identities remain protected. Ordinary
room admins cannot grant rights.

Default is the only shipped built-in word bank. Easy, Hard, Milady and Urbit stay
visible as disabled menu choices while their Markdown sources are refined.
Desktop source files remain untouched. Custom Markdown uploads remain supported.
Difficulty and per-player difficulty controls are removed; the word-list
checkboxes alone determine the pool. Saved selections of unavailable banks fall
back to Default without renaming rooms or replacing the current drawing. The
legacy difficulty fields are retained only for saved-state compatibility and
are ignored when choosing words.

## Room log privacy and expiry (0.38.0)

Game and Chat independently return to the latest message after ten seconds
without scrolling interaction. Wheel, touch, keyboard and Classic scrollbar
activity pause the nudge; holding a scrollbar does not move the reader.

The room host records stable message IDs, timestamps and a fresh visibility
boundary on each join/rejoin. Room snapshots omit everything before that
player's current entry; existing players retain their own logs. Reconnecting
an interrupted subscription preserves the current entry boundary. Game state,
canvas and scores are unaffected. Old un-timestamped logs are not replayed
when upgrading.

Chat messages, including room notices and local close-guess reminders, stop
displaying after one hour. The host filters expired chat from room payloads;
an idle browser also removes it without waiting for another message. Game
messages remain available for the current entry within the existing bounded
log. Stored current logs and per-player boundaries survive host reloads.


## Responsive drawing, recovery, and Lounge chat (0.39.0)

The Default bank contains 1,714 unique entries from the revised Desktop list.
Four repeated entries were deduplicated on import; the Desktop original is untouched.
Correct guesses accept common singular/plural variants, including wire/wires,
while extra words and synonyms still require the actual answer.

Undo immediately hides your own latest action and sends its exact action ID to
the host. The host checks ownership and returns a complete canvas snapshot;
failed requests restore the drawing. In free draw, other players’ actions remain.
RESET TOOLS beside Undo selects the black pen and your saved default stroke width.
Leaving a room closes its audio context and output stream, cancels queued cues,
and prevents browser interactions from restarting old ticking or fireworks.

The previous room appears as a yellow expanded browser row with host, Reconnect,
a two-minute countdown dial, and Forget. Joining a different room preserves the
previous shortcut for ten seconds to allow accidental joins to be reversed.
After that, only the new room is remembered. This limits the reconnect shortcut,
not the host’s archived score records.

The browser joins the public urSketch Lounge (~sarhut/v1ptuanl) and its
In-Game Chat Box channel (chat/~sarhut/vjf1fsu) on the player’s own ship. Recent
channel messages appear below the welcome instructions and black divider.
Missing Groups is installed locally through the authenticated urSketch agent.
Room searches use the host-search field independently of chat.


## Lounge feed controls (0.39.1)

The browser reconnect row places Forget to the left of Reconnect, with both
buttons enlarged by about 20%. The welcome divider centers “urSketch Lounge
Game Feed”; its arrow opens the Lounge’s In-Game Chat Box directly in a new
Groups tab. Settings → Social, between Sound and Themes, can hide the feed and
its message input while retaining the welcome instructions. This preference
is saved on the player’s ship and synchronized across browsers.


In 0.39.2, the Lounge channel arrow sits separately at the far right end of the
divider, while its title remains centered. The duplicate label above the welcome
panel has been removed.


## Vector round archives and Sketch Gallury (0.40.0)

The host captures completed drawing turns through the native game agent, even
with no browser open. The new `%ursketch-gallery` agent stores the chronological
compact drawing commands, assigned word, artist identity/name, scores, portraits,
and the retained public guesses from that turn. Chat, close guesses and private
messages are excluded. Archive reads require the authenticated artist, a recorded
round participant, or the host; private personal indexes stay on each artist’s
own ship. Records survive room removal and agent reload. Artist index receipts
are acknowledged and retry after five minutes if an older client rejects them.

The winner celebration includes a scrollable review of the game’s drawings.
Settings → Social lists your previous drawings, with lazy previews. Selecting a
capture rebuilds a Classic keepsake independently of the current theme, with SVG
and PNG download controls and the full retained public guesses below. Canonical
vector data is embedded in the SVG metadata; flood-fill regions export as vector
paths, and existing character SVGs are embedded without stretching. The logo
uses its supplied raster asset. Archives are kept on their original host, so it
must be reachable when fetching a drawing that is not already loaded.

Only the saved artist can use Post to Sketch Gallury. That explicit action
creates a PNG and, as of 0.40.1, sends it through the artist’s own ship over Ames
to the approved public image host `~sarhut`. The artist then submits a native
Groups image post as their own authenticated Urbit ID, with the word and captured
display name in its title. Shared PNG URLs are public and immutable; localhost
and private-address clients can publish without exposing their own HTTP server.
Original vectors remain on the room host. No images are
posted automatically. These persistent archives and shared images grow with use.

The browser’s left-aligned divider selector switches between urSketch Lounge
Game Feed and Sketch Gallury (`heap/~sarhut/v11s4925`). The right-hand arrow
switches to the corresponding native Groups channel. Gallery images retain
their complete aspect ratios; opening one reveals existing comments and a
plain-text comment form, with comment counts on collapsed cards. Both posts
and comments use the player’s own Groups identity. The Social visibility
preference covers the feed/gallery area.

Validation includes native capture, archive/receipt/PNG persistence, viewer
authentication, state/log/feedback regressions, Groups image/reply codecs,
SVG-to-canvas pixel comparisons, mocked sharing/comment flows, and a read-only
preview against the existing Gallery example. No test posts or comments were
sent to the Lounge.


## Localhost Gallery posting (0.40.1)

Posting progress and errors now appear immediately below the posting controls
and scroll into view, rather than appearing above the large preview image.
The button displays Posting… while the operation is running. The Gallery is
joined before sharing the image.

`lib/ursketch-gallery-host.hoon` configures `~sarhut` and its public origin.
Authenticated `/apps/ursketch-gallery/share` requests on the artist’s ship
relay PNG bytes to that host over Ames, then return its public URL after the
host acknowledges storage. Only the configured host accepts these transfers,
and remote senders must be Lounge members. Image keys are namespaced by the
authenticated sender, with size/signature validation and immutable, idempotent
storage. The image host never creates a Groups post on the artist’s behalf.

The archive agent migrates v0 to v1 without dropping archives, indexes, images,
or artist receipt retries. Pending relay requests survive reload; acknowledgement,
rejection, and a three-minute timeout finish their HTTP requests. The original
`/upload` route and old PNG URLs remain available for existing clients.

### 0.41.0 — artist-perspective captures and central storage

New round captures freeze the artist's visible game interface before the room
advances: current theme, viewport proportions, player list, guesses, palette
positions, and the rendered canvas. The PNG is the screen keepsake; canonical
strokes remain available separately through **Save drawing SVG**. The locally
bundled `html-to-image` renderer is pinned to 1.11.13 (MIT; license in
`web/vendor`). Rendering happens offscreen after a synchronous DOM/canvas freeze.
Older records contain vectors, not the original screen: their viewer explicitly
identifies that limitation instead of inventing an artist's perspective.

`~sarhut` is now the canonical archive and PNG host. Host ships queue signed
archive transfers; artists queue their screen PNG and small preview. Both queues
survive agent reloads and retry rejected transfers. Temporary migration copies
are removed only after the central acknowledgement. Archive IDs include the
originating host, and read subscriptions verify the authenticated artist,
original host or recorded participant. Unpublished screen captures are private;
Gallery publication remains an explicit action attributed to the publishing
player. Thumbnail subscriptions return small previews instead of the full PNG.

**Save free draw** saves the current shared canvas and the saving player's screen
without clearing or modifying the room. Free drawings appear in that player's
Social drawing library and can be downloaded or published through the same flow.
The browser Gallery has six uncropped thumbnails per page, expandable comments,
and truncated captions. Its Lounge/Gallery buttons have explanatory tips and
always return to Lounge when leaving or reopening the browser.

Checks include `tests/screen-capture.cjs` (frozen theme/canvas pixel checks),
`tests/instant-undo.cjs` (dense palette bounds in both orientations),
`tests/sketchbook.cjs` (pagination, comments, publishing, capture deduplication,
free saves, central paths and feed reset), and the native
`+ursketch-check!ursketch-gallery-rules %ursketch-check` and
`+ursketch-check!ursketch-action-rules %ursketch-check` generators.

### 0.41.1 — quieter Gallery and complete cards

The Lounge/Gallery control is now a sliding segmented pill with the existing
info tips and channel links. Gallery polling no longer announces routine loading
or replaces unchanged cards, and its manual Refresh button is removed. Empty and
error states remain visible when relevant. Six rounded thumbnail cards per page
use a separate footer for an ellipsized caption and a matching-size comment
count. Intrinsic row heights and contained image frames prevent the image or
footer being clipped. Browser checks cover laptop and mobile card bounds, long
comet names, quiet polling, selection and existing comments/sharing flows.

### 0.41.2 — theme rendering efficiency

Player rows and layered cat portraits are reused across score/chat updates.
Only changed labels, scores, solved states, team labels and artist markers are
updated; profiles use the current player data. Garfield's local character
override still updates immediately when changing themes. Unchanged canvas
snapshots and round headings avoid redundant repainting, and canvas/tool fitting
runs for geometry, turn, phase or tool visibility changes. Timer painting is
contained to its small surface. Blingee keeps its artwork with one brief shimmer
on selection instead of an endless background animation.

The controlled 25-player benchmark in `tests/theme-performance.cjs` sends 30 room
updates, including six stroke changes, under each of the 13 themes. The recorded
run reduced renderer CPU TaskDuration by approximately 21%, portrait rebuilds
from 750 to zero per theme, and canvas copies from 30 to six. This is a local
Chromium measurement, not a hardware-independent FPS guarantee; the report is
`artifacts/theme-performance-0.41.2.json`. Game screenshot comparisons found zero
pixels differing by more than two channel values, with the moving clock and
version masked. Tests also exercise ranking, profile freshness, Garfield
overrides, joins/departures, artist rotation, focus and mobile canvas sizing.

The benchmark builds the current mock client by default. For an older baseline,
set `THEME_BENCH_HTML` and `THEME_BENCH_ASSERT_REUSE=0`; optional
`THEME_BENCH_SHOTS` / `THEME_BENCH_COMPARE` directories record and compare the
13 theme screenshots. All requests in this test are mocked.


### 0.42.0 — drawing modes and local solo canvases

Gallery cards flow into as many columns and rows as the viewport can fit,
keeping their approximate thumbnail size, complete captures and caption rows.
The six-card pager is removed; the most recent 40 Gallery image posts flow in
one scrollable grid with lazy-loaded images.

Free Draw has no manual save button. The room host automatically archives a
nonempty shared canvas before the first game starts or when the last player
leaves. Authenticated ownership of surviving strokes determines the credited
artists: undo removes attribution for completely removed work, and a Clear
excludes earlier marks. The single shared **Free Draw** appears in each
contributor's library on ~sarhut, with the original vectors preserved even if
no contributor's browser is available to attach a screen capture. A connected
contributor automatically attaches a frozen screen when receiving the start
transition (or leaving last). Contributors can view/download/share the same
archive; spectators cannot attach its screen. Saving does not modify the
waiting banner or require a separate action.

A correct-guess acknowledgement locks sending, rather than the text field, so
any newer draft can still be deleted. Up arrow darkens and down arrow lightens,
including keyboard shortcuts and tooltips. Shade adjustments retain their
unclipped offset and original colour, so reversing the same number of steps
recovers the exact starting RGB value. Those values also travel with the
ship-backed saved tool settings.

Guessing accepts the complete normalized answer anywhere in a guess, including
compounds: coral reef → reef, peanut butter → butter, smoked meat → smoke, and
laptop → lap. Existing singular/plural matching is retained. Close guesses
remain private.

Social settings can hide previous drawings both in Social and during the game
finale, without deleting captures or disabling automatic archival. This choice
is saved with the other ship-backed preferences. Hidden libraries do not fetch
thumbnails or subscribe to the archive feed.

Checks: `tests/guess-draft-and-history.cjs`, the shade/keyboard regressions in
`tests/instant-undo.cjs`, responsive/automatic-capture tests in
`tests/sketchbook.cjs`, and native guess, Free Draw, action and Gallery rules.
The room browser has one row of mode tabs: urSketch, telurphone, Unveil and
Free Draw. Room rows are filtered by mode (older hosts default to urSketch).
The two future modes currently have no configured servers. Free Draw opens a
solo canvas with no remote room, timer or scoring. Users & Chat opens as an
overlay and starts collapsed; opening it never resizes or clears the canvas.
Generate a prompt preserves the canvas, plays the artist cue and shows a yellow
banner that disappears on the next stroke. The save palette saves a frozen PNG
and vectors in the local `%ursketch-gallery` library only on explicit save.
The current solo vector canvas is kept privately by `%ursketch-studio` so it can
be resumed across browsers. No solo data is sent to ~sarhut unless the artist
uses Post to Gallery. Local-only saves are excluded from central archive
migration and uploads, including after agent reload. The Gallery state format
is now v3 with a lossless v2 upgrade, so pre-solo versions cannot load the
private records and accidentally run their old central-transfer migration.

The default stroke width is 3; saved settings and current tool widths remain
honored. Friends can see the two-minute, refreshed open-app presence even in
the server browser; Join game remains limited to an actual room. The Friends
list has a Status heading. Feed info bubbles use only the custom yellow tooltip.
Reconnect controls have no added blank row. The desktop Markdown default bank
was deduplicated with a backup; its 1,714 unique entries match the shipped bank.

Storage remains on ~sarhut for shared captures. This release does not move
existing archives or image URLs to a different ship.


### 0.42.1 — solo-to-room transition

Leaving Solo clears its temporary roster and logs before the multiplayer keyed
renderer runs. Log signatures reset at the lobby boundary. The full built-client
regression now leaves solo, reopens it, then joins a simulated multiplayer room
and verifies both complete score rows and clean logs.


### 0.43.0 — Free Draw refinement and sharing

Users & Chat uses plain text and a chevron, with a collapsed, non-destructive
overlay. Free Draw renders vectors into a display-density canvas (bounded to
16 million pixels); the canonical command grid and flood-fill decisions stay
1000×700 for wire compatibility. Ordinary game-room rendering is unchanged.
The default toolbar has equal top/left canvas insets. Stroke, color and Save
palettes are 48px high. Custom arrangements remain honored. Generated prompts
are text, with a separate circular regenerate control.

`%ursketch-studio` owns Free Draw sessions. An owner heartbeat keeps a canvas
alive; leaving or closing the page permits rejoining for 120 seconds. Behn
expires the vectors, prompt, membership and invitations after this interval,
even when the browser is closed. Saved captures remain in the artist's local
Gallery library. “Free Draw with this” imports their editable commands into a
new private session without altering the saved drawing.

Access defaults to Private. Host-issued invitations admit specific ships;
Friends Only also checks mutual Pals records on the host, and Public admits
viewers through the shared Free Draw directory. The directory is on the existing
social coordinator; it holds expiring metadata, never drawing vectors. Friend
status reads “Free Draw,” and the owner can Invite from the Friends menu. Guests
receive a persistent invitation notification. Remote actions wait for the host's
acceptance, and undo is restricted to the issuing artist's actions. Changing
access or replacing a canvas invalidates unauthorized watches. Legacy private
studio state migrates without losing its vectors.

Admin Panel is hidden from non-admins unless their ship owns rooms; keyboard
tab navigation skips hidden categories. These changes ship with Unveil in 0.43.0.

Friends Only Free Draw canvases also appear in friends’ Free Draw server lists.
The host exposes a separate Pals-authenticated metadata subscription (room name,
count and expiry, without prompts or vectors). Switching to Private, expiry,
or losing the friendship removes the listing. Friends Only rooms remain outside
the public directory.


### 0.43.0 — Unveil

Create Room on the Unveil tab makes an Unveil room on your own ship. Admins
choose a 30-, 60-, 120- (default) or 180-second drawing period. The artist sees
the full canvas while guessers receive only a 5×5 average-RGB mosaic. The host
withholds drawing vectors and the answer from guessers until the drawing period
ends; the last ten seconds play the existing ticking cue. Guesses entered early
remain ordinary guesses with no score, close-guess cue or automatic later award.

The reveal begins a fixed 20-second guessing window. A correct guess does not
extend it, and all-correct guesses do not shorten it. The usual three-second
artwork hold follows, then the next round. Hints are unavailable in Unveil.
urSketch hints now deduct two artist points each: first-solve rewards are
10 / 8 / 6 / 4 for zero through three hints; additional guessers still add one.

State v20 preserves all v19 rooms, settings, profiles, artwork, scores, logs,
admin grants and feedback queues, and adds a bounded per-room mosaic cache.
Room mode uses the previously retired internal difficulty marker; word-list
selection remains independent and does not change a room's mode.


### 0.43.1 — scheduled Unveil reveal and persistent mosaic

The mosaic is renderer state, so switching tabs, losing focus, resizing or
resetting zoom no longer clears it. The full command stream can be replayed
offscreen while the averaged colors remain visible.

The host schedules a snapshot five seconds before unveil and streams the
remaining strokes behind the mosaic. Clients use the absolute host deadline
and round-trip clock estimates to display the cached drawing locally, without
waiting for a reveal packet. The timer switches to its twenty-second window
at the same deadline. Early guesses still never score, including during preload.
Private clock replies bypass vector caching; metadata updates preserve the
proxy's existing drawing commands. Resetting the timer invalidates old preload
alarms. Older hosts without deadline metadata retain the server-driven reveal.

This intentionally allows technically knowledgeable players to inspect the
preloaded commands early, as selected by the user. It does not guarantee that
late strokes, delayed packets, background browser timers, or asymmetric network
paths reveal at precisely the same physical instant on every device. Strokes
still in transit catch up after the cached drawing appears. No drawing freeze
is introduced during the final five seconds.

Unveil time-limit selection now saves immediately and restarts the active
round's drawing countdown, without needing Save room settings or Reset timer.
All four choices (30/60/120/180 seconds) reset the deadline to the selected
drawing period plus the fixed twenty-second guessing window. The current word,
canvas, turn and scores are retained. Older clients using Save room settings
also reset an active Unveil timer when its duration changes. Old timer alarms
cannot prematurely reveal or end the restarted timer. Ordinary urSketch
round-length settings retain their existing behavior.


### 0.44.0 — artist-local compact drawing archives

Completed round drawings are delivered from the room host directly to the
artist's own `%ursketch-gallery` agent. Shared warmup drawings go to every
contributor, with no copies delivered to spectators. The host keeps a durable
temporary delivery queue until acknowledgement; rejected deliveries retry.
Recipients accept archive delivery only from room hosts their own app has
previously authorized. No automatic archive or screen-image upload goes to
`~sarhut`.

Persistent artwork is a jammed native noun containing metadata and jammed,
typed vector commands. It contains no PNG screenshot, thumbnail bitmap, or SVG
markup. Social reads the local metadata index, fetches visible drawings lazily,
and constructs SVG previews on demand. Loaded records/previews are reused when
reopening the library. Canvas dimensions preserve the artist's drawing aspect
ratio; guesses remain separate text. Solo Free Draw saves use the same local
format. End-of-game review reads drawings from artists' ships when shown.

**Post to Sketch Gallury** remains explicit: only then is the SVG converted to a
PNG, uploaded to `~sarhut`, and posted under the artist's Groups identity. Old
public PNG URLs continue working. Existing local legacy records migrate to the
compact format. Previously centralized drawings remain intact and can be copied
to the artist's ship with **Import older drawings**; opening Social does not
contact that former archive automatically. Existing shared data is not deleted.

Published from `~dister-dozzod-sarhut`; subscriber ships receive the update through normal desk distribution.


### 0.45.0 — telurphone (Normal)

The existing telurphone server-browser tab now lists separate telephone rooms.
Create Room hosts one on the player's own ship, using the existing urSketch
logo, themes, characters, chrome and drawing tools. Normal defaults to fourteen
slots (host configurable from two to twenty-five), sixty seconds to write a
sentence, 150 seconds to draw and forty seconds to describe. Custom turn lengths
range from ten to six hundred seconds.

Every participant starts one album. A shuffled permutation of nonzero seat
offsets passes each album to every other participant exactly once. There is one
turn per starting player, alternating text and drawing. Done locks the player's
work; Edit unlocks it until the deadline. Everyone being done advances the turn;
timeouts preserve unfinished drafts. Draw patches are private to their author.
Only the assigned predecessor is exposed as a prompt. There are no scores,
guesses, hints, or winner celebration in this mode.

The host starts exhibition after the final turn and chooses automatic or manual
entry reveals, optional browser voice-over, and beginning/end order. Albums
appear in player order, with author portraits, typing indicators, drawing replay at the artist’s canvas proportions,
Back/Next and New Turn. Save album downloads a vector SVG; Save drawing downloads
a PNG on explicit request. Voice-over follows master/event volume and mute.
Speech output uses the browser's speech-synthesis support. Other named presets
from the reference are not implemented because their game rules were not given.

`%ursketch-telurphone` keeps rooms, private drafts, albums, leases and successful
last joins on the ship. Seats and drafts survive reload/rejoin during an active
game. The owner role transfers to a present participant if the owner leaves.
New players wait for the next lobby rather than entering midway through an
album. A copied room link carries the host/room parameters; recipients must open
urSketch through their own ship. Mobile players can open the roster as an
overlay without changing the canvas. Completed drawing turns use the existing
compact artist-local archive pipeline, with no automatic upload to `~sarhut`.
The room host retains the current album sequence until New Turn clears it.

Published from `~dister-dozzod-sarhut`. Existing urSketch, Unveil and Free Draw
game rules and state formats are unchanged.

## Telurphone discovery and lobby (0.48.0)

Telurphone lists the dedicated **Telurphone 1** room on
`~picter-dozzod-sarhut` and automatically discovers player-created rooms through
`~dister-dozzod-sarhut`. Public room metadata renews every 30 seconds while a
host has rooms and expires after 95 seconds without renewal. Drawings and
prompts never enter the directory. Known-host searching remains available.

The first player entering the dedicated room controls the game; the host moon
does not take a player seat. When everyone leaves, the dedicated room resets
to an empty lobby. Ordinary empty player-created rooms are deleted.

All players pressing Done advances prompt, drawing and description rounds.
Edit is available while waiting for other submissions, up to the host cutoff.
The lobby uses the five-step illustrated explanation and aligned timing rows.
Save album, Copy room link and lobby kick crosses are removed for now.

Telurphone fallback phrases live in `wordlists/telurphone-prompts.md`. The
build validates the bullets and generates the native prompt pool. When a
text turn closes with an empty or spaces-only submission, the host inserts
a fallback; nonblank player text is preserved. The assigned phrase also
appears in the urSketch-style Word header during drawing.
