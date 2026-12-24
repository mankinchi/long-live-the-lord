import type { MaterialId } from "#/content/resources.ts";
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
	// every one of these has to come first
	needs: string[];
	returnText: string;
	yields?: { resourceId: MaterialId; least: number; most: number };
	// each trip calms the court a little less than the last
	calm?: { amount: number; fade: number };
};

export const ROADS: Road[] = [
	{
		id: "quarry",
		icon: "pickaxe",
		title: "Send a party to the old quarry",
		detail: "For iron. Nobody has dug there since your last war.",
		soldiers: 4,
		lost: 1 / 20,
		seconds: 30,
		needs: ["roads"],
		returnText: "The party is back from the quarry with a cart of iron, and won't stop talking about a potter they met.",
		yields: { resourceId: "iron", least: 8, most: 11 },
	},
	{
		id: "monastery",
		icon: "bell",
		title: "Send a party to the drowned monastery",
		detail: "For moonwort, a herb. The monks moved out when the lake moved in.",
		soldiers: 5,
		lost: 1 / 20,
		seconds: 40,
		needs: ["family:bell", "workshop"],
		returnText: "The party is back with moonwort, in wet sacks. The monastery bells still ring, they say, under the water.",
		yields: { resourceId: "moonwort", least: 7, most: 10 },
	},
	{
		id: "village",
		icon: "house",
		title: "Send a party to the paper village",
		detail: "For paper. The village will sell to anyone who can sit quietly until it's dry.",
		soldiers: 6,
		lost: 1 / 20,
		seconds: 50,
		needs: ["family:sanni", "workshop"],
		returnText:
			"The party is back with paper, tied up with string. They had to sit quietly for an hour, and say that it was the hardest thing you've ever asked of them.",
		yields: { resourceId: "paper", least: 6, most: 9 },
	},
	{
		id: "border",
		icon: "banner",
		title: "Order a march along the border",
		detail: "Flags, drums and grim faces. It achieves nothing, and the court finds it soothing.",
		soldiers: 10,
		lost: 1 / 20,
		seconds: 60,
		needs: ["border"],
		returnText: "The march went well. Three villages and a goat saw it. The court is comforted.",
		calm: { amount: 0.06, fade: 0.75 },
	},
];
