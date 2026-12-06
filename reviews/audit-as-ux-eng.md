# UX Audit: Finishing an album

**Perspective**: UX Engineer
**Date**: 2026-12-06
**Plan**: album-completion flow in `index.html` (p145)

## Plan Summary
When the last track ends, the record should play out like a real one: the needle rides the run-out groove with crackle, the platter brakes, and the review card comes up with the album playing softly underneath. A listener who is elsewhere gets a chime. Once finished, the next listen starts clean.

## User Journey Map
| Step | Before | After |
|---|---|---|
| Last track ends | FAIL: Spotify wraps to track 1 (or autoplays). Read as a skip: "No skipping" toast, and the last song replays | OK: Ended by the app 0.35s before the end; any wrap, autoplay or rewind after the last track counts as the end |
| Run-out groove | WARN: Ran 2.5s, overlapping the card | OK: 1.6s of crackle with the needle in the groove |
| Platter stops | WARN: Motor wind-down only, 6s later, behind the card | OK: The same brake as START·STOP: tape-stop sweep, thud, crackle slowing with it, then the arm goes home |
| Listener is elsewhere | FAIL: Nothing | OK: Chime, blinking tab title, and a notification if already allowed. Only when the tab is hidden or unfocused |
| Review card | OK: XP, rating, note | OK: Unchanged, but appears on a still deck |
| Album bed | WARN: Started about 6.5s after the card | OK: Fades in 1.2s after the card. Leaves with the card, or fades out on its own after 90s |
| Next listen | FAIL: The bug left a resume point near the end of the last track, so the next play offered "Pick up at…" | OK: Cleared at finish and can't be written afterwards. A stale near-end spot from older versions is dropped on open |

## Verdict: APPROVE WITH CHANGES (changes applied)

## Critical Issues (Must Fix)
| # | Issue | Step in Journey | Impact on User | Fix |
|---|-------|----------------|----------------|-----|
| 1 | End of album misread as a skip | Last track ends | Scolded for nothing, last song replays, no XP or review | Detect the end in `onState` before the skip check; end the record proactively |
| 2 | Resume point survives a finish | Next listen | "Pick up at side B, track 9" on an album they finished | `finished` blocks all saves; near-end spots are discarded on open |

## Recommendations
| # | Issue | Impact | Fix |
|---|-------|--------|-----|
| 1 | No signal when the record ends while they're away | Album ends in silence and they miss the review | Chime, title and notification, only when away |
| 2 | Brake hidden behind the card | The vinyl moment is lost | Brake first, then the card |
| 3 | Bed could play for a whole track | Review turns into a second listen | 90s cap with a 5s fade |

## Interaction Consistency Check
- The brake reuses START·STOP's exact sound and slowdown.
- The away alert copies the side-flip alert (chime, blinking title, notification).
- "No skipping" still fires for real skips mid-album.

## Verdict Details
- Discoverability: PASS
- Flow Completeness: PASS (was FAIL)
- Error Recovery: PASS
- Feedback & Status: PASS
- Consistency: PASS
