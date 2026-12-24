import { describe, expect, it } from "vitest";
import { getGameView, performAction } from "#/engine/game.ts";
import type { Game } from "#/engine/state.ts";
import type { BuyAmount } from "#/engine/view.ts";
import { buildGame } from "./buildGame.ts";

const findAction = (game: Game, id: string, amount?: BuyAmount) =>
	getGameView(game, amount)
		.panels.flatMap(({ actions }) => actions)
		.find((action) => action.id === id)!;

// checks that taking the action gives exactly the totals the view promised
const assertPromiseIsKept = (game: Game, id: string, amount: BuyAmount) => {
	const promised = findAction(game, id, amount);
	const next = performAction(game, id, promised.buyTimes);
	const resourceId = promised.costs[0]!.resourceId as keyof Game["run"]["stock"];

	expect(game.run.stock[resourceId] - next.run.stock[resourceId]).toBeCloseTo(promised.costs[0]!.amount.toNumber());
	expect(findAction(next, id).gains?.[0]?.from.toNumber()).toBeCloseTo(promised.gains![0]!.to.toNumber());
};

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

	it("keeps sabotage on offer after shed power is taken back", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { sabotage: 0 }, levels: { slouch: 1 }, shed: 10, peakShed: 100 } });

		expect(findAction(game, "sabotage:stance")).toBeDefined();
	});

	it("shows no amount for a clicking action", () => {
		expect.hasAssertions();

		expect(findAction(buildGame(), "sigh", 10).buyTimes).toBeUndefined();
	});

	it("shows no amount for sabotage bought once", () => {
		expect.hasAssertions();

		expect(findAction(buildGame({ run: { unlocks: { sabotage: 0 } } }), "sabotage:slouch", 10).buyTimes).toBeUndefined();
	});

	it("shows the price of five soldiers when buying five", () => {
		expect.hasAssertions();

		const action = findAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 50 } } }), "train", 5);

		expect(action.buyTimes).toBe(5);
		expect(action.costs[0]!.amount.toNumber()).toBe(67);
		expect(action.isAvailable).toBe(false);
	});

	it("shows as many soldiers as can be paid for when buying the most", () => {
		expect.hasAssertions();

		const action = findAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 50 } } }), "train", "max");

		expect(action.buyTimes).toBe(4);
		expect(action.isAvailable).toBe(true);
	});

	it("shows one unavailable soldier when buying the most without enough for any", () => {
		expect.hasAssertions();

		const action = findAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 5 } } }), "train", "max");

		expect(action.buyTimes).toBe(1);
		expect(action.isAvailable).toBe(false);
	});

	it("shows costs and gains that match what buying does", () => {
		expect.hasAssertions();

		const game = buildGame({
			run: { unlocks: { barracks: 0, sabotage: 0, habits: 0 }, stock: { embers: 50_000 }, levels: { brazier: 12 } },
		});

		assertPromiseIsKept(game, "train", 1);
		assertPromiseIsKept(game, "train", 10);
		assertPromiseIsKept(game, "brazier", "max");
		assertPromiseIsKept(game, "habit:swordArm", 5);
	});

	it("shows the totals sabotage changes, before and after", () => {
		expect.hasAssertions();

		const game = buildGame({
			run: { unlocks: { sabotage: 0, barracks: 0 }, levels: { slouch: 1 }, peakShed: 100, stock: { soldiers: 8 } },
		});
		const { label, from, to, unit } = findAction(game, "sabotage:stance").gains![0]!;

		expect({ label, from: from.toNumber(), to: to.toNumber(), unit }).toStrictEqual({
			label: "Embers a second",
			from: 2,
			to: 3,
			unit: "perSecond",
		});
	});

	it("shows percentages from 0 to 100", () => {
		expect.hasAssertions();

		const run = { unlocks: { court: 0, appearances: 0, suspicion: 0, "material:iron": 0 }, suspicion: 0.5, stock: { iron: 5 } };
		const [gain] = findAction(buildGame({ run }), "appear:sharpen").gains!;

		expect([gain!.from.toNumber(), gain!.to.toNumber()]).toStrictEqual([50, 44.5]);
	});

	it("leaves suspicion out of an officer's gains before it is known", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { court: 0 }, peakShed: 600 } });

		expect(findAction(game, "officer:omu").gains!.map(({ label }) => label)).toStrictEqual(["Embers a second"]);
	});

	it("shows what lowers the power each second, largest first", () => {
		expect.hasAssertions();

		const { power } = getGameView(buildGame({ run: { shed: 9, stock: { soldiers: 40 }, officers: { omu: "present" } } }));

		expect(power.sources.map(({ label }) => label)).toStrictEqual(["Soldiers knocking embers loose", "Omu sighing for you"]);
		expect(power.sources[0]!.perSecond.toNumber()).toBeCloseTo(-1e24 * (0.1 - 1 / 22) * (10 / 12), -15);
		expect(power.perSecond.toNumber()).toBeCloseTo(-1e24 * (0.1 - 1 / 22), -15);
	});

	it("shows embers drifting home and no fall in power while the brazier is full", () => {
		expect.hasAssertions();

		const { power } = getGameView(buildGame({ run: { stock: { soldiers: 40, embers: 50 } } }));

		expect(power.sources).toHaveLength(2);
		expect(power.perSecond.toNumber()).toBe(0);
	});

	it("shows a loss each second that is smaller than all his power", () => {
		expect.hasAssertions();

		const { power } = getGameView(buildGame({ run: { stock: { soldiers: 40 } } }));

		expect(power.perSecond.abs().toNumber()).toBeLessThan(power.amount.toNumber());
	});

	it("shows no embers drifting home while the captain puts them aside", () => {
		expect.hasAssertions();

		const { power } = getGameView(buildGame({ run: { stock: { soldiers: 40, embers: 50 }, officers: { ruda: "present" } } }));

		expect(power.sources.map(({ label }) => label)).toStrictEqual(["Soldiers knocking embers loose"]);
	});

	it("shows the rumour of what comes next, and skips one that is already on its way", () => {
		expect.hasAssertions();

		expect(getGameView(buildGame()).rumour).toContain("forty people");
		expect(getGameView(buildGame({ run: { gathered: 30 } })).rumour).toContain("sitting up so straight");
	});

	it("keeps a rumour about a fight until there has been one", () => {
		expect.hasAssertions();

		const unlocks = { barracks: 0, sabotage: 0, roads: 0, workshop: 0, stair: 0, suspicion: 0 };

		expect(getGameView(buildGame({ run: { unlocks } })).rumour).toContain("timetable");
		expect(getGameView(buildGame({ run: { unlocks, fights: 1 } })).rumour).toContain("going over the fight");
	});

	it("shows no resource before its story has been told", () => {
		expect.hasAssertions();

		expect(getGameView(buildGame({ run: { stock: { iron: 5 } } })).resources.map(({ id }) => id)).toStrictEqual(["embers"]);
	});
});
