# Flip audit: side A to side B

Date: 2026-12-04. Lenses: UX engineer (audit suite) and modern web design (motion, accessibility, feedback). Tested in headless Edge with a fake Spotify player: an 8-track album split 4 and 4.

## What happens today (measured)

1. The last track of side A ends. Spotify has already moved on to side B, so analog pauses it and plays the run-out groove.
2. **For 7.1 seconds there is nothing to press.** The main button reads "Flip the record first" and is disabled. Space does nothing.
3. A "Side complete · Flip the record" button appears over the record. Focus doesn't move to it and nothing announces it.
4. Clicking it stops the motor, tosses the record in 3D and lands on side B. That takes **5.0 seconds**.
5. A toast says "Side B. Set the needle down." You press **Set the needle down** and side B plays after a short lead-in.

From the end of side A to hearing side B: about 15 seconds and two clicks, with 7 seconds where you can't do anything.

## Verdict: needs changes (two bugs)

## Bugs

| # | What | Evidence | Fix |
|---|---|---|---|
| B1 | **Spotify's Crossfade setting breaks every record.** With Crossfade on, Spotify starts the next track several seconds early. analog reads that as a skip, shows "No skipping. Back where you were." and restarts the track. At the end of side A the flip never comes. | Next track arriving 8 s early: "No skipping" toast and a restart, both at the side change and between tracks on one side | Treat a move to the next track in the last 13 s as the normal end of a track (Spotify's Crossfade is at most 12 s). The first time it happens, tell the listener Crossfade cuts the end of each track and where to turn it off. |
| B2 | **Side B leaks before the run-out.** analog only pauses after Spotify reports it has started side B, so the first moment of side B plays, then the run-out. A reload during the flip offers "Pick up at Side B, track 1" a few seconds in (saved at 4.9 s in the test). | Saved position `{"track":4,"pos":4.887}` while the flip was pending | Pause at the end of side A's last track, before Spotify moves on. Save side B at 0:00 while a flip is pending. |

## Flow and feel

| # | What | Fix |
|---|---|---|
| U1 | 7 seconds with no control after a side ends | Let the run-out keep turning, but make the flip available after about 1.5 s. The main button becomes **Flip to side B**, enabled, in the same place you always press. |
| U2 | Space does nothing during the flip; the mini deck can already flip | Space flips the record when a flip is waiting (Space is already the needle key) |
| U3 | The Flip button appears silently and isn't focused | Announce "Side A is done. Flip the record." and move focus to the button. After the flip, focus moves to **Set the needle down**. |
| U4 | The flip takes 5 s after the click | Trim to about 2.5 s: stop the motor while the record lifts instead of before, and shorten the toss |
| U5 | The 3D toss ignores the reduced-motion setting | With reduced motion, swap sides with a short fade |

## Optional

| # | What | Why |
|---|---|---|
| O1 | Long albums are always split into two halves, so an 80-minute deluxe edition gets two 40-minute sides | Real LPs hold about 20 to 25 minutes a side. Split long albums into sides A to D, so the flips land where a record would have them. This changes how sides work across the app, so it's a separate decision. |

## Left alone

The run-out thump, the 3D toss itself, the needle drop after the flip, and the "Time to flip" mini player. The ritual stays; only the waiting with no control goes away.
