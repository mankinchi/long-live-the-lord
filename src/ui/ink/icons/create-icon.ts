import { type Point, INK, VERMILION, createCurve, drawDab, drawStroke, getColour, roughenOutline, tracePolygon } from "#/render/brush.ts";
import type { DrawInk } from "#/ui/ink/draw.ts";

const SIZE = 100;

type Look = { red?: boolean; dryness?: number; even?: boolean };

type IconBrush = {
	line: (points: Point[], weight: number, look?: Look) => void;
	bend: (from: Point, control: Point, to: Point, weight: number, look?: Look) => void;
	fill: (points: Point[], look?: Look) => void;
	dab: (at: Point, width: number, height: number, angle?: number, look?: Look) => void;
	// the same marks taken out of ink already laid down
	cut: (points: Point[], weight: number) => void;
};

const getLoadedPressure = (amount: number) => 1.12 - amount * 0.5;
const getEvenPressure = () => 1;

// icons are painted on a sheet of 100 by 100, whatever size they are shown at
export const createIcon =
	(paint: (brush: IconBrush) => void): DrawInk =>
	(context, width) => {
		let seed = 0;
		const line: IconBrush["line"] = (points, weight, { red = false, dryness = 0.22, even = false } = {}) => {
			seed += 7;
			drawStroke(context, points, {
				width: weight,
				alpha: 0.95,
				seed,
				dryness,
				colour: red ? VERMILION : INK,
				getPressure: even ? getEvenPressure : getLoadedPressure,
			});
		};

		context.save();
		context.scale(width / SIZE, width / SIZE);
		paint({
			line,
			bend: (from, control, to, weight, look) => line(createCurve(from, control, to, 14), weight, look),
			fill: (points, { red = false } = {}) => {
				seed += 7;
				tracePolygon(context, roughenOutline(points, 2.2, seed));
				context.fillStyle = getColour(red ? VERMILION : INK, 0.93);
				context.fill();
			},
			dab: (at, dabWidth, dabHeight, angle = 0, { red = false } = {}) => {
				seed += 7;
				drawDab(context, at, { width: dabWidth, height: dabHeight, angle, alpha: 0.95, seed, colour: red ? VERMILION : INK });
			},
			cut: (points, weight) => {
				context.save();
				context.globalCompositeOperation = "destination-out";
				line(points, weight, { even: true, dryness: 0 });
				line(points, weight, { even: true, dryness: 0 });
				context.restore();
			},
		});
		context.restore();
	};

export const createRing = ([x, y]: Point, radius: Point, from = 0, to = Math.PI * 2): Point[] =>
	Array.from({ length: 25 }, (_, step): Point => {
		const turn = from + ((to - from) * step) / 24;
		return [x + Math.cos(turn) * radius[0], y + Math.sin(turn) * radius[1]];
	});
