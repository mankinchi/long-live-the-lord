import type { ActivityKind, ActivityView, PlaceId } from "#/engine/view.ts";
import { type Point, INK, VERMILION, createCurve, drawDab, drawStroke, lerpPoint } from "#/render/brush.ts";
import { getNoise } from "#/render/random.ts";
import { drawSoftPatch } from "#/render/sheet.ts";
import { drawFigure } from "#/scene/figure.ts";
import { drawLord } from "#/scene/lord.ts";
import { type Stage, PLACES } from "#/scene/places.ts";

type Performance = { context: CanvasRenderingContext2D; stage: Stage; intensity: number; time: number; flicker: number };

const getSwing = (time: number, period: number) => Math.sin((time / period) * Math.PI * 2);

// rises slowly and falls fast, like a blow
const getStrike = (time: number, period: number) => {
	const phase = (((time / period) % 1) + 1) % 1;
	return phase < 0.7 ? phase / 0.7 : 1 - (phase - 0.7) / 0.3;
};

const getPointAlong = (path: Point[], amount: number): Point => {
	const position = Math.min(0.9999, Math.max(0, amount)) * (path.length - 1);
	const index = Math.floor(position);
	return lerpPoint(path[index]!, path[index + 1]!, position - index);
};

// figures shrink as they climb away
const getClimbHeight = (size: number, amount: number) => size * (1.4 - amount * 0.55);

const drawSmoke = (context: CanvasRenderingContext2D, [x, y]: Point, size: number, strength: number, time: number) => {
	for (let puff = 0; puff < 9; puff++) {
		const age = (time * 0.1 + puff / 9) % 1;
		drawSoftPatch(
			context,
			{
				at: [x - age * size * 1.5 + getSwing(time * 0.3 + puff, 3) * size * 0.1, y - age * size * 2.6],
				radius: [size * (0.25 + age * 0.9), size * (0.2 + age * 0.55)],
				strength: strength * 0.6 * (1 - age),
			},
			{ colour: INK },
		);
	}
};

// sparks thrown by a blow; age is the share of the beat since it landed
const drawEmbers = (context: CanvasRenderingContext2D, [x, y]: Point, size: number, count: number, age: number, blow: number) => {
	if (age < 0 || age > 0.28) return;

	for (let ember = 0; ember < count; ember++) {
		const angle = -Math.PI * (0.1 + getNoise(ember, blow * 1.7) * 0.8);
		const reach = size * (0.1 + age * 2.2) * (0.4 + getNoise(ember + 9, blow) * 0.9);
		drawDab(context, [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach], {
			width: size * 0.035,
			height: size * 0.035,
			angle: 0,
			alpha: 1 - age * 2.5,
			seed: 440 + ember,
			colour: VERMILION,
		});
	}
};

// intensity is how far up they are
const drawClimber = ({ context, stage: { path, size }, intensity, time, flicker }: Performance) =>
	drawFigure(context, {
		foot: getPointAlong(path, 0.12 + intensity * 0.88),
		height: getClimbHeight(size, intensity),
		seed: 800 + flicker,
		stride: getSwing(time, 1.1),
		lean: 0.09,
		hasCloak: true,
		arm: 0.6,
		tool: { kind: "spear", length: 1.3, angle: 1.35 },
	});

const MOST_SOLDIERS_DRAWN = 12;
const SOLDIERS_PER_ROW = 3;

// soldiers close in from both sides on a lord who has seen it all before
const drawDrill = ({ context, stage, intensity, time, flicker }: Performance) => {
	const { size } = stage;
	const middle = lerpPoint(stage.from, stage.to, 0.5);
	const count = Math.max(1, Math.round(intensity * MOST_SOLDIERS_DRAWN));
	const period = 2.4;
	const slots = Array.from({ length: count }, (_, index) => {
		const rank = Math.floor(index / 2);
		return { index, side: index % 2 === 0 ? -1 : 1, column: rank % SOLDIERS_PER_ROW, row: Math.floor(rank / SOLDIERS_PER_ROW) };
	});

	const drawSoldier = ({ index, side, column, row }: (typeof slots)[number]) => {
		// one of them never keeps time
		const lag = index === 3 ? 0.55 : getNoise(index, 3) * 0.08;
		const thrust = 1 - getStrike(time - lag, period);
		drawFigure(context, {
			foot: [middle[0] + side * size * (1.2 + column * 0.66 + row * 0.3), middle[1] - row * size * 0.52],
			height: size * (1 - row * 0.14),
			seed: 100 + index * 11 + flicker,
			facing: -side,
			hat: "wide",
			lean: thrust * 0.14,
			arm: 0.7 - thrust * 0.7,
			tool: { kind: "spear", length: 1.5, angle: 1.45 - thrust * 1.35 },
			tone: 1 - row * 0.2,
		});
	};

	for (const slot of slots.filter(({ row }) => row > 0)) drawSoldier(slot);
	drawLord(context, { at: middle, height: size * 1.9, pose: "drilled", time, seed: 160 + flicker });
	for (const slot of slots.filter(({ row }) => row === 0)) drawSoldier(slot);

	drawEmbers(context, [middle[0], middle[1] - size * 0.95], size, 3 + count, (time / period) % 1, Math.floor(time / period));
};

const drawMarch = ({ context, stage, intensity, time, flicker }: Performance) => {
	const count = 1 + Math.round(intensity * 8);
	for (let index = count - 1; index >= 0; index--) {
		const amount = 1 - ((time / 34 + index * 0.055) % 1);
		drawFigure(context, {
			foot: getPointAlong(stage.path, amount),
			height: getClimbHeight(stage.size, amount),
			seed: 300 + index * 13 + flicker,
			facing: -1,
			hat: "wide",
			stride: getSwing(time + index * 0.3, 0.9),
			lean: 0.05,
			arm: 0.5,
			tool: { kind: "spear", length: 1.6, angle: 1.3 },
		});
	}
};

