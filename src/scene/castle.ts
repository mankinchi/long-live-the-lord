import { type Point, VERMILION, createCurve, drawDab, drawStroke } from "#/render/brush.ts";
import { type SoftPatch, type Sheet, addPlane, createSheet, drawSoftPatch, drawWash } from "#/render/sheet.ts";
import { drawRampart, drawTower } from "#/scene/building.ts";
import { drawCrag, drawFarRidge, drawPine, drawSky, drawSplatter, drawStair } from "#/scene/land.ts";

export const BANNER = { x: 822, y: 338, width: 32, height: 158 };

const paintBanner = (sheet: Sheet) =>
	addPlane(sheet, [], (plane) => {
		const { x, y, width, height } = BANNER;
		drawStroke(
			plane.ink,
			[
				[x - 6, y + height * 1.42],
				[x - 5, y - 26],
			],
			{ width: 4.4, alpha: 0.95, seed: 900, getPressure: () => 1 },
		);
		drawStroke(
			plane.ink,
			[
				[x - 9, y - 3],
				[x + width + 5, y - 6],
			],
			{ width: 3, alpha: 0.95, seed: 901, getPressure: () => 1 },
		);
		const cloth: Point[] = [
			[x, y],
			[x + width, y - 2],
			[x + width + 3, y + height * 0.5],
			[x + width - 2, y + height * 0.94],
			[x + width * 0.55, y + height * 0.86],
			[x + 2, y + height],
		];
		drawWash(plane, cloth, {
			alpha: 0.88,
			wetness: 0.14,
			seed: 902,
			roughness: 2,
			colour: VERMILION,
		});
		drawWash(plane, cloth, {
			alpha: 0.5,
			wetness: 0.14,
			seed: 903,
			roughness: 2,
			colour: [96, 14, 12],
			fade: { from: [x, y + height], to: [x + width, y + height * 0.2] },
		});
	});

