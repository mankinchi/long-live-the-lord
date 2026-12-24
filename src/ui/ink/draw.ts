import { type Point, type Rgb, INK, VERMILION, createCurve, drawStroke, roughenOutline, tracePolygon } from "#/render/brush.ts";
import { getLayeredNoise, getNoise } from "#/render/random.ts";

export type DrawInk = (context: CanvasRenderingContext2D, width: number, height: number) => void;

const GRAIN_SIZE = 192;
let grain: HTMLCanvasElement | undefined;

const createGrain = () => {
	const canvas = document.createElement("canvas");
	canvas.width = GRAIN_SIZE;
	canvas.height = GRAIN_SIZE;
	const context = canvas.getContext("2d")!;
	const image = context.createImageData(GRAIN_SIZE, GRAIN_SIZE);

	for (let row = 0; row < GRAIN_SIZE; row++) {
		for (let column = 0; column < GRAIN_SIZE; column++) {
			const hollow = getNoise(row * 3 + 1, column * 0.8) * 0.6 + getNoise(column * 5 + 2, row * 0.7) * 0.4;
			image.data[(row * GRAIN_SIZE + column) * 4 + 3] = Math.max(0, hollow - 0.55) * 420;
		}
	}
	context.putImageData(image, 0, 0);
	return canvas;
};

// lets the paper show through ink already on the canvas
const wearInk = (context: CanvasRenderingContext2D, width: number, height: number) => {
	grain ??= createGrain();
	context.save();
	context.globalCompositeOperation = "destination-out";
	context.fillStyle = context.createPattern(grain, "repeat")!;
	context.fillRect(0, 0, width, height);
	context.restore();
};

const getUnevenPressure = (amount: number) => 1.1 - Math.sin(amount * Math.PI) * 0.4;

export const drawSheet: DrawInk = (context, width, height) => {
	const edge = 14;
	const torn = roughenOutline(
		[
			[-20, -20],
			[width - edge, -20],
			[width - edge * 1.6, height * 0.45],
			[width - edge * 0.8, height + 20],
			[-20, height + 20],
		],
		7,
		11,
	);

	context.save();
	context.shadowColor = "rgba(27,26,28,0.28)";
	context.shadowBlur = 12;
	context.shadowOffsetX = 2;
	tracePolygon(context, torn);
	context.fillStyle = "rgba(240,233,219,0.975)";
	context.fill();
	context.restore();

	context.save();
	tracePolygon(context, torn);
	context.clip();
	for (let fibre = 0; fibre < height / 9; fibre++) {
		const x = getNoise(31, fibre * 7.3) * width;
		const y = getNoise(32, fibre * 5.1) * height;
		const length = 20 + getNoise(33, fibre * 3.7) * 60;
		context.beginPath();
		context.moveTo(x, y);
		context.quadraticCurveTo(x + length / 2, y + (getNoise(34, fibre * 9.1) - 0.5) * 24, x + length, y + (getNoise(35, fibre) - 0.5) * 20);
		context.strokeStyle = "rgba(120,100,70,0.13)";
		context.lineWidth = 0.7;
		context.stroke();
	}
	context.restore();
};

export const createCardDrawing =
	(seed: number, isAvailable: boolean): DrawInk =>
	(context, width, height) => {
		const inset = 5;
		const alpha = isAvailable ? 0.88 : 0.3;
		const lines: [Point, Point, Point][] = [
			[
				[inset - 3, inset + 2],
				[width / 2, inset - 1],
				[width - inset, inset + 1],
			],
			[
				[width - inset, inset - 2],
				[width - inset + 1, height / 2],
				[width - inset - 1, height - inset + 3],
			],
			[
				[width - inset + 3, height - inset],
				[width / 2, height - inset + 2],
				[inset, height - inset - 1],
			],
			[
				[inset, height - inset + 3],
				[inset - 1, height / 2],
				[inset + 1, inset - 2],
			],
		];
		for (const [index, [from, control, to]] of lines.entries()) {
			drawStroke(context, createCurve(from, control, to), {
				width: index % 2 === 0 ? 3.4 : 2.6,
				alpha,
				seed: seed + index * 7,
				dryness: 0.5,
				getPressure: getUnevenPressure,
			});
		}
		wearInk(context, width, height);
	};

export const createWashDrawing =
	(seed: number, colour: Rgb = INK): DrawInk =>
	(context, width, height) => {
		for (let sweep = 0; sweep < 3; sweep++) {
			const y = height * (0.24 + sweep * 0.26);
			drawStroke(
				context,
				[
					[4, y + getNoise(seed, sweep) * 6],
					[width - 4 - getLayeredNoise(seed, sweep * 3) * 24, y],
				],
				{ width: height * 0.42, alpha: 0.13, seed: seed + sweep, dryness: 0.55, colour, getPressure: getUnevenPressure },
			);
		}
		wearInk(context, width, height);
	};

export const createMeterDrawing =
	(seed: number, tone: "ink" | "vermilion" | "ghost"): DrawInk =>
	(context, width, height) => {
		drawStroke(context, createCurve([2, height * 0.56], [width * 0.5, height * 0.4], [width - 2, height * 0.52]), {
			width: height * 0.72,
			alpha: tone === "ghost" ? 0.13 : 0.95,
			seed,
			dryness: 0.16,
			colour: tone === "vermilion" ? VERMILION : INK,
			getPressure: () => 0.95,
		});
		if (tone !== "ghost") wearInk(context, width, height);
	};

export const createRuleDrawing =
	(seed: number, colour: Rgb = INK): DrawInk =>
	(context, width, height) => {
		drawStroke(context, createCurve([2, height / 2], [width * 0.4, height * 0.3], [width - 2, height * 0.55]), {
			width: height * 0.6,
			alpha: 0.85,
			seed,
			dryness: 0.6,
			colour,
		});
		wearInk(context, width, height);
	};

export const drawNote: DrawInk = (context, width, height) => {
	const torn = roughenOutline(
		[
			[5, 5],
			[width - 5, 6],
			[width - 6, height - 5],
			[6, height - 6],
		],
		3,
		23,
	);
	context.save();
	context.shadowColor = "rgba(27,26,28,0.3)";
	context.shadowBlur = 5;
	tracePolygon(context, torn);
	context.fillStyle = "rgba(240,233,219,0.94)";
	context.fill();
	context.restore();
};
