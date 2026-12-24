---
status: todo
owner:
areas: [engine, game]
spoiler: true
---

# Build the systems that arrive after the first reset

**Now:** the opening plays to its first reset; the second run is faster but adds no new systems.
**Outcome:** the second run brings its planned systems and reaches its own reset at the planned time.

## Steps

- [ ] Read `doc/spec/spoilers/README.md`, then the area files it names for the second run
- [ ] Apply Tri's feedback on the opening first
- [ ] Engine modules and content, icons, and places or activities if new ones are needed
- [ ] Simulated players through the second reset
- [ ] Fresh review

## Handover

Content, engine and icons are written by one subagent so that nothing spoils the main chat. Its report, reviews and commits stay neutral. Never open a screenshot of the real game in the main session; use a stand-in game with placeholder text and icons.

Known weak spots in the opening, from playtests: the first minutes are mostly clicking, purchases thin out in the last minutes before the reset, and the start of the second run repeats the first.

Before showing Tri a version, send new first-time players through `scripts/play.ts` (agents told never to read the code), then a fresh reviewer. Their notes go to a scratch file, never into the chat.

The image PC session ("AI-generated photos tasks") can open an artifact in Chrome and report timings. Give it a separate test artifact with placeholder content, never Tri's game link, which holds a real save.
