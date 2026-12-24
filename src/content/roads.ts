import type { ResourceId } from "#/content/resources.ts";
import type { IconId } from "#/engine/view.ts";

export type Road = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	soldiers: number;
	// share of a party that finds somewhere better to be
	lost: number;
	seconds: number;
	unlockId: string;
	returnText: string;
	yields?: { resourceId: ResourceId; least: number; most: number };
	// each trip calms the court a little less than the last
	calm?: { amount: number; fade: number };
};

export const ROADS: Road[] = [
	{
		id: "quarry",
		icon: "pickaxe",
		title: "Send a party to the old quarry",
		detail: "Nobody has dug here since the last war you won by looking at it.",
		soldiers: 4,
		lost: 1 / 4,
		seconds: 40,
		unlockId: "roads",
		returnText: "The party is back from the quarry with a cart of iron. One stayed behind. He has met a potter.",
		yields: { resourceId: "iron", least: 5, most: 8 },
	},
	{
		id: "monastery",
		icon: "bell",
		title: "Send a party to the drowned monastery",
		detail: "The monks left when the lake arrived. The herb garden stayed and has opinions.",
		soldiers: 6,
		lost: 1 / 3,
		seconds: 60,
		unlockId: "monastery",
		returnText: "Moonwort, in wet sacks. The ones who stayed say the bells still ring underwater, and somebody ought to listen.",
		yields: { resourceId: "moonwort", least: 5, most: 8 },
	},
	{
		id: "village",
		icon: "house",
		title: "Send a party to the paper village",
		detail: "They will make paper for anyone who can sit quietly and wait for it to dry.",
		soldiers: 8,
		lost: 1 / 4,
		seconds: 80,
		unlockId: "village",
		returnText: "Paper, pressed and tied with string. A note says two of your soldiers turned out to be very good at sitting quietly.",
		yields: { resourceId: "paper", least: 4, most: 7 },
	},
	{
		id: "border",
		icon: "banner",
		title: "Order a march along the border",
		detail: "Banners, drums, grim faces. Nothing is achieved. The court finds it soothing.",
		soldiers: 10,
		lost: 1 / 5,
		seconds: 60,
		unlockId: "border",
		returnText: "The march went well. It was seen by three villages and a goat. The court is comforted.",
		calm: { amount: 0.06, fade: 0.78 },
	},
];
