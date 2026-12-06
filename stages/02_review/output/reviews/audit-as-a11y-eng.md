# Accessibility Audit: Custom cursor (p151)

**Perspective**: Accessibility Engineer
**Date**: 2026-12-06
**Plan**: custom cursor layer in `index.html`

## Plan Summary
The system pointer is replaced for mouse and trackpad users by a dot and a trailing ring. The ring changes shape with what's under it. The risks are people losing a pointer they depend on, and the layer interfering with focus or assistive technology.

## Files Reviewed
| File | A11y Role | Risk |
|------|----------|------|
| `index.html` (p151 style + script) | Visual-only overlay | Medium: replaces an OS accessibility setting |

## Verdict: APPROVE WITH CHANGES (changes applied)

## Critical Issues (Must Fix)
| # | Issue | WCAG Criterion | File(s) | Impact | Fix |
|---|-------|---------------|---------|--------|-----|
| 1 | Users with a large or high-visibility OS pointer lose it with no way back | 1.4.11 Non-text Contrast (spirit), user agent preference | index.html | Low-vision users can't find the pointer | **Done:** Settings → "Custom cursor" switch (aria-pressed), remembered across visits |
| 2 | Windows High Contrast: a blended cursor can disappear on forced colours | 1.4.11 | index.html | The pointer vanishes | **Done:** custom cursor is off whenever `forced-colors: active`, and follows live changes |

## Recommendations
| # | Issue | WCAG Criterion | Fix |
|---|-------|---------------|-----|
| 1 | Difference blending is weak over mid-grey (#808080) backgrounds | 1.4.11 | None in the current palette (dark room, cream paper). Recheck if mid-greys are introduced |
| 2 | Over album art an inverted disc garbles the sleeve and its label | 1.4.3 | **Done:** the "Open" state drops the blend for a solid cream disc with ink text |

## Nice-to-Haves
| # | Suggestion | Rationale |
|---|------------|-----------|
| 1 | Honour a future "larger cursor" preference by scaling the ring | Lets low-vision users keep the custom look |

## Keyboard Navigation Walkthrough
| Step | Action | Expected Focus | Expected Announcement | Plan Handles? |
|------|--------|---------------|----------------------|---------------|
| 1 | Tab through the player | Each control in order | Control names as before | Yes: the cursor never takes focus (aria-hidden, pointer-events none, manual popover) |
| 2 | Open a dialog (T) | Dialog's first control | Dialog name | Yes: the cursor re-enters the top layer without moving focus |
| 3 | Escape | Back to the trigger | — | Yes: unchanged |
| 4 | Settings → Custom cursor, Enter | Stays on the switch | "Custom cursor, toggle button, pressed or not pressed" | Yes |

## ARIA Checklist
| Element | Role | Label | States | Keyboard | Notes |
|---------|------|-------|--------|----------|-------|
| `#cc` cursor layer | none | aria-hidden | — | not focusable | Visual only |
| `#cursorBtn` | button | "Custom cursor" | aria-pressed | Tab, Enter, Space | Title: "Off uses your system pointer" |

## Verdict Details
- Screen Reader Compatibility: PASS (layer hidden from AT)
- Keyboard Navigation: PASS (untouched)
- Focus Management: PASS (popover never takes focus)
- Color Contrast: PASS (difference blend over dark and paper; solid disc over art)
- Motion Sensitivity: PASS (reduced motion snaps the ring and drops the fades)
