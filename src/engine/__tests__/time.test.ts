import { describe, expect, it } from "vitest";
import { advanceGame, creditTimeAway, performAction } from "#/engine/game.ts";
import type { Visitor } from "#/engine/state.ts";
import { buildGame } from "./buildGame.ts";

const ARRIVED: Visitor = { familyId: "varo", generation: 0, gifts: [], remaining: 0, duration: 200 };

const playRoadAndFight = (seed: number) => {
	const run = { shed: 1e20, unlocks: { roads: 0, barracks: 0, workshop: 0 }, stock: { soldiers: 40 }, visitor: ARRIVED };
	const fought = performAction(buildGame({ random: seed, run, moments: [{ kind: "arrival" }] }), "stance:gentle");
	return advanceGame(performAction(performAction(fought, "moment:rise"), "road:quarry"), 60);
};

describe("advanceGame", () => {
	it("returns the same state for the same seed, actions and time", () => {
		expect.hasAssertions();

		expect(playRoadAndFight(7)).toStrictEqual(playRoadAndFight(7));
	});

	it("returns a different state for a different seed", () => {
		expect.hasAssertions();

		const { rooms, stock } = playRoadAndFight(7).run;

		expect({ rooms, stock }).not.toStrictEqual({ rooms: playRoadAndFight(8).run.rooms, stock: playRoadAndFight(8).run.stock });
	});

	it("returns the same state in one long step as in many short ones", () => {
		expect.hasAssertions();

		const game = buildGame({
			run: {
				unlocks: { roads: 0, suspicion: 0 },
				officers: { ruda: "present", wenTal: "present" },
				lastRoadId: "quarry",
				stock: { embers: 45, soldiers: 40 },
			},
		});
		let stepped = game;
		for (let step = 0; step < 600; step++) stepped = advanceGame(stepped, 0.2);

		expect({ ...stepped, pending: 0 }).toStrictEqual({ ...advanceGame(game, 120), pending: 0 });
	});

	it("runs as many ticks for 0.6 s as for three steps of 0.2 s", () => {
		expect.hasAssertions();

		const stepped = advanceGame(advanceGame(advanceGame(buildGame(), 0.2), 0.2), 0.2);

		expect(advanceGame(buildGame(), 0.6).run.seconds).toBe(stepped.run.seconds);
	});

	it("moves only income while a moment waits", () => {
		expect.hasAssertions();

		const run = {
			gathered: 1000,
			stock: { soldiers: 8 },
			journey: { roadId: "quarry", remaining: 5, duration: 40 },
			craft: { giftId: "blade", remaining: 5, duration: 22 },
			rests: { slip: 5 },
		};
		const game = buildGame({ run, moments: [{ kind: "opening" }] });

		expect(advanceGame(game, 10)).toStrictEqual({
			...game,
			pending: expect.closeTo(0),
			run: {
				...game.run,
				gathered: expect.closeTo(1020),
				shed: expect.closeTo(20),
				peakShed: expect.closeTo(20),
				stock: { ...game.run.stock, embers: expect.closeTo(20) },
			},
		});
	});

	it("returns the same game for time that isn't a positive number", () => {
		expect.hasAssertions();

		const game = buildGame();

		expect(advanceGame(game, Number.NaN)).toBe(game);
		expect(advanceGame(game, Number.POSITIVE_INFINITY)).toBe(game);
		expect(advanceGame(game, -1)).toBe(game);
	});
});

describe("creditTimeAway", () => {
	it("credits a quarter of the income", () => {
		expect.hasAssertions();

		expect(creditTimeAway(buildGame({ run: { stock: { soldiers: 8 } } }), 60).run.stock.embers).toBe(30);
	});

	it("fills the brazier at most twice over", () => {
		expect.hasAssertions();

		expect(creditTimeAway(buildGame({ run: { stock: { soldiers: 8 } } }), 6000).run.stock.embers).toBe(100);
	});

	it("credits two hours at most over several calls in a row", () => {
		expect.hasAssertions();

		let game = buildGame({ run: { stock: { soldiers: 1 }, levels: { brazier: 10 } } });
		for (let minute = 0; minute < 300; minute++) game = creditTimeAway(game, 60);

		expect(game.run.stock.embers).toBeCloseTo(450);
	});

	it("credits time again once the player has acted", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { stock: { soldiers: 1 } }, awaySeconds: 7200 }), "sigh");

		expect(creditTimeAway(game, 60).run.stock.embers).toBeCloseTo(4.75);
	});

	it("leaves suspicion where it was", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { suspicion: 0 }, suspicion: 0.99, stock: { soldiers: 8 } } });

		expect(creditTimeAway(game, 7200)).toMatchObject({ run: { suspicion: 0.99 }, moments: [] });
	});

	it("returns the same game for a clock that went backwards", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { stock: { soldiers: 8 } } });

		expect(creditTimeAway(game, -60)).toBe(game);
	});
});
