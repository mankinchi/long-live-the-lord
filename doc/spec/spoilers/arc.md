# Arc

## Who it's for

A player who wants 6-8 hours of a game that keeps turning into a different game.

## What it does

The lord is "you". He has sat above the Nine Valleys for so long that he has outlived his own name. He wants a worthy death and can't ask for one, because the people around him love him and would stop it.

| Run | Time | Starts with | Turns into | New systems | Falls away |
| --- | --- | --- | --- | --- | --- |
| 1. Weariness | 0:00-0:45 | 1 trillion power | a small economy of getting rid of yourself | embers, soldiers, veterans, roads, workshop, three ways to be fought, rooms, court, one law, suspicion | sighing by hand |
| 2. Families | 0:45-1:50 | 5 trillion | a matchmaking game between heroes and their preparations | family ledger, floor plan, second law, grudges, sealed room door | guessing who comes |
| 3. Neighbours | 1:50-3:05 | 25 trillion | a map you defend for the wrong reasons | provinces, rivals, garrisons, letters | sending roads by hand |
| 4. Inheritance | 3:05-4:20 | 125 trillion | a puzzle about who receives what | the truth, bequests, the confidant, hearings | embers as the main way to lose power |
| 5. The Apprentice | 4:20-5:35 | 625 trillion | a teaching game in disguise | the old man at the foot of the stair, one chosen hero | the workshop and its presents |
| 6. The Last Stair | 5:35-6:35 | 3,125 trillion | a farewell, counting to nothing | goodbyes, the last fight, the ending | suspicion, resets |

## Rules

- Each reset gives him five times the power he began the last run with: a year of terror leaves people more afraid of him. The court's plea says so before he answers it. So the number doesn't reach nothing before run 6, unless a run is held open on purpose, and what he keeps from each run has to outgrow it.
- The milestones up to 4 billion lost stand at the same amounts in every run. The ones after are shares of all he started with, from about a hundredth to all of it.
- The goal is said in the first story and shown from then on: lose a fight, which can't happen until his power is gone. The closest anyone has come is kept through every run.
- Suspicion grows with the cube of the milestones passed, so a run ends when there is little new left in it, however fast the player was.
- A run ends at suspicion 1, wherever the number is. Only run 6, where suspicion is gone, can end at zero.
- Each run introduces its first new system within 5 minutes and its last by two thirds of the way.
- A run's early part, once learned, is replayed in under 10 minutes on the next run.
- Tone is dry, warm and a little sad. The joke is never at the expense of the wish to stop; it is at the expense of the furniture.
- The lord never despairs and never harms himself. He is a very old man trying to retire from an office nobody is allowed to leave.
- Nobody says "hero" to his face. The court calls them visitors.
- A story has a clear cause, a clear consequence and one good line, in that order. The model is the story of suspicion. It ends by saying plainly what the player can now do, and where.
- A detail line may be a joke. An effect line never is: it says who does what, and from what to what.
- Nobody is "he" or "she" among the court and the visitors: names and "they" do the work, because names repeat across generations.

## Decisions

- **The twist sits at the middle, not the end (2026-12-24).** Learning that he was once a visitor himself changes what the player is optimising for in runs 4-6, which a late reveal couldn't.
- **Power grows with each terror (2026-12-24).** Power falls by a fixed amount for each ember, so with the same number every run, the second would already reach nothing.

## Checked pacing of run 1

`node scripts/simulate.ts 4`, 2026-12-25. The strong player grows about as fast as the two people who tried it.

| Player | Reset | Longest with nothing done or told | Longest with nothing new |
| --- | --- | --- | --- |
| strong | 42-45 min | 58 s | 1 min 49 s |
| attentive | 44-49 min | 68 s | 2 min 14 s |
| casual | 45-48 min | 56 s | 2 min 6 s |
| careless | 38-43 min | 87 s | 2 min 42 s |

The five people who tried it reset at 36, 39, 40, 45 and 54 minutes.

A new kind of thing arrives every minute or two until the end. The horn comes with the third fight, letters with the fifth, the memories, the name and most of the scenes after that, and the last two scenes when suspicion is nearly full.

Going on from there with today's content, a second run takes 33-48 minutes and loses less than 1 of its 5 trillion, and a third loses about 3 of 25. The first fifteen minutes' worth of the first run goes by in about four.

Somebody who holds a run open on purpose, under the Law of Silence and with every way of calming the court, stretches the first to about an hour and ends it with a few hundredths of the trillion left at best. The second then lasts about two hours, and its power does reach nothing. Until the ending is built, `power.md` says what the game tells them.
