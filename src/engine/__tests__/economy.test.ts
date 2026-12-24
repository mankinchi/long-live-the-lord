import { describe, expect, it } from "vitest";
import {
	MOST_SOLDIERS,
	getEmberIncome,
	getLimit,
	getSighYield,
	getSoldierCost,
	getSoldierWorth,
	getVeteranWorth,
} from "#/engine/formulas.ts";
import { advanceGame, getGameView, performAction } from "#/engine/game.ts";
import { buildGame } from "./buildGame.ts";

const getReason = (bunks: number, soldiers: number) =>
	getGameView(buildGame({ run: { unlocks: { barracks: 0 }, levels: { bunks }, stock: { soldiers } } }))
		.panels.find(({ id }) => id === "barracks")!
		.actions.find(({ id }) => id === "train")!.blockedReason;

describe("getSighYield", () => {
	it("returns 1% more for each arrow that has hit him, up to 60", () => {
		expect.hasAssertions();

		expect(getSighYield(buildGame({ run: { holes: 10 } }))).toBeCloseTo(1.1);
		expect(getSighYield(buildGame({ run: { holes: 500 } }))).toBeCloseTo(1.6);
	});
});

describe("getSoldierWorth", () => {
	it("returns 1% more for each bruise", () => {
		expect.hasAssertions();

		expect(getSoldierWorth(buildGame({ run: { bruises: 10 } }))).toBeCloseTo(0.55);
	});

	it("returns 1.2 times as much for each memory that has come back to him", () => {
		expect.hasAssertions();

		expect(getSoldierWorth(buildGame({ legacy: { memories: { "memory:road": 1, "memory:lunch": 1 } } }))).toBeCloseTo(0.72);
	});

	it("returns 8% more for each rack of real swords", () => {
		expect.hasAssertions();

		expect(getSoldierWorth(buildGame({ run: { levels: { arms: 2 } } }))).toBeCloseTo(0.5832);
	});

	it("returns 15% more for each time the barracks were wrecked", () => {
		expect.hasAssertions();

		expect(getSoldierWorth(buildGame({ run: { rooms: { barracks: 2 } } }))).toBeCloseTo(0.66125);
	});
});

describe("getVeteranWorth", () => {
	it("returns six times what a soldier is worth", () => {
		expect.hasAssertions();

		expect(getVeteranWorth(buildGame({ run: { levels: { stance: 1 } } }))).toBeCloseTo(4.8);
	});

	it("returns half as much again under the general", () => {
		expect.hasAssertions();

		expect(getVeteranWorth(buildGame({ run: { levels: { general: 1 } } }))).toBeCloseTo(4.5);
	});
});

describe("getEmberIncome", () => {
	it("returns nothing without soldiers or the steward", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame())).toBe(0);
	});

	it("returns half an ember per second for each soldier and three for each veteran", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { stock: { soldiers: 8, veterans: 2 } } }))).toBe(10);
	});

	it("returns a fifth less from soldiers on their day off", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { stock: { soldiers: 8 }, isResting: true } }))).toBeCloseTo(3.2);
	});

	it("returns four sighs per second while the steward is present", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { officers: { omu: 0 } } }))).toBe(4);
	});

	it("returns nothing for the steward on leave", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { officers: { omu: 90 } } }))).toBe(0);
	});

	it("returns nothing for the present steward while sighing is illegal", () => {
		expect.hasAssertions();

		expect(getEmberIncome(buildGame({ run: { officers: { omu: 0 }, law: "silence" } }))).toBe(0);
	});
});

describe("getSoldierCost", () => {
	it("returns 6% more for each soldier at home", () => {
		expect.hasAssertions();

		expect(getSoldierCost(buildGame())).toBe(10);
		expect(getSoldierCost(buildGame({ run: { stock: { soldiers: 20 } } }))).toBe(33);
	});
});

describe("getLimit", () => {
	it("returns 20 soldiers, and ten more for each bunkhouse", () => {
		expect.hasAssertions();

		expect(getLimit(buildGame(), "soldiers")).toBe(20);
		expect(getLimit(buildGame({ run: { levels: { bunks: 3 } } }), "soldiers")).toBe(50);
	});

	it("returns the most soldiers there can ever be once everything that adds beds is owned", () => {
		expect.hasAssertions();

		const everything = { levels: { bunks: 8, cook: 1, screens: 8 }, rooms: { kitchens: 3 } };

		expect(getLimit(buildGame({ run: everything }), "soldiers")).toBe(MOST_SOLDIERS);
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

	it("buys nothing when the whole amount can't be paid for", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 50 } } });

		expect(performAction(game, "train", 5)).toBe(game);
	});

	it("trains only as many soldiers as there are beds", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 1000, soldiers: 18 } } });

		expect(performAction(game, "train", 10).run.stock.soldiers).toBe(20);
	});

	it("trains nobody when every bed is taken", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 1000, soldiers: 20 } } });

		expect(performAction(game, "train")).toBe(game);
	});

	it("names a remedy for a full yard only while there is one", () => {
		expect.hasAssertions();

		expect(getReason(7, 90)).toBe("Every bed is taken. Build another bunkhouse");
		expect(getReason(8, 100)).toBe("Every bed is taken");
	});

	it("turns a soldier into a veteran for embers", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { barracks: 0, veterans: 0 }, stock: { embers: 4000, soldiers: 5 } } });

		expect(performAction(game, "veteran").run.stock).toMatchObject({ embers: 0, soldiers: 4, veterans: 1 });
	});

	it("makes no veteran without a soldier", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { barracks: 0, veterans: 0 }, stock: { embers: 4000 } } });

		expect(performAction(game, "veteran")).toBe(game);
	});

	it("carries out a piece of sabotage only once", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { sabotage: 0 }, stock: { embers: 90 } } }), "upgrade:slouch", 2);

		expect(game.run).toMatchObject({ levels: { slouch: 1 }, stock: { embers: 30 } });
	});

	it("refuses the second step of a chain before the first", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { sabotage: 0 }, stock: { embers: 1e6 } } });

		expect(performAction(game, "upgrade:sighAloud")).toBe(game);
	});

	it("refuses to sigh while sighing is illegal", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { law: "silence" } });

		expect(performAction(game, "sigh")).toBe(game);
	});
});

describe("getGameView", () => {
	it("shows the drill as busy as the yard is full of the soldiers it could ever hold", () => {
		expect.hasAssertions();

		const { panels } = getGameView(buildGame({ run: { unlocks: { barracks: 0 }, stock: { soldiers: 17 } } }));

		expect(panels.find(({ id }) => id === "barracks")!.activity).toStrictEqual({ kind: "drill", intensity: 17 / MOST_SOLDIERS });
	});
});

describe("advanceGame", () => {
	it("trains a soldier for nothing every five seconds under the captain", () => {
		expect.hasAssertions();

		const { stock } = advanceGame(buildGame({ run: { officers: { ruda: 0 }, recruitWait: 5, stock: { embers: 10 } } }), 11).run;

		expect(stock.soldiers).toBe(2);
		expect(stock.embers).toBeGreaterThanOrEqual(10);
	});

	it("trains nobody under the captain once every bed is taken", () => {
		expect.hasAssertions();

		expect(advanceGame(buildGame({ run: { officers: { ruda: 0 }, stock: { soldiers: 20 } } }), 30).run.stock.soldiers).toBe(20);
	});
});
