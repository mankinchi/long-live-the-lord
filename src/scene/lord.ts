import { type Point, INK, VERMILION, createCurve, drawStroke } from "#/render/brush.ts";
import { getNoise } from "#/render/random.ts";
import { drawSoftPatch } from "#/render/sheet.ts";
import { type Mark, DRAWN_HEIGHT, PAPER, drawMarks, drawOval, getRim, scaleTo } from "#/scene/marks.ts";

type LordOptions = {
	// the seat when bored, otherwise the ground
	at: Point;
	height: number;
	pose: "bored" | "drilled" | "pacing" | "fighting";
	time: number;
	seed: number;
	// 1 faces right, -1 faces left
	facing?: number;
	// how far through a swing the claw is, 0 to 1
	blow?: number;
};

type Limb = { shoulder: Point; elbow: Point; hand: Point };
type Body = { chest: Point; hem: Point; head: Point; tilt: number; arms: Limb[]; spread: number };

// across and up, as fractions of the lord's height
const getBody = (pose: LordOptions["pose"], breath: number, stride: number, blow: number): Body => {
	if (pose === "bored") {
		return {
			chest: [0.02, 0.5 + breath],
			hem: [0.02, -0.34],
			head: [0.23, 0.78 + breath],
			tilt: 0.55,
			arms: [
				{ shoulder: [-0.2, 0.52], elbow: [-0.5, 0.36], hand: [-0.53, 0.1] },
				{ shoulder: [0.24, 0.5], elbow: [0.56, 0.17], hand: [0.4, 0.62 + breath] },
			],
			spread: 0.64,
		};
	}
	if (pose === "drilled") {
		// one hand on the hip, the other in front of a yawn
		return {
			chest: [0.02, 0.68 + breath],
			hem: [0, 0.02],
			head: [0.1, 0.87 + breath],
			tilt: 0.42,
			arms: [
				{ shoulder: [-0.12, 0.68], elbow: [-0.36, 0.52], hand: [-0.13, 0.4] },
				{ shoulder: [0.16, 0.68], elbow: [0.38, 0.56], hand: [0.2, 0.78 + breath] },
			],
			spread: 0.44,
		};
	}
	if (pose === "pacing") {
		return {
			chest: [0.04, 0.68 + breath],
			hem: [-0.1, 0.02],
			head: [0.18, 0.86 + breath],
			tilt: 0.3,
			arms: [
				{ shoulder: [-0.1, 0.68], elbow: [-0.22, 0.46], hand: [-0.12 - stride * 0.08, 0.2] },
				{ shoulder: [0.14, 0.68], elbow: [0.24, 0.46], hand: [0.2 + stride * 0.08, 0.22] },
			],
			spread: 0.42,
		};
	}
	return {
		chest: [0.06 + blow * 0.12, 0.66],
		hem: [-0.12, 0.02],
		head: [0.24 + blow * 0.16, 0.84 - blow * 0.05],
		tilt: 0.35 + blow * 0.2,
		arms: [
			{ shoulder: [-0.08, 0.66], elbow: [-0.34, 0.6], hand: [-0.42, 0.84] },
			{ shoulder: [0.2, 0.68], elbow: [0.36, 0.92 - blow * 0.34], hand: [0.4 + blow * 0.34, 1.1 - blow * 0.72] },
		],
		spread: 0.46,
	};
};

const FINGERS = 6;

