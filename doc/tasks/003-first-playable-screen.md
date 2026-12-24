---
status: doing
owner: work-97
areas: [art, platform]
spoiler: false
---

# Play the opening of the game on the castle screen

**Now:** the castle is a picture with nothing to do.
**Outcome:** the castle screen shows the lord's state and lets the player act, in ink style, and saves in the browser.

## Steps

- [ ] Screen, driven only by `GameView`
- [ ] Save, time away, export and import code
- [ ] Browser check of the built page
- [ ] Fresh review

## Engine contract

`src/engine/game.ts` exports: `createGame(seed)`, `advanceGame(game, seconds)`, `performAction(game, actionId, times?)`, `getGameView(game)`, `creditTimeAway(game, seconds)`, `serializeGame(game)`, `restoreGame(text)`. All return new values; `restoreGame` throws an `Error` with a message fit to show the player.

## Handover

Task 002 owns `src/engine/`, `src/content/`, `scripts/simulate.ts` and `doc/spec/spoilers/`.
