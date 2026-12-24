import { type Point, type Rgb, INK, getColour, roughenOutline, tracePolygon } from "#/render/brush.ts";

export const SHEET_WIDTH = 1600;
export const SHEET_HEIGHT = 900;

const WHITE: Rgb = [255, 255, 255];

export type Layer = CanvasRenderingContext2D;

const createLayer = (scale: number, background?: string): Layer => {
	const canvas = document.createElement("canvas");
	canvas.width = SHEET_WIDTH * scale;
	canvas.height = SHEET_HEIGHT * scale;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("This browser can't create a 2D canvas");

	if (background) {
		context.fillStyle = background;
		context.fillRect(0, 0, canvas.width, canvas.height);
	}
	context.scale(scale, scale);
	return context;
};

export type Sheet = { scale: number; scratch: Plane; wash: Layer; ink: Layer; wetness: Layer; mist: Layer };
export type Plane = { cover: Layer; wash: Layer; ink: Layer; wetness: Layer };

export const createSheet = (scale: number): Sheet => ({
	scale,
	scratch: {
		cover: createLayer(scale),
		wash: createLayer(scale),
		ink: createLayer(scale),
		wetness: createLayer(scale),
	},
	wash: createLayer(scale, "#fff"),
	ink: createLayer(scale, "#fff"),
	wetness: createLayer(scale, "#000"),
	mist: createLayer(scale, "#000"),
});

export type SoftPatch = { at: Point; radius: Point; strength: number };

type SoftPatchLook = { colour?: Rgb; angle?: number; plateau?: number; plateauStrength?: number };

// plateau is where, from the center (0) to the rim (1), the strength falls to plateauStrength
export const drawSoftPatch = (
	layer: Layer,
	{ at, radius, strength }: SoftPatch,
	{ colour = WHITE, angle = 0, plateau = 0.5, plateauStrength = 0.5 }: SoftPatchLook = {},
) => {
	layer.save();
	layer.translate(at[0], at[1]);
	layer.rotate(angle);
	layer.scale(radius[0], radius[1]);
	const gradient = layer.createRadialGradient(0, 0, 0, 0, 0, 1);
	gradient.addColorStop(0, getColour(colour, strength));
	gradient.addColorStop(plateau, getColour(colour, strength * plateauStrength));
	gradient.addColorStop(1, getColour(colour, 0));
	layer.fillStyle = gradient;
	layer.fillRect(-1, -1, 2, 2);
	layer.restore();
};

const stamp = (source: Layer, target: Layer) => {
	target.save();
	target.resetTransform();
	target.drawImage(source.canvas, 0, 0);
	target.restore();
};

export const addPlane = (sheet: Sheet, erasures: SoftPatch[], paint: (plane: Plane) => void) => {
	const plane = sheet.scratch;
	for (const layer of Object.values(plane)) {
		layer.save();
		layer.resetTransform();
		layer.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
		layer.restore();
	}
	paint(plane);

	for (const layer of Object.values(plane)) {
		layer.save();
		layer.globalCompositeOperation = "destination-out";
		for (const erasure of erasures) drawSoftPatch(layer, erasure, { plateau: 0.55, plateauStrength: 0.7 });
		layer.restore();
	}

	stamp(plane.cover, sheet.wash);
	stamp(plane.cover, sheet.ink);
	stamp(plane.wash, sheet.wash);
	stamp(plane.wetness, sheet.wetness);
	stamp(plane.ink, sheet.ink);
};

export const coverPaper = (plane: Plane, outline: Point[]) => {
	tracePolygon(plane.cover, outline);
	plane.cover.fillStyle = "#fff";
	plane.cover.fill();
};

type WashOptions = {
	alpha: number;
	wetness: number;
	seed: number;
	roughness?: number;
	colour?: Rgb;
	fade?: { from: Point; to: Point };
};

export const drawWash = (plane: Plane, outline: Point[], { alpha, wetness, seed, roughness = 3, colour = INK, fade }: WashOptions) => {
	const edge = roughenOutline(outline, roughness, seed);

	tracePolygon(plane.wash, edge);
	if (fade) {
		const gradient = plane.wash.createLinearGradient(...fade.from, ...fade.to);
		gradient.addColorStop(0, getColour(colour, alpha));
		gradient.addColorStop(1, getColour(colour, 0));
		plane.wash.fillStyle = gradient;
	} else {
		plane.wash.fillStyle = getColour(colour, alpha);
	}
	plane.wash.fill();

	tracePolygon(plane.wetness, edge);
	plane.wetness.fillStyle = getColour(WHITE, wetness);
	plane.wetness.fill();
};
