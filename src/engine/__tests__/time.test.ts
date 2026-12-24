import { describe, expect, it } from "vitest";
import { advanceGame, creditTimeAway, performAction } from "#/engine/game.ts";
import type { Visitor } from "#/engine/state.ts";
import { buildGame } from "./buildGame.ts";

const ARRIVED: Visitor = { familyId: "varo", generation: 0, gifts: 3, remaining: 0, duration: 200, breath: 100, moodId: null };

const playRoadAndFight = (seed: number) => {
	const run = { unlocks: { roads: 0, barracks: 0, workshop: 0, stair: 0 }, stock: { soldiers: 40 }, visitor: ARRIVED };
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

		const results = Array.from({ length: 6 }, (_, seed) => {
			const { rooms, stock } = playRoadAndFight(seed).run;
			return JSON.stringify({ rooms, iron: stock.iron });
		});

		expect(new Set(results).size).toBeGreaterThan(1);
	});

	it("returns the same state in one long step as in many short ones", () => {
		expect.hasAssertions();

		const game = buildGame({
			run: {
				unlocks: { roads: 0, suspicion: 0, workshop: 0, "material:iron": 0 },
				officers: { ruda: 0, omu: 60 },
				repeats: { "road:quarry": true, "make:arms": true },
				stock: { embers: 45, soldiers: 15 },
			},
		});
		let stepped = game;
		for (let step = 0; step < 600; step++) stepped = advanceGame(stepped, 0.2);

		expect({ ...stepped, pending: 0 }).toStrictEqual({ ...advanceGame(game, 120), pending: 0 });
	});

	it("returns the same state in one long step as in many short ones when a story opens on the way", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { lost: 2900, stock: { soldiers: 1 } }, legacy: { announced: {} } });
		let stepped = game;
		for (let step = 0; step < 100; step++) stepped = advanceGame(stepped, 0.1);
		const long = advanceGame(game, 10.1);

		expect(long.moments).toStrictEqual([{ kind: "unlock", unlockId: "barracks" }]);
		expect(stepped).toStrictEqual(long);
	});

	it("runs as many ticks for 0.6 s as for three steps of 0.2 s", () => {
		expect.hasAssertions();

		const stepped = advanceGame(advanceGame(advanceGame(buildGame(), 0.2), 0.2), 0.2);

		expect(advanceGame(buildGame(), 0.6).run.seconds).toBe(stepped.run.seconds);
	});

	it("moves nothing while a moment is open", () => {
		expect.hasAssertions();

		const run = {
			stock: { soldiers: 8 },
			journeys: [{ id: "quarry", remaining: 5, duration: 30 }],
			crafts: [{ id: "arms", remaining: 5, duration: 14 }],
			visitor: { ...ARRIVED, remaining: 50 },
			unlocks: { suspicion: 0, stair: 0 },
			rests: { slip: 5 },
		};
		const game = buildGame({ run, moments: [{ kind: "opening" }] });

		expect(advanceGame(game, 10)).toBe(game);
	});

	it("stops the clock at the moment that opens", () => {
		expect.hasAssertions();

		const visitor = { ...ARRIVED, remaining: 2 };
		const game = advanceGame(buildGame({ run: { unlocks: { stair: 0 }, visitor, stock: { soldiers: 2 } } }), 60);

		expect(game.moments).toStrictEqual([{ kind: "arrival" }]);
		expect(game.run.seconds).toBeCloseTo(2, 0);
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

		expect(creditTimeAway(buildGame({ run: { stock: { soldiers: 8 } } }), 60).run.stock.embers).toBe(60);
	});

	it("credits no more than fits the brazier", () => {
		expect.hasAssertions();

		expect(creditTimeAway(buildGame({ run: { stock: { soldiers: 8 } } }), 6000).run).toMatchObject({
			gathered: 100,
			stock: { embers: 100 },
		});
	});

	it("says that embers have collected only when some have", () => {
		expect.hasAssertions();

		const run = { stock: { soldiers: 8 } };
		const nodOff = (embers: number) => creditTimeAway(buildGame({ run: { stock: { ...run.stock, embers } } }), 600).messages;

		expect(nodOff(0).map(({ text }) => text)).toStrictEqual([expect.stringContaining("You nodded off")]);
		expect(nodOff(100)).toStrictEqual([]);
	});

	it("credits nothing while a moment is open", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { stock: { soldiers: 8 } }, moments: [{ kind: "opening" }] });

		expect(creditTimeAway(game, 60)).toBe(game);
	});

	it("credits two hours at most over several calls in a row", () => {
		expect.hasAssertions();

		let game = buildGame({ run: { stock: { soldiers: 1 }, levels: { brazier: 10 } } });
		for (let minute = 0; minute < 300; minute++) game = creditTimeAway(game, 60);

		expect(game.run.stock.embers).toBeCloseTo(900);
	});

	it("credits time again once the player has acted", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { stock: { soldiers: 1 } }, awaySeconds: 7200 }), "sigh");

		expect(creditTimeAway(game, 60).run.stock.embers).toBeCloseTo(8.5);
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
