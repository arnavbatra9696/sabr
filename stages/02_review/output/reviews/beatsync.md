# Beat sync p191: borrowing trigger behaviour from other light reactors

Date: 2026-12-14. Changed: `site/index.html` (the orb module only). Restore point: `stages/01_build/snapshots/index.pre-beatsync2.html`.
Harness: `stages/02_review/harness/beatsync-harness.js`. Baseline: `beatsync/baseline.json`. Strike levels: `beatsync/strike-levels.jpg`.

## What other reactors do, and what was taken

| Source (read) | Mechanism | Taken? |
|---|---|---|
| projectM `Loudness.cpp` | `bass_att = shortAvg / longAvg`, so ~1.0 is "normal for this song" | Yes: dynamics, short 1.5 s against long 12 s loudness |
| FastLED buildup/drop detectors | energy and treble trend gives build-up; a bass and energy surge over baseline gives a drop, with a 2 s cooldown | Yes, as breakdown, build and drop states |
| WLED audioreactive | squelch: below the noise floor, output goes to 0 | Yes: the beat clock stops guessing in silence |
| LedFx | beat count mod 4; beat 1 left arbitrary | Yes, extended: beat 1 picked from where the kick is strongest over ~8 bars |
| Böck & Widmer SuperFlux | compare with a frame ~30 ms back, max over neighbouring bins | Yes: fixes the held-bass tempo drift |
| WLED zone-switched AGC, slew limiter | | Not yet: the existing per-band AGC and asymmetric energy smoothing were adequate in tests |

Not available: SoundSwitch/Rekordbox phrase algorithms are undocumented. Hue's Spotify scripts use audio-analysis sections, which breaks the Spotify request budget.

## Results (synthetic 124 BPM song, in-page path)

Only 0-30 s is trustworthy in the pane: its audio thread stalled after that (up to 5.6 s behind by 40 s).

| | Before | After |
|---|---|---|
| Verse strike (kick .55) | 1.05 | 0.68 |
| Chorus strike (kick 1 + bass) | 0.93 | 1.01 |
| Drop | first strike .82, weaker than the verse | one 1.25 strike, a ring and stirred smoke, on the bass entry |
| Breakdown strikes (no kick) | 6 | 2 (both before the breakdown is recognised, 1.5 s in) |
| Tempo once held bass enters | slid to 100, then 150 BPM | holds 123-125 BPM |
| Pulse timing spread vs kicks | 54 ms sd | 35 ms sd |
| False pulses | 54 | 27 |
| Outro (silence) pulses | 5 | 1 |

## Open

- The drop section still wobbles in tempo in the pane, but that is the stage where the pane's audio clock stalls. Check with real tab capture on a real song.
- `setTrack` still calls `/audio-analysis` once per session before it learns the endpoint is gone (403). Spotify deprecated it for new apps. Setting `noAna` true by default would save that call.
- Possible next steps: an intensity setting (Hue Sync's Subtle/Moderate/Intense: scale `dyn` and the release); WLED's zone-switched AGC, if quiet intros pump.
