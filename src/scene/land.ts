import { type Point, createCurve, drawDab, drawStroke, lerpPoint, roughenOutline, tracePolygon } from "#/render/brush.ts";
import { createRandom, getLayeredNoise } from "#/render/random.ts";
import { type Plane, coverPaper, drawSoftPatch, drawWash } from "#/render/sheet.ts";

export const drawFarRidge = (plane: Plane, crest: Point[], depth: number, alpha: number, seed: number) => {
	const outline: Point[] = [];
	for (let index = 0; index < crest.length - 1; index++) {
		for (let step = 0; step < 24; step++) {
			const [x, y] = lerpPoint(crest[index]!, crest[index + 1]!, step / 24);
			outline.push([x, y + (getLayeredNoise(seed, x / 42) - 0.5) * 62]);
		}
	}
	const top = Math.min(...outline.map(([, y]) => y));
	const body: Point[] = [...outline, [crest.at(-1)![0], top + depth], [crest[0]![0], top + depth]];
	const blue = [52, 62, 74] as const;

	drawWash(plane, body, {
		alpha,
		wetness: 0.85,
		seed,
		colour: blue,
		fade: { from: [0, top], to: [0, top + depth] },
	});
	drawWash(
		plane,
		body.map(([x, y]): Point => [x + 26, y + 34 + getLayeredNoise(seed + 5, x / 60) * 46]),
		{
			alpha: alpha * 0.6,
			wetness: 0.7,
			seed: seed + 1,
			colour: blue,
			fade: { from: [0, top + 30], to: [0, top + depth * 0.8] },
		},
	);
};

type CragOptions = { crest: Point[]; bottom: number; tone: number; seed: number; lean: number; ribGap?: number };

const swellAndTaper = (amount: number) => Math.sin(Math.PI * Math.min(1, amount * 0.92 + 0.08)) ** 0.6;

const createRib = (top: Point, bottom: number, lean: number, seed: number): Point[] => {
	const random = createRandom(seed);
	const rib: Point[] = [top];
	let [x, y] = top;

	while (y < bottom) {
		const isLedge = random() < 0.3;
		const drop = isLedge ? 8 + random() * 12 : 34 + random() * 64;
		x += isLedge ? (random() < 0.7 ? 1 : -1) * (14 + random() * 22) : (lean + (random() - 0.5) * 0.34) * drop;
		y += drop;
		rib.push([x, y]);
	}
	return rib;
};

const shiftPath = (path: Point[], across: number, down = 0) => path.map(([x, y]): Point => [x + across, y + down]);

