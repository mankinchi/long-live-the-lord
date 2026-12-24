import { describe, expect, it } from "vitest";
import { advanceGame, performAction } from "#/engine/game.ts";
import { drawLosses } from "#/engine/systems/barracks.ts";
import { buildGame } from "./buildGame.ts";

describe("drawLosses", () => {
	it("returns the share lost on average", () => {
		expect.hasAssertions();

		const game = buildGame();
		let losses = 0;
		for (let trip = 0; trip < 4000; trip++) losses += drawLosses(game, { soldiers: 10, lost: 0.25 });

		expect(losses / 4000).toBeCloseTo(2.5, 1);
	});

	it("returns fewer than the whole party whatever the share", () => {
		expect.hasAssertions();

		expect(drawLosses(buildGame(), { soldiers: 1, lost: 0.9 })).toBe(0);
		expect(drawLosses(buildGame(), { soldiers: 6, lost: 1 })).toBe(5);
	});
});

describe("performAction", () => {
	it("keeps counting the soldiers it sends down a road", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { roads: 0 }, stock: { soldiers: 10 } } }), "road:quarry");

		expect(game.run.stock.soldiers).toBe(10);
	});

	it("refuses a road that needs more soldiers than there are", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { roads: 0 }, stock: { soldiers: 3 } } });

		expect(performAction(game, "road:quarry")).toBe(game);
	});

	it("refuses a second party while one is on the road", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { roads: 0, monastery: 0 }, stock: { soldiers: 20 } } }), "road:quarry");

		expect(performAction(game, "road:monastery")).toBe(game);
	});

	it("chooses the quartermaster's next road while a party is out", () => {
		expect.hasAssertions();

		const run = { unlocks: { roads: 0, monastery: 0 }, officers: { wenTal: "present" as const }, stock: { soldiers: 20 } };
		const game = performAction(performAction(buildGame({ run }), "road:quarry"), "road:monastery");

		expect(game.run).toMatchObject({ journey: { roadId: "quarry" }, lastRoadId: "monastery" });
	});

	it("refuses a second gift while the bench is in use", () => {
		expect.hasAssertions();

		const game = performAction(
			buildGame({ run: { unlocks: { workshop: 0, "material:iron": 0, "material:paper": 0 }, stock: { iron: 10, paper: 8 } } }),
			"make:blade",
		);

		expect(performAction(game, "make:map")).toBe(game);
	});
});

describe("advanceGame", () => {
	it("brings back 5 to 8 iron and all but one soldier from the quarry after 40 seconds", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { roads: 0 }, stock: { soldiers: 10 } } }), "road:quarry");

		expect(advanceGame(game, 39).run.stock).toMatchObject({ iron: 0, soldiers: 10 });
		expect([5, 6, 7, 8]).toContain(advanceGame(game, 41).run.stock.iron);
		expect(advanceGame(game, 41).run.stock.soldiers).toBe(9);
	});

	it("calms the court less after each border march", () => {
		expect.hasAssertions();

		const march = { roadId: "border", remaining: 0.1, duration: 60 };

		expect(advanceGame(buildGame({ run: { suspicion: 0.5, journey: march } }), 0.3).run.suspicion).toBeCloseTo(0.44);
		expect(advanceGame(buildGame({ run: { suspicion: 0.5, journey: march, uses: { "road:border": 1 } } }), 0.3).run.suspicion).toBeCloseTo(
			0.449,
		);
	});

	it("sends the last road out again for the quartermaster", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { officers: { wenTal: "present" }, lastRoadId: "quarry", stock: { soldiers: 24 } } });

		expect(advanceGame(game, 0.3).run.journey?.roadId).toBe("quarry");
	});

	it("keeps 20 soldiers in the yard when the quartermaster sends a party", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { officers: { wenTal: "present" }, lastRoadId: "quarry", stock: { soldiers: 23 } } });

		expect(advanceGame(game, 0.3).run.journey).toBeNull();
	});

	it("finishes a blade after 22 seconds", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { workshop: 0, "material:iron": 0 }, stock: { iron: 10 } } }), "make:blade");

		expect(advanceGame(game, 21).run.stock.blade).toBe(0);
		expect(advanceGame(game, 23).run.stock.blade).toBe(1);
	});
});
