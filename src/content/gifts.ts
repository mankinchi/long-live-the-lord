import type { ResourceId } from "#/content/resources.ts";
import type { IconId } from "#/engine/view.ts";

export type GiftId = "blade" | "tonic" | "map";

export type Gift = {
	id: GiftId;
	name: string;
	// how much closer to killing him it brings a visitor
	strength: number;
	make: { icon: IconId; title: string; detail: string; material: ResourceId; amount: number; seconds: number };
	leave: { icon: IconId; title: string; detail: string; effect: string; message: string };
};

export const GIFTS: Gift[] = [
	{
		id: "blade",
		name: "blade",
		strength: 9,
		make: {
			icon: "hammer",
			title: "Forge an honest blade",
			detail: "You used to be good at this. You are still good at this. It is very annoying.",
			material: "iron",
			amount: 10,
			seconds: 22,
		},
		leave: {
			icon: "sword",
			title: "Leave a blade at the third shrine",
			detail: "Lean it there as if someone had forgotten it.",
			effect: "They hit harder",
			message:
				"The visitor finds a sword at the third shrine, thanks the gods aloud, and leaves them a coin. You will get that coin later.",
		},
	},
	{
		id: "tonic",
		name: "tonic",
		strength: 5,
		make: {
			icon: "mortar",
			title: "Brew a bitter tonic",
			detail: "Stir until it stops arguing.",
			material: "moonwort",
			amount: 10,
			seconds: 26,
		},
		leave: {
			icon: "bottle",
			title: "Leave a tonic by the spring",
			detail: "Labelled TONIC, in handwriting that isn't yours.",
			effect: "They last long enough to break one more room",
			message: "The visitor drinks the tonic, makes the face, and climbs the next hundred steps without stopping.",
		},
	},
	{
		id: "map",
		name: "map",
		strength: 5,
		make: {
			icon: "brush",
			title: "Draw a marked map",
			detail: "You catch yourself adding the nice view from the west landing.",
			material: "paper",
			amount: 8,
			seconds: 26,
		},
		leave: {
			icon: "map",
			title: "Drop a map on the stair",
			detail: "Folded, a little singed, tragic.",
			effect: "They make for the library and the great hall first",
			message: "The visitor unfolds the map and says 'how lucky'. You have been called many things.",
		},
	},
];
