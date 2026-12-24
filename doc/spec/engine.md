# Engine

## Rules

- `src/engine/` and `src/content/` never import from the UI or the renderer, and never read the clock, `Math.random` or the DOM.
- The UI reaches the game only through `src/engine/game.ts`, and shows only what `GameView` contains. It holds no names, numbers or rules of its own.
- The same seed, actions and elapsed time always give the same state.
- Advancing in one long step and in many short steps gives the same result to within 1%.
- An action the player can't take leaves the state unchanged.
- Locked content is absent from the view. The view may say that something unknown exists, never what it is.
- A save records its version. A save from an older version still loads, and a damaged one is refused with its own message.
- Time away is credited at a reduced rate up to a cap, and never raises suspicion or triggers ascension.
- Simulated players finish the game in 6-8 hours of play and never go long without something to do.

## How it works

`content/` holds data, `engine/` holds rules. `scripts/simulate.ts` plays whole games to check pacing. Content and numbers are explained in `spoilers/`.
