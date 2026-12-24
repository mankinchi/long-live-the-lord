import { type Point, VERMILION, createCurve, drawDab, drawStroke } from "#/render/brush.ts";
import { type Plane, addPlane, coverPaper, createSheet, drawSoftPatch, drawWash } from "#/render/sheet.ts";
import { drawRampart, drawTower } from "#/scene/building.ts";
import { drawFarRidge, drawPine, drawSplatter } from "#/scene/land.ts";

const drawWeaponRack = (plane: Plane, [x, y]: Point, width: number, seed: number) => {
	for (const up of [0.18, 0.7]) {
		drawStroke(
			plane.ink,
			[
				[x - width / 2, y - 120 * up],
				[x + width / 2, y - 120 * up - 3],
			],
			{ width: 6, alpha: 0.9, seed: seed + up * 10, dryness: 0.4 },
		);
	}
	for (const side of [-0.5, 0.5]) {
		drawStroke(
			plane.ink,
			[
				[x + side * width, y - 112],
				[x + side * width, y + 4],
			],
			{ width: 8, alpha: 0.95, seed: seed + side * 6 + 20, dryness: 0.4, getPressure: () => 1 },
		);
	}
	for (let spear = 0; spear < 6; spear++) {
		const across = x - width * 0.4 + spear * width * 0.16;
		const top = y - 172 - ((spear * 37) % 5) * 7;
		drawStroke(
			plane.ink,
			[
				[across + 5, y - 4],
				[across - 3, top],
			],
			{ width: 3.4, alpha: 0.9, seed: seed + 30 + spear, getPressure: () => 1 },
		);
		drawDab(plane.ink, [across - 3, top - 7], { width: 7, height: 20, angle: 0, alpha: 0.95, seed: seed + 40 + spear });
	}
};

const drawStrawMan = (plane: Plane, [x, y]: Point, height: number, seed: number) => {
	drawStroke(
		plane.ink,
		[
			[x, y],
			[x + 2, y - height],
		],
		{ width: 7, alpha: 0.9, seed, dryness: 0.4, getPressure: () => 1 },
	);
	drawStroke(
		plane.ink,
		[
			[x - height * 0.32, y - height * 0.68],
			[x + height * 0.32, y - height * 0.7],
		],
		{ width: 6, alpha: 0.85, seed: seed + 1, dryness: 0.5 },
	);
	const torso: Point[] = [
		[x - height * 0.13, y - height * 0.76],
		[x + height * 0.14, y - height * 0.76],
		[x + height * 0.11, y - height * 0.34],
		[x - height * 0.12, y - height * 0.32],
	];
	coverPaper(plane, torso);
	drawWash(plane, torso, { alpha: 0.32, wetness: 0.3, seed: seed + 2, roughness: 4 });
	for (let straw = 0; straw < 9; straw++) {
		const across = x - height * 0.12 + straw * height * 0.03;
		drawStroke(
			plane.ink,
			[
				[across, y - height * 0.75],
				[across + ((straw % 3) - 1) * 5, y - height * (0.3 - (straw % 2) * 0.05)],
			],
			{ width: 4, alpha: 0.7, seed: seed + 10 + straw, dryness: 0.6 },
		);
	}
	drawDab(plane.ink, [x + 2, y - height * 0.9], { width: height * 0.17, height: height * 0.19, angle: 0, alpha: 0.75, seed: seed + 3 });
	drawStroke(
		plane.ink,
		[
			[x - height * 0.14, y - height * 0.55],
			[x + height * 0.14, y - height * 0.53],
		],
		{ width: 5, alpha: 0.95, seed: seed + 4 },
	);
};

const drawDrum = (plane: Plane, [x, y]: Point, size: number, seed: number) => {
	const face = Array.from({ length: 22 }, (_, step): Point => {
		const turn = (step / 22) * Math.PI * 2;
		return [x + Math.cos(turn) * size * 0.5, y - size * 0.78 + Math.sin(turn) * size * 0.5];
	});
	for (const side of [-1, 1]) {
		drawStroke(
			plane.ink,
			[
				[x + side * size * 0.24, y - size * 0.4],
				[x + side * size * 0.5, y + 4],
			],
			{ width: 9, alpha: 0.95, seed: seed + side, dryness: 0.4 },
		);
	}
	coverPaper(plane, face);
	drawWash(plane, face, { alpha: 0.14, wetness: 0.4, seed: seed + 2, roughness: 2 });
	drawStroke(plane.ink, [...face, face[0]!, face[1]!], { width: 12, alpha: 0.95, seed: seed + 3, dryness: 0.45, getPressure: () => 1 });
	drawDab(plane.wash, [x, y - size * 0.78], {
		width: size * 0.32,
		height: size * 0.32,
		angle: 0.4,
		alpha: 0.9,
		seed: seed + 4,
		colour: VERMILION,
	});
};

export const paintBarracks = (scale: number) => {
	const sheet = createSheet(scale);

	addPlane(sheet, [{ at: [1100, 330], radius: [700, 90], strength: 0.8 }], (plane) =>
		drawFarRidge(
			plane,
			[
				[560, 250],
				[740, 150],
				[900, 190],
				[1090, 96],
				[1260, 170],
				[1450, 90],
				[1660, 190],
			],
			260,
			0.3,
			3510,
		),
	);

	addPlane(sheet, [], (plane) => {
		drawPine(plane, [1500, 380], 250, -0.12, 0.7, 3520);
		drawRampart(plane, [560, 392], [1660, 392], 56, 0.6, 3530);
		drawTower(plane, { center: 1080, base: 402, width: 540, storeys: 1, wall: 92, tone: 1, seed: 3540 });
	});

	addPlane(sheet, [], (plane) => {
		drawWash(
			plane,
			[
				[560, 404],
				[1660, 404],
				[1660, 720],
				[560, 760],
			],
			{ alpha: 0.13, wetness: 0.8, seed: 3550, roughness: 12, fade: { from: [1100, 404], to: [1100, 640] } },
		);
		for (let scuff = 0; scuff < 24; scuff++) {
			const x = 700 + ((scuff * 367) % 880);
			const y = 440 + ((scuff * 151) % 250);
			drawStroke(plane.ink, createCurve([x, y], [x + 24, y - 4], [x + 46 + ((scuff * 13) % 40), y + 2], 6), {
				width: 3,
				alpha: 0.42,
				seed: 3560 + scuff,
				dryness: 0.8,
			});
		}
		drawWeaponRack(plane, [745, 470], 124, 3600);
		drawDrum(plane, [1500, 508], 132, 3650);
		drawStrawMan(plane, [1376, 470], 142, 3700);
		drawStrawMan(plane, [1300, 452], 118, 3750);
		drawSplatter(plane, [1240, 700], 150, 3800);
	});

	drawSoftPatch(sheet.mist, { at: [1100, 850], radius: [640, 140], strength: 0.9 });
	return sheet;
};
