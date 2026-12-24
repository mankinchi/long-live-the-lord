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
- Power is lost in one place, `addEmbers`: every ember that comes loose takes the same amount with it, whether or not the brazier has room. The loss each second is the embers gained each second times the power in an ember.
- Embers that come loose bit by bit and don't fit the brazier are wasted. The view says so in the resource's hint and at the throne, and a warning says it the first time. Embers knocked out all at once, by a fight or a scene, pile up beyond the limit, because the player can't make room while a moment is open.
- While a moment is open nothing advances, time away included, and only its choices can be taken. An advance that opens a moment stops there.
- Time away is credited at a quarter of the income for at most two hours, and no further than fills the brazier. The two hours are counted over every call since the player last acted. It never raises suspicion or triggers ascension.
- An unlock opens in the tick its cause happens, with its story, once in a whole game. After a reset it opens as soon as it is reached, without the story.
- What a story introduces is already in the view while the story is open.
- A line of story is told once in a whole game. Lines that would repeat have variants, told in order, and then nothing.
- What the view says about a visitor is how it will go at the door if nothing changes before then.
- A scene, which unlocks nothing, waits 20 seconds after any other moment. A story that nothing the player did brings on waits 40.
- A story or rumour speaks only of parts already unlocked.
- Numbers in stories and answers come from the formulas and go through `engine/format.ts`, the formatter the screen uses.
- An answer at one of its limits says so, or gives something else instead.
- Everything that can be bought or held has a limit in the view. Buying an amount is all or nothing, and stops at the limit. What the view shows for an amount is worked out by carrying out the purchase on a copy of the game, and `performAction` with `buyTimes` does the same.
- `gains` compares the same measure before and after, on that copy. Percentages run from 0 to 100, and are rounded to the nearest whole one from ten up.
- Content names the unlock it speaks of in `needs`, and isn't shown before it.
- A card that shows a count also shows what it counts and the most there can be, and what one more changes.
- An upgrade in a chain is on offer once the ones before it are owned. The step after it is shown, and named as coming later.
- Once somebody looks after the errands, all of them repeat, except those the player switches off. They take turns: whichever started longest ago goes first. One that can't go is skipped until it can.
- The workshop's helper sees to the visitor on the stair first, then starts the cheapest job. A present may use everything in the store. From the other jobs the helper keeps back what the next present costs while it would still help the visitor, and then paper for a reply and a law once there are any, unless the store has no room for both. The workshop says how much of what is in the store is kept back, and for whom, while that is what keeps a job from starting.
- Nobody makes a present that his power would keep from helping.
- A visitor on the stair is never replaced by another.
- A present can't be started when it wouldn't be ready in time, and one that isn't finished when the fight ends gives its material back.
- A price that is more than there is room to keep says so, and says what to do about it while something can be done. The biggest brazier and store hold every price.
- A finished upgrade or job leaves the panel. A step that isn't next shows its price but no gains, because they build on the step before.
- A job or a present under way shows what it will change, and the price of the next one.
- What a card or an answer promises of a fight comes from the same function that the fight uses.
- Repeat counts must be whole and positive, and stop at 1,000. One advance covers an hour at most.
- `scripts/simulate.ts` plays strong, attentive, casual and careless players, and fails when:
  - the first reset falls outside 38-85 minutes;
  - nothing worth buying was affordable for over 60 seconds of attentive play or 90 of casual play;
  - a strong or attentive player goes 75 seconds with nothing done, told or decided, or three minutes with nothing seen for the first time;
  - a strong or attentive player buys nothing for most of a minute in any five minutes, counted up to the reset;
  - his power runs out in the first run, before the ending is built;
  - a stock sits at its limit for over three minutes with nothing to spend it on;
  - one kind of preparation helps two families, or still wins one over by itself at the fourth visit;
  - a story points at something that isn't there;
  - ending a fight quickly isn't the better answer in four of five fights from 70% suspicion, or letting them do their worst in four of five under 25%.
- The full game, once built, must take the simulated players 6-8 hours.

## Decisions

- **The engine moves in ticks of 0.2 s (2026-12-24).** Long and short steps then run the same ticks and agree exactly.
- **State is plain JSON with plain numbers.** Saving is one call, and no value passes 1e300. Only the view uses large-number objects.
- **Weakening is linear and income is exponential.** The number moves slowly at first and fast at the end of a run, while the meter always has a milestone near.
- **A strong simulated player (2026-12-24).** Two people who played it grew about ten times faster than the attentive one, and met a long empty stretch that it never reached.
- **An action exists only while it is on offer.** `performAction` looks it up in what the player can see, so there is no second set of checks to forget.

## How it works

`content/` holds data, `engine/` holds rules. Each part of the game is a module in `engine/systems/` that may advance the game and offer a panel. A bonus is an `effects` entry in content: a rate multiplied by each level, collected by `getMultiplier`, or a count added to by each level, collected by `getCount`. `systems/upgrades.ts` turns everything in `content/upgrades.ts` into actions, whichever panel it belongs to. `systems/errands.ts` runs whatever takes time and may repeat. An older save goes through `UPGRADES` in `save.ts`, one version at a time. Content and numbers are explained in `spoilers/`.
