# UX Audit: account in the open sidebar, and adding records to a crate

**Perspective**: UX Engineer
**Date**: 2026-12-03
**Plan**: inline (see the session); file `index.html`

## Plan Summary
1. With the sidebar open, your account becomes a row at the bottom of the sidebar again (picture, name, Log out). With it closed, it stays the bottom-left picture with a hover card.
2. A new "Add a record" flow searches Spotify and adds albums to your own crate. Visitors add to Your Crate; the owner adds to Arnav's Crate. Records can be removed.

## User Journey Map
| # | Step | State |
|---|------|-------|
| 1 | Open the shelf and see your crate at the top | WARN: a visitor who skipped "Your three" has no crate, so there is nothing to add to |
| 2 | Spot "Add a record" in the crate heading | OK |
| 3 | Type an album, see results with sleeve, artist, year and type | OK, if loading, no results and errors each say something |
| 4 | Pick a result, see it confirmed | OK: the button turns into "In your crate" and a toast confirms |
| 5 | Close, land on the record just added | WARN: needs the new record selected, or the user hunts for it |
| 6 | Change your mind and remove it | FAIL without undo: removal is instant |
| 7 | Owner adds to Arnav's Crate and expects visitors to see it | FAIL: it is stored in this browser only, so visitors won't see it |

## Verdict: APPROVE WITH CHANGES

## Critical Issues (Must Fix)
| # | Issue | Step | Impact on User | Fix |
|---|-------|------|----------------|-----|
| C1 | The owner's additions only exist in that browser | 7 | The owner thinks visitors see new records | Say so in the dialog and in the confirmation |
| C2 | Visitors who skipped picks have no crate to add to | 1 | The feature is invisible to them | Every visitor gets Your Crate; when empty it shows what it is for and an Add button |
| C3 | Remove has no way back | 6 | One misclick loses a record | Show "Undo" in place of Remove for a few seconds |

## Recommendations
| # | Issue | Impact | Fix |
|---|-------|--------|-----|
| R1 | Same-named albums, singles and deluxe editions | Wrong record added | Show sleeve, artist, year and "Single" or "EP" on each result |
| R2 | Adding a record that's already there | Duplicates | Mark it "In your crate" and disable it |
| R3 | Silent search | Unsure if it's working | "Searching Spotify…", a no-results line that suggests adding the artist, an error line with what to do |
| R4 | Keyboard | Slow for repeat adds | Enter in the search box moves to the first result; the dialog stays open for the next add; Escape closes |
| R5 | Where did it go? | Hunting | Select the new record in the crate when the dialog closes |
| R6 | Account jumping between two places | Disorienting | The row rides in with the sidebar's own slide while the floating picture fades out |

## Nice-to-Haves
| # | Suggestion | Rationale |
|---|------------|-----------|
| N1 | "Add" from the end-of-album card | Adds at the moment a record lands |
| N2 | Reorder records in Your Crate | Your Crate keeps the order you added them |

## Interaction Consistency Check
The dialog reuses the switching prompt's card and `<dialog>` pattern, so Escape and focus work the same way. Toasts confirm, as elsewhere. Your Crate keeps your order; Arnav's Crate stays oldest to newest.

## Verdict Details
- Discoverability: CONCERNS (C2)
- Flow Completeness: PASS once C1 and C3 are in
- Error Recovery: CONCERNS (C3)
- Feedback & Status: PASS with R3
- Consistency: PASS