export const paintCastle = (scale: number): Sheet => {
	const sheet = createSheet(scale);

	addPlane(sheet, [], drawSky);

	addPlane(sheet, [{ at: [820, 560], radius: [620, 130], strength: 0.9 }], (plane) => {
		drawFarRidge(
			plane,
			[
				[-40, 400],
				[120, 300],
				[250, 205],
				[340, 250],
				[520, 372],
				[700, 402],
				[860, 440],
			],
			330,
			0.3,
			11,
		);
	});
	addPlane(sheet, [{ at: [520, 640], radius: [560, 110], strength: 0.95 }], (plane) => {
		drawFarRidge(
			plane,
			[
				[-40, 500],
				[90, 452],
				[210, 470],
				[380, 540],
				[560, 520],
				[700, 590],
			],
			230,
			0.36,
			23,
		);
		drawFarRidge(
			plane,
			[
				[1320, 430],
				[1430, 330],
				[1510, 290],
				[1660, 360],
			],
			330,
			0.26,
			31,
		);
	});

	const cragBites: SoftPatch[] = [
		{ at: [700, 880], radius: [420, 170], strength: 1 },
		{ at: [1130, 900], radius: [520, 190], strength: 1 },
		{ at: [1540, 850], radius: [330, 170], strength: 1 },
		{ at: [980, 760], radius: [230, 52], strength: 0.75 },
	];
	addPlane(sheet, cragBites, (plane) => {
		const crest: Point[] = [
			[640, 760],
			[668, 700],
			[704, 664],
			[742, 632],
			[860, 622],
			[905, 566],
			[960, 548],
			[1040, 522],
			[1240, 502],
			[1330, 520],
			[1400, 548],
			[1478, 566],
			[1498, 618],
			[1536, 640],
			[1556, 716],
			[1604, 752],
			[1650, 850],
		];
		drawCrag(plane, { crest, bottom: 960, tone: 0.95, seed: 41, lean: 0.12 });
	});

	addPlane(sheet, [], (plane) => {
		drawTower(plane, {
			center: 1408,
			base: 552,
			width: 136,
			storeys: 2,
			wall: 44,
			tone: 0.7,
			seed: 1300,
		});
		drawRampart(plane, [1210, 520], [1370, 556], 44, 0.72, 1350);
		drawTower(plane, {
			center: 1120,
			base: 506,
			width: 268,
			storeys: 4,
			wall: 58,
			tone: 1,
			seed: 700,
			taper: 0.77,
		});
		drawTower(plane, {
			center: 936,
			base: 566,
			width: 142,
			storeys: 2,
			wall: 46,
			tone: 0.92,
			seed: 1500,
		});
	});
	paintBanner(sheet);
	addPlane(sheet, [], (plane) => {
		drawRampart(plane, [842, 634], [1010, 588], 50, 0.95, 1600);
		drawTower(plane, {
			center: 1140,
			base: 590,
			width: 250,
			storeys: 1,
			wall: 50,
			tone: 1,
			seed: 1700,
		});
		drawRampart(plane, [1322, 588], [1476, 594], 36, 0.8, 1750);
		drawTower(plane, {
			center: 790,
			base: 648,
			width: 128,
			storeys: 1,
			wall: 58,
			tone: 1,
			seed: 1800,
			hasGate: true,
		});
		drawPine(plane, [1492, 600], 118, 0.24, 0.8, 1900);
	});

	const stair = [...createCurve([330, 940], [520, 880], [578, 786], 40), ...createCurve([578, 786], [612, 706], [784, 654], 34).slice(1)];
	addPlane(
		sheet,
		[
			{ at: [600, 910], radius: [210, 100], strength: 0.95 },
			{ at: [470, 830], radius: [90, 34], strength: 0.5 },
		],
		(plane) => {
			const spur = stair
				.filter((_, index) => index % 7 === 0)
				.map(([x, y], index): Point => [x - 52 + index * 3, y + (index % 2) * 12 - 4]);
			drawCrag(plane, { crest: [...spur, [800, 668], [812, 760]], bottom: 960, tone: 0.9, seed: 67, lean: 0.1, ribGap: 44 });
			drawStair(plane, stair, { near: 96, far: 34 }, 0.95, 2000);
		},
	);

	addPlane(sheet, [{ at: [420, 700], radius: [200, 90], strength: 0.5 }], (plane) => {
		drawCrag(plane, {
			crest: [
				[-30, 640],
				[40, 668],
				[96, 716],
				[160, 742],
				[214, 812],
				[262, 850],
				[300, 930],
			],
			bottom: 980,
			tone: 1.25,
			seed: 53,
			lean: 0.16,
		});
		drawPine(plane, [92, 724], 330, 0.18, 1.05, 2100);
	});

	addPlane(sheet, [], (plane) => {
		for (const [x, y, size] of [
			[486, 196, 15],
			[522, 180, 12],
			[548, 204, 10],
			[600, 172, 8],
		] as const) {
			drawStroke(plane.ink, createCurve([x - size, y - size * 0.35], [x - size * 0.4, y - size * 0.6], [x, y], 6), {
				width: 2.4,
				alpha: 0.8,
				seed: x,
			});
			drawStroke(plane.ink, createCurve([x, y], [x + size * 0.5, y - size * 0.7], [x + size * 1.1, y - size * 0.25], 6), {
				width: 2.4,
				alpha: 0.8,
				seed: x + 1,
			});
		}
		drawDab(plane.ink, [566, 791], { width: 11, height: 25, angle: 0.08, alpha: 0.95, seed: 2300 });
		drawDab(plane.ink, [566, 774], { width: 8, height: 8, angle: 0, alpha: 0.95, seed: 2301 });
	});

	addPlane(sheet, [], (plane) => {
		drawSplatter(plane, [250, 800], 120, 2400);
		drawSplatter(plane, [1546, 640], 90, 2450);
	});

	drawSoftPatch(sheet.mist, { at: [760, 850], radius: [560, 120], strength: 0.9 });
	drawSoftPatch(sheet.mist, { at: [1340, 800], radius: [460, 130], strength: 0.9 });
	drawSoftPatch(sheet.mist, { at: [430, 560], radius: [460, 100], strength: 0.7 });

	return sheet;
};
