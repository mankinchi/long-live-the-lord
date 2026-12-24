import type { PlaceId } from "#/engine/view.ts";
import type { Point } from "#/render/brush.ts";
import type { Sheet } from "#/render/sheet.ts";
import { STAIR } from "#/scene/castle.ts";
import { paintBarracks } from "#/scene/interiors/barracks.ts";
import { paintHall } from "#/scene/interiors/hall.ts";
import { ANVIL, paintWorkshop } from "#/scene/interiors/workshop.ts";

export type Focus = { x: number; y: number; zoom: number };

export type Stage = {
	// the line that figures stand along, and how tall they are
	from: Point;
	to: Point;
	size: number;
	// the way in and out, from far below to the door
	path: Point[];
	seat?: Point;
	anvil?: Point;
	furnace?: Point;
};

type Place = {
	// where the camera goes on the castle, as fractions of the sheet
	focus: Focus;
	stage: Stage;
	// a painting of its own, that bleeds in once the camera is close
	paintInside?: (scale: number) => Sheet;
};

export const WHOLE_CASTLE: Focus = { x: 0.7, y: 0.42, zoom: 1 };

export const PLACES: Record<PlaceId, Place> = {
	keep: {
		focus: { x: 0.705, y: 0.25, zoom: 2 },
		stage: { from: [1084, 162], to: [1172, 159], size: 25, path: STAIR },
	},
	hall: {
		focus: { x: 0.712, y: 0.6, zoom: 3 },
		stage: {
			from: [880, 660],
			to: [1380, 660],
			size: 150,
			path: [
				[800, 700],
				[1080, 540],
			],
			seat: [1130, 452],
		},
		paintInside: paintHall,
	},
	gate: {
		focus: { x: 0.51, y: 0.66, zoom: 2.4 },
		stage: { from: [738, 664], to: [842, 658], size: 27, path: STAIR },
	},
	barracks: {
		focus: { x: 0.592, y: 0.56, zoom: 3 },
		stage: {
			from: [830, 648],
			to: [1420, 648],
			size: 138,
			path: [
				[700, 660],
				[1560, 640],
			],
		},
		paintInside: paintBarracks,
	},
	workshop: {
		focus: { x: 0.87, y: 0.57, zoom: 3 },
		stage: {
			from: [900, 640],
			to: [1320, 640],
			size: 215,
			path: [
				[700, 660],
				[1280, 640],
			],
			anvil: ANVIL,
			furnace: [1452, 560],
		},
		paintInside: paintWorkshop,
	},
	stair: {
		focus: { x: 0.42, y: 0.84, zoom: 2 },
		stage: { from: [560, 800], to: [640, 720], size: 27, path: STAIR },
	},
	border: {
		focus: { x: 0.9, y: 0.4, zoom: 1.9 },
		stage: {
			from: [1440, 326],
			to: [1530, 307],
			size: 11,
			path: [
				[1440, 326],
				[1530, 307],
			],
		},
	},
};
