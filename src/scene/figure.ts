import { type Point, INK, createCurve, drawDab, drawStroke } from "#/render/brush.ts";
import { type Mark, DRAWN_HEIGHT, PAPER, drawMarks, drawOval, getFullPressure, getRim, scaleTo } from "#/scene/marks.ts";

type FigureOptions = {
	foot: Point;
	height: number;
	seed: number;
	// 1 faces right, -1 faces left
	facing?: number;
	lean?: number;
	// 0 stands, 1 is folded down on the knees
	kneel?: number;
	// swings the hem while walking, -1 to 1
	stride?: number;
	// radians from straight ahead, upwards
	arm?: number;
	tool?: { kind: "spear" | "hammer" | "sword"; length: number; angle: number };
	hat?: "none" | "wide" | "knot";
	hasCloak?: boolean;
	tone?: number;
};

export const drawFigure = (
	context: CanvasRenderingContext2D,
	{ foot, height, seed, facing = 1, lean = 0, kneel = 0, stride = 0, arm, tool, hat = "none", hasCloak = false, tone = 1 }: FigureOptions,
) => {
	const size = DRAWN_HEIGHT;
	const rim = getRim(height);
	const getPoint = (across: number, up: number): Point => [facing * across * size, -up * size];
	const shoulderUp = 0.76 - kneel * 0.44;
	const shoulderAcross = lean + kneel * 0.3;
	const shoulders = getPoint(shoulderAcross, shoulderUp);
	const head = getPoint(shoulderAcross + lean * 0.2 + kneel * 0.14, shoulderUp + 0.13 - kneel * 0.12);
	const spine = createCurve(
		shoulders,
		getPoint(shoulderAcross * 0.5 - kneel * 0.3, shoulderUp * 0.5),
		getPoint(stride * 0.05 - kneel * 0.12, 0),
		8,
	);
	const marks: Mark[] = [];

	if (hasCloak) {
		marks.push({
			path: createCurve(
				shoulders,
				getPoint(shoulderAcross - 0.34, shoulderUp - 0.12),
				getPoint(-0.62 - stride * 0.12, 0.16 + stride * 0.08),
				10,
			),
			width: size * 0.3,
			alpha: 0.85 * tone,
			seed: seed + 3,
			dryness: 0.5,
			getPressure: (amount) => 0.6 + amount * 0.7,
		});
	}
	marks.push({
		path: spine,
		width: size * (0.38 + kneel * 0.12),
		alpha: 0.95 * tone,
		seed,
		dryness: 0.14,
		getPressure: (amount) => 0.55 + amount * 0.5,
	});

	if (arm !== undefined) {
		const reach = size * 0.3;
		const hand: Point = [shoulders[0] + facing * Math.cos(arm) * reach, shoulders[1] - Math.sin(arm) * reach + size * 0.05];
		const elbow: Point = [(shoulders[0] + hand[0]) / 2, (shoulders[1] + hand[1]) / 2 + size * 0.05];

		if (tool) {
			const along: Point = [facing * Math.cos(tool.angle) * size, -Math.sin(tool.angle) * size];
			const grip = tool.kind === "spear" ? 0.35 : 0.1;
			const tip: Point = [hand[0] + along[0] * tool.length * (1 - grip), hand[1] + along[1] * tool.length * (1 - grip)];
			marks.push({
				path: [[hand[0] - along[0] * tool.length * grip, hand[1] - along[1] * tool.length * grip], tip],
				width: size * (tool.kind === "sword" ? 0.06 : 0.045),
				alpha: tone,
				seed: seed + 5,
				getPressure: tool.kind === "sword" ? undefined : getFullPressure,
			});
			if (tool.kind === "hammer") {
				const across: Point = [-along[1] * 0.1, along[0] * 0.1];
				marks.push({
					path: [
						[tip[0] - across[0], tip[1] - across[1]],
						[tip[0] + across[0], tip[1] + across[1]],
					],
					width: size * 0.13,
					alpha: tone,
					seed: seed + 6,
					getPressure: getFullPressure,
				});
			}
			if (tool.kind === "spear") {
				marks.push({ path: [tip, [tip[0] + along[0] * 0.14, tip[1] + along[1] * 0.14]], width: size * 0.08, alpha: tone, seed: seed + 6 });
			}
		}
		marks.push({
			path: createCurve(shoulders, elbow, hand, 6),
			width: size * 0.13,
			alpha: tone,
			seed: seed + 4,
			dryness: 0.1,
			getPressure: (amount) => 0.8 + amount * 0.35,
		});
	}

	if (hat === "wide") {
		marks.push({
			path: createCurve(
				[head[0] - size * 0.22, head[1] - size * 0.03],
				[head[0], head[1] - size * 0.24],
				[head[0] + size * 0.22, head[1] - size * 0.03],
				8,
			),
			width: size * 0.1,
			alpha: tone,
			seed: seed + 2,
			getPressure: (amount) => 0.6 + Math.sin(amount * Math.PI),
		});
	}
	context.save();
	scaleTo(context, foot, height);
	drawOval(context, head, size * 0.15 + rim, size * 0.19 + rim, 0, PAPER);
	drawMarks(context, marks, rim);

	if (kneel === 0) {
		const [x, y] = spine[3]!;
		drawStroke(
			context,
			[
				[x - size * 0.13, y],
				[x + size * 0.13, y + 1],
			],
			{ width: 3, alpha: 0.9, seed: seed + 30, colour: PAPER, getPressure: getFullPressure },
		);
	}
	drawOval(context, head, size * 0.15, size * 0.19, 0, INK);
	if (hat === "knot") {
		drawDab(context, [head[0] - facing * size * 0.03, head[1] - size * 0.12], {
			width: size * 0.08,
			height: size * 0.08,
			angle: 0,
			alpha: tone,
			seed: seed + 2,
		});
	}
	context.restore();
};
