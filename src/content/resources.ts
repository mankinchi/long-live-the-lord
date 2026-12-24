import type { IconId } from "#/engine/view.ts";

export const RESOURCES = {
	embers: {
		icon: "flame",
		name: "Embers",
		singular: "Ember",
		hint: "Pieces of your power that have come loose. They pay for almost everything.",
	},
	soldiers: { icon: "soldier", name: "Soldiers", singular: "Soldier", hint: "Each one knocks embers loose from you, every second." },
	veterans: {
		icon: "veteran",
		name: "Veterans",
		singular: "Veteran",
		hint: "Soldiers who know how you fight. Each one is worth several of the others.",
	},
	iron: { icon: "ingot", name: "Iron", singular: "Iron", hint: "From the old quarry. You turn it into swords and wheels in the Workshop." },
	moonwort: {
		icon: "sprig",
		name: "Moonwort",
		singular: "Moonwort",
		hint: "A bitter herb that clears the lungs. You brew it and burn it in the Workshop.",
	},
	paper: { icon: "paper", name: "Paper", singular: "Paper", hint: "From the paper village. You draw on it and fold it in the Workshop." },
} satisfies Record<string, { icon: IconId; name: string; singular: string; hint: string }>;

export type ResourceId = keyof typeof RESOURCES;

export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];

export const FULL_BRAZIER_HINT =
	"The brazier is full. Embers still leave you, but until you spend some, new ones blow out of the window and are wasted.";

export type MaterialId = Exclude<ResourceId, "embers" | "soldiers" | "veterans">;

export const MATERIAL_IDS: MaterialId[] = ["iron", "moonwort", "paper"];