export const drawLord = (context: CanvasRenderingContext2D, { at, height, pose, time, seed, facing = 1, blow = 0 }: LordOptions) => {
	const size = DRAWN_HEIGHT;
	const place = ([across, up]: Point): Point => [facing * across * size, -up * size];
	const breath = Math.sin(time * 0.9) * 0.012;
	const stride = Math.sin(time * 2.6);
	const body = getBody(pose, breath, stride, blow);
	const [chestAcross, chestUp] = body.chest;
	const [hemAcross, hemUp] = body.hem;
	const [headAcross, headUp] = body.head;
	const wisps: Mark[] = [];
	const marks: Mark[] = [];

	// the robe comes apart into smoke
	for (let wisp = 0; wisp < 15; wisp++) {
		const across = (wisp / 14 - 0.5) * 2;
		const drift = Math.sin(time * 0.8 + wisp * 1.9) * 0.07;
		const reach = 0.1 + getNoise(41, wisp * 1.7 + time * 0.35) * 0.3;
		const trail = pose === "pacing" ? -0.2 : 0;
		wisps.push({
			path: createCurve(
				place([chestAcross + across * 0.1, chestUp - 0.16]),
				place([hemAcross + across * body.spread * 0.55, hemUp + 0.3]),
				place([hemAcross + across * (body.spread + reach * 0.7) + drift + trail * (0.5 + reach), hemUp + Math.abs(across) * reach * 0.5]),
				12,
			),
			width: size * (0.17 - Math.abs(across) * 0.05),
			alpha: 0.85 - Math.abs(across) * 0.25,
			seed: seed + 60 + wisp,
			dryness: 0.3 + Math.abs(across) * 0.42,
			getPressure: (amount) => 1.2 - amount * 1.05,
		});
	}
	marks.push({
		path: createCurve(
			place([chestAcross, chestUp + 0.06]),
			place([(chestAcross + hemAcross) / 2, (chestUp + hemUp) / 2]),
			place([hemAcross, hemUp + 0.12]),
			10,
		),
		width: size * body.spread * 0.72,
		alpha: 1,
		seed,
		dryness: 0.08,
		getPressure: (amount) => 0.72 + amount * 0.3,
	});

	// a mantle of thorns
	for (const [across, up] of [
		[-0.3, 0.2],
		[-0.2, 0.27],
		[-0.08, 0.2],
		[0.24, 0.21],
		[0.33, 0.13],
	] as const) {
		marks.push({
			path: [place([chestAcross + across * 0.55, chestUp - 0.04]), place([chestAcross + across, chestUp + up * 0.75])],
			width: size * 0.12,
			alpha: 1,
			seed: seed + 80 + Math.round(across * 20),
			getPressure: (amount) => 1.2 - amount * 1.12,
		});
	}

	for (const [index, { shoulder, elbow, hand }] of body.arms.entries()) {
		marks.push({
			// the control point is pushed out so that the curve bends at the elbow
			path: createCurve(
				place(shoulder),
				place([elbow[0] * 2 - (shoulder[0] + hand[0]) / 2, elbow[1] * 2 - (shoulder[1] + hand[1]) / 2]),
				place(hand),
				14,
			),
			width: size * 0.09,
			alpha: 1,
			seed: seed + 20 + index,
			dryness: 0.1,
			getPressure: (amount) => 1.15 - amount * 0.5,
		});

		const holdsHead = pose === "bored" && index === 1;
		const forearm = Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]);
		for (let finger = 0; finger < FINGERS; finger++) {
			const spread = (finger / (FINGERS - 1) - 0.5) * 1.35;
			// the idle hand drums its fingers, one after another
			const tap = pose === "bored" && index === 0 ? Math.max(0, Math.sin(time * 5 - finger * 0.75)) * 0.3 : 0;
			const angle = holdsHead ? 2.05 + spread * 0.8 : forearm + spread + tap;
			const length = 0.17 + (finger % 2) * 0.05 + (finger === 2 ? 0.04 : 0);
			const curl = holdsHead ? 0.55 : -0.5;
			const knuckle: Point = [hand[0] + Math.cos(angle) * length * 0.55, hand[1] + Math.sin(angle) * length * 0.55];
			const tip: Point = [knuckle[0] + Math.cos(angle + curl) * length * 0.6, knuckle[1] + Math.sin(angle + curl) * length * 0.6];
			marks.push({
				path: [place(hand), place(knuckle), place(tip)],
				width: size * 0.036,
				alpha: 1,
				seed: seed + 30 + index * 10 + finger,
				getPressure: (amount) => 1.3 - amount * 0.95,
			});
		}
	}

	marks.push({
		path: [place([chestAcross + 0.04, chestUp]), place([headAcross - 0.03, headUp - 0.05])],
		width: size * 0.09,
		alpha: 1,
		seed: seed + 9,
	});

	// antlers, never quite a pair
	const turn = ([across, up]: Point): Point => {
		const lean = -body.tilt * 0.55;
		return place([headAcross + across * Math.cos(lean) - up * Math.sin(lean), headUp + across * Math.sin(lean) + up * Math.cos(lean)]);
	};
	for (const [root, bend, tip] of [
		[
			[-0.04, 0.08],
			[-0.3, 0.16],
			[-0.24, 0.46],
		],
		[
			[-0.21, 0.2],
			[-0.33, 0.2],
			[-0.38, 0.33],
		],
		[
			[-0.25, 0.34],
			[-0.13, 0.38],
			[-0.12, 0.47],
		],
		[
			[0.04, 0.08],
			[0.27, 0.12],
			[0.27, 0.38],
		],
		[
			[0.21, 0.175],
			[0.32, 0.17],
			[0.39, 0.26],
		],
	] as const) {
		marks.push({
			path: createCurve(turn(root), turn(bend), turn(tip), 10),
			width: size * 0.06,
			alpha: 1,
			seed: seed + 90 + Math.round((root[0] + tip[1]) * 40),
			getPressure: (amount) => 1.2 - amount * 0.95,
		});
	}

	context.save();
	scaleTo(context, at, height);
	drawSoftPatch(
		context,
		{ at: place([hemAcross, hemUp + 0.1]), radius: [size * body.spread * 1.7, size * 0.3], strength: 0.42 },
		{ colour: INK },
	);

	for (let puff = 0; puff < 8; puff++) {
		const age = (time * 0.13 + puff / 8) % 1;
		const across = (getNoise(47, puff * 2.3) - 0.5) * body.spread * 2.6;
		drawSoftPatch(
			context,
			{
				at: place([hemAcross + across * (0.7 + age * 0.6), hemUp + 0.1 + age * 0.34]),
				radius: [size * (0.1 + age * 0.2), size * (0.08 + age * 0.12)],
				strength: 0.5 * Math.sin(age * Math.PI),
			},
			{ colour: INK },
		);
	}
	for (const { path, ...options } of wisps) drawStroke(context, path, options);

	const rim = getRim(height);
	const head = place(body.head);
	const headTilt = facing * body.tilt;
	drawOval(context, head, size * 0.15 + rim, size * 0.31 + rim, headTilt, PAPER);
	drawMarks(context, marks, rim);
	drawOval(context, head, size * 0.15, size * 0.31, headTilt, INK);

	// eyes narrow with boredom, and blink one at a time
	for (const side of [-1, 1]) {
		const isBlinking = (time + side * 0.09) % 5.3 < 0.16;
		const eye = turn([side * 0.036, 0.015]);
		drawSoftPatch(context, { at: eye, radius: [size * 0.07, size * 0.05], strength: 0.55 }, { colour: VERMILION });
		drawOval(
			context,
			eye,
			size * 0.05,
			size * (isBlinking ? 0.006 : pose === "bored" || pose === "drilled" ? 0.02 : 0.034),
			headTilt + side * 0.3,
			[214, 44, 24],
		);
	}
	if (pose === "bored") {
		// a slow breath of smoke
		const age = (time * 0.16) % 1;
		drawStroke(context, createCurve(turn([0.02, -0.12]), turn([0.16 + age * 0.1, -0.16]), turn([0.2 + age * 0.3, -0.04 + age * 0.16]), 8), {
			width: size * 0.05,
			alpha: 0.4 * (1 - age),
			seed: seed + 99,
			dryness: 0.7,
		});
	}
	context.restore();
};
