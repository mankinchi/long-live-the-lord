import type { Effect } from "#/engine/effects.ts";
import type { IconId } from "#/engine/view.ts";

export type Sabotage = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	// an unlock that has to come first
	needs?: string;
	cost: number;
	appearsAtShed: number;
	effects: Effect[];
};

export const SABOTAGE: Sabotage[] = [
	{
		id: "slouch",
		icon: "tiltedCrown",
		title: "Slouch",
		detail: "Four hundred years of good posture. Your back lets go of it in one afternoon.",
		cost: 15,
		appearsAtShed: 0,
		effects: [{ stat: "sighYield", multiply: 2 }],
	},
	{
		id: "stance",
		icon: "crossedSticks",
		title: "Stop correcting their stance",
		detail: "Their elbows are wrong. All of their elbows are wrong. You say nothing.",
		cost: 80,
		appearsAtShed: 40,
		effects: [{ stat: "soldierYield", multiply: 1.5 }],
	},
	{
		id: "secondForm",
		icon: "twoSlashes",
		title: "Teach the second form",
		detail: "It took you eleven winters to learn. They have it by lunch, badly.",
		cost: 260,
		appearsAtShed: 180,
		effects: [{ stat: "soldierYield", multiply: 2 }],
	},
	{
		id: "directions",
		needs: "roads",
		icon: "signpost",
		title: "Draw them proper directions",
		detail: "Until now the patrols have been navigating by dread.",
		cost: 420,
		appearsAtShed: 400,
		effects: [{ stat: "roadTime", multiply: 0.7 }],
	},
	{
		id: "whetstone",
		icon: "whetstone",
		title: "Lend out the good whetstone",
		detail: "It was a gift from someone. You have been trying to remember who since breakfast.",
		cost: 900,
		appearsAtShed: 700,
		effects: [{ stat: "soldierYield", multiply: 1.5 }],
	},
	{
		id: "workshopDoor",
		needs: "workshop",
		icon: "key",
		title: "Leave the workshop unlocked",
		detail: "And the lamp lit. And a cushion, on the good stool.",
		cost: 1500,
		appearsAtShed: 1200,
		effects: [{ stat: "craftTime", multiply: 0.6 }],
	},
	{
		id: "lunch",
		needs: "workshop",
		icon: "riceBall",
		title: "Pack them a lunch",
		detail: "Rice, pickles, one persimmon each. They come back carrying more, out of embarrassment.",
		cost: 2200,
		appearsAtShed: 1700,
		effects: [{ stat: "roadYield", multiply: 1.6 }],
	},
	{
		id: "thirdForm",
		icon: "threeSlashes",
		title: "Teach the third form",
		detail: "This is the one that killed the king of somewhere. You leave that part out.",
		cost: 4_500,
		appearsAtShed: 3_200,
		effects: [{ stat: "soldierYield", multiply: 2 }],
	},
	{
		id: "sleepIn",
		icon: "lateSun",
		title: "Sleep in",
		detail: "The sun rises without you. You had honestly wondered.",
		cost: 10_000,
		appearsAtShed: 7_000,
		effects: [{ stat: "shedValue", multiply: 1.3 }],
	},
	{
		id: "cards",
		needs: "court",
		icon: "cards",
		title: "Let the captain win at cards",
		detail: "She knows. She has told the whole barracks anyway, and now everyone wants to join.",
		cost: 16_000,
		appearsAtShed: 12_000,
		effects: [{ stat: "soldierCost", multiply: 0.75 }],
	},
	{
		id: "morningDuel",
		needs: "barracks",
		icon: "droppedSword",
		title: "Lose the morning duel",
		detail: "To a boy named Pim, who apologised, then was sick.",
		cost: 30_000,
		appearsAtShed: 22_000,
		effects: [{ stat: "soldierYield", multiply: 2 }],
	},
	{
		id: "smallChair",
		icon: "stool",
		title: "Take the small chair",
		detail: "The throne is bad for your back. It was bad for everybody's back. That was the idea of it.",
		cost: 60_000,
		appearsAtShed: 45_000,
		effects: [{ stat: "shedValue", multiply: 1.3 }],
	},
	{
		id: "fourthForm",
		icon: "fourSlashes",
		title: "Forget the fourth form",
		detail: "You get halfway through and stop. Your hands were so sure. Then they weren't.",
		cost: 130_000,
		appearsAtShed: 100_000,
		effects: [{ stat: "soldierYield", multiply: 2 }],
	},
	{
		id: "drums",
		icon: "drum",
		title: "Give away the war drums",
		detail: "A village has asked for them, for weddings. You ask to be told how it goes.",
		cost: 280_000,
		appearsAtShed: 220_000,
		effects: [{ stat: "soldierYield", multiply: 2 }],
	},
	{
		id: "firstName",
		needs: "court",
		icon: "namePlaque",
		title: "Ask what your name was",
		detail: "Nobody has it. Omu offers to look in the attic.",
		cost: 600_000,
		appearsAtShed: 500_000,
		effects: [{ stat: "shedValue", multiply: 1.5 }],
	},
];

export const BRAZIER = {
	id: "brazier",
	icon: "brazier" as const,
	title: "Build a wider brazier",
	detail: "Embers that don't fit drift home to you in the night, like cats.",
	baseSize: 50,
	costShare: 0.6,
	effects: [{ stat: "brazierSize", multiply: 1.8 }] satisfies Effect[],
};
