import { type Point, INK, getColour, createCurve, drawStroke, drawDab, lerpPoint, tracePolygon } from "#/render/brush.ts";
import { type Random, createRandom } from "#/render/random.ts";
import { type Plane, coverPaper, drawWash } from "#/render/sheet.ts";

// Oblique projection: the front faces the viewer, the right side recedes up and to the right.
const SIDE_RISE = 0.3;

type StoreyOptions = {
	left: number;
	base: number;
	width: number;
	side: number;
	wall: number;
	roof: number;
	// 1 is the darkest ink, lower is further into the mist
	tone: number;
	seed: number;
	hasGate?: boolean;
};

const drawRoof = (plane: Plane, { left, base, width, side, wall, roof, tone, seed }: StoreyOptions, random: Random) => {
	const eave = base - wall;
	const overhang = 10 + width * 0.075;
	const lift = 5 + roof * 0.2;
	const rise = side * SIDE_RISE;

	const frontLeft: Point = [left - overhang, eave - lift * 0.5];
	const frontRight: Point = [left + width + overhang * 0.7, eave + 2 - lift * 0.3];
	const backRight: Point = [left + width + side * 0.72 + overhang * 0.6, eave - rise - lift * 1.1];
	const ridgeLeft: Point = [left + width * 0.17, eave - roof];
	const ridgeRight: Point = [left + width * 0.86 + side * 0.4, eave - roof - rise * 0.35];

	const frontEave = createCurve(frontLeft, [left + width * 0.5, eave + lift * 1.25], frontRight);
	const sideEave = createCurve(frontRight, [left + width + side * 0.45 + overhang * 0.6, eave - rise * 0.45 + lift * 0.2], backRight, 12);
	const leftHip = createCurve(ridgeLeft, [ridgeLeft[0] - width * 0.05, eave - roof * 0.28], frontLeft, 12);
	const rightHip = createCurve(ridgeRight, [frontRight[0] - width * 0.09, eave - roof * 0.3], frontRight, 12);
	const backHip = createCurve(backRight, [ridgeRight[0] + side * 0.42, eave - roof * 0.5 - rise * 0.6], ridgeRight, 12);
	const ridge = createCurve(ridgeLeft, [(ridgeLeft[0] + ridgeRight[0]) / 2, eave - roof + 4], ridgeRight);

	const front = [...frontEave, ...rightHip.toReversed(), ...ridge.toReversed(), ...leftHip];
	const flank = [...sideEave, ...backHip, ...rightHip];
	coverPaper(plane, front);
	coverPaper(plane, flank);

	drawWash(plane, front, { alpha: 0.5 * tone, wetness: 0.22, seed, roughness: 3 });
	drawWash(plane, front, {
		alpha: 0.84 * tone,
		wetness: 0.22,
		seed: seed + 1,
		roughness: 4,
		fade: { from: [left + width * 0.8, eave], to: [left + width * 0.25, eave - roof] },
	});
	drawWash(plane, flank, { alpha: 0.78 * tone, wetness: 0.18, seed: seed + 2, roughness: 3 });

	const sweeps = Math.round(8 + width / 26);
	for (let sweep = 0; sweep < sweeps; sweep++) {
		const across = (sweep + 0.5 + (random() - 0.5) * 0.9) / sweeps;
		const top = lerpPoint(ridgeLeft, ridgeRight, across);
		const bottom = frontEave[Math.round(across * (frontEave.length - 1))]!;
		const from = lerpPoint(top, bottom, random() * 0.22);
		const to = lerpPoint(top, bottom, 0.86 + random() * 0.2);
		drawStroke(plane.ink, createCurve(from, [lerpPoint(from, to, 0.55)[0], lerpPoint(from, to, 0.68)[1]], to, 6), {
			width: (width / sweeps) * (0.7 + random() * 0.75),
			alpha: (0.7 + random() * 0.3) * tone,
			seed: seed + sweep * 7,
			dryness: 0.35 + random() * 0.5,
			getPressure: (amount) => 0.8 + amount * 0.35,
		});
	}

	const drawEdge = (path: Point[], weight: number, offset: number) =>
		drawStroke(plane.ink, path, {
			width: weight,
			alpha: 0.95 * tone,
			seed: seed + offset,
			dryness: 0.6,
			getPressure: (amount) => 1.15 - Math.sin(amount * Math.PI) * 0.45,
		});
	const weight = 3.6 + roof * 0.07;
	drawEdge(ridge, weight * 1.5, 50);
	drawEdge(leftHip, weight * 0.8, 51);
	drawEdge(rightHip, weight, 52);
	drawEdge(frontEave, weight, 53);
	drawEdge(sideEave, weight, 54);

	for (const [end, direction] of [
		[ridgeLeft, -1],
		[ridgeRight, 1],
	] as const) {
		drawStroke(
			plane.ink,
			createCurve(
				[end[0] - direction * 5, end[1] + 2],
				[end[0] + direction * 5, end[1]],
				[end[0] + direction * 4, end[1] - 5 - roof * 0.13],
				8,
			),
			{
				width: weight * 1.4,
				alpha: 0.95 * tone,
				seed: seed + 60 + direction,
			},
		);
	}
};

