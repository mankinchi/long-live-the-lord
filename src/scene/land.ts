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
					width: (isMajor ? 5 : 3) + random() * 4,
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
						width: 5 + random() * 13,
						alpha: (0.5 - (across / shadowWidth) * 0.28) * weight,
						seed: ribSeed + index * 50 + sweep,
						dryness: 0.75 + random() * 0.25,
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
	const top: Point = [foot[0] + lean * height, foot[1] - height];
	const trunk = createCurve(foot, [foot[0] - lean * height * 0.45, foot[1] - height * 0.55], top, 26);
	drawStroke(plane.ink, trunk, {
		width: height * 0.085,
		alpha: 0.92 * tone,
		seed,
		dryness: 0.45,
		getPressure: (amount) => 1.1 - amount * 0.75,
	});

	const drawPad = ([x, y]: Point, width: number) => {
		const tufts = Math.ceil(width / 5);
		drawWash(
			plane,
			[
				[x - width / 2, y + 3],
				[x - width * 0.2, y - width * 0.13],
				[x + width * 0.25, y - width * 0.11],
				[x + width / 2, y + 2],
				[x, y + width * 0.09],
			],
			{ alpha: 0.55 * tone, wetness: 0.3, seed: Math.round(seed + x), roughness: 4 },
		);

		for (let tuft = 0; tuft < tufts; tuft++) {
			const across = (tuft + random()) / tufts - 0.5;
			const centerX = x + across * width;
			const centerY = y - (0.25 - across * across) * width * 0.4 + random() * 7;
			for (let needle = 0; needle < 8; needle++) {
				const angle = -Math.PI * (0.08 + (needle + random() * 0.6) * 0.115);
				const length = 7 + random() * 8 + height * 0.012;
				drawStroke(
					plane.ink,
					[
						[centerX, centerY],
						[centerX + Math.cos(angle) * length, centerY + Math.sin(angle) * length],
					],
					{ width: 1.5, alpha: 0.75 * tone, seed: seed + tuft * 9 + needle },
				);
			}
		}
	};

	for (const [at, side, reach] of [
		[0.42, 1, 0.42],
		[0.55, -1, 0.5],
		[0.7, 1, 0.38],
		[0.82, -1, 0.3],
	] as const) {
		const from = trunk[Math.round(at * (trunk.length - 1))]!;
		const length = height * reach * (0.85 + random() * 0.3);
		const tip: Point = [from[0] + side * length, from[1] - length * (0.05 + random() * 0.16)];
		drawStroke(plane.ink, createCurve(from, [from[0] + side * length * 0.45, from[1] - length * 0.3], tip, 12), {
			width: height * 0.032,
			alpha: 0.9 * tone,
			seed: seed + at * 100,
			dryness: 0.4,
		});
		drawPad(tip, length * (0.85 + random() * 0.35));
		drawPad([from[0] + side * length * 0.45, from[1] - length * 0.24], length * 0.5);
	}
	drawPad(top, height * 0.42);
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

	for (let index = 0; index < steps; index++) {
		if (random() < 0.12) continue;
		const amount = index / steps;
		drawStroke(
			plane.ink,
			[
				[left[index]![0] + random() * 4, left[index]![1]],
				[right[index]![0] - random() * 5, right[index]![1]],
			],
			{
				width: 2.8 - amount * 1.5,
				alpha: (0.45 + random() * 0.35) * tone,
				seed: seed + index,
				dryness: 0.5,
				getPressure: () => 1,
			},
		);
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
