import { type Point, createCurve, drawStroke, lerpPoint } from "#/render/brush.ts";
import { createRandom } from "#/render/random.ts";
import { type Plane, coverPaper, drawWash } from "#/render/sheet.ts";

type PillarOptions = { x: number; top: number; base: number; width: number; tone: number; seed: number };

export const drawPillar = (plane: Plane, { x, top, base, width, tone, seed }: PillarOptions) => {
	const random = createRandom(seed);
	const half = width / 2;
	const body: Point[] = [
		[x - half, top],
		[x + half, top],
		[x + half, base],
		[x - half, base],
	];
	coverPaper(plane, body);
	drawWash(plane, body, { alpha: 0.4 * tone, wetness: 0.3, seed, roughness: 2 });
	drawWash(
		plane,
		[
			[x - half, top],
			[x + half * 0.1, top],
			[x - half * 0.1, base],
			[x - half, base],
		],
		{ alpha: 0.62 * tone, wetness: 0.25, seed: seed + 1, roughness: 4 },
	);

	for (let sweep = 0; sweep < 5; sweep++) {
		const across = x - half * 0.85 + (sweep / 4) * width * 0.85;
		const start = top + random() * (base - top) * 0.15;
		drawStroke(
			plane.ink,
			createCurve([across, start], [across + (random() - 0.5) * 5, (start + base) / 2], [across, base - random() * 18], 10),
			{
				width: width * (0.2 + random() * 0.16),
				alpha: (0.85 - sweep * 0.12) * tone,
				seed: seed + 10 + sweep,
				dryness: 0.5 + sweep * 0.1,
				getPressure: () => 1,
			},
		);
	}

	const foot: Point[] = [
		[x - half * 1.35, base - width * 0.1],
		[x + half * 1.35, base - width * 0.1],
		[x + half * 1.5, base + width * 0.24],
		[x - half * 1.5, base + width * 0.24],
	];
	coverPaper(plane, foot);
	drawWash(plane, foot, { alpha: 0.35 * tone, wetness: 0.3, seed: seed + 2, roughness: 2 });
	drawStroke(plane.ink, [foot[3]!, foot[2]!], { width: width * 0.12, alpha: 0.85 * tone, seed: seed + 3, dryness: 0.4 });
	drawStroke(plane.ink, [foot[0]!, foot[1]!], { width: width * 0.08, alpha: 0.7 * tone, seed: seed + 4, dryness: 0.4 });
};

export const drawBeam = (plane: Plane, from: Point, to: Point, width: number, tone: number, seed: number) => {
	drawWash(
		plane,
		[
			[from[0], from[1] - width / 2],
			[to[0], to[1] - width / 2],
			[to[0], to[1] + width / 2],
			[from[0], from[1] + width / 2],
		],
		{ alpha: 0.6 * tone, wetness: 0.3, seed, roughness: 3 },
	);
	for (const offset of [-0.32, 0.05, 0.36]) {
		drawStroke(
			plane.ink,
			[
				[from[0], from[1] + offset * width],
				[to[0], to[1] + offset * width],
			],
			{
				width: width * 0.4,
				alpha: 0.85 * tone,
				seed: seed + Math.round(offset * 100),
				dryness: 0.62,
				getPressure: () => 1,
			},
		);
	}
};

export const drawLattice = (plane: Plane, left: number, top: number, width: number, height: number, tone: number, seed: number) => {
	const random = createRandom(seed);
	const line = (from: Point, to: Point, weight: number, offset: number) =>
		drawStroke(plane.ink, [from, to], {
			width: weight,
			alpha: (0.55 + random() * 0.35) * tone,
			seed: seed + offset,
			dryness: 0.3,
			getPressure: () => 1,
		});

	const columns = Math.round(width / 17);
	for (let column = 0; column <= columns; column++) {
		const x = left + (width * column) / columns;
		line([x, top], [x, top + height], column % columns === 0 ? 5 : 1.8, column);
	}
	const rows = Math.round(height / 22);
	for (let row = 0; row <= rows; row++) {
		const y = top + (height * row) / rows;
		line([left, y], [left + width, y], row % rows === 0 ? 5 : 1.6, 100 + row);
	}
};

// boards running away to a vanishing point
export const drawFloor = (plane: Plane, vanishing: Point, horizon: number, tone: number, seed: number) => {
	const random = createRandom(seed);
	for (let board = 0; board < 19; board++) {
		const near: Point = [vanishing[0] + (board - 9) * 150 + random() * 30, 920];
		const start = lerpPoint(vanishing, near, (horizon - vanishing[1]) / (920 - vanishing[1]));
		const from = lerpPoint(start, near, random() * 0.2);
		drawStroke(plane.ink, [from, lerpPoint(from, near, 0.55 + random() * 0.4)], {
			width: 2.6,
			alpha: 0.5 * tone,
			seed: seed + board,
			dryness: 0.6,
		});
	}
};
