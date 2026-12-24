import type { ActivityView, PlaceId } from "#/engine/view.ts";
import type { Point } from "#/render/brush.ts";
import { observePixels } from "#/lib/observe-pixels.ts";
import { type Painting, createPainter } from "#/render/painter.ts";
import { SHEET_HEIGHT, SHEET_WIDTH } from "#/render/sheet.ts";
import { GLIDE_SECONDS, INSIDE_VIEW, createCamera } from "#/scene/camera.ts";
import { BANNER, paintCastle } from "#/scene/castle.ts";
import { drawLife } from "#/scene/life.ts";
import { PLACES, WHOLE_CASTLE } from "#/scene/places.ts";

const REVEAL_SECONDS = 7;
// an inside starts to bleed in part-way through the glide and is finished as the camera stops
const OPEN_SECONDS = GLIDE_SECONDS * 0.7;
const CLOSE_SECONDS = 0.2;
const LIFE_FADE_SECONDS = 0.25;
const LIFE_LEAVE_SECONDS = 0.1;
const IDLE_FRAME_MS = 1000 / 30;
const LIFE_FRAMES_PER_SECOND = 12;
// twice the sheet keeps the castle sharp when the camera moves in
const CASTLE_SCALE = 2;
const MAX_WIDTH = SHEET_WIDTH * CASTLE_SCALE;
const MAX_LIFE_WIDTH = 1920;

const CASTLE_SOURCE: Point = [1100, 420];
const INSIDE_SOURCE: Point = [1130, 440];

// #at=<seconds> freezes the scene at that moment, painted small to be quick without a graphics card
const getFrozenTime = () => new URLSearchParams(location.hash.slice(1)).get("at");

const moveTowards = (value: number, target: number, step: number) =>
	value < target ? Math.min(target, value + step) : Math.max(target, value - step);

