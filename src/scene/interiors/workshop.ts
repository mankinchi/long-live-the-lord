import { type Point, VERMILION, createCurve, drawDab, drawStroke } from "#/render/brush.ts";
import { type Plane, addPlane, coverPaper, createSheet, drawSoftPatch, drawWash } from "#/render/sheet.ts";
import { drawBeam, drawFloor, drawPillar } from "#/scene/interiors/carpentry.ts";

const drawFurnace = (plane: Plane, seed: number) => {
	const body: Point[] = [
		[1300, 600],
		[1312, 400],
		[1350, 318],
		[1392, 250],
		[1398, -20],
		[1510, -20],
		[1516, 250],
		[1566, 330],
		[1600, 410],
		[1612, 604],
	];
	coverPaper(plane, body);
	drawWash(plane, body, { alpha: 0.42, wetness: 0.4, seed, roughness: 5 });
	drawWash(
		plane,
		[
			[1300, 600],
			[1312, 400],
			[1392, 250],
			[1398, -20],
			[1432, -20],
			[1430, 270],
			[1372, 420],
			[1350, 604],
		],
		{ alpha: 0.7, wetness: 0.35, seed: seed + 1, roughness: 9 },
	);
	for (let course = 0; course < 26; course++) {
		const y = 330 + (course % 9) * 31;
		const x = 1326 + ((course * 97) % 250);
		drawStroke(plane.ink, createCurve([x, y], [x + 16, y - 4], [x + 34, y + 1], 5), {
			width: 4,
			alpha: 0.6,
			seed: seed + 10 + course,
			dryness: 0.6,
		});
	}
	drawStroke(plane.ink, body.slice(0, 5), { width: 11, alpha: 0.95, seed: seed + 50, dryness: 0.5 });
	drawStroke(plane.ink, body.slice(5), { width: 9, alpha: 0.85, seed: seed + 51, dryness: 0.6 });

	const mouth: Point[] = [[1388, 590], [1388, 490], ...createCurve([1388, 490], [1452, 408], [1516, 490], 12), [1516, 590]];
	coverPaper(plane, mouth);
	drawWash(plane, mouth, { alpha: 0.97, wetness: 0.12, seed: seed + 60, roughness: 3 });
	drawStroke(plane.ink, mouth, { width: 13, alpha: 1, seed: seed + 61, dryness: 0.4, getPressure: () => 1 });
	for (let coal = 0; coal < 11; coal++) {
		drawDab(plane.cover, [1408 + coal * 9, 578 - ((coal * 7) % 4) * 5], {
			width: 20,
			height: 13,
			angle: coal,
			alpha: 1,
			seed: seed + 70 + coal,
			colour: [255, 255, 255],
		});
		drawDab(plane.wash, [1408 + coal * 9, 578 - ((coal * 7) % 4) * 5], {
			width: 17,
			height: 11,
			angle: coal,
			alpha: 0.95,
			seed: seed + 70 + coal,
			colour: VERMILION,
		});
	}
};

