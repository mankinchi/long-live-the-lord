import type { ResourceId } from "#/content/resources.ts";
import type { Effect } from "#/engine/effects.ts";
import type { IconId } from "#/engine/view.ts";

export type OfficerId = "omu" | "ruda" | "wenTal" | "ishe";

export type Officer = {
	id: OfficerId;
	icon: IconId;
	name: string;
	appoint: string;
	detail: string;
	effect: string;
	cost: number;
	appearsAtShed: number;
	// suspicion added per second while present
	notices: number;
	arrival: string;
	effects: Effect[];
};

export const WEN_TAL_KEEPS = 20;

export const OFFICERS: Officer[] = [
	{
		id: "omu",
		icon: "hourglass",
		name: "Omu, steward",
		appoint: "Let Omu run your day",
		detail: "Your steward, older than some of the hills. He has noticed the sighing and would like to put it on a schedule.",
		effect: "Sighs for you, all day long",
		cost: 700,
		appearsAtShed: 500,
		notices: 0.000_012,
		arrival: "Omu has drawn up a timetable. You are to sigh twice a second, with a break for lunch.",
		effects: [],
	},
	{
		id: "ruda",
		icon: "helmet",
		name: "Ruda, captain",
		appoint: "Give Ruda the recruiting",
		detail: "Your captain. Takes every order exactly as spoken. You once told her to break a leg. She asked whose.",
		effect: "Trains soldiers with embers that would have drifted home. What's in the brazier stays yours",
		cost: 2400,
		appearsAtShed: 1800,
		notices: 0.000_014,
		arrival: "Ruda salutes so hard that her hat comes off. She has recruited the man who caught it.",
		effects: [],
	},
	{
		id: "wenTal",
		icon: "abacus",
		name: "Wen Tal, quartermaster",
		appoint: "Hand Wen Tal the road ledger",
		detail: "Your quartermaster. Counts everything. Has mentioned, in passing, that the number of swords is odd. Not odd as in unusual.",
		effect: `Sends another party down the same road as soon as one gets back, while at least ${WEN_TAL_KEEPS} soldiers stay in the yard`,
		cost: 6500,
		appearsAtShed: 5000,
		notices: 0.000_016,
		arrival: "Wen Tal has counted the soldiers, the sacks and the stairs. There are a thousand and one stairs. He is not happy about it.",
		effects: [],
	},
	{
		id: "ishe",
		icon: "book",
		name: "Ishe, chronicler",
		appoint: "Let Ishe write it down",
		detail: "Your chronicler. Writes the official history. Reads you the parts where you were taller.",
		effect: "Her honest account of each fight gets out, and families learn twice as much from it",
		cost: 16000,
		appearsAtShed: 12000,
		notices: 0.000_026,
		arrival: "Ishe sits in the corner and writes. When you look over, she turns the page, politely, away.",
		effects: [{ stat: "familyMemory", multiply: 2 }],
	},
];

export type Law = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	// what it does beyond its numbers, and the unlock it speaks of
	note?: { text: string; needs?: string };
	paper: number;
	enacted: string;
	effects: Effect[];
	forbids?: "sighing" | "recruiting";
	extraGifts?: number;
};

export const LAWS: Law[] = [
	{
		id: "idleDays",
		icon: "hammock",
		title: "Edict of Idle Days",
		detail: "Nobody shall work on the day after a day.",
		paper: 5,
		enacted: "The Edict of Idle Days is read aloud. There is a long pause while people work out when to begin.",
		effects: [
			{ stat: "soldierYield", multiply: 1.6 },
			{ stat: "roadTime", multiply: 1.4 },
		],
		forbids: "recruiting",
		note: { text: "Ruda stops recruiting", needs: "officer:ruda" },
	},
	{
		id: "openGates",
		icon: "gate",
		title: "Edict of Open Gates",
		detail: "All callers shall be admitted, including those who have said why they are coming.",
		paper: 6,
		enacted: "The gates are propped open with a statue of you.",
		effects: [
			{ stat: "visitorTime", multiply: 0.7 },
			{ stat: "suspicionGrowth", multiply: 1.3 },
		],
		extraGifts: 1,
		note: { text: "Each visitor can pick up one more of everything you leave" },
	},
	{
		id: "silence",
		icon: "hush",
		title: "Edict of Silence",
		detail: "No person shall sigh, mutter or remark within the walls. You had forgotten that you are a person.",
		paper: 6,
		enacted: "The castle goes quiet. Somewhere a servant is holding in a sneeze for the good of the realm.",
		effects: [{ stat: "suspicionGrowth", multiply: 0.85 }],
		forbids: "sighing",
		note: { text: "Nobody may sigh, and that includes you" },
	},
	{
		id: "gleaning",
		icon: "sack",
		title: "Edict of Gleaning",
		detail: "What is found on the road belongs to the road's owner. That is also you.",
		paper: 5,
		enacted: "The parties take bigger sacks. The recruits ask for bigger wages to carry them.",
		effects: [
			{ stat: "roadYield", multiply: 2 },
			{ stat: "soldierCost", multiply: 1.25 },
		],
	},
];

export type Appearance = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	calm: number;
	fade: number;
	restSeconds: number;
	cost: { resourceId: Exclude<ResourceId, "embers">; amount: number } | { emberSeconds: number };
	message: string;
};

export const APPEARANCES: Appearance[] = [
	{
		id: "roar",
		icon: "demonMask",
		title: "Roar from the balcony",
		detail: "No words. Words invite questions.",
		calm: 0.07,
		fade: 0.8,
		restSeconds: 150,
		cost: { emberSeconds: 25 },
		message: "You roar from the balcony. A flock of geese changes its plans. The embers go back into your chest, warm and unwelcome.",
	},
	{
		id: "sharpen",
		icon: "spoon",
		title: "Be seen sharpening something",
		detail: "It doesn't matter what. Hold eye contact.",
		calm: 0.055,
		fade: 0.8,
		restSeconds: 90,
		cost: { resourceId: "iron", amount: 5 },
		message:
			"You sharpen a spoon for an hour, staring at the ambassador. He describes it that evening as the most frightening hour of his life.",
	},
	{
		id: "festival",
		icon: "lantern",
		title: "Cancel the spring festival",
		detail: "You were looking forward to it. There was going to be a duck race.",
		calm: 0.11,
		fade: 0.7,
		restSeconds: 200,
		cost: { resourceId: "paper", amount: 4 },
		message: "The festival is cancelled. The realm trembles, contentedly. You have the duck sent to the orchard, to retire.",
	},
];

export const SLIP = {
	id: "slip",
	icon: "droplet" as const,
	title: "Let something slip",
	detail: "Yawn during your own anthem. Thank a servant by name. When suspicion is full, this ends, and you start again knowing more.",
	suspicion: 0.12,
	restSeconds: 15,
	message: "You hold the door for someone. The corridor falls silent. By evening it is all anyone is talking about.",
};
