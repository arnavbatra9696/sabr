# Toast audit (p162)

**Date:** 2026-12-09. Local only, not deployed. Restore point: `stages/01_build/snapshots/index.pre-toastaudit.html`.

There are 30 toast calls in `site/index.html`. Most are status or error messages that show once, when something actually happens. The noise came from a few suggestions that repeated, and from several toasts landing at the same moments.

## Fixed

| # | What it did | Fix |
|---|---|---|
| 1 | "Lyrics for …" popped up on **every track** that had words, about every 3 to 4 minutes for a whole album | Once per record. After that, the dot on the Lyrics button carries it |
| 2 | "Beat sync was on last time" was offered again on **every record** | Once per visit |
| 3 | Auto-flip showed two toasts about 3 seconds apart ("Side A is done. Flipping it for you." then "Side B.") while the flip plays on screen | Both removed. You watch it turn over, and the readout names the side |
| 4 | A manual flip ended with "Side B. Set the needle down." when the needle button already had focus and said the same | Removed. The "Side A is done. Flip the record." toast stays, because it's needed when the tab is in the background |
| 5 | The tour toast "Set the needle down to start side A." repeated the checklist step that was already highlighted | Removed. The closing tip ("It plays to the end of side A…") stays and shows once |
| 6 | Up to four toasts could stack in the first two seconds of a record (connected, demo, tour, beat sync, lyrics) | New `suggest()` for lyrics, beat sync and tips: it never shows on top of another toast, and shows at most one every 3 minutes. Status and errors still show right away |
| 7 | **Layout bug:** in the player the stack sat 12px into the bottom bar and behind it, so it looked faded (`before-under-bar.jpg`) | Placed 16px above the bar's real top edge, which grows with two-line text (`after.jpg`) |
| 8 | 8px corners, a hard-coded colour and 13px type, unlike everything else | Same surface, hairline, 14px radius and shadow as the Settings panel. 14px type. The action is a pill |

| 9 | (p163) "Pick up / Start over" was a separate cream slab with its own position and 6px corners | It's now a toast in the same stack, the asking kind. It stays until answered, has a brass ring and a brass record mark, and its two pills are Pick up (cream) and Start over (outline). The stack widens to 464px while it shows, so the question stays on one line (`toasts/resume-ask.png`). Dropping the needle or leaving the deck dismisses it. Swiping it away keeps the saved spot for next time |

## Kept as is

- Errors and connection messages (Spotify dropped, Premium needed, blocked autoplay). They only show when something fails, and they say what to do.
- "No skipping", "Albums spin at 33⅓", "That one's on the deck": each answers something you just did.
- Crossfade warning: already once ever (`ftb:xfade`).
- Duplicates already merge into one toast that restarts its timer. Hover pauses the timers, swipe dismisses, and the stack is `aria-live="polite"`.

## Worth a look later

- There is no close button. Mouse users can only swipe or wait. A small × on hover would help with the 7 to 9 second ones.
- Errors use the same polite region as tips. A few, like losing the Spotify connection, could go in an `assertive` region.