export const drawCrag = (plane: Plane, { crest, bottom, tone, seed, lean, ribGap = 62 }: CragOptions) => {
	const random = createRandom(seed);
	const first = crest[0]!;
	const last = crest.at(-1)!;
	const body: Point[] = [...crest, [last[0] + 20, bottom], [first[0] - 20, bottom]];
	coverPaper(plane, body);

	plane.wash.save();
	plane.wetness.save();
	plane.ink.save();
	for (const layer of [plane.wash, plane.wetness, plane.ink]) {
		tracePolygon(layer, roughenOutline(body, 5, seed));
		layer.clip();
	}
	drawWash(plane, body, { alpha: 0.2 * tone, wetness: 0.5, seed, roughness: 9 });

	const getCrestHeight = (x: number) => {
		const index = crest.findIndex((point, position) => position > 0 && point[0] >= x);
		const to = crest[index === -1 ? crest.length - 1 : index]!;
		const from = crest[Math.max(0, (index === -1 ? crest.length : index) - 1)]!;
		return lerpPoint(from, to, Math.min(1, Math.max(0, (x - from[0]) / (to[0] - from[0] || 1))))[1];
	};

	let ribIndex = 0;
	for (let x = first[0] + 12; x < last[0]; x += ribGap * (0.5 + random() * 0.95)) {
		ribIndex += 1;
		const ribSeed = seed * 31 + ribIndex * 1009;
		const isMajor = random() < 0.42;
		const start = getCrestHeight(x) + (isMajor ? 0 : 18 + random() * 90);
		const rib = createRib([x, start], bottom, lean, ribSeed);
		const shadowWidth = (isMajor ? 62 : 22) + random() * (isMajor ? 58 : 24);
		const weight = (isMajor ? 1 : 0.62) * tone;

		for (const [reach, alpha] of [
			[1, 0.26],
			[0.62, 0.34],
			[0.3, 0.46],
		] as const) {
			drawWash(plane, [...rib, ...shiftPath(rib, shadowWidth * reach, 14).toReversed()], {
				alpha: Math.min(0.9, alpha * weight),
				wetness: 0.34,
				seed: ribSeed + Math.round(reach * 10),
				roughness: 7,
			});
		}

		for (let index = 0; index < rib.length - 1; index++) {
			const from = rib[index]!;
			const to = rib[index + 1]!;
			if (random() < 0.86) {
				drawStroke(plane.ink, createCurve(from, [(from[0] + to[0]) / 2 + (random() - 0.5) * 9, (from[1] + to[1]) / 2], to, 8), {
					width: (isMajor ? 7 : 4) + random() * 6,
					alpha: 0.82 * weight,
					seed: ribSeed + index,
					dryness: 0.5,
				});
			}
			const length = to[1] - from[1];
			if (length < 30) continue;

			for (let sweep = 0; sweep < (isMajor ? 5 : 3); sweep++) {
				const across = 5 + random() * shadowWidth;
				const begin = lerpPoint(from, to, random() * 0.45);
				const reach = length * (0.6 + random() * 0.8);
				drawStroke(
					plane.ink,
					createCurve(
						[begin[0] + across, begin[1]],
						[begin[0] + across + 3, begin[1] + reach * 0.5],
						[begin[0] + across + lean * reach - 5, begin[1] + reach],
						8,
					),
					{
						width: 9 + random() * (isMajor ? 34 : 18),
						alpha: (0.88 - (across / shadowWidth) * 0.4) * weight,
						seed: ribSeed + index * 50 + sweep,
						dryness: 0.62 + random() * 0.33,
						getPressure: swellAndTaper,
					},
				);
			}
		}
	}
	for (const layer of [plane.wash, plane.wetness, plane.ink]) layer.restore();

	for (let index = 0; index < crest.length - 1; index++) {
		const from = crest[index]!;
		const to = crest[index + 1]!;
		if (random() < 0.85) {
			drawStroke(plane.ink, createCurve(from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - random() * 9], to, 10), {
				width: 5 + random() * 5,
				alpha: 0.88 * tone,
				seed: seed + index * 13,
				dryness: 0.55,
			});
		}
		for (let moss = 0; moss < Math.hypot(to[0] - from[0], to[1] - from[1]) / 12; moss++) {
			if (random() < 0.5) continue;
			const at = lerpPoint(from, to, random());
			drawDab(plane.ink, [at[0] + (random() - 0.5) * 12, at[1] + random() * 12 - 4], {
				width: 5 + random() * 8,
				height: 3 + random() * 4,
				angle: random(),
				alpha: 0.85 * tone,
				seed: seed + index * 17 + moss,
			});
		}
	}
};

