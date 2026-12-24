import { describe, expect, it } from "vitest";
import { UNLOCKS } from "#/content/unlocks.ts";
import { advanceGame } from "#/engine/game.ts";
import type { Run } from "#/engine/state.ts";
import { buildGame } from "./buildGame.ts";

const isReached = (id: string, run: Partial<Omit<Run, "stock">> & { stock?: Partial<Run["stock"]> }, resets = 0) =>
	UNLOCKS.find((unlock) => unlock.id === id)!.isReached(buildGame({ run, legacy: { resets } }));

describe("isReached", () => {
	it.each([
		["surrenders", { gathered: 7 }, { gathered: 8 }],
		["barracks", { gathered: 39 }, { gathered: 40 }],
		["brazier", { gathered: 119 }, { gathered: 120 }],
		["roads", { trained: 14 }, { trained: 15 }],
		["roads", { stock: { soldiers: 14 } }, { stock: { soldiers: 15 } }],
		["material:iron", {}, { uses: { "road:quarry": 1 } }],
		["workshop", {}, { uses: { "road:quarry": 1 } }],
		["stair", { uses: { "make:blade": 1 } }, { uses: { "make:blade": 2 } }],
		["stair", { seconds: 719 }, { seconds: 720 }],
		["suspicion", {}, { fights: 1 }],
		["habits", {}, { fights: 1 }],
		["court", { fights: 1, shed: 499 }, { fights: 1, shed: 500 }],
		["court", { shed: 500 }, { fights: 1, shed: 500 }],
		["monastery", {}, { fights: 1 }],
		["material:moonwort", {}, { uses: { "road:monastery": 1 } }],
		["appearances", { suspicion: 0.11 }, { suspicion: 0.12 }],
		["village", { fights: 1 }, { fights: 2 }],
		["material:paper", {}, { uses: { "road:village": 1 } }],
		["laws", { uses: { "road:village": 1 } }, { uses: { "road:village": 2 } }],
		["border", { suspicion: 0.29 }, { suspicion: 0.3 }],
		["slip", { suspicion: 0.49 }, { suspicion: 0.5 }],
	])("returns false for %s at %o and true at %o", (id, before, after) => {
		expect.hasAssertions();

		expect(isReached(id, before)).toBe(false);
		expect(isReached(id, after)).toBe(true);
	});

	it("returns true for the barracks from the start after a reset", () => {
		expect.hasAssertions();

		expect(isReached("barracks", {}, 1)).toBe(true);
	});
});

describe("advanceGame", () => {
	it("announces an unlock first reached after a reset", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { suspicion: 0.3 }, legacy: { resets: 1, announced: { barracks: 1, appearances: 1 } } });

		expect(advanceGame(game, 0.3).messages.map(({ text }) => text)).toStrictEqual([
			"Ruda suggests a march along the border, with drums. Nothing calms people like a threat.",
		]);
	});
});
