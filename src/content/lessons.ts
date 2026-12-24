import type { Effect } from "#/engine/effects.ts";
import type { IconId } from "#/engine/view.ts";

export type Lesson = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	// one price per level
	costs: number[];
	effects: Effect[];
	startingSoldiers?: number;
};

export const LESSONS: Lesson[] = [
	{
		id: "deepBreath",
		icon: "deepBreath",
		title: "Remember how to sigh",
		detail: "All the way out. There was a century of it down there.",
		costs: [2, 6],
		effects: [{ stat: "sighYield", multiply: 3 }],
	},
	{
		id: "oldFaces",
		icon: "cookingPot",
		title: "Remember their faces",
		detail: "Some of the soldiers come back to you. They have brought their children, and a pot.",
		costs: [3, 6],
		effects: [],
		startingSoldiers: 10,
	},
	{
		id: "forms",
		icon: "brokenCircle",
		title: "Forget how to block",
		detail: "You can feel the gap where it was, like a missing tooth.",
		costs: [4, 7, 11],
		effects: [{ stat: "soldierYield", multiply: 1.6 }],
	},
	{
		id: "plainFace",
		icon: "sternFace",
		title: "Practise a stern face",
		detail: "In the mirror, until the mirror leaves.",
		costs: [5, 9],
		effects: [{ stat: "suspicionGrowth", multiply: 0.88 }],
	},
	{
		id: "floorboards",
		icon: "looseBoard",
		title: "Loosen the floorboards",
		detail: "And that one beam that everyone admires. Rooms break further when somebody breaks them.",
		costs: [6, 10],
		effects: [{ stat: "roomStrength", multiply: 1.4 }],
	},
	{
		id: "generosity",
		icon: "openHand",
		title: "Hold on less tightly",
		detail: "You had been gripping your own power like a handrail.",
		costs: [6, 10, 15],
		effects: [{ stat: "emberValue", multiply: 1.4 }],
	},
];

export type Terror = { id: string; icon: IconId; title: string; detail: string; aftermath: string; effects: Effect[] };

export const TERRORS: Terror[] = [
	{
		id: "weather",
		icon: "lightning",
		title: "A year of storms",
		detail: "They'll remember it for a long time afterwards, and watch you less.",
		aftermath:
			"You sat on the roof for a year and threw lightning at nothing. The fields have never been so well watered. People are frightened of you again. They have also had to buy more baskets.",
		effects: [{ stat: "suspicionGrowth", multiply: 0.65 }],
	},
	{
		id: "poetry",
		icon: "scroll",
		title: "A year of poetry",
		detail: "Your own, read aloud, every evening. It gives you time to think about what you've learned.",
		aftermath:
			"You read your own poems aloud, every evening, for a year. Strong people wept. Nobody was allowed to leave. One woman in the ninth row asked for a copy, and you have thought about her since.",
		effects: [{ stat: "lessonsKept", multiply: 1.2 }],
	},
	{
		id: "renovation",
		icon: "spikes",
		title: "A year of building",
		detail: "More spikes, and thinner walls. Rooms will break further when somebody breaks them.",
		aftermath:
			"You rebuilt every room, with more spikes and thinner walls. The architect called it a vision. You called it load-bearing, and smiled, and the architect screamed.",
		effects: [{ stat: "roomStrength", multiply: 2.2 }],
	},
];