const drawCraft = ({ context, stage, intensity, time, flicker }: Performance) => {
	const anvil = stage.anvil ?? lerpPoint(stage.from, stage.to, 0.6);
	const { size } = stage;
	const period = 1.9 - intensity * 0.6;
	const lift = getStrike(time, period);
	const blow = Math.floor(time / period);

	if (stage.furnace) {
		drawSmoke(context, [stage.furnace[0], stage.furnace[1] - size * 0.5], size * 0.55, 0.4 + intensity * 0.5, time);
		drawSoftPatch(
			context,
			{ at: stage.furnace, radius: [size * 0.34, size * 0.22], strength: 0.3 + 0.22 * getNoise(5, time * 3) + intensity * 0.2 },
			{ colour: VERMILION },
		);
		// an apprentice on the bellows
		const pull = getSwing(time, 2.6);
		drawFigure(context, {
			foot: [stage.furnace[0] - size * 0.72, stage.furnace[1] + size * 0.42],
			height: size * 0.72,
			seed: 460 + flicker,
			hat: "knot",
			lean: 0.1 + pull * 0.1,
			arm: 0.15 + pull * 0.35,
			tool: { kind: "spear", length: 0.5, angle: 0.1 + pull * 0.3 },
		});
	}

	drawFigure(context, {
		foot: [anvil[0] - size * 0.56, anvil[1] + size * 0.14],
		height: size,
		seed: 430 + flicker,
		hat: "knot",
		lean: 0.16 - lift * 0.14,
		arm: lift * 2 - 0.45,
		tool: { kind: "hammer", length: 0.5, angle: lift * 2.2 - 0.3 },
	});

	drawEmbers(context, [anvil[0], anvil[1] - size * 0.42], size, 9, (time / period) % 1, blow);
};

const drawAudience = ({ context, stage, intensity, time, flicker }: Performance) => {
	const { seat, size } = stage;
	if (seat) drawLord(context, { at: seat, height: size * 1.32, pose: "bored", time, seed: 500 + flicker });

	const perSide = 1 + Math.round(intensity * 2);
	const middle = lerpPoint(stage.from, stage.to, 0.5);
	for (let index = perSide - 1; index >= 0; index--) {
		// courtiers line the aisle, nearest first, far enough apart to bow without touching
		const nearness = 1 - index * 0.2;
		for (const side of [-1, 1]) {
			const bow = Math.max(0, getSwing(time - index * 0.35 - (side + 1) * 0.1, 6.5)) ** 0.6;
			drawFigure(context, {
				foot: [middle[0] + side * size * (1.95 - index * 0.5), middle[1] - index * size * 0.24],
				height: size * nearness * 0.8,
				seed: 510 + index * 7 + side + flicker,
				facing: -side,
				hat: "knot",
				kneel: 0.42 + bow * 0.34,
				tone: 0.65 + nearness * 0.35,
			});
		}
	}
};

const drawPacing = ({ context, stage, time, flicker }: Performance) => {
	const lap = (time / 13) % 2;
	const isReturning = lap > 1;
	drawLord(context, {
		at: lerpPoint(stage.from, stage.to, isReturning ? 2 - lap : lap),
		height: stage.size * 1.75,
		pose: "pacing",
		facing: isReturning ? -1 : 1,
		time,
		seed: 600 + flicker,
	});
};

const drawFight = ({ context, stage, time, flicker }: Performance) => {
	const middle = lerpPoint(stage.from, stage.to, 0.5);
	const { size } = stage;
	const lordBlow = 1 - getStrike(time, 1.9);
	const heroBlow = 1 - getStrike(time + 1.1, 1.5);

	drawLord(context, {
		at: [middle[0] - size * (0.95 - lordBlow * 0.3), middle[1]],
		height: size * 1.9,
		pose: "fighting",
		blow: lordBlow,
		time,
		seed: 700 + flicker,
	});
	drawFigure(context, {
		foot: [middle[0] + size * (0.95 - heroBlow * 0.4), middle[1]],
		height: size,
		seed: 730 + flicker,
		facing: -1,
		hat: "knot",
		lean: heroBlow * 0.26,
		arm: 1.8 - heroBlow * 1.9,
		tool: { kind: "sword", length: 1.05, angle: 2 - heroBlow * 2.1 },
	});

	if (lordBlow < 0.45) return;
	for (const claw of [0, 1, 2]) {
		const shift = claw * size * 0.22;
		const slash = createCurve(
			[middle[0] - size * 0.5 + shift, middle[1] - size * 1.7],
			[middle[0] + size * 0.9 + shift, middle[1] - size * 1.3],
			[middle[0] + size * 0.6 + shift, middle[1] - size * 0.1],
			14,
		);
		drawStroke(context, slash, { width: size * 0.13, alpha: 0.8 * lordBlow, seed: 720 + claw + Math.floor(time * 3), dryness: 0.7 });
	}
};

const DRAWINGS: Record<ActivityKind, (performance: Performance) => void> = {
	drill: drawDrill,
	march: drawMarch,
	craft: drawCraft,
	audience: drawAudience,
	pace: drawPacing,
	climb: drawClimber,
	fight: drawFight,
};

export const drawLife = (context: CanvasRenderingContext2D, place: PlaceId, { kind, intensity }: ActivityView, time: number) => {
	// three alternating versions of each stroke, so still figures seem to breathe
	const flicker = Math.floor(time * 4) % 3;
	DRAWINGS[kind]({ context, stage: PLACES[place].stage, intensity, time, flicker });
};
