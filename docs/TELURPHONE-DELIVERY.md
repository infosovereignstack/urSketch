# Telurphone delivery investigation — 2026-11-23

A [follow-up preload implementation](TELURPHONE-PRELOAD.md) is prepared and tested but remains unpublished. The observations below describe the 0.45.1 baseline.

The report concerns telurphone drawings that arrive late or never appear. The production release remains 0.45.1. This investigation adds diagnostics only; no application code or live rooms were changed. Native tests ran on `%ursketch-check`, invoked the actual agent with synthetic state, and inspected returned cards without executing them. Browser tests use mocked transport. A failing live multiplayer session has not yet been captured.

Both modes use vector commands and Urbit agent messages. Their application protocols differ. Regular urSketch forwards incremental drawing patches to viewers and sends small state updates separately. Telurphone uploads private drafts incrementally, then includes an entire predecessor drawing in the next player's task snapshot. During exhibition, each status supplies the newest exposed entry; a full snapshot contains the entries already exposed. Privacy requires selective delivery, but does not require repeatedly sending the same drawing.

1. **Typing descriptions repeatedly retransmits the predecessor drawing.** In `desk/app/ursketch-telurphone.hoon`, the `text` action returns a full `room-card`. The library's full view contains `prompt`, including all its drawing commands. The browser autosaves text after 300 ms of inactivity. Each saved edit can therefore send the complete predecessor drawing back again.

   The native diagnostic used 2,000 commands. A text-save response was **100,081 JSON bytes** versus **1,066 JSON bytes** for a status-only view. Their jammed JSON nouns were **101,442 bytes** and **696 bytes** respectively. These are payload sizes, not measured Ames traffic: framing, encryption, acknowledgments and retries are excluded. A typed command-list noun alone was 60,778 bytes, so compact transfer encoding also has room for improvement.

2. **Recovery can add large transfers while ordinary ink is still in flight.** The heartbeat compares the browser's acknowledged line count with the host's current count. A mismatch immediately sends a full private snapshot, even if the missing delta is merely in transit. With 2,000 accepted commands and a client reporting 1,920, the native diagnostic returned **99,926 JSON bytes**. Heartbeats currently run every five seconds. On a slow path, this can add repeated snapshots to an already delayed stream. This is a demonstrated response policy; a sustained congestion feedback loop has not been measured live.

3. **Drawing uploads are limited by acknowledgment round trips.** The shared sender permits one outstanding batch, capped at 80 commands, and polls every 100 ms. Telurphone waits for the room host's acknowledgment before allowing the next batch. In a controlled test using the real queue, 125 injected commands/second for ten seconds produced:

   | Simulated ACK delay | Commands still queued after input stopped | Worst wait before dispatch |
   | --- | ---: | ---: |
   | 0 ms | 1 | 100 ms |
   | 250 ms | 1 | 300 ms |
   | 1,000 ms | 518 | 7,996 ms |
   | 2,000 ms | 918 | 23,996 ms |

   The diagnostic bypasses painting and uses a virtual clock. It measures queue behavior, not actual ship-to-ship latency. It demonstrates backlog without imposing bandwidth limits. Input rates vary by device and gesture.

4. **Turn deadlines do not wait for drawing delivery.** The host's `advance` function immediately sets the next deadline. There is no recipient acknowledgment that the predecessor drawing has arrived and rendered. A slow transfer can consume the description period. Drawing commands arriving after their original turn/deadline are rejected; queued commands that never reached the host are not present in the archived drawing. The previous release's retry preservation cannot recover commands that were never accepted before that turn ended.

5. **Missing album entries are not detected reliably.** The browser stores incremental reveal entries by index, but renders from the number of existing DOM children. A hole in the entries array can therefore duplicate a later entry and leave the earlier one absent. The diagnostic omits the first update, then delivers entries two and three. The visible authors become `Second, Second, Third`; no replacement snapshot is requested. Heartbeats report token and own draft line count, not the album entries actually received. This reproduces a content-recovery failure; it does not prove where any user's original update was lost.

Local idle observations found the two local ships answering authenticated preference requests in roughly 11–27 ms and directory snapshots in 24–36 ms. There were no players in the sampled rooms. These observations do not measure CPU/disk/network behavior during play or any external player's Ames path.

The recommended changes are to separate task/reveal metadata from drawing assets, transfer each drawing once to its authorized recipient with identity/integrity and receipt tracking, detect and recover gaps by entry index, and make loading an explicit part of the handoff before consuming a player's task timer. Ordinary text saves should return status only. Recovery should request missing content rather than repeatedly retransmitting a full drawing. A bounded upload pipeline can reduce ACK-driven backlog, but it needs explicit sequencing, idempotence and host ordering so overlapping batches cannot reorder fills, erasers or strokes. Simply sending more concurrent pokes would be unsafe for drawing order.

Reproduce with:

- `sh /private/tmp/ursketch-run-node.sh tests/drawing-latency.cjs`
- `sh /private/tmp/ursketch-run-node.sh tests/telurphone.cjs --delivery-diagnostic`
- `+ursketch-check!ursketch-telurphone-payloads %ursketch-check` after importing that generator to the isolated test desk.

Results are saved in `artifacts/drawing-latency-queue-metrics.json`, `artifacts/telurphone-payload-diagnostic.json`, `artifacts/telurphone-delivery-gap-diagnostic.json`, and `artifacts/drawing-latency-local-observations.json`. The gap diagnostic reports the current defect rather than treating its output as correct behavior.
