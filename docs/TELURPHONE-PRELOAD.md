# Telurphone background drawing delivery

Published as urSketch 0.46.0 from `~dister-dozzod-sarhut`. The implementation is tested with synthetic native agent calls and mocked browser transport. It still needs a real multiplayer playtest on the affected ships.

While artists draw, the host pushes their accepted vector commands to the next participant's private stream. The receiving client keeps that drawing out of view. Undo and redo invalidate the content version and recover the corrected commands. At handoff, the task refers to the cached drawing instead of embedding it in the room state. A completed drawing is decoded in the background before the client acknowledges its final version. No public image service or Gallery upload is involved.

The first album begins warming during the final task. During exhibition, the current and next album warm in the background. Only revealed entry metadata appears in the interface. Every status includes all already-revealed entry references, so missing an intermediate status no longer loses an album entry or duplicates another. Cards use entry indices rather than DOM child counts.

Transfers carry an album/step identity, a content fingerprint covering vectors and dimensions, a command count and chunk offsets. Repairs request at most 256 commands per response; at most two asset requests are active in the client. The client rejects stale versions and retries missing responses. Reused remote subscriptions request a fresh task snapshot instead of opening duplicate watches. A retained browser cache is reconfirmed after a watch reconnects, while an empty cache refetches the authorized content. Obsolete assets stop making requests; inactive cached assets are bounded. This cache is in memory, not browser preference storage. A new device fetches its own authorized cache.

The host pauses timed description tasks until the participating modern clients acknowledge their required drawing. A late final receipt starts a fresh full description window. Automatic album reveals similarly wait for the next drawing to be available. The host can explicitly continue with ready players if a client cannot recover. Such an override allows the game to proceed without claiming every client has the content.

When drawing input time expires, modern clients stop accepting new strokes but finish uploading their queued commands. The host holds the drawing turn until those uploads are finalized, then archives and hands off the accepted drawing. Only the host can force continuation with received drawings if an upload stalls. Disconnected/absent players do not indefinitely hold the transfer phase. An actual network outage can still require recovery or the host's override; this does not make offline delivery instantaneous.

Text autosaves send small metadata updates rather than the predecessor drawing. Ordinary in-flight count differences no longer cause heartbeat-driven full snapshots for modern clients. Background asset receipts do not broadcast to the whole room. The host receives relevant waiting-list changes; everyone receives the final transition when loading completes.

Modern drawing uploads retain one outstanding batch, preserving stroke/fill/eraser order, but can send up to 256 commands and drain the next batch immediately after acknowledgment. Legacy hosts retain the 80-command behavior. In the controlled queue benchmark (125 injected commands/second for ten seconds, no rendering or real networking), the worst dispatch wait at a simulated two-second ACK delay changed from 23,996 ms to 1,996 ms. This is a sender queue measurement, not measured Ames latency or a throughput guarantee for real ships. The native preload test measured a description-save status of approximately 1.6 KB without drawing commands.

The new subscription is `/stream/<room>/<viewer>`. It enforces the viewer's ship identity and room membership. Preloading goes to the next authorized participant; album warming is restricted to the relevant final-task/exhibition context. Drawings are hidden by the game interface, not encrypted from the recipient: someone inspecting their own client can see a preloaded drawing early. Telurphone's no-score gameplay is unchanged.

The legacy `/room` path remains supported, and the client falls back when an older host rejects the new path. Advanced delivery/timer guarantees require an updated host and client. State version 1 migrates the published version-0 state while preserving rooms, seats, drafts and albums. Saved drawing archives still follow the existing artist-local noun storage policy.

Validated with:

- Native library/agent compiler probes, `ursketch-telurphone-rules`, `ursketch-telurphone-actions`, and `ursketch-telurphone-preload` on `%ursketch-check`. No returned network, archive or timer cards were executed.
- `tests/telurphone-preload.cjs`: real vector/SVG handling, hidden preloads, receipt after decode, undo invalidation, bounded repair, dropped-response retry, stale-version rejection and reconfirmation.
- `tests/telurphone.cjs --preload-handoff`: complete controller, cached handoff, missing-chunk wait, timer pause/start, final upload drain, metadata autosaves, album references and reconnect reuse.
- Existing legacy controller, mode/Free Draw, Unveil and drawing-resolution regressions.
- `tests/drawing-latency.cjs --telurphone`: controlled modern sender queue measurements saved in `artifacts/telurphone-upload-queue-metrics.json`.

Publication must atomically include `lib/ursketch-telurphone.hoon`, the new `lib/ursketch-telurphone-delivery.hoon`, `app/ursketch-telurphone.hoon`, rebuilt `lib/ursketch-assets.hoon` and the versioned Docket. The bill is unchanged. Publish only from `~dister-dozzod-sarhut`; subscriber ships obtain the desk through their normal update source.
