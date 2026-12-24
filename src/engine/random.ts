import type { Game } from "#/engine/state.ts";

export const drawRandom = (game: Game) => {
	game.random = (game.random + 0x6d2b79f5) >>> 0;
	let mixed = game.random;
	mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
	mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
	return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
};

export const drawWhole = (game: Game, least: number, most: number) => least + Math.floor(drawRandom(game) * (most - least + 1));
