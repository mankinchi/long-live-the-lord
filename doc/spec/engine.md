# Engine

## Rules

- `src/engine/` and `src/content/` never import from the UI or the renderer, and never read the clock, `Math.random` or the DOM.
- The UI reaches the game only through `src/engine/game.ts`, and shows only what `GameView` contains. It holds no content, numbers or rules of its own beyond the labels for power and suspicion.
- The same seed, actions and elapsed time always give the same state.
- Advancing in one long step and in many short steps gives the same result.
- An action the player can't take leaves the state unchanged.
- Locked content is absent from the view. The view may say that something unknown exists, never what it is.
- A save records its version. Changing the shape of saved state raises the version and adds an upgrade in `save.ts`.
- A save from an older version still loads. Fields the game no longer knows are dropped, and retired content reads as nothing. A damaged save is refused with its own message.
- Time away is credited at a quarter of the income for at most two hours, and fills the brazier at most twice over. The two hours are counted over every call since the player last acted. It never raises suspicion or triggers ascension.
- While a moment waits, only income moves, and only its choices can be taken.
- An unlock with a story appears when its story is told, once in a whole game. After a reset it appears as soon as it is reached.
- No three minutes hold more than two moments, and at least 75 seconds pass between two, except that the first may come 25 seconds after the opening. A fight and what follows it count as one. The visitor who is due counts too.
- A story or rumour speaks only of parts already unlocked, and a rumour is dropped once the thing it hints at is on its way.
- Numbers in stories and answers come from the formulas and go through `engine/format.ts`, the formatter the screen uses.
- An answer at one of its limits says so, or gives something else instead.
- Buying an amount is all or nothing. What the view shows for an amount is worked out by carrying out the purchase on a copy of the game, and `performAction` with `buyTimes` does the same.
- `gains` compares the same measure before and after, on that copy. Percentages run from 0 to 100.
- Content names the unlock it speaks of in `needs`, and isn't shown before it.
- Repeat counts must be whole and positive, and stop at 1,000. One advance covers an hour at most.
- Simulated players reach the first reset in 45-85 minutes and never wait over 4 minutes between choices. The full game, once built, must take them 6-8 hours.

## Decisions

- **The engine moves in ticks of 0.2 s (2026-12-24).** Long and short steps then run the same ticks and agree exactly.
- **State is plain JSON with plain numbers.** Saving is one call, and no value passes 1e300. Only the view uses large-number objects.
- **An action exists only while it is on offer.** `performAction` looks it up in what the player can see, so there is no second set of checks to forget.

## How it works

`content/` holds data, `engine/` holds rules. Each part of the game is a module in `engine/systems/` that may advance the game and offer a panel. A bonus is an `effects` entry in content, collected by `getMultiplier`. `scripts/simulate.ts` plays the opening as three kinds of player and fails when the pacing breaks. Content and numbers are explained in `spoilers/`.
