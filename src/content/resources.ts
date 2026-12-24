import type { IconId } from "#/engine/view.ts";

export const RESOURCES = {
	embers: {
		icon: "flame",
		name: "Embers",
		hint: "Slivers of your power, worked loose. They only count as gone once someone else has them.",
	},
	soldiers: { icon: "soldier", name: "Soldiers", hint: "Drilling wears you out. That is what they are for." },
	iron: { icon: "ingot", name: "Iron", hint: "From the old quarry. For things with edges." },
	moonwort: { icon: "sprig", name: "Moonwort", hint: "From the drowned monastery. Bitter, and good for you, in that order." },
	paper: { icon: "paper", name: "Paper", hint: "From the paper village. For maps, and for telling people what to do." },
	blade: { icon: "sword", name: "Honest blades", hint: "No enchantments, no runes. It simply cuts. Nobody makes these any more." },
	tonic: { icon: "bottle", name: "Bitter tonics", hint: "Keeps a person upright for an hour longer than is sensible." },
	map: { icon: "map", name: "Marked maps", hint: "The castle, from memory. You have circled the loose stair." },
} satisfies Record<string, { icon: IconId; name: string; hint: string }>;

export type ResourceId = keyof typeof RESOURCES;

export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];