export const drawPine = (plane: Plane, foot: Point, height: number, lean: number, tone: number, seed: number) => {
	const random = createRandom(seed);
	const getPoint = (across: number, up: number): Point => [foot[0] + across * height, foot[1] - up * height];
	const trunk: Point[] = [
		getPoint(0, -0.03),
		getPoint(-0.05, 0.16),
		getPoint(0.03, 0.34),
		getPoint(-0.03 + lean * 0.3, 0.52),
		getPoint(0.09 + lean * 0.5, 0.7),
		getPoint(0.05 + lean * 0.8, 0.85),
		getPoint(0.12 + lean, 0.97),
	];
	drawStroke(plane.ink, trunk, {
		width: height * 0.12,
		alpha: 0.95 * tone,
		seed,
		dryness: 0.62,
		getPressure: (amount) => 1.15 - amount * 0.85,
	});
	drawStroke(
		plane.ink,
		trunk.map(([x, y]): Point => [x + height * 0.02, y]),
		{
			width: height * 0.045,
			alpha: tone,
			seed: seed + 1,
			dryness: 0.35,
			getPressure: (amount) => 1.1 - amount * 0.8,
		},
	);

	const drawFoliage = ([x, y]: Point, width: number) => {
		const blots = 4 + Math.round(random() * 3);
		for (let blot = 0; blot < blots; blot++) {
			const across = (random() - 0.5) * width * 0.8;
			const blotWidth = width * (0.28 + random() * 0.32);
			const center: Point = [x + across, y - random() * width * 0.16 + Math.abs(across) * 0.16];
			drawWash(
				plane,
				Array.from({ length: 9 }, (_, step): Point => {
					const turn = (step / 9) * Math.PI * 2;
					const reach = 0.65 + random() * 0.5;
					return [center[0] + Math.cos(turn) * blotWidth * 0.5 * reach, center[1] + Math.sin(turn) * blotWidth * 0.23 * reach];
				}),
				{ alpha: (0.4 + random() * 0.3) * tone, wetness: 0.55, seed: Math.round(seed + blot * 19 + x), roughness: 5 },
			);

			for (let flick = 0; flick < 13; flick++) {
				const spread = (flick + random()) / 13 - 0.5;
				const root: Point = [center[0] + spread * blotWidth, center[1] + (random() - 0.35) * blotWidth * 0.16];
				const angle = -Math.PI / 2 + spread * 2.2 + (random() - 0.5) * 0.7;
				const length = height * 0.02 + 5 + random() * 11;
				drawStroke(plane.ink, [root, [root[0] + Math.cos(angle) * length, root[1] + Math.sin(angle) * length * 0.8]], {
					width: 1.6 + random() * 2.2,
					alpha: (0.55 + random() * 0.45) * tone,
					seed: Math.round(seed + x + blot * 41 + flick),
				});
			}
		}
	};

	for (const [joint, side, reach, rise] of [
		[2, 1, 0.5, 0.02],
		[3, -1, 0.44, 0.09],
		[4, 1, 0.36, 0.05],
		[5, -1, 0.22, 0.03],
	] as const) {
		const from = trunk[joint]!;
		const length = height * reach * (0.85 + random() * 0.3);
		const elbow: Point = [from[0] + side * length * 0.42, from[1] - length * (0.12 + rise)];
		const tip: Point = [from[0] + side * length, from[1] - length * rise + random() * 8];
		drawStroke(plane.ink, [from, elbow, tip], {
			width: height * 0.045,
			alpha: 0.95 * tone,
			seed: seed + joint * 10,
			dryness: 0.5,
			getPressure: (amount) => 1.1 - amount * 0.75,
		});
		drawFoliage([tip[0], tip[1] - 4], length * (0.55 + random() * 0.3));
		drawFoliage([elbow[0], elbow[1] - 6], length * (0.32 + random() * 0.2));
	}
	drawFoliage(trunk.at(-1)!, height * 0.32);
};

