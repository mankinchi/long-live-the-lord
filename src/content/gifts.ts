import type { ResourceId } from "#/content/resources.ts";
import type { IconId } from "#/engine/view.ts";

export type GiftId = "blade" | "tonic" | "map";

export type Gift = {
	id: GiftId;
	make: { icon: IconId; title: string; detail: string; material: ResourceId; amount: number; seconds: number };
	leave: { icon: IconId; title: string; detail: string; message: string };
};

export const GIFTS: Gift[] = [
	{
		id: "blade",
		make: {
			icon: "hammer",
			title: "Forge an honest blade",
			detail: "You used to be good at this. You are still good at this. It is very annoying.",
			material: "iron",
			amount: 6,
			seconds: 22,
		},
		leave: {
			icon: "sword",
			title: "Leave a blade at the third shrine",
			detail: "Lean it as if someone had forgotten it.",
			message:
				"The visitor finds a sword at the third shrine, thanks the gods aloud, and leaves them a coin. You will get that coin later.",
		},
	},
	{
		id: "tonic",
		make: {
			icon: "mortar",
			title: "Brew a bitter tonic",
			detail: "Stir until it stops arguing.",
			material: "moonwort",
			amount: 6,
			seconds: 26,
		},
		leave: {
			icon: "bottle",
			title: "Leave a tonic by the spring",
			detail: "Labelled TONIC, in handwriting that isn't yours.",
			message: "The visitor drinks the tonic, makes the face, and climbs the next hundred steps without stopping.",
		},
	},
	{
		id: "map",
		make: {
			icon: "brush",
			title: "Draw a marked map",
			detail: "You catch yourself adding the nice view from the west landing.",
			material: "paper",
			amount: 5,
			seconds: 26,
		},
		leave: {
			icon: "map",
			title: "Drop a map on the stair",
			detail: "Folded, a little singed, tragic.",
			message: "The visitor unfolds the map and says 'how lucky'. You have been called many things.",
		},
	},
];
