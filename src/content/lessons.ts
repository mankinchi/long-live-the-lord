import type { Effect } from "#/engine/effects.ts";
import type { IconId } from "#/engine/view.ts";

export type Lesson = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	effect: string;
	// one price per level
	costs: number[];
	effects: Effect[];
	startingSoldiers?: number;
};

export const LESSONS: Lesson[] = [
	{
		id: "deepBreath",
		icon: "deepBreath",
		title: "Breathe out properly",
		detail: "All the way. There was a century of it down there.",
		effect: "Sighs work loose four times as much",
		costs: [2],
		effects: [{ stat: "sighYield", multiply: 4 }],
	},
	{
		id: "oldFaces",
		icon: "cookingPot",
		title: "Remember their faces",
		detail: "Some of them come back. They have brought their sons, and a pot.",
		effect: "10 soldiers join at once, and at the start of every year",
		costs: [3, 6],
		effects: [],
		startingSoldiers: 10,
	},
	{
		id: "forms",
		icon: "brokenCircle",
		title: "Unlearn a form",
		detail: "You can feel the gap where it was, like a missing tooth.",
		effect: "Soldiers wear you out 60% faster",
		costs: [4, 7, 11],
		effects: [{ stat: "soldierYield", multiply: 1.6 }],
	},
	{
		id: "plainFace",
		icon: "sternFace",
		title: "Practise a stern face",
		detail: "In the mirror, until the mirror leaves.",
		effect: "Suspicion grows 15% slower",
		costs: [5, 9],
		effects: [{ stat: "suspicionGrowth", multiply: 0.85 }],
	},
	{
		id: "floorboards",
		icon: "looseBoard",
		title: "Loosen the floorboards",
		detail: "And the lintels. And that one beam everyone admires.",
		effect: "Wrecked rooms count for 40% more",
		costs: [6, 10],
		effects: [{ stat: "roomStrength", multiply: 1.4 }],
	},
	{
		id: "generosity",
		icon: "openHand",
		title: "Give without counting",
		detail: "Wen Tal has asked to be excused from the room.",
		effect: "Everything you give away counts for 40% more",
		costs: [6, 10, 15],
		effects: [{ stat: "shedValue", multiply: 1.4 }],
	},
];

export type Terror = { id: string; icon: IconId; title: string; detail: string; aftermath: string; effects: Effect[] };

export const TERRORS: Terror[] = [
	{
		id: "weather",
		icon: "lightning",
		title: "Be terrible with weather",
		detail: "A year of storms. For the next year, suspicion grows 25% slower.",
		aftermath:
			"You sat on the roof for a year and threw lightning at nothing. The fields have never been so well watered. They fear you. They have also had to buy more baskets.",
		effects: [{ stat: "suspicionGrowth", multiply: 0.75 }],
	},
	{
		id: "poetry",
		icon: "scroll",
		title: "Be terrible with poetry",
		detail: "A year of public readings. You keep half as many lessons again.",
		aftermath:
			"You read your own verse aloud, every evening, for a year. Strong men wept. Attendance was compulsory. One woman in the ninth row asked for a copy, and you have thought about her since.",
		effects: [{ stat: "lessonsKept", multiply: 1.5 }],
	},
	{
		id: "renovation",
		icon: "spikes",
		title: "Be terrible with renovation",
		detail: "A year of spikes, mostly decorative. Wrecked rooms count for 60% more next year.",
		aftermath:
			"You rebuilt every room with more spikes and thinner walls. The architect called it a vision. You called it load-bearing, and smiled, and he screamed.",
		effects: [{ stat: "roomStrength", multiply: 1.6 }],
	},
];
