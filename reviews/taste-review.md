# Taste review: analog

**Date:** 2026-12-07
**Design system:** analog's own. Warm dark room, cream paper, a brass accent, EB Garamond italic for display and Space Grotesk for UI. I reviewed through those tokens. Nothing from the graphite house style was brought in.

## Fixed (p154, local only, not deployed)

| # | What | Rule | Fix |
|---|------|------|-----|
| 1 | Settings showed the camera as an on/off switch labelled "Iso", and it showed as on in the 3D view too. The Keys list said "3D or top view". (A bug from the Iso change.) | Three-way choices are never a two-state switch | A **View** row with 3D / Iso / Top, the same component as Glow. The key hint now says "Change the view". |
| 2 | The Glow segments lit up one by one, as flat tabs | Switches need a knob with material in a recessed well. One highlight slides; options don't each light up | A shared lit knob with an inset well. It slides between options on a critically damped spring, and is reused by View. |
| 3 | The clock minutes, Level and XP swapped as plain text | Every number that changes rolls its digits | `rollDigits()`: changed digits blur out in the direction the number moved, with tabular figures. Reduced motion falls back to a plain swap. |
| 4 | Overshoot easings on controls: arrows, Play, the crate slider, the mini player, the anti-skate knob, the picker, crate drag release | No bounce on controls | Swapped for the critically damped spring curve (`--spring` / `ROLL_E`) or a smooth ease-out. |
| 5 | Hover scale or lift on the arrows, Play, the mini player and its close button, Drop needle, and the profile button | Hover reveals, it doesn't move things | They keep their colour, border and shadow changes, with a 1px press on Play. |
| 6 | Onboarding eyebrow "A small thing I built" in brass | No eyebrows | The default line is gone. The contextual ones stay ("You came from my post on X", "You're logged out…"), because they say something. |
| 7 | "Get started" | Name the real step | "Set it up". |
| 8 | Splash tagline "Whole records, front to back", nearly invisible | No taglines | Removed. The disc and the wordmark carry the splash. |

## Kept on purpose

- **Orb and edge glows.** The light is the subject of this effect (the "light effects" exception), and you can turn it off.
- **Brass border glow on Lyrics when words are available.** The rule says no coloured glow around a control, but you asked for this one specifically. Kept.
- **Karaoke word glow.** Light on the sung word is the effect itself.
- **The level-up and seal "pop" overshoot.** These are celebrations, not controls; the skill allows give on a number.
- **The sleeve peeking up on hover in the crate.** It's a reveal, and nothing attached to it moves.
- **Warm palette, serif italic display.** This is the project's own system. The "cool, never warm" rule belongs to the graphite house style only.

## Worth a look later

- The finale XP and review card don't roll their numbers yet. Only the rail, profile and clock do.
- "You'll need" plus a sub-line on each onboarding row. Each sub-line does work ("You're on Chrome. That works."), so I kept them, but the label above could go.
- Two type families with a third alias (`--mono` is Space Grotesk). This is fine, but `--mono` is a misleading name.