export const startCastle = (canvas: HTMLCanvasElement) => {
	const isFrozen = getFrozenTime() !== null;
	const stopper = new AbortController();
	const { signal } = stopper;

	const lifeCanvas = document.createElement("canvas");
	const lifeContext = lifeCanvas.getContext("2d")!;
	const camera = createCamera();

	let place: PlaceId | undefined;
	let activity: ActivityView | undefined;
	let inside: { place: PlaceId; openness: number } | undefined;
	let lifeOpacity = 0;
	let now = 0;
	let arrivesAt = 0;
	let lastLifeFrame = -1;

	const fitToScreen = () => {
		canvas.width = Math.min(MAX_WIDTH, Math.round(canvas.clientWidth * devicePixelRatio));
		canvas.height = Math.round((canvas.width * SHEET_HEIGHT) / SHEET_WIDTH);
		lifeCanvas.width = Math.min(MAX_LIFE_WIDTH, canvas.width);
		lifeCanvas.height = Math.round((lifeCanvas.width * SHEET_HEIGHT) / SHEET_WIDTH);
		lastLifeFrame = -1;
	};
	fitToScreen();

	const createStudio = () => {
		const painter = createPainter(canvas, { preserveDrawingBuffer: isFrozen });
		return {
			painter,
			castle: painter.paintSheet(paintCastle(isFrozen ? 1 : CASTLE_SCALE)),
			insides: new Map<PlaceId, Painting>(),
		};
	};
	let studio = createStudio();

	const getInside = (insidePlace: PlaceId) => {
		const known = studio.insides.get(insidePlace);
		if (known) return known;

		const { paintInside } = PLACES[insidePlace];
		if (!paintInside) return undefined;

		const scale = isFrozen ? 1 : Math.min(2, Math.max(1, canvas.width / SHEET_WIDTH));
		const painting = studio.painter.paintSheet(paintInside(scale));
		studio.insides.set(insidePlace, painting);
		return painting;
	};

	// a graphics driver reset drops every texture
	canvas.addEventListener("webglcontextlost", (event) => event.preventDefault(), { signal });
	canvas.addEventListener(
		"webglcontextrestored",
		() => {
			studio = createStudio();
			void prepareInsides();
			lastLifeFrame = -1;
		},
		{ signal },
	);

	const updateLife = (time: number, view: { left: number; top: number; size: number }) => {
		const lifeFrame = Math.floor(time * LIFE_FRAMES_PER_SECOND);
		if (!place || !activity || (lifeFrame === lastLifeFrame && !camera.isGliding(time))) return;

		lastLifeFrame = lifeFrame;
		const scale = lifeCanvas.width / (SHEET_WIDTH * view.size);
		lifeContext.resetTransform();
		lifeContext.clearRect(0, 0, lifeCanvas.width, lifeCanvas.height);
		lifeContext.setTransform(scale, 0, 0, scale, -view.left * SHEET_WIDTH * scale, -view.top * SHEET_HEIGHT * scale);
		drawLife(lifeContext, place, activity, lifeFrame / LIFE_FRAMES_PER_SECOND);
		studio.painter.setLife(lifeCanvas);
	};

	const present = (time: number) => {
		const elapsed = isFrozen ? Infinity : Math.max(0, time - now);
		now = time;
		const isNear = time >= arrivesAt - OPEN_SECONDS;

		if (inside && inside.place !== place) {
			inside.openness = moveTowards(inside.openness, 0, elapsed / CLOSE_SECONDS);
			if (inside.openness === 0) inside = undefined;
		}
		if (!inside && place && isNear && PLACES[place].paintInside) inside = { place, openness: 0 };
		if (inside && inside.place === place) inside.openness = moveTowards(inside.openness, 1, elapsed / OPEN_SECONDS);

		const insidePainting = inside && getInside(inside.place);
		const isOpen = insidePainting !== undefined && inside!.openness === 1;
		const view = camera.getView(time);

		const canShowLife = activity && place && (inside ? inside.place === place : isNear && !PLACES[place].paintInside);
		lifeOpacity = moveTowards(lifeOpacity, canShowLife ? 1 : 0, elapsed / (canShowLife ? LIFE_FADE_SECONDS : LIFE_LEAVE_SECONDS));
		// figures that are leaving keep their last drawing
		if (canShowLife) updateLife(time, insidePainting ? INSIDE_VIEW : view);

		if (!isOpen) {
			studio.painter.present(studio.castle, {
				time,
				reveal: Math.min(1, time / REVEAL_SECONDS),
				source: CASTLE_SOURCE,
				banner: [BANNER.x, BANNER.y, BANNER.width, BANNER.height],
				camera: view,
				lifeOpacity: insidePainting ? 0 : lifeOpacity,
			});
		}
		if (insidePainting) {
			studio.painter.present(insidePainting, {
				time,
				reveal: inside!.openness,
				source: INSIDE_SOURCE,
				camera: INSIDE_VIEW,
				lifeOpacity,
				isOverlay: !isOpen,
			});
		}
	};

	const stopObserving = observePixels(canvas, () => {
		if (canvas.width === Math.min(MAX_WIDTH, Math.round(canvas.clientWidth * devicePixelRatio))) return;

		fitToScreen();
		// resizing clears the canvas to black
		present(now);
	});

	// one at a time, with a pause that lets the page draw
	const prepareInsides = async () => {
		for (const name of Object.keys(PLACES) as PlaceId[]) {
			await new Promise((resolve) => setTimeout(resolve));
			if (signal.aborted) return;
			getInside(name);
		}
	};

	if (isFrozen) {
		const presentFrozen = () => {
			const time = getFrozenTime();
			lastLifeFrame = -1;
			present(Number(time));
			document.body.dataset.frozenAt = time ?? "";
		};
		addEventListener("hashchange", presentFrozen, { signal });
		presentFrozen();
	} else {
		present(0);
		let start: number | undefined;
		let lastDrawn = 0;
		const drawFrame = (timestamp: number) => {
			if (signal.aborted) return;

			requestAnimationFrame(drawFrame);
			start ??= timestamp;
			const time = (timestamp - start) / 1000;
			const isMoving = time <= REVEAL_SECONDS || time < arrivesAt + LIFE_FADE_SECONDS;
			// 2 ms of slack stops a 60 Hz screen from dropping to 20 fps
			if (!isMoving && timestamp - lastDrawn < IDLE_FRAME_MS - 2) return;

			lastDrawn = timestamp;
			present(time);
		};
		void prepareInsides().finally(() => requestAnimationFrame(drawFrame));
	}

	return {
		focusOn: (nextPlace: PlaceId | undefined) => {
			if (nextPlace === place) return;

			place = nextPlace;
			lastLifeFrame = -1;
			camera.glideTo(place ? PLACES[place].focus : WHOLE_CASTLE, isFrozen ? -GLIDE_SECONDS : now);
			arrivesAt = isFrozen ? 0 : now + GLIDE_SECONDS;
		},
		setActivity: (nextActivity: ActivityView | undefined) => {
			activity = nextActivity;
		},
		stop: () => {
			stopObserving();
			stopper.abort();
		},
	};
};

export type Castle = ReturnType<typeof startCastle>;
