import type { ResourceId } from "#/content/resources.ts";
import type { IconId } from "#/engine/view.ts";

export type Road = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	effect: string;
	soldiers: number;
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
		effect: "Iron. The soldiers will not come back",
		soldiers: 4,
		seconds: 40,
		unlockId: "roads",
		returnText: "The iron arrives by cart. The soldiers have written instead. Two of them are engaged.",
		yields: { resourceId: "iron", least: 5, most: 8 },
	},
	{
		id: "monastery",
		icon: "bell",
		title: "Send a party to the drowned monastery",
		detail: "The monks left when the lake arrived. The herb garden stayed and has opinions.",
		effect: "Moonwort. The soldiers will not come back",
		soldiers: 6,
		seconds: 60,
		unlockId: "monastery",
		returnText: "Moonwort, in wet sacks. The soldiers have decided to take up the bells.",
		yields: { resourceId: "moonwort", least: 5, most: 8 },
	},
	{
		id: "village",
		icon: "house",
		title: "Send a party to the paper village",
		detail: "They will make paper for anyone who can sit quietly and wait for it to dry.",
		effect: "Paper. The soldiers will not come back",
		soldiers: 8,
		seconds: 80,
		unlockId: "village",
		returnText: "Paper, pressed and tied with string. A note says the soldiers are very good at sitting quietly.",
		yields: { resourceId: "paper", least: 4, most: 7 },
	},
	{
		id: "border",
		icon: "banner",
		title: "Order a march along the border",
		detail: "Banners, drums, grim faces. At the last milestone they are allowed to go home.",
		effect: "The court is reassured, a little less each time",
		soldiers: 10,
		seconds: 60,
		unlockId: "border",
		returnText: "The march went well. It was seen by three villages and a goat. The court is comforted.",
		calm: { amount: 0.06, fade: 0.85 },
	},
];
