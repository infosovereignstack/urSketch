# urSketch performance work

The third-party optimization patch was reviewed against 0.58.2, then split into
independently validated timer, drawing-protocol and asset-delivery changes.
Voicemail and existing state migrations are preserved.

## Timer scheduling

Room and Free Draw presence timers use 30-second expiry slots. Renewals within a
slot add no timer; moving to a new slot cancels the old one. Expired or obsolete
wakes do not start another chain. The underlying two-minute lease stays unchanged.

Directory initialization and every slotted directory wake cancel the next slot
before scheduling it. This includes delayed wakes after reload, fixing the review
counterexample that produced duplicate next-slot waits. Legacy slotless chains
stop after one final wake. Telurphone schedules directory work only on the
coordinator and ships with hosted rooms. Waiting rooms cancel the old inert 2100
alarm instead of adding one. Current round/claim alarms are cancelled before
reload re-arming, including Voicemail claims.

Social uses Pals subscriptions and schedules work only while requests, reconnects,
installation or presence expiry require it. Every state-changing handler reconciles
the next wake, including failed friend watches; recovery does not depend on browser
heartbeats. Redundant presence broadcasts are suppressed, with periodic refreshes
and the original two-minute expiry retained.

Native tests run on the suspended validation desk. They exercise reloads, stale
wakes, same-slot renewals, cancellation and social recovery. Returned Behn, Pals,
Groups and Ames cards are never executed by those synthetic tests.

## Drawing protocols

Versioned `/stream/.../v2`, `/lobby/v2` and Free Draw `/studio/.../v2` paths
preserve older clients and fall back to the original paths on older hosts.
Room frames are shared across recipients; private answers and messages remain
viewer-specific. Drawing batches travel between ships as compact typed nouns,
then become the existing JSON at the recipient's ship. State updates carry a
recent message window, with snapshot recovery if a gap is detected. Lobby
updates carry the changed room instead of every room.

Free Draw sends stroke deltas and canvas-free metadata. Duplicate deltas are
ignored and gaps request a full snapshot. Full views are computed only when
needed. All retained command IDs remain eligible for duplicate checking: the
proposed 1,024-ID shortcut was rejected because a delayed retry could duplicate
an old stroke. Drawing action prefixes retain 128 bits of randomness. Gallery
metadata is indexed independently of compact drawing payloads; existing state
versions migrate without discarding saved art.

Native tests cover codec equivalence, proxy reconstruction, missing/duplicate
patches, mixed legacy/v1/v2 delivery, private viewer fields, forged viewer paths,
retained-stroke retries, gallery migration and contributor-only local saves.
Browser tests cover Free Draw deltas, gap recovery, old-host fallback and the
complete mode-navigation/local-save flow. Tests do not transmit real drawings
or create production rooms.

## Asset caching

Play/Connect and Intro now load content-hashed JS/CSS files. The Hoon page
contains about 76 KB of markup instead of the client code and styles. The first
visit still downloads those bundles; repeat visits can reuse the browser cache.
Eyre also receives authenticated immutable responses for the bundles, avoiding
an agent event for each cached file request. Both import tooling and JS/CSS marks
preserve exact byte lengths, including trailing zero bytes.

The cache loader uses the running desk from Gall's bowl and checks file existence
before reading. Synthetic bowls skip loading, and missing files skip without a
pending scry. Only old urSketch `/web/` bundle entries are cleared. The current
and previous bundle versions remain available so an update does not invalidate
a page loading the previous version. Older state molds and test generators stay
on the desk, and the existing Landscape tile is retained.

Validation includes native cache-card authentication and absent-file checks;
browser tests run the actual split Intro, Connect and game client, plus private
Voicemail claims/admin screens, Telurphone drawing/preload/replay, Free Draw and
reconnection. Publication verification checks authenticated bundle bytes and
MIME/cache headers and rejects unauthenticated bundle access.
