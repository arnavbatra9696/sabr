# Finish audit: the end of a record

Date: 2026-12-04. Lenses: UX engineer (audit suite), modern web design (micro-interactions, motion, accessibility), unslop (one rich moment, quiet chrome), and Nir Eyal's Hooked model (trigger, action, variable reward, investment). Tested in headless Edge with a fake Spotify player.

## What happens today (measured)

1. The last track ends. The run-out groove turns for 5.4 s, the arm goes home, the motor stops.
2. **7.8 s after the last note**, the card appears: "Played front to back", the record name, a stamp (✓, or ×2 on a repeat), five stars, a one-line note, "Play it again" and "Back to the shelf".
3. Back on the shelf the sleeve has a gold ✓ seal and the caption reads "Played 1×".

That's the whole reward. It's the same every time, and nothing you put into it comes back.

## Bugs

| # | What | Evidence | Fix |
|---|---|---|---|
| B1 | The kicker always says "Side B · run-out groove", even on a one-sided record | 3-track record: "Side B · run-out groove" | Use the real last side: "Side A · run-out groove" |
| B2 | The stars can't be used from the keyboard and aren't announced | Stars are `<span>` with tabIndex -1; focus stays on the page body when the card opens; no dialog role | Make the stars a radio group; open the card as a dialog and move focus into it |
| B3 | Finishing a record in Arnav's Crate shows nowhere at the top of the page | Hero stat empty after the finish, because an empty Your Crate wins | Count finishes across all crates |

## Findings (UX lens)

| # | What | Impact | Fix |
|---|---|---|---|
| U1 | 7.8 s of dead air before the card | The peak moment arrives after the feeling has passed | Keep the run-out, but bring the card in at about 2.5 s, while the groove still turns. The arm goes home behind it |
| U2 | The stamp just appears | No "landing"; the moment you earned has no weight | The stamp presses down once (scale 1.15 → 1, ink spreads, a soft thud from the existing deck sound). Reduced motion: it just appears |
| U3 | The note and stars vanish | You rated it 4 and wrote "hit different at 2am"; the shelf shows neither | Show your stars and note on the sleeve caption, and on the card the next time you open the record ("Last time: ★★★★ 'hit different at 2am'") |
| U4 | No sense of progress in a crate | "2 records · 2001–2005" never changes | Crate header reads "1 of 2 played front to back", with a thin bar |
| U5 | The card asks for a rating but gives nothing back for it | Low reason to invest | See the Hooked map below |
| U6 | The only next steps are "again" or "shelf" | The loop ends at the card | "Next in Arnav's Crate: <record>" as the primary action, when there is one |

## Hooked map

| Stage | Today | Proposed |
|---|---|---|
| Trigger (external) | A link someone sent | Unchanged |
| Trigger (internal) | None | The feeling "I want to hear a whole record". The shelf answers it with "Pick it back up" on unfinished records and the next unplayed record in each crate |
| Action | Put a record on | Unchanged; already one click |
| Variable reward | Same ✓ every time | A stamp that varies with what actually happened (see below), plus crate progress |
| Investment | Stars and note, never shown again | Stars and note shown on the sleeve, fed into "Your top records", and recalled next time |

### Variable stamps (the "aha")

Each one is earned by a real fact about the listen. Nothing random, nothing to buy.

| Stamp | When |
|---|---|
| First spin | First time through this record |
| ×2, ×3 … | Each repeat |
| After hours | Finished between midnight and 5 am |
| No lifts | You never lifted the needle |
| Crate cleared | The last unplayed record in a crate |
| Your 10th, 25th, 50th | Records finished in total |

One stamp per finish, the rarest one wins. The card names it in one line ("Your 10th record front to back"). Every stamp you've earned shows in a small "Stamps" row in the sidebar.

## Proposed card (after)

```
Side A · run-out groove
Played front to back
Mine One · 8 tracks · 26:40 of your time

   [ stamp presses in: AFTER HOURS ]
   Your 3rd record front to back

★ ★ ★ ★ ☆   One line for the sleeve

[ Next in Arnav's Crate: Two → ]   Play it again   Back to the shelf
```

## Left alone (on purpose)

- No streaks, points, XP or leaderboards. They reward opening the app; analog should only reward finishing records. A streak that breaks punishes a week off, which is the opposite of the product.
- No confetti. The stamp is the one rich moment; everything around it stays quiet.
- The run-out groove, the arm going home and the Audio-Technica deck stay as they are.

## Not verified

Real Spotify playback and real timing on a real account. All of the above was measured with a fake player.
