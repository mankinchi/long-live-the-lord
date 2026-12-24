import type { Camera } from "#/render/painter.ts";
import { type Focus, WHOLE_CASTLE } from "#/scene/places.ts";

export const INSIDE_VIEW: Camera = { left: 0, top: 0, size: 1 };

// where the focus lands on screen, in the middle of what the lord's sheet leaves open
const ANCHOR = { x: 0.7, y: 0.45 };
export const GLIDE_SECONDS = 0.75;

const ease = (amount: number) => (amount < 0.5 ? 4 * amount ** 3 : 1 - (-2 * amount + 2) ** 3 / 2);

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export const createCamera = () => {
	let from = WHOLE_CASTLE;
	let to = WHOLE_CASTLE;
	let startedAt = -GLIDE_SECONDS;

	const getFocus = (time: number): Focus => {
		const amount = ease(clamp((time - startedAt) / GLIDE_SECONDS, 0, 1));
		return {
			x: from.x + (to.x - from.x) * amount,
			y: from.y + (to.y - from.y) * amount,
			zoom: from.zoom * (to.zoom / from.zoom) ** amount,
		};
	};

	return {
		isGliding: (time: number) => time - startedAt < GLIDE_SECONDS,
		glideTo: (next: Focus, time: number) => {
			if (next === to) return;

			from = getFocus(time);
			to = next;
			startedAt = time;
		},
		getView: (time: number): Camera => {
			const { x, y, zoom } = getFocus(time);
			const size = 1 / zoom;
			return {
				left: clamp(x - ANCHOR.x * size, 0, 1 - size),
				top: clamp(y - ANCHOR.y * size, 0, 1 - size),
				size,
			};
		},
	};
};
