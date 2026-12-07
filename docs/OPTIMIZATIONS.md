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
