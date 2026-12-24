import { createPainter } from "#/render/painter.ts";
import { SHEET_WIDTH } from "#/render/sheet.ts";
import { BANNER, paintCastle } from "#/scene/castle.ts";

const REVEAL_SECONDS = 7;
const IDLE_FRAME_MS = 1000 / 30;
const MAX_SCALE = 2;

const canvas = document.querySelector<HTMLCanvasElement>("#scene");
if (!canvas) throw new Error("The page has no scene canvas");

// #at=<seconds> freezes the scene at that moment
const getFrozenTime = () => new URLSearchParams(location.hash.slice(1)).get("at");
const frozenAt = getFrozenTime();

const scale = Math.min(MAX_SCALE, Math.max(1, (canvas.clientWidth * devicePixelRatio) / SHEET_WIDTH));
const sheet = paintCastle(scale);
const paint = () => createPainter(canvas, sheet, { preserveDrawingBuffer: frozenAt !== null });
let painter = paint();

// a graphics driver reset drops every texture
canvas.addEventListener("webglcontextlost", (event) => event.preventDefault());
canvas.addEventListener("webglcontextrestored", () => {
	painter = paint();
});

const present = (time: number) =>
	painter.present({
		time,
		reveal: Math.min(1, time / REVEAL_SECONDS),
		banner: [BANNER.x, BANNER.y, BANNER.width, BANNER.height],
	});

if (frozenAt === null) {
	let start: number | undefined;
	let lastDrawn = 0;
	const drawFrame = (now: number) => {
		requestAnimationFrame(drawFrame);
		start ??= now;
		const time = (now - start) / 1000;
		// 2 ms of slack stops a 60 Hz screen from dropping to 20 fps
		if (time > REVEAL_SECONDS && now - lastDrawn < IDLE_FRAME_MS - 2) return;

		lastDrawn = now;
		present(time);
	};
	requestAnimationFrame(drawFrame);
} else {
	const presentFrozen = () => {
		const time = getFrozenTime();
		present(Number(time));
		document.body.dataset.frozenAt = time ?? "";
	};
	addEventListener("hashchange", presentFrozen);
	presentFrozen();
}
