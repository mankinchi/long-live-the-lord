# Long Live the Lord

A solo, PC-only browser idle game. An unkillable dark lord secretly weakens himself until a hero can give him a worthy death, which ends the game.

## Session start

Read `STATUS.md`, any task in `doc/tasks/` marked `doing`, then the spec for each area the task touches.

## Rules

- `doc/spec/<area>.md` says how an area behaves now. Edit the spec first, then the code, in the same commit. CI checks this for `src/engine/`; put `[no-spec]` in the commit message when an engine change alters no behaviour.
- An answer given mid-change goes into the spec in the same turn as the code.
- A new spec rule ships with a test, unless only a demo can show it. Break the code and see the test fail before trusting it.
- One file per open task in `doc/tasks/`. Claim it by setting `status` and `owner` and pushing that alone.
- Done means: checks green, a fresh `code-reviewer` agent has passed the diff, spec updated. Then delete the task file in the final commit.
- Subagents never edit `STATUS.md` or task files.
- Session end: tick steps, rewrite the task's Handover, update `STATUS.md`, push.
- Check a spec's Decisions before accepting a review finding that reverses a choice.
- The rules engine is pure and deterministic: time and randomness are passed in.

## Working with Tri

- Commit and push without asking. Ask before every deploy: it restarts personal-server and ends live Attrition games.
- Ask before starting a dev server or any long-running process.
- Agents review the diffs; Tri does not.

## Spoilers

- Tri reads `STATUS.md` and chat only. Never tell them numbers, skills, effects, laws, items, unlocks, story or ending details.
- Those live in `doc/spec/spoilers/`. Keep task names, commit subjects and chat neutral ("Add progression tier 3").
- Ask Tri about general mechanisms and interactions in abstract terms.
- Show Tri early art references for the world, castle and general figure style. Keep specific heroes and later scenes hidden.
