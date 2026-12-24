import type { IconId } from "#/engine/view.ts";

export const RESOURCES = {
	embers: {
		icon: "flame",
		name: "Embers",
		hint: "Splinters of your own power. Whoever is given one gets a little stronger.",
	},
	soldiers: { icon: "soldier", name: "Soldiers", hint: "Every morning they drill against you, and knock embers loose." },
	iron: { icon: "ingot", name: "Iron", hint: "From the old quarry. For forging blades." },
	moonwort: {
		icon: "sprig",
		name: "Moonwort",
		hint: "From the drowned monastery. For brewing tonics. Bitter, and good for you, in that order.",
	},
	paper: { icon: "paper", name: "Paper", hint: "From the paper village. For drawing maps, and for making laws." },
	blade: { icon: "sword", name: "Honest blades", hint: "No enchantments, no runes. It simply cuts. Nobody makes these any more." },
	tonic: { icon: "bottle", name: "Bitter tonics", hint: "Keeps a person upright for an hour longer than is sensible." },
	map: { icon: "map", name: "Marked maps", hint: "The castle, from memory. You have circled the loose stair." },
} satisfies Record<string, { icon: IconId; name: string; hint: string }>;

export type ResourceId = keyof typeof RESOURCES;

export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];
