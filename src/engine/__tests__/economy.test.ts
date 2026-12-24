import { describe, expect, it } from "vitest";
import { getEmberIncome, getPowerLost, getSoldierCost, getWeakness } from "#/engine/formulas.ts";
import { advanceGame, performAction } from "#/engine/game.ts";
import { buildGame } from "./buildGame.ts";

describe("getEmberIncome", () => {
	it("returns nothing without soldiers or the steward", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame())).toBe(0);
	});

	it("returns a quarter ember per second for each soldier", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { stock: { soldiers: 8 } } }))).toBe(2);
	});

	it("returns two sighs per second while the steward is present", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { officers: { omu: "present" } } }))).toBe(2);
	});

	it("returns nothing for the steward on leave", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { officers: { omu: "away" } } }))).toBe(0);
	});

	it("returns nothing for the present steward while sighing is illegal", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { officers: { omu: "present" }, law: "silence" } }))).toBe(0);
	});

	it("returns 20% more for each time the barracks were wrecked", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { stock: { soldiers: 4 }, rooms: { barracks: 2 } } }))).toBeCloseTo(1.44);
	});
});

describe("getSoldierCost", () => {
	it("returns 13% more for each soldier at home", () => {
		expect.hasAssertions();

		expect(getSoldierCost(buildGame())).toBe(10);
		expect(getSoldierCost(buildGame({ run: { stock: { soldiers: 10 } } }))).toBe(34);
	});
});

describe("getWeakness", () => {
	it("returns one twenty-fourth for each tenfold of power shed", () => {
		expect.hasAssertions();

		expect(getWeakness(buildGame({ run: { shed: 999_999 } }))).toBeCloseTo(0.25);
	});
});

describe("performAction", () => {
	it("returns the same game for an unknown action", () => {
		expect.hasAssertions();

		const game = buildGame();

		expect(performAction(game, "nothing")).toBe(game);
	});

	it("returns the same game for an action the player can't afford", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 9 } } });

		expect(performAction(game, "train")).toBe(game);
	});

	it("returns the same game for a number of times that isn't a positive whole number", () => {
		expect.hasAssertions();

		const game = buildGame();

		expect(performAction(game, "sigh", 1.5)).toBe(game);
		expect(performAction(game, "sigh", 0)).toBe(game);
		expect(performAction(game, "sigh", Number.POSITIVE_INFINITY)).toBe(game);
	});

	it("leaves the game it was given unchanged", () => {
		expect.hasAssertions();

		const game = buildGame();
		performAction(game, "sigh");

		expect(game.run.stock.embers).toBe(0);
	});

	it("repeats an action 1,000 times at most", () => {
		expect.hasAssertions();

		expect(performAction(buildGame(), "sigh", 1e9).run.gathered).toBe(1000);
	});

	it("takes no panel action while a moment waits", () => {
		expect.hasAssertions();

		const game = buildGame({ moments: [{ kind: "opening" }] });

		expect(performAction(game, "sigh")).toBe(game);
	});

	it("buys nothing when the whole amount can't be paid for", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 60 } } });

		expect(performAction(game, "train", 5)).toBe(game);
	});

	it("adds no embers beyond the size of the brazier", () => {
		expect.hasAssertions();

		expect(performAction(buildGame({ run: { stock: { embers: 49 } } }), "sigh", 5).run.stock.embers).toBe(50);
	});

	it("sheds power for the embers that fit the brazier", () => {
		expect.hasAssertions();

		expect(performAction(buildGame({ run: { stock: { embers: 47 } } }), "sigh", 5).run.shed).toBe(3);
	});

	it("sheds no power for embers spent", () => {
		expect.hasAssertions();

		expect(performAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 10 } } }), "train").run.shed).toBe(0);
	});

	it("carries out a piece of sabotage only once", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { sabotage: 0 }, stock: { embers: 50 } } }), "sabotage:slouch", 2);

		expect(game.run).toMatchObject({ levels: { slouch: 1 }, stock: { embers: 35 } });
	});

	it("refuses to sigh while sighing is illegal", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { law: "silence" } });

		expect(performAction(game, "sigh")).toBe(game);
	});
});

describe("getPowerLost", () => {
	it("returns half of all his power for the first ember", () => {
		expect.hasAssertions();

		expect(getPowerLost(buildGame(), 1)).toBe(5e23);
	});

	it("returns less than all his power however many embers come loose", () => {
		expect.hasAssertions();

		expect(getPowerLost(buildGame(), 1e9)).toBeLessThan(1e24);
	});
});

describe("advanceGame", () => {
	it("spends nothing from the brazier on the captain's recruits", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { officers: { ruda: "present" }, stock: { embers: 50, soldiers: 8 } } }), 20);

		expect(game.run.stock).toMatchObject({ embers: 50, soldiers: 9 });
	});

	it("trains no soldier for the captain while the brazier has room", () => {
		expect.hasAssertions();

		expect(advanceGame(buildGame({ run: { officers: { ruda: "present" }, stock: { soldiers: 8 } } }), 20).run.trained).toBe(0);
	});

	it("sheds power for the embers the captain puts aside", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { officers: { ruda: "present" }, stock: { embers: 50, soldiers: 8 } } }), 5);

		expect(game.run.shed).toBeCloseTo(10);
	});

	it("sheds no power into a full brazier without the captain", () => {
		expect.hasAssertions();

		expect(advanceGame(buildGame({ run: { stock: { embers: 50, soldiers: 8 } } }), 5).run.shed).toBe(0);
	});
});
