import { createRandom, getLayeredNoise, getNoise } from "#/render/random.ts";

export type Point = readonly [x: number, y: number];
export type Rgb = readonly [red: number, green: number, blue: number];

export const INK: Rgb = [22, 21, 23];
export const VERMILION: Rgb = [176, 38, 24];

const SAMPLE_SPACING = 3;

export const getColour = ([red, green, blue]: Rgb, alpha: number) => `rgba(${red},${green},${blue},${alpha})`;

export const lerpPoint = (from: Point, to: Point, amount: number): Point => [
	from[0] + (to[0] - from[0]) * amount,
	from[1] + (to[1] - from[1]) * amount,
];

export const createCurve = (from: Point, control: Point, to: Point, steps = 24): Point[] =>
	Array.from({ length: steps + 1 }, (_, step) => {
		const amount = step / steps;
		return lerpPoint(lerpPoint(from, control, amount), lerpPoint(control, to, amount), amount);
	});

type Sample = { point: Point; normal: Point; distance: number };

const samplePath = (path: Point[]): Sample[] => {
	const samples: Sample[] = [];
	let distance = 0;

	for (let index = 0; index < path.length - 1; index++) {
		const from = path[index]!;
		const to = path[index + 1]!;
		const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
		if (length === 0) continue;

		const normal: Point = [-(to[1] - from[1]) / length, (to[0] - from[0]) / length];
		const steps = Math.max(1, Math.round(length / SAMPLE_SPACING));
		const isLast = index === path.length - 2;

		for (let step = 0; step < steps + (isLast ? 1 : 0); step++) {
			const amount = step / steps;
			samples.push({
				point: lerpPoint(from, to, amount),
				normal,
				distance: distance + length * amount,
			});
		}
		distance += length;
	}

	return samples;
};

const pressAndLift = (amount: number) => Math.min(1, 0.45 + amount * 5) * (1 - 0.7 * Math.max(0, (amount - 0.3) / 0.7) ** 2);

export type StrokeOptions = {
	width: number;
	alpha: number;
	seed: number;
	// 0 is a full brush, 1 runs out of ink before the end
	dryness?: number;
	colour?: Rgb;
	getPressure?: (amount: number) => number;
};

export const drawStroke = (
	context: CanvasRenderingContext2D,
	path: Point[],
	{ width, alpha, seed, dryness = 0.2, colour = INK, getPressure = pressAndLift }: StrokeOptions,
) => {
	const tremble = 0.7 + Math.min(width, 14) * 0.16;
	const samples = samplePath(path).map(({ point, normal, distance }): Sample => {
		const drift = (getLayeredNoise(seed + 5, distance / 30) - 0.5) * 2 * tremble;
		return { point: [point[0] + normal[0] * drift, point[1] + normal[1] * drift], normal, distance };
	});
	const total = samples.at(-1)?.distance ?? 0;
	if (total === 0) return;

	const halfWidths = samples.map(
		({ distance }) => (width / 2) * getPressure(distance / total) * (0.5 + getLayeredNoise(seed, distance / 15)),
	);

	const hasBristles = width >= 4;
	const left = samples.map((sample, index): Point => {
		const half = halfWidths[index]!;
		return [sample.point[0] + sample.normal[0] * half, sample.point[1] + sample.normal[1] * half];
	});
	const right = samples.map((sample, index): Point => {
		const half = halfWidths[index]!;
		return [sample.point[0] - sample.normal[0] * half, sample.point[1] - sample.normal[1] * half];
	});

	context.save();
	tracePolygon(context, [...left, ...right.toReversed()]);
	context.fillStyle = getColour(colour, hasBristles ? alpha * (1 - dryness) ** 1.6 * 0.75 : alpha);
	context.fill();

	if (hasBristles) {
		const random = createRandom(seed);
		const bristles = Math.ceil(width * 0.8);
		context.lineCap = "round";

		for (let bristle = 0; bristle < bristles; bristle++) {
			const offset = ((bristle + random()) / bristles) * 2 - 1;
			const inkLoad = 1.15 - dryness * (0.35 + random() * 0.95);
			context.strokeStyle = getColour(colour, alpha * (0.3 + random() * 0.7));
			context.lineWidth = 0.6 + random() ** 2 * 2.6;
			context.beginPath();
			let isDown = false;

			for (const [index, sample] of samples.entries()) {
				const skip = getNoise(seed + bristle * 31, sample.distance / 26) * dryness * 1.15;
				if (sample.distance / total + skip > inkLoad) {
					isDown = false;
					continue;
				}
				const reach = halfWidths[index]! * offset;
				const x = sample.point[0] + sample.normal[0] * reach;
				const y = sample.point[1] + sample.normal[1] * reach;
				if (isDown) context.lineTo(x, y);
				else context.moveTo(x, y);
				isDown = true;
			}
			context.stroke();
		}
	}
	context.restore();
};

export const tracePolygon = (context: CanvasRenderingContext2D, points: Point[]) => {
	context.beginPath();
	for (const [x, y] of points) context.lineTo(x, y);
	context.closePath();
};

export const roughenOutline = (points: Point[], amount: number, seed: number): Point[] =>
	samplePath([...points, points[0]!]).map(({ point, normal, distance }) => {
		const push = (getLayeredNoise(seed, distance / 26) - 0.5) * 2 * amount;
		return [point[0] + normal[0] * push, point[1] + normal[1] * push];
	});

export const drawDab = (
	context: CanvasRenderingContext2D,
	[x, y]: Point,
	{
		width,
		height,
		angle,
		alpha,
		seed,
		colour = INK,
	}: { width: number; height: number; angle: number; alpha: number; seed: number; colour?: Rgb },
) => {
	const steps = 14;
	const outline = Array.from({ length: steps }, (_, step): Point => {
		const turn = (step / steps) * Math.PI * 2;
		const radius = 0.7 + 0.5 * createRandom(seed * 97 + step)();
		const across = Math.cos(turn) * width * 0.5 * radius;
		const down = Math.sin(turn) * height * 0.5 * radius;
		return [x + across * Math.cos(angle) - down * Math.sin(angle), y + across * Math.sin(angle) + down * Math.cos(angle)];
	});

	tracePolygon(context, outline);
	context.fillStyle = getColour(colour, alpha);
	context.fill();
};
