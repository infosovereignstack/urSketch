# Friends, Tlon chat and Trunk audio

Friends is a portrait panel in the active urSketch theme. Its header
shows the local character, last-selected name and current room/status. The
pencil on the character opens name/character editing in another tab so the
current game stays connected. Friends are sorted into In rooms, Online friends
(urSketch open without a room), and Offline friends. Room subtitles show mode
and room; online state is urSketch presence, with its existing two-minute lease.
The urSketch-tag filter, All Friends, Pals installation/requests, and Lounge
link remain. Right-click a row or use its ellipsis for DM, voice, profile, or
room invitation. Direct DM and Join game shortcuts remain available.

## Tlon-backed windows

The implementation was checked against nisfeb/talon at local revision 5cd4f69:

- [TlonChatRepo.kt](https://github.com/nisfeb/talon/blob/master/composeApp/src/commonMain/kotlin/io/nisfeb/talon/urbit/TlonChatRepo.kt)
- [WireShapes.kt](https://github.com/nisfeb/talon/blob/master/composeApp/src/commonMain/kotlin/io/nisfeb/talon/urbit/WireShapes.kt)
- [ActivityParser.kt](https://github.com/nisfeb/talon/blob/master/composeApp/src/commonMain/kotlin/io/nisfeb/talon/urbit/ActivityParser.kt)
- [TrunkWire.kt](https://github.com/nisfeb/talon/blob/master/core/src/commonMain/kotlin/io/nisfeb/talon/call/TrunkWire.kt)

urSketch uses its authenticated local Eyre connection directly. Messages do not
pass through a room host or the publisher. History is loaded from %chat v4/v3
DM writ scries, 30 at a time; deleted entries are skipped. A single existing
%chat /v4 subscription supplies message events. /dm/invited supplies first-DM
requests, accepted or declined with chat-dm-rsvp. Sending uses
chat-dm-action-2, a dotted ~author/@da ID and essay content with explicit kind,
meta and blob fields. Retries retain the original message ID. The composer
clears immediately, with Sending / Not sent / Retry feedback in the transcript.
Read markers use shallow %activity reads bounded to the messages shown, never
marking reply threads read. Message bodies are plain text with safe HTTP links;
attachments are indicated as such. This first embedded version does not offer
Tlon's attachment upload or thread editor.

Multiple movable windows can remain open; minimized chats stay in a bottom
dock. Incoming chats from friends start minimized without stealing focus.
History does not inflate unread counts. At most eight windows and 300 cached
messages per window are retained. History remains on %chat; draft text uses
the existing ship preference store, bounded to 12 drafts / 24 KB. There are no
message polling loops or browser-storage source of truth. Reconnect reloads
open conversations and reestablishes the request subscription. Feedback DMs to
~sarhut share this flow; the animation page retains the external Groups fallback.

Regular room invitations are explicit DM messages with a Join room link that
urSketch recognizes on the receiving ship. Private Free Draw invitations use
the existing authenticated invitation system.

## Voice

The audio implementation also references ../telurphone/web/phone.js. It uses
local %trunk /version and /ice scries, /calls, and trunk-action ring/offer/
accept/reject/hangup envelopes. Audio goes over WebRTC; SDP fingerprints are
verified, ICE gathering is bounded, and microphone tracks are stopped on end,
rejection, failure, tab exit and reconnection. Incoming calls require Answer
before requesting microphone access. Mute microphone and End call are explicit.
A microphone selector and explicit retry handle missing/default input devices. Incoming call controls stay interactive over open modals. The game output-device selection is honored when supported. HTTPS or localhost
and microphone permission are required. If %trunk is missing, the call panel
shows its installation command rather than silently installing an application.
No voicemail, multi-party mixing, recording or transcripts are implemented here.

Unit testing uses fake microphones/peer connections and mocked Tlon/Trunk traffic. A separate real two-context Chromium WebRTC test now verifies bidirectional audio playback with synthetic microphones and an open Friends modal. No production DMs, invitations or calls were sent, and no real microphones were accessed. Cross-network calls between actual users still need a live play test.

## Webcam and screen sharing (0.56.0)

Active calls offer Share webcam, Share screen and Stop sharing. As in Talon's
CallEngine, the initial audio offer reserves a send/receive video transceiver;
replaceTrack switches camera/screen/off without extra Trunk offers or pokes.
Each person shares one video source at a time while microphone audio continues.
Screen sharing uses the browser picker, captures no system audio, and is disabled
where getDisplayMedia is unavailable. Neither source opens until explicitly clicked.
Camera capture targets 720p/24fps; screens target 720p/15fps with a 30fps ceiling.

Local preview and remote video are separate floating windows with draggable title
bars, bottom-right resize handles (also arrow-key accessible), and minimize/expand.
Windows stay within the viewport and preserve the picture's aspect ratio. This
uses the floating/resize interaction seen in the locally installed Glurff client;
no bundled Glurff code is included. Video windows follow the call panel into open
modal top layers. Video elements are muted; the existing audio element remains
the single remote audio output.

A small reliable WebRTC data channel announces source/off state so stopping a
share hides the remote frozen frame immediately without a ship round trip.
Browser Stop sharing, hangup, peer hangup, tab exit and call replacement stop
capture tracks, including permission results that arrive after hangup. Permission
failure leaves the existing call/source intact. Older clients can still receive
audio but should refresh before starting a video call.

The real local two-browser loopback test covers bidirectional synthetic webcam
video, synthetic screen transfer, source switches without renegotiation, dragging,
resizing, browser stop, permission denial and all-track cleanup after hangup,
including pending permission. Friends/unread/presence regression tests also pass.
This does not validate real cross-network TURN connectivity or mobile browser
screen-capture support; those depend on the browser and the ship's Trunk ICE setup.

In 0.56.1, call controls use the same Google Material symbols as Talon, converted
to inline SVG without an icon font or network requests (attribution in NOTICE.md).
They show symbols only, with hover tips and accessible names. Settings, mode tabs, friend filters
and active call controls share a blue selected finish; social-window frames use
the server browser's two-layer pinstripe background in every game theme.
