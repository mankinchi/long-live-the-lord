import type { FamilyId } from "#/content/families.ts";
import type { MaterialId } from "#/content/resources.ts";
import type { Effect } from "#/engine/effects.ts";
import type { IconId } from "#/engine/view.ts";

export type Recipe = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	// what the number of levels means to the player
	counts: string;
	// an unlock that has to come first, besides the material
	needs?: string;
	material: MaterialId;
	// each one made costs growth times the last
	cost: { base: number; growth: number };
	seconds: number;
	limit: number;
	effects: Effect[];
};

export const RECIPES: Recipe[] = [
	{
		id: "arms",
		icon: "sword",
		title: "Forge a rack of real swords",
		detail: "The soldiers have only ever had wooden ones.",
		counts: "Racks forged",
		material: "iron",
		cost: { base: 8, growth: 1.7 },
		seconds: 14,
		limit: 11,
		effects: [{ stat: "soldierYield", multiply: 1.08 }],
	},
	{
		id: "wheels",
		icon: "wheel",
		title: "Put iron wheels on a cart",
		detail: "Until now the parties have been dragging everything home on a door.",
		counts: "Carts with wheels",
		material: "iron",
		cost: { base: 12, growth: 1.9 },
		seconds: 18,
		limit: 8,
		effects: [{ stat: "roadYield", multiply: 1.2 }],
	},
	{
		id: "tea",
		icon: "cookingPot",
		title: "Brew yourself a pot of moonwort tea",
		detail: "It is bitter, and then you breathe out, and it keeps going.",
		counts: "Pots drunk",
		material: "moonwort",
		cost: { base: 5, growth: 1.7 },
		seconds: 14,
		limit: 11,
		effects: [{ stat: "sighYield", multiply: 1.2 }],
	},
	{
		id: "incense",
		icon: "incense",
		title: "Burn moonwort in the great hall",
		detail: "The court grows calm and sleepy, and stops looking at you so closely.",
		counts: "Burners lit",
		material: "moonwort",
		cost: { base: 10, growth: 2 },
		seconds: 18,
		limit: 6,
		effects: [{ stat: "suspicionGrowth", multiply: 0.94 }],
	},
	{
		id: "liniment",
		icon: "openHand",
		title: "Mix a jar of moonwort rub",
		detail: "For the veterans' knees. They smell terrible, and they've started jumping.",
		counts: "Jars mixed",
		needs: "veterans",
		material: "moonwort",
		cost: { base: 14, growth: 1.7 },
		seconds: 18,
		limit: 8,
		effects: [{ stat: "veteranYield", multiply: 1.1 }],
	},
	{
		id: "roadMaps",
		icon: "map",
		title: "Draw a map for the parties",
		detail: "They had been finding their way by asking, and people had been running away.",
		counts: "Maps drawn",
		material: "paper",
		cost: { base: 4, growth: 1.8 },
		seconds: 14,
		limit: 8,
		effects: [{ stat: "roadTime", multiply: 0.93 }],
	},
	{
		id: "screens",
		icon: "screen",
		title: "Fold a paper screen for the bunkhouses",
		detail: "With a screen between the beds, people don't mind sleeping closer together.",
		counts: "Screens folded",
		material: "paper",
		cost: { base: 8, growth: 1.8 },
		seconds: 18,
		limit: 8,
		effects: [{ stat: "soldierLimit", add: 5 }],
	},
];

// made for one visitor, who finds it on the stair as soon as it is done
export type Gift = {
	id: string;
	familyId: FamilyId;
	icon: IconId;
	getTitle: (visitorName: string, given: number) => string;
	detail: string;
	counts: string;
	material: MaterialId;
	cost: { base: number; growth: number };
	seconds: number;
	message: string;
};

// what throwing half a store on the fire is worth
export const BONFIRE_SECONDS = 12;

export const GIFT_LIMIT = 3;

export const GIFTS: Gift[] = [
	{
		id: "blade",
		familyId: "varo",
		icon: "hammer",
		getTitle: (name, given) => (given === 0 ? `Forge a sword for ${name}` : `Make ${name}'s sword stronger`),
		detail: "An honest sword, left on the stair where they'll find it.",
		counts: "Times forged",
		material: "iron",
		cost: { base: 8, growth: 1.5 },
		seconds: 14,
		message: "The visitor found a sword on the stair, and thanked the gods for it out loud. You said nothing, from the window.",
	},
	{
		id: "tonic",
		familyId: "bell",
		icon: "bottle",
		getTitle: (name) => `Bottle a tonic for ${name}`,
		detail: "Left on the stair, and labelled TONIC, in handwriting that isn't yours. It gives a monk 12 breath.",
		counts: "Tonics on the stair",
		material: "moonwort",
		cost: { base: 6, growth: 1.5 },
		seconds: 14,
		message: "The monk drank the tonic, made a face, and climbed the next hundred steps without stopping.",
	},
	{
		id: "map",
		familyId: "sanni",
		icon: "brush",
		getTitle: (name, given) => (given === 0 ? `Draw the castle for ${name}` : `Draw another floor for ${name}`),
		detail: "Dropped on the stair, a little burnt at the edges. Every floor you draw saves two arrows from hitting the wrong window.",
		counts: "Floors on their map",
		material: "paper",
		cost: { base: 5, growth: 1.5 },
		seconds: 14,
		message: "The archer unfolded the map and said 'how lucky'. You have been called many things.",
	},
];
