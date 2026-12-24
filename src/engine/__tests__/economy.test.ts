import { describe, expect, it } from "vitest";
import { getEmberIncome, getSoldierCost, getWeakness } from "#/engine/formulas.ts";
import { advanceGame, getGameView, performAction } from "#/engine/game.ts";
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

	it("leaves the game it was given unchanged", () => {
		expect.hasAssertions();

		const game = buildGame();
		performAction(game, "sigh");

		expect(game.run.stock.embers).toBe(0);
	});

	it("repeats a repeatable action only while it is affordable", () => {
		expect.hasAssertions();

		expect(performAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 25 } } }), "train", 100).run.stock).toMatchObject({
			embers: 3,
			soldiers: 2,
		});
	});

	it("adds no embers beyond the size of the brazier", () => {
		expect.hasAssertions();

		expect(performAction(buildGame({ run: { stock: { embers: 49 } } }), "sigh", 5).run.stock.embers).toBe(50);
	});

	it("counts embers as shed when they are spent on a soldier", () => {
		expect.hasAssertions();

		expect(performAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 10 } } }), "train").run.shed).toBe(10);
	});

	it("counts no embers as shed when they are worked loose", () => {
		expect.hasAssertions();

		expect(performAction(buildGame(), "sigh").run.shed).toBe(0);
	});

	it("takes a surrender only once", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { surrenders: 0 }, stock: { embers: 50 } } }), "surrender:slouch", 2);

		expect(game.run).toMatchObject({ levels: { slouch: 1 }, stock: { embers: 35 } });
	});

	it("returns the same game for a number of times that isn't a positive whole number", () => {
		expect.hasAssertions();

		const game = buildGame();

		expect(performAction(game, "sigh", 1.5)).toBe(game);
		expect(performAction(game, "sigh", 0)).toBe(game);
		expect(performAction(game, "sigh", Number.POSITIVE_INFINITY)).toBe(game);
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

	it("refuses to sigh while sighing is illegal", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { law: "silence" } });

		expect(performAction(game, "sigh")).toBe(game);
	});
});

describe("advanceGame", () => {
	it("trains no soldier for the captain while the brazier has room", () => {
		expect.hasAssertions();

		expect(advanceGame(buildGame({ run: { officers: { ruda: "present" }, stock: { embers: 40 } } }), 2).run.trained).toBe(0);
	});

	it("trains a soldier for the captain once the brazier is full", () => {
		expect.hasAssertions();

		expect(advanceGame(buildGame({ run: { officers: { ruda: "present" }, stock: { embers: 50 } } }), 1.5).run.trained).toBe(1);
	});
});

describe("getGameView", () => {
	it("shows only the throne at the start", () => {
		expect.hasAssertions();

		expect(getGameView(buildGame()).panels.map(({ id }) => id)).toStrictEqual(["throne"]);
	});

	it("shows every panel action as unavailable while a moment waits", () => {
		expect.hasAssertions();

		const view = getGameView(buildGame({ moments: [{ kind: "opening" }] }));

		expect(view.panels.flatMap(({ actions }) => actions.map(({ isAvailable }) => isAvailable))).toStrictEqual([false]);
	});

	it("keeps a surrender on offer after shed power is taken back", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { surrenders: 0 }, levels: { slouch: 1 }, shed: 10, peakShed: 50 } });

		expect(getGameView(game).panels[0]?.actions.map(({ id }) => id)).toStrictEqual(["sigh", "surrender:stance"]);
	});

	it("shows power falling as it is shed", () => {
		expect.hasAssertions();

		expect(getGameView(buildGame({ run: { shed: 9 } })).power.amount.toNumber()).toBe(1e23);
	});
});
