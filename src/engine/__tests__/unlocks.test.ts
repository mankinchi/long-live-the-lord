import { describe, expect, it } from "vitest";
import { UNLOCKS } from "#/content/unlocks.ts";
import { advanceGame, getGameView } from "#/engine/game.ts";
import { hasRoomForMoment } from "#/engine/moments.ts";
import type { Run, Visitor } from "#/engine/state.ts";
import { buildGame } from "./buildGame.ts";

const isReached = (id: string, run: Partial<Omit<Run, "stock">> & { stock?: Partial<Run["stock"]> }, resets = 0) =>
	UNLOCKS.find((unlock) => unlock.id === id)!.isReached(buildGame({ run, legacy: { resets } }));

const BELL_VISITOR: Visitor = { familyId: "bell", generation: 0, gifts: [], remaining: 100, duration: 200 };

const CRAFT = { workshop: 0, stair: 0 };
const PAPER = { "material:paper": 0 };

describe("isReached", () => {
	it.each([
		["barracks", { gathered: 29 }, { gathered: 30 }],
		["sabotage", { stock: { soldiers: 2 } }, { stock: { soldiers: 3 } }],
		["roads", { stock: { soldiers: 11 } }, { stock: { soldiers: 12 } }],
		["workshop", {}, { uses: { "road:quarry": 1 } }],
		["material:iron", {}, { unlocks: { workshop: 0 } }],
		["stair", {}, { uses: { "make:blade": 1 } }],
		["stair", { seconds: 899 }, { seconds: 900 }],
		["suspicion", {}, { visitor: BELL_VISITOR }],
		["family:bell", {}, { visitor: BELL_VISITOR }],
		["family:sanni", { visitor: BELL_VISITOR }, { visitor: { ...BELL_VISITOR, familyId: "sanni" as const } }],
		["monastery", { unlocks: { roads: 0 } }, { unlocks: { roads: 0 }, fights: 1 }],
		["monastery", { fights: 1 }, { unlocks: { roads: 0 }, fights: 1 }],
		["habits", { unlocks: { sabotage: 0 }, fights: 1 }, { unlocks: { sabotage: 0 }, fights: 2 }],
		["habits", { fights: 2 }, { unlocks: { sabotage: 0 }, fights: 2 }],
		["court", { fights: 1, peakShed: 499 }, { fights: 1, peakShed: 500 }],
		["court", { peakShed: 500 }, { fights: 1, peakShed: 500 }],
		["material:moonwort", { unlocks: CRAFT }, { unlocks: CRAFT, uses: { "road:monastery": 1 } }],
		["material:moonwort", { uses: { "road:monastery": 1 } }, { unlocks: CRAFT, uses: { "road:monastery": 1 } }],
		["appearances", { unlocks: { court: 0 }, suspicion: 0.11 }, { unlocks: { court: 0 }, suspicion: 0.12 }],
		["appearances", { suspicion: 0.12 }, { unlocks: { court: 0 }, suspicion: 0.12 }],
		["village", { unlocks: { roads: 0 }, fights: 1 }, { unlocks: { roads: 0 }, fights: 2 }],
		["village", { fights: 2 }, { unlocks: { roads: 0 }, fights: 2 }],
		["material:paper", { unlocks: CRAFT }, { unlocks: CRAFT, uses: { "road:village": 1 } }],
		["material:paper", { uses: { "road:village": 1 } }, { unlocks: CRAFT, uses: { "road:village": 1 } }],
		["laws", { unlocks: PAPER, uses: { "road:village": 1 } }, { unlocks: PAPER, uses: { "road:village": 2 } }],
		["border", { unlocks: { roads: 0 }, suspicion: 0.29 }, { unlocks: { roads: 0 }, suspicion: 0.3 }],
		["border", { suspicion: 0.3 }, { unlocks: { roads: 0 }, suspicion: 0.3 }],
		["slip", { unlocks: { court: 0 }, suspicion: 0.49 }, { unlocks: { court: 0 }, suspicion: 0.5 }],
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
	it("tells the story of an unlock before showing what it opens", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { gathered: 30 }, legacy: { announced: {} } }), 0.3);

		expect(getGameView(game).moment).toMatchObject({ id: "unlock:barracks", kind: "story", title: "The soldiers in the yard" });
	});

	it("tells no story again after a reset", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ legacy: { resets: 1 } }), 0.3);

		expect(game.moments).toStrictEqual([]);
		expect(game.run.unlocks).toHaveProperty("barracks");
	});

	it("keeps an unlock back while there is no room for its story", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { gathered: 30 }, legacy: { announced: {}, seconds: 100 }, momentTimes: [0, 90] });

		expect(advanceGame(game, 0.3).run.unlocks).not.toHaveProperty("barracks");
	});
});

describe("hasRoomForMoment", () => {
	it("returns false within 75 seconds of the last moment", () => {
		expect.hasAssertions();

		expect(hasRoomForMoment(buildGame({ legacy: { seconds: 500 }, momentTimes: [100, 426] }))).toBe(false);
		expect(hasRoomForMoment(buildGame({ legacy: { seconds: 500 }, momentTimes: [100, 425] }))).toBe(true);
	});

	it("returns false when two moments opened in the last 185 seconds", () => {
		expect.hasAssertions();

		expect(hasRoomForMoment(buildGame({ legacy: { seconds: 500 }, momentTimes: [316, 400] }))).toBe(false);
	});

	it("returns false when a visitor is less than 75 seconds away", () => {
		expect.hasAssertions();

		const near = { visitor: { ...BELL_VISITOR, remaining: 5 } };

		expect(hasRoomForMoment(buildGame({ run: near, legacy: { seconds: 500 }, momentTimes: [100, 300] }))).toBe(false);
		expect(hasRoomForMoment(buildGame({ run: near, legacy: { seconds: 500 } }))).toBe(false);
	});

	it("returns true 25 seconds after the opening and no other moment", () => {
		expect.hasAssertions();

		expect(hasRoomForMoment(buildGame({ legacy: { seconds: 26 }, momentTimes: [0] }))).toBe(true);
		expect(hasRoomForMoment(buildGame({ legacy: { seconds: 526 }, momentTimes: [500] }))).toBe(false);
	});

	it("returns false when a visitor would make it three in 185 seconds", () => {
		expect.hasAssertions();

		const run = { visitor: { ...BELL_VISITOR, remaining: 80 } };

		expect(hasRoomForMoment(buildGame({ run, legacy: { seconds: 500 }, momentTimes: [100, 400] }))).toBe(false);
	});
});

describe("UNLOCKS", () => {
	it("gives a story to every part of the castle, road, material and later family", () => {
		expect.hasAssertions();

		expect(UNLOCKS.filter(({ story }) => !story).map(({ id }) => id)).toStrictEqual(["material:iron", "end"]);
	});
});