export const drawStair = (plane: Plane, path: Point[], width: { near: number; far: number }, tone: number, seed: number) => {
	const random = createRandom(seed);
	const steps = path.length - 1;
	const getWidth = (amount: number) => width.near + (width.far - width.near) * amount;
	const left = path.map(([x, y], index): Point => [x - getWidth(index / steps) / 2, y]);
	const right = path.map(([x, y], index): Point => [x + getWidth(index / steps) / 2, y - getWidth(index / steps) * 0.12]);
	coverPaper(plane, [...left, ...right.toReversed()]);
	drawWash(plane, [...left, ...right.toReversed()], { alpha: 0.13 * tone, wetness: 0.3, seed, roughness: 1 });
	drawWash(plane, [...right, ...right.map(([x, y]): Point => [x + 9, y + 13]).toReversed()], {
		alpha: 0.6 * tone,
		wetness: 0.2,
		seed: seed + 1,
		roughness: 2,
	});

	for (let index = 0; index < steps; index += 2) {
		if (random() < 0.1) continue;
		const size = 1 - (index / steps) * 0.6;
		const start = lerpPoint(left[index]!, right[index]!, random() * 0.2);
		const end = lerpPoint(left[index]!, right[index]!, 0.72 + random() * 0.26);
		drawStroke(plane.ink, [start, [end[0], end[1] + (random() - 0.5) * 4]], {
			width: (5 + random() * 5) * size,
			alpha: (0.7 + random() * 0.3) * tone,
			seed: seed + index,
			dryness: 0.4 + random() * 0.3,
			getPressure: (amount) => 1.05 - amount * 0.35,
		});
	}
	for (const [edge, weight] of [
		[left, 3],
		[right, 4.6],
	] as const) {
		drawStroke(plane.ink, edge, {
			width: weight,
			alpha: 0.75 * tone,
			seed: seed + weight,
			dryness: 0.6,
			getPressure: (amount) => 1.1 - amount * 0.5,
		});
	}
};

export const drawSky = (plane: Plane) => {
	const random = createRandom(71);

	for (const [centerX, centerY, spreadX, spreadY, count] of [
		[1390, 40, 330, 90, 34],
		[960, 20, 260, 44, 16],
		[1290, 262, 170, 70, 15],
	] as const) {
		for (let pool = 0; pool < count; pool++) {
			const x = centerX + (random() + random() - 1) * spreadX;
			const y = centerY + (random() + random() - 1) * spreadY;
			const size = 46 + random() * 110;
			const angle = (random() - 0.5) * 0.5;
			const at: Point = [x, y];
			const radius: Point = [size * 1.5, size * 0.62];

			drawSoftPatch(plane.wash, { at, radius, strength: 0.085 }, { colour: [70, 76, 84], angle, plateau: 0.72, plateauStrength: 0.85 });
			drawSoftPatch(plane.wetness, { at, radius, strength: 0.5 }, { angle, plateau: 0.72, plateauStrength: 0.85 });
		}
	}
};

export const drawSplatter = (plane: Plane, [x, y]: Point, reach: number, seed: number) => {
	const random = createRandom(seed);

	for (let drop = 0; drop < 26; drop++) {
		const angle = random() * Math.PI * 2;
		const distance = reach * random() ** 0.7;
		const size = 1.2 + random() ** 4 * 8;
		drawDab(plane.ink, [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance * 0.6], {
			width: size * (1 + random() * 0.8),
			height: size,
			angle,
			alpha: 0.45 + random() * 0.5,
			seed: seed + drop,
		});
	}
};

// the courtyard in front of the hall
export const drawTerrace = (plane: Plane, tone: number, seed: number) => {
	const random = createRandom(seed);
	const floor: Point[] = [
		[884, 612],
		[1012, 592],
		[1300, 593],
		[1346, 640],
		[1110, 652],
		[862, 650],
	];
	const wall: Point[] = [
		[862, 650],
		[1110, 652],
		[1346, 640],
		[1340, 672],
		[1106, 688],
		[868, 682],
	];
	coverPaper(plane, floor);
	coverPaper(plane, wall);
	drawWash(plane, floor, { alpha: 0.07 * tone, wetness: 0.4, seed, roughness: 3 });
	drawWash(plane, wall, { alpha: 0.42 * tone, wetness: 0.3, seed: seed + 1, roughness: 5 });

	drawStroke(plane.ink, [wall[0]!, wall[1]!, wall[2]!], { width: 5, alpha: 0.9 * tone, seed: seed + 2, dryness: 0.5 });
	for (let stone = 0; stone < 34; stone++) {
		const along = random();
		const x = 868 + along * 470;
		const y = 658 + random() * 22 - Math.max(0, along - 0.5) * 20;
		drawStroke(plane.ink, createCurve([x, y], [x + 7, y - 2], [x + 10 + random() * 14, y + 1], 5), {
			width: 1.4 + random() * 1.6,
			alpha: 0.75 * tone,
			seed: seed + 10 + stone,
		});
	}
};