const drawHangingTools = (plane: Plane, seed: number) => {
	drawStroke(
		plane.ink,
		[
			[760, 214],
			[1210, 208],
		],
		{ width: 8, alpha: 0.9, seed, dryness: 0.4, getPressure: () => 1 },
	);
	for (const [index, [x, length, kind]] of (
		[
			[792, 116, "tongs"],
			[850, 92, "hammer"],
			[906, 136, "blade"],
			[966, 104, "tongs"],
			[1030, 150, "blade"],
			[1092, 88, "hammer"],
			[1152, 124, "blade"],
		] as const
	).entries()) {
		drawStroke(
			plane.ink,
			[
				[x, 212],
				[x + 1, 212 + length * 0.4],
			],
			{ width: 2.4, alpha: 0.8, seed: seed + index * 9 + 1 },
		);
		const top = 212 + length * 0.4;
		const bottom = 212 + length;
		if (kind === "blade") {
			drawStroke(plane.ink, createCurve([x, top], [x + 7, (top + bottom) / 2], [x - 3, bottom + 16], 8), {
				width: 11,
				alpha: 0.85,
				seed: seed + index * 9 + 2,
				dryness: 0.35,
			});
		}
		if (kind === "hammer") {
			drawStroke(
				plane.ink,
				[
					[x, top],
					[x, bottom],
				],
				{ width: 5, alpha: 0.9, seed: seed + index * 9 + 2, getPressure: () => 1 },
			);
			drawStroke(
				plane.ink,
				[
					[x - 15, bottom],
					[x + 16, bottom + 1],
				],
				{ width: 15, alpha: 0.95, seed: seed + index * 9 + 3, getPressure: () => 1 },
			);
		}
		if (kind === "tongs") {
			const pivot: Point = [x, top + (bottom - top) * 0.72];
			for (const side of [-1, 1]) {
				drawStroke(plane.ink, [[x + side * 8, top], pivot, [x - side * 13, bottom - 4], [x - side * 4, bottom + 12]], {
					width: 5,
					alpha: 0.95,
					seed: seed + index * 9 + 4 + side,
					getPressure: () => 1,
				});
			}
		}
	}
};

export const ANVIL: Point = [1130, 600];

const drawAnvil = (plane: Plane, seed: number) => {
	const [x, y] = ANVIL;
	const block: Point[] = [
		[x - 40, y - 52],
		[x + 38, y - 52],
		[x + 48, y + 26],
		[x - 50, y + 26],
	];
	coverPaper(plane, block);
	drawWash(plane, block, { alpha: 0.4, wetness: 0.3, seed, roughness: 4 });
	for (let grain = 0; grain < 7; grain++) {
		drawStroke(
			plane.ink,
			[
				[x - 38 + grain * 12, y - 48],
				[x - 44 + grain * 14, y + 22],
			],
			{ width: 6, alpha: 0.7, seed: seed + 1 + grain, dryness: 0.7 },
		);
	}
	drawStroke(plane.ink, createCurve([x - 78, y - 82], [x - 20, y - 66], [x + 58, y - 78], 12), {
		width: 27,
		alpha: 1,
		seed: seed + 20,
		dryness: 0.22,
		getPressure: (amount) => 0.35 + Math.min(1, amount * 2.4) * 0.75,
	});
	drawStroke(
		plane.ink,
		[
			[x - 16, y - 68],
			[x - 16, y - 50],
		],
		{ width: 40, alpha: 1, seed: seed + 21, dryness: 0.2, getPressure: () => 1 },
	);
};

export const paintWorkshop = (scale: number) => {
	const sheet = createSheet(scale);

	addPlane(sheet, [{ at: [1000, 400], radius: [330, 170], strength: 0.45 }], (plane) => {
		drawWash(
			plane,
			[
				[560, -20],
				[1660, -20],
				[1660, 560],
				[560, 560],
			],
			{ alpha: 0.44, wetness: 0.9, seed: 4001, roughness: 16, fade: { from: [1500, -20], to: [900, 560] } },
		);
		for (let plank = 0; plank < 15; plank++) {
			const x = 640 + plank * 52;
			drawStroke(
				plane.ink,
				[
					[x, 120],
					[x + 3, 548],
				],
				{ width: 3.4, alpha: 0.42, seed: 4010 + plank, dryness: 0.7, getPressure: () => 1 },
			);
		}
		drawBeam(plane, [560, 552], [1660, 552], 16, 0.7, 4040);
	});

	addPlane(sheet, [], (plane) => {
		drawBeam(plane, [560, 96], [1660, 84], 44, 1, 4050);
		drawPillar(plane, { x: 712, top: -20, base: 640, width: 60, tone: 1, seed: 4060 });
		drawHangingTools(plane, 4100);
		drawFurnace(plane, 4200);
	});

	addPlane(sheet, [], (plane) => {
		drawFloor(plane, [1130, 330], 566, 0.9, 4300);
		drawAnvil(plane, 4400);
	});

	drawSoftPatch(sheet.mist, { at: [1130, 850], radius: [620, 130], strength: 0.9 });
	return sheet;
};
