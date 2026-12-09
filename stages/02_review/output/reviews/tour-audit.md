# Audit: the player tour (p190)

Date: 2026-12-09. Lenses: UX engineer (audit-suite), UX copy, de-AI, unslop, modern web design.
Scope: when the tour starts, its step flow, gating, dismissal, copy and visuals.

## Verdict: needs changes

## Journey map (before)

| Step | What happens | |
|---|---|---|
| Trigger | 1.6 s after the deck is ready on the first record, a 13-step tour starts by itself | WARN: interrupts, and it's long for someone who already knows turntables |
| 1 Record | "Your record." | WARN: tells a layman nothing they need |
| 2 Needle | Side view: needle up, speaker muted | OK |
| 3 Drop | Next hidden until the needle is down | FAIL if the drop fails (Spotify error, side over): only Skip is left |
| 4 Lift lever | arrows | OK |
| 5 Start/Stop | Next hidden until they toggle the motor | WARN: forces them to stop music they just started; same dead end if it fails |
| 6 Two ways to stop | two looping drawings | OK, the key idea of the tour |
| 7 Volume | arrows | OK |
| 8–12 For show, flip, tracklist, lyrics, settings | spotlight each | WARN: flip is explained long before a side ever ends; settings is optional knowledge |
| 13 Guide button | "Again, any time." | OK |
| Skip / Esc | tour gone for good | WARN: no hint of where to replay it |

## Critical issues

| # | Issue | Fix |
|---|---|---|
| 1 | **Bug:** the spotlight effects (rings, arrows, the turning dashes) are rebuilt every frame with `innerHTML`, so their CSS animations restart 60 times a second and never actually play in a normal browser. The screengrabs only looked right because the preview pane throttles frames | Rebuild the markup only when it changes, with positions rounded to half a pixel |
| 2 | Gated steps can dead-end if the action fails | Next appears after the action, or after 10 s regardless |
| 3 | 13 steps up front is a lot to take in at once | Split it: **Basics** (needle, drop, lever, Start/Stop, two ways to stop, volume) runs on its own; **The rest** is offered at the end and from the Guide button |
| 4 | Flip is taught out of context | Teach it at the moment it is needed: the first time a side ends, spotlight the flip button once |

## Recommendations

| # | Issue | Fix |
|---|---|---|
| 5 | The tour starts even if the listener has already dropped the needle on their own (they clearly know) | Only auto-start for someone who hasn't played yet; if they play first, pulse the Guide button once instead, so they know it exists |
| 6 | It can start over an open dialog, the tracklist, settings, or a hidden tab | Wait until none of those are open and the tab is visible |
| 7 | Skip gives no replay hint | On close, the Guide button pulses twice |
| 8 | 13 tiny dots are noise; there is no visible Back | "2 of 6" in muted tabular figures, a quiet Back button, a close × in the corner |
| 9 | Looping pulses never stop (unslop: no motion that loops for no reason) | Pulse three times, then leave a still ring |
| 10 | Buttons ~31 px tall | 36 px (desktop only) |

## Copy

Rules applied: name each part with the label printed on the deck or the button (LIFT, START/STOP, Drop needle), no trailing periods on short lines, no exclamation marks, no filler.

| Before | After |
|---|---|
| Your record. | *(step cut)* |
| The needle. It's up. | The needle is up, so nothing plays |
| Drop it. Space | Drop the needle `Space` |
| Hear it? Down plays. | Needle down, music on |
| Or lift it by hand. | Or use the LIFT lever |
| The motor. Stop it. S | START/STOP runs the motor. Try it `S` |
| Stopped. Press again. / Spinning again. | Stopped. Press it again / Back up to speed |
| Two ways to stop. (Lift / Stop) | Two ways to stop (Lift needle: stops at once / START/STOP: winds down) |
| Louder. | Slide up for louder |
| Just for looks. The sound stays the same. | For show. They don't change the sound |
| Side over? This flips it. | Side A is over. Flip it here |
| Every song, in order. | Every track, in order |
| Words, in time. | Lyrics, in time with the song |
| Sound and looks. | Crackle, auto-flip and views |
| Turns sides for you | Flips sides for you |
| Again, any time. | That's the basics. Replay any time here |

## Consistency

The card reuses the dark surface, hairline border and blur of the existing tracklist hint (`.tlHint`), so it looks like part of the player. Keyboard: Esc closes, ←/→ move between steps, Space and S still work during the tour. Motion respects `prefers-reduced-motion`.
