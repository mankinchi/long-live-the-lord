import { describe, expect, it } from "vitest";
import { advanceGame, performAction } from "#/engine/game.ts";
import { buildGame } from "./buildGame.ts";

describe("performAction", () => {
	it("sends the soldiers of a road away for good", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { roads: 0 }, stock: { soldiers: 10 } } }), "road:quarry");

		expect(advanceGame(game, 60).run.stock.soldiers).toBe(6);
	});

	it("refuses a second party while one is on the road", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { roads: 0, monastery: 0 }, stock: { soldiers: 20 } } }), "road:quarry");

		expect(performAction(game, "road:monastery")).toBe(game);
	});

	it("refuses a second gift while the bench is in use", () => {
		expect.hasAssertions();

		const game = performAction(
			buildGame({ run: { unlocks: { workshop: 0, "material:iron": 0, "material:paper": 0 }, stock: { iron: 6, paper: 5 } } }),
			"make:blade",
		);

		expect(performAction(game, "make:map")).toBe(game);
	});
});

describe("advanceGame", () => {
	it("brings back 5 to 8 iron from the quarry after 40 seconds", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { roads: 0 }, stock: { soldiers: 4 } } }), "road:quarry");

		expect(advanceGame(game, 39).run.stock.iron).toBe(0);
		expect([5, 6, 7, 8]).toContain(advanceGame(game, 41).run.stock.iron);
	});

	it("calms the court less after each border march", () => {
		expect.hasAssertions();

		const march = { roadId: "border", remaining: 0.1, duration: 60 };

		expect(advanceGame(buildGame({ run: { suspicion: 0.5, journey: march } }), 0.3).run.suspicion).toBeCloseTo(0.44);
		expect(advanceGame(buildGame({ run: { suspicion: 0.5, journey: march, uses: { "road:border": 1 } } }), 0.3).run.suspicion).toBeCloseTo(
			0.449,
		);
	});

	it("sends the last road out again for the quartermaster when 25 soldiers would stay", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { officers: { wenTal: "present" }, lastRoadId: "quarry", stock: { soldiers: 29 } } });

		expect(advanceGame(game, 0.3).run.journey?.roadId).toBe("quarry");
	});

	it("keeps the last 25 soldiers home from the quartermaster", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { officers: { wenTal: "present" }, lastRoadId: "quarry", stock: { soldiers: 28 } } });

		expect(advanceGame(game, 0.3).run.journey).toBeNull();
	});

	it("finishes a blade after 22 seconds", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { workshop: 0, "material:iron": 0 }, stock: { iron: 6 } } }), "make:blade");

		expect(advanceGame(game, 21).run.stock.blade).toBe(0);
		expect(advanceGame(game, 23).run.stock.blade).toBe(1);
	});
});
