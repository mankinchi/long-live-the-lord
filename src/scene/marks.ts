import { type Point, type Rgb, type StrokeOptions, drawStroke, getColour } from "#/render/brush.ts";

// strokes are drawn for a figure this tall and scaled, so big figures get bold strokes, not shaky ones
export const DRAWN_HEIGHT = 58;
export const PAPER: Rgb = [255, 255, 255];

export type Mark = { path: Point[] } & StrokeOptions;

export const getFullPressure = () => 1;

// the same few pixels wide at any height
export const getRim = (height: number) => Math.min(4, 240 / height);

// a rim of bare paper keeps the figure clear of dark ground
export const drawMarks = (context: CanvasRenderingContext2D, marks: Mark[], rim: number) => {
	for (const { path, ...options } of marks) {
		drawStroke(context, path, { ...options, width: options.width + rim, alpha: 1, dryness: 0, colour: PAPER });
	}
	for (const { path, ...options } of marks) drawStroke(context, path, options);
};

export const drawOval = (context: CanvasRenderingContext2D, [x, y]: Point, width: number, height: number, tilt: number, colour: Rgb) => {
	context.beginPath();
	context.ellipse(x, y, width / 2, height / 2, tilt, 0, Math.PI * 2);
	context.fillStyle = getColour(colour, 1);
	context.fill();
};

export const scaleTo = (context: CanvasRenderingContext2D, [x, y]: Point, height: number) => {
	context.translate(x, y);
	context.scale(height / DRAWN_HEIGHT, height / DRAWN_HEIGHT);
};
