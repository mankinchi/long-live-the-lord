import type { MaterialId } from "#/content/resources.ts";
import type { Effect } from "#/engine/effects.ts";
import type { IconId } from "#/engine/view.ts";

export type OfficerId = "omu" | "ruda" | "wenTal" | "ishe";

export type Officer = {
	id: OfficerId;
	icon: IconId;
	name: string;
	post: string;
	detail: string;
	effect: string;
	cost: number;
	// suspicion added per second while present
	notices: number;
	arrival: string;
	effects: Effect[];
};

export const OMU_SIGHS_PER_SECOND = 4;
export const RUDA_TRAINS_EVERY_SECONDS = 5;
// however often it is repeated, a show keeps this share of its effect
export const LEAST_CALM = 0.1;
export const LEAVE_SECONDS = 240;

// appointed in this order
export const OFFICERS: Officer[] = [
	{
		id: "omu",
		icon: "hourglass",
		name: "Omu",
		post: "steward",
		detail: "Older than some of the hills. Omu has noticed the sighing, and has drawn up a timetable for it.",
		effect: `Omu has you sigh ${OMU_SIGHS_PER_SECOND} times a second, without you having to think about it`,
		cost: 3500,
		notices: 0.000_008,
		arrival: "Omu's timetable starts today. You are to sigh all morning, with a break for lunch, and then sigh all afternoon.",
		effects: [],
	},
	{
		id: "ruda",
		icon: "namePlaque",
		name: "Ruda",
		post: "captain",
		detail: "Takes every order exactly as spoken. You once told Ruda to break a leg, and Ruda asked whose.",
		effect: `Ruda trains a soldier every ${RUDA_TRAINS_EVERY_SECONDS} seconds, for nothing, while there are empty beds`,
		cost: 28_000,
		notices: 0.000_008,
		arrival: "Ruda saluted so hard that a button came off. The button has been recruited too.",
		effects: [],
	},
	{
		id: "wenTal",
		icon: "abacus",
		name: "Wen Tal",
		post: "quartermaster",
		detail: "Counts everything. Has counted the steps of the stair, twice, and is not happy with the answer.",
		effect: "Wen Tal packs the carts, so every party brings home 1.5 times as much",
		cost: 110_000,
		notices: 0.000_008,
		arrival: "Wen Tal has counted the soldiers, the sacks and the steps. There are a thousand and one steps. Somebody will hear about it.",
		effects: [{ stat: "roadYield", multiply: 1.5 }],
	},
	{
		id: "ishe",
		icon: "book",
		name: "Ishe",
		post: "chronicler",
		detail: "Writes the official history, and reads you the parts where you were taller.",
		effect: "Ishe writes down whatever you show a visitor, so their family learns twice as much from it, and never forgets it",
		cost: 450_000,
		notices: 0.000_015,
		arrival: "Ishe sits in the corner and writes. When you look over, Ishe politely turns the page away.",
		effects: [{ stat: "familyMemory", multiply: 2 }],
	},
];

export type Law = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	// what it does beyond its numbers
	note?: string;
	paper: number;
	enacted: string;
	effects: Effect[];
	forbidsSighing?: boolean;
};

export const LAWS: Law[] = [
	{
		id: "idleDays",
		icon: "hammock",
		title: "Law of Idle Days",
		detail: "Nobody has to work, except at hitting you.",
		paper: 8,
		enacted: "The Law of Idle Days was read out. There was a long pause while people worked out when to begin.",
		effects: [
			{ stat: "soldierYield", multiply: 1.4 },
			{ stat: "roadTime", multiply: 1.4 },
		],
	},
	{
		id: "openGates",
		icon: "gate",
		title: "Law of Open Gates",
		detail: "Anyone who wants to come up the stair may, even if they have said why.",
		paper: 8,
		enacted: "The gates have been propped open with a statue of you.",
		effects: [
			{ stat: "visitorTime", multiply: 0.65 },
			{ stat: "suspicionGrowth", multiply: 1.2 },
		],
	},
	{
		id: "silence",
		icon: "hush",
		title: "Law of Silence",
		detail: "Nobody inside the walls may hum, mutter or sigh. You had forgotten that you live inside the walls.",
		paper: 8,
		enacted: "The castle has gone quiet. Somewhere a servant is holding in a sneeze for the good of the realm.",
		effects: [{ stat: "suspicionGrowth", multiply: 0.75 }],
		forbidsSighing: true,
		note: "Nobody may sigh, and that includes you",
	},
	{
		id: "gleaning",
		icon: "sack",
		title: "Law of Finders",
		detail: "Whatever is lying in the road belongs to you. The soldiers spend half their time looking.",
		paper: 8,
		enacted: "The parties have started taking bigger sacks.",
		effects: [
			{ stat: "roadYield", multiply: 2 },
			{ stat: "soldierYield", multiply: 0.85 },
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
	cost: { resourceId: MaterialId; amount: number } | { emberSeconds: number };
	message: string;
};

export const APPEARANCES: Appearance[] = [
	{
		id: "roar",
		icon: "demonMask",
		title: "Roar from the balcony",
		detail: "No words. Words invite questions.",
		calm: 0.06,
		fade: 0.75,
		restSeconds: 120,
		cost: { emberSeconds: 25 },
		message: "You roared from the balcony. A flock of geese changed its plans.",
	},
	{
		id: "sharpen",
		icon: "whetstone",
		title: "Be seen sharpening something",
		detail: "It doesn't matter what. Keep looking at them while you do it.",
		calm: 0.05,
		fade: 0.75,
		restSeconds: 90,
		cost: { resourceId: "iron", amount: 15 },
		message:
			"You sharpened a spoon for an hour, staring at the ambassador, who described it that evening as the most frightening hour of their life.",
	},
	{
		id: "festival",
		icon: "lantern",
		title: "Cancel a festival",
		detail: "Put up notices. You had been looking forward to the duck race.",
		calm: 0.08,
		fade: 0.75,
		restSeconds: 180,
		cost: { resourceId: "paper", amount: 15 },
		message: "The spring festival is cancelled. The realm trembles, contentedly. You have had the duck sent to live in the orchard.",
	},
];

export const SLIP = {
	id: "slip",
	icon: "droplet" as const,
	title: "Stop hiding it for a moment",
	detail: "Yawn during your own anthem. Thank a servant by name.",
	suspicion: 0.2,
	restSeconds: 10,
	message: "You held a door open for someone. The corridor went silent. By evening it was all that anyone was talking about.",
};
