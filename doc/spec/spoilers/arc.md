# Arc

## Who it's for

A player who wants 6-8 hours of a game that keeps turning into a different game.

## What it does

The lord is "you". He has sat above the Nine Valleys for so long that he has outlived his own name. He wants a worthy death and can't ask for one, because the people around him love him and would stop it.

| Run | Time | Turns into | New systems | Falls away |
| --- | --- | --- | --- | --- |
| 1. Weariness | 0:00-1:15 | a small economy of getting rid of yourself | embers, soldiers, roads, workshop, gifts, fights, rooms, court, one law, suspicion | sighing by hand |
| 2. Families | 1:15-2:15 | a matchmaking game between heroes and flaws | family ledger, floor plan, second law, grudges, sealed room door | guessing who comes; random paths |
| 3. Neighbours | 2:15-3:25 | a map you defend for the wrong reasons | provinces, rivals, garrisons, letters | sending roads by hand |
| 4. Inheritance | 3:25-4:40 | a puzzle about who receives what | the truth, bequests, the confidant, hearings | embers as currency |
| 5. The Apprentice | 4:40-5:50 | a teaching game in disguise | the old man at the foot of the stair, one chosen hero | the workshop and gifts |
| 6. The Last Stair | 5:50-6:45 | a farewell | goodbyes, the last fight, the ending | suspicion, resets |

## Rules

- Each run introduces its first new system within 5 minutes and its last by two thirds of the way.
- A run's early part, once learned, is replayed in under 10 minutes on the next run.
- Tone is dry, melancholy and funny, in that order. The joke is never at the expense of the wish to stop; it is at the expense of the furniture.
- The lord never despairs and never harms himself. He is a very old man trying to retire from an office nobody is allowed to leave.
- Nobody says "hero" to his face. The court calls them visitors.
- Text is short: a title, one line, and what it changes in numbers. Stories run to five sentences or so, and end by saying plainly what the player can now do.
- Everything that unlocks waits for its story. The opening is the story of the embers.

## Decisions

- **The twist sits at the middle, not the end (2026-12-24).** Learning that he was once a visitor himself changes what the player is optimising for in runs 4-6, which a late reveal couldn't.

## Checked pacing of run 1

`node scripts/simulate.ts 7`, 2026-12-24. Time of the first reset over seven seeds:

| Player | Reset | Longest wait between choices |
| --- | --- | --- |
| attentive | 61-77 min | 2:48 |
| casual | 55-72 min | 1:51 |
| careless | 47-60 min | 2:36 |

About 40 moments play in run 1, fights included, never more than two in three minutes. The last of the sabotage and the seven scenes are spread from 40 minutes to the end.
