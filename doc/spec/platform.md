# Platform

## Rules

- TypeScript, Vite, React and Tailwind for panels, `break_infinity.js` for large numbers.
- Static build on its own subdomain through personal-server, like Attrition but with no extra process.
- Saves are browser-only first, with an export code. A username and password save comes later, using an established auth library and a security review.

### Saving

- The game saves every 10 seconds, when the tab is hidden and when it closes.
- A save is stamped with the last moment the game advanced to, so no time is lost or credited twice.
- Only one tab plays at a time. A second tab waits until the first closes.
- A save that can't be loaded can be copied out, then and later. Nothing is saved over it until the player chooses to go on and a copy is safely kept.
- Starting over or loading a code keeps the replaced game, and the player can bring it back. The last five are kept.
- When saving fails or storage is blocked, the game goes on and says so on screen.

### Time

- A hidden tab stops. On return, a gap of up to 90 seconds counts as play and a longer one as time away.
- Nothing advances after the ending.

## Decisions

- **Accessibility is parked (2026-12-24).** Tri doesn't want time spent on it for now.
- **A hidden tab counts as away.** Browsers only wake it about once a minute, and suspicion must not rise unwatched.