const drawWalls = (plane: Plane, { left, base, width, side, wall, tone, seed, hasGate }: StoreyOptions, random: Random) => {
	const right = left + width;
	const eave = base - wall;
	const rise = side * SIDE_RISE;
	const flank: Point[] = [
		[right, eave - 8],
		[right + side, eave - rise - 8],
		[right + side, base - rise],
		[right, base],
	];
	coverPaper(plane, [
		[left, eave - 8],
		[right, eave - 8],
		[right, base],
		[left, base],
	]);
	coverPaper(plane, flank);

	drawWash(plane, flank, { alpha: 0.32 * tone, wetness: 0.3, seed: seed + 70, roughness: 1 });
	drawWash(
		plane,
		[
			[left, eave - 4],
			[right, eave - 4],
			[right, eave + wall * 0.34],
			[left, eave + wall * 0.26],
		],
		{
			alpha: 0.62 * tone,
			wetness: 0.4,
			seed: seed + 71,
			roughness: 2,
		},
	);

	const bays = Math.max(3, Math.round(width / 34));
	const gateBay = Math.floor(bays / 2);
	for (let bay = 0; bay <= bays; bay++) {
		const x = left + (width * bay) / bays;
		drawStroke(
			plane.ink,
			[
				[x, eave + 2],
				[x + (random() - 0.5), base - random() * wall * 0.12],
			],
			{
				width: 1.6 + random() * 1.2,
				alpha: (0.5 + random() * 0.4) * tone,
				seed: seed + 80 + bay,
				getPressure: () => 1,
			},
		);
		if (bay === bays || hasGate || random() < 0.25) continue;

		const opening = (width / bays) * (0.34 + random() * 0.26);
		const middle = x + width / bays / 2;
		const top = eave + wall * 0.36;
		const bottom = eave + wall * (0.7 + random() * 0.22);
		tracePolygon(plane.ink, [
			[middle - opening / 2, top],
			[middle + opening / 2, top + 1],
			[middle + opening / 2 - 1, bottom],
			[middle - opening / 2, bottom - 1],
		]);
		plane.ink.fillStyle = getColour(INK, (0.72 + random() * 0.25) * tone);
		plane.ink.fill();
	}

	if (hasGate) {
		const middle = left + (width * (gateBay + 0.5)) / bays;
		const half = width * 0.17;
		tracePolygon(plane.ink, [
			[middle - half, base],
			[middle - half, eave + wall * 0.42],
			...createCurve([middle - half, eave + wall * 0.42], [middle, eave + wall * 0.16], [middle + half, eave + wall * 0.42], 8),
			[middle + half, base],
		]);
		plane.ink.fillStyle = getColour(INK, 0.97 * tone);
		plane.ink.fill();
	}
	drawStroke(
		plane.ink,
		[
			[left - 3, base],
			[right, base + 1],
			[right + side, base - rise],
		],
		{ width: 2.2, alpha: 0.6 * tone, seed: seed + 99, dryness: 0.7 },
	);
};

const drawStorey = (plane: Plane, options: StoreyOptions) => {
	const random = createRandom(options.seed);
	drawWalls(plane, options, random);
	drawRoof(plane, options, random);
};

type TowerOptions = {
	center: number;
	base: number;
	width: number;
	storeys: number;
	wall: number;
	tone: number;
	seed: number;
	taper?: number;
	hasGate?: boolean;
};

export const drawTower = (plane: Plane, { center, base, width, storeys, wall, tone, seed, taper = 0.78, hasGate }: TowerOptions) => {
	let floor = base;
	let currentWidth = width;
	let currentWall = wall;

	for (let storey = 0; storey < storeys; storey++) {
		const isTop = storey === storeys - 1;
		const roof = currentWidth * (isTop ? 0.34 : 0.2) + 8;
		drawStorey(plane, {
			left: center - currentWidth / 2,
			base: floor,
			width: currentWidth,
			side: currentWidth * 0.24,
			wall: currentWall,
			roof,
			tone,
			seed: seed + storey * 101,
			hasGate: hasGate && storey === 0,
		});
		floor -= currentWall + roof * 0.72;
		currentWidth *= taper;
		currentWall *= 0.84;
	}
};

export const drawRampart = (plane: Plane, from: Point, to: Point, height: number, tone: number, seed: number) => {
	const random = createRandom(seed);
	const face: Point[] = [[from[0], from[1] - height], [to[0], to[1] - height], to, from];
	coverPaper(plane, face);
	drawWash(plane, face, {
		alpha: 0.2 * tone,
		wetness: 0.35,
		seed,
		roughness: 2,
		fade: { from: [from[0], from[1]], to: [from[0], from[1] - height] },
	});

	const cap: Point[] = [
		[from[0] - 4, from[1] - height + 2],
		[to[0] + 4, to[1] - height + 2],
		[to[0], to[1] - height - 9],
		[from[0], from[1] - height - 9],
	];
	coverPaper(plane, cap);
	drawWash(plane, cap, { alpha: 0.82 * tone, wetness: 0.12, seed: seed + 1, roughness: 1.4 });
	drawStroke(
		plane.ink,
		[
			[from[0] - 5, from[1] - height + 2],
			[to[0] + 5, to[1] - height + 2],
		],
		{ width: 3, alpha: 0.85 * tone, seed: seed + 2, dryness: 0.4, getPressure: () => 1 },
	);

	for (let mark = 0; mark < height * 0.4; mark++) {
		const along = random();
		const [x, floor] = lerpPoint(from, to, along);
		drawDab(plane.ink, [x, floor - random() * height * 0.75], {
			width: 6 + random() * 11,
			height: 1.6,
			angle: (to[1] - from[1]) / (to[0] - from[0]),
			alpha: 0.28 * tone,
			seed: seed + mark,
		});
	}
};
