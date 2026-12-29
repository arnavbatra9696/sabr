# SABR stress test: latency, durability, loading and scale (2026-12-29)

## What limits SABR

| Part | Limit on the free plan | What that means |
|---|---|---|
| Remote relay: server time | 360 GB-hours a month at a fixed 2 GB, so 180 hours with any line open | Before: one paired computer left open 6 hours a day used it all. Going over can pause the whole Vercel account, SABR included. After: counts only while a phone is in use, and about 30 minutes after |
| Remote relay: storage (Upstash) | 500,000 commands a month | About 1,650 hours of paired computers waiting for a phone, at about 300 commands an hour. If it runs out, only the remote stops |
| Page traffic | 100 GB and 1 million requests a month | A first visit that sees the film is about 7 MB (10.4 MB on a dense screen), so roughly 9,600 to 14,000 of them. The film is now kept after that |
| Spotify | Each listener uses their own Spotify app | Not shared. Only the guest list is, and Spotify caps it at a handful of people |

Limits read from the Vercel and Upstash docs on 2026-12-29. Actual use so far could not be read from the command line.

## Found and fixed

| Problem | Before | After |
|---|---|---|
| Google Fonts slow or blocked | Blank page, still blank after 16 s | Usable in 6.9 s, the same as normal |
| Storage down, computer paired | 699 requests in 32 s from one tab | Backs off: 1.9, 3, 4.5 s and longer |
| Paired tab with no phone | Line held open for as long as the tab was | Let go 25 minutes after a phone was last there, then a look every 15 s |
| Closed tab | Relay still said "connected" 36 s later (up to 4.5 minutes) | Gone at once |
| Several requests as the hourly Spotify login runs out | 5 of 6 failed as logged out | One renewal, 6 of 6 fine |
| One dropped request for the hero's file | No hero, menu or footer for that visit | Fetched again, up to three times |
| Splash film on a slow connection | Kept downloading after SABR gave up on it | Stops |
| Many listeners behind one address | 150 requests a minute between them | 900, and 150 for each pairing code |

The cost: when no phone has been used for 25 minutes, the first connection takes up to about 15 seconds. It took 5.6 s in the test.

## Held up without changes

- The relay's own code: 5,000 rooms, 10,000 open lines, no taps lost, 0.25 ms of processor time a tap (simulated storage, no network)
- three.js blocked or hanging, covers blocked, the deck's pictures or the record data failing: the page still opens
- Browser storage corrupted or full: the page still opens
- Seven records opened and closed: memory stayed at 30 to 35 MB
- Live, from India, before these changes: page 0.19 s to download, a tap reaches the computer in about 230 ms (up to 530 ms), a first line opens in 1.2 s

## Not tested

- Real Spotify playback, a real phone, and Arnav's iPhone widget
- Heavy load on the live site. Vercel's own limits were read, not hit

Run the relay tests again with `node stages/02_review/harness/relay-load.cjs stages/02_review/output/variations/sabr-swiss rules` (or `load 1000`, `fail`).

## Live check after the deploy (2026-12-29)

- A closed tab is gone from the relay at the first check, 2 s later (it was still "connected" at 36 s)
- A napping computer: the phone is told at once, and the computer's next look wakes it, once
- Taps reach the computer in 224 to 331 ms, about 230 ms in the middle, so nothing got slower
- The splash film comes from the browser's own copy on a second visit: 0 KB over the network
- No page links to Google's stylesheet any more
