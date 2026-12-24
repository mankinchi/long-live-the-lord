import { describe, expect, it } from "vitest";
import { RECIPES } from "#/content/recipes.ts";
import { UNLOCKS } from "#/content/unlocks.ts";
import { UPGRADES } from "#/content/upgrades.ts";
import { getGameView, performAction } from "#/engine/game.ts";
import type { Game } from "#/engine/state.ts";
import type { BuyAmount } from "#/engine/view.ts";
import { buildGame } from "./buildGame.ts";

const ALL_UNLOCKED = Object.fromEntries(UNLOCKS.map(({ id }) => [id, 0]));

const listActions = (game: Game, amount?: BuyAmount) => getGameView(game, amount).panels.flatMap(({ actions }) => actions);

const findAction = (game: Game, id: string, amount?: BuyAmount) => listActions(game, amount).find((action) => action.id === id)!;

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

		expect(listActions(buildGame({ moments: [{ kind: "opening" }] })).map(({ isAvailable }) => isAvailable)).toStrictEqual([false]);
	});

	it("shows the next step of a chain, and the one after it as still to come", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { sabotage: 0 }, levels: { slouch: 1 }, stock: { embers: 1e6 } } });
		const steps = listActions(game).filter(({ group }) => group === "Sabotage: sigh harder");

		expect(steps.map(({ id, isAvailable, blockedReason }) => ({ id, isAvailable, blockedReason }))).toStrictEqual([
			{ id: "upgrade:sighAloud", isAvailable: true, blockedReason: undefined },
			{ id: "upgrade:openWindow", isAvailable: false, blockedReason: 'Comes after "Sigh out loud"' },
		]);
	});

	it("shows no amount for a clicking action", () => {
		expect.hasAssertions();

		expect(findAction(buildGame(), "sigh", 10).buyTimes).toBeUndefined();
	});

	it("shows no amount for sabotage bought once", () => {
		expect.hasAssertions();

		expect(findAction(buildGame({ run: { unlocks: { sabotage: 0 } } }), "upgrade:slouch", 10).buyTimes).toBeUndefined();
	});

	it("shows the price of five soldiers when buying five", () => {
		expect.hasAssertions();

		const action = findAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 50 } } }), "train", 5);

		expect(action.buyTimes).toBe(5);
		expect(action.costs[0]!.amount.toNumber()).toBe(58);
		expect(action.isAvailable).toBe(false);
	});

	it("shows only as many soldiers as there are beds when buying ten", () => {
		expect.hasAssertions();

		const action = findAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 1000, soldiers: 17 } } }), "train", 10);

		expect(action).toMatchObject({ buyTimes: 3, owned: 17, limit: 20, isAvailable: true });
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

	it("shows no price and a reason once every bed is taken", () => {
		expect.hasAssertions();

		const action = findAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 1000, soldiers: 20 } } }), "train", 5);

		expect(action).toMatchObject({ costs: [], blockedReason: "Every bed is taken. Build another bunkhouse", isAvailable: false });
	});

	it("shows costs and gains that match what buying does", () => {
		expect.hasAssertions();

		const game = buildGame({
			run: { unlocks: { barracks: 0, veterans: 0 }, stock: { embers: 90_000, soldiers: 5 }, levels: { brazier: 10, bunks: 2 } },
		});

		assertPromiseIsKept(game, "train", 1);
		assertPromiseIsKept(game, "train", 10);
		assertPromiseIsKept(game, "veteran", 5);
		assertPromiseIsKept(game, "upgrade:brazier", 1);
	});

	it("shows the totals sabotage changes, for one soldier and for all of them", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { sabotage: 0, barracks: 0 }, stock: { soldiers: 8 } } });
		const gains = findAction(game, "upgrade:stance").gains!;

		expect(gains.map(({ label, from, to }) => [label, from.toNumber(), to.toNumber()])).toStrictEqual([
			["Embers a second from each soldier", 0.5, 0.8],
			["Embers a second, in all", 4, 6.4],
		]);
	});

	it("shows percentages from 0 to 100", () => {
		expect.hasAssertions();

		const run = { unlocks: { court: 0, appearances: 0, suspicion: 0, "material:iron": 0 }, suspicion: 0.5, stock: { iron: 15 } };
		const [gain] = findAction(buildGame({ run }), "appear:sharpen").gains!;

		expect([gain!.from.toNumber(), gain!.to.toNumber()]).toStrictEqual([50, 45]);
	});

	it("leaves suspicion out of an officer's gains before it is known", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { court: 0 } } });

		expect(findAction(game, "officer:omu").gains!.map(({ label }) => label)).toStrictEqual(["Embers a second, in all"]);
	});

	it("shows a limit for every resource", () => {
		expect.hasAssertions();

		const { resources } = getGameView(buildGame({ run: { unlocks: ALL_UNLOCKED } }));

		expect(resources.map(({ id, limit }) => [id, limit!.toNumber()])).toStrictEqual([
			["embers", 100],
			["soldiers", 20],
			["veterans", 10],
			["iron", 40],
			["moonwort", 40],
			["paper", 40],
		]);
	});

	it("shows no resource before its story has been told", () => {
		expect.hasAssertions();

		expect(getGameView(buildGame({ run: { stock: { iron: 5 } } })).resources.map(({ id }) => id)).toStrictEqual(["embers"]);
	});

	it("says what every number on a card counts, and what its most is", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 1, remaining: 50, duration: 100, breath: 100, moodId: null };
		const game = buildGame({ run: { unlocks: ALL_UNLOCKED, visitor }, legacy: { resets: 1, lessons: 9 } });
		const counted = listActions(game).filter(({ owned }) => owned !== undefined);

		expect(counted.length).toBeGreaterThan(15);
		expect(counted.filter(({ ownedLabel, limit }) => !ownedLabel || limit === undefined).map(({ id }) => id)).toStrictEqual([]);
	});

	it("shows what the next one changes on every card with levels", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: ALL_UNLOCKED, officers: { omu: 0 }, stock: { soldiers: 9, veterans: 2 } } });
		const levelled = [
			...UPGRADES.filter(({ limit }) => limit > 1).map(({ id }) => `upgrade:${id}`),
			...RECIPES.map(({ id }) => `make:${id}`),
		];

		expect(levelled.filter((id) => !findAction(game, id).gains)).toStrictEqual([]);
	});

	it("shows what every other upgrade changes, or says it in words", () => {
		expect.hasAssertions();

		const run = { unlocks: ALL_UNLOCKED, officers: { omu: 0 }, stock: { soldiers: 9, veterans: 2 } };
		const levels = Object.fromEntries(UPGRADES.map(({ id }) => [id, 1]));
		const silent = UPGRADES.filter(({ limit }) => limit === 1).filter(({ id }) => {
			const { [id]: _, ...others } = levels;
			const { gains, effect } = findAction(buildGame({ run: { ...run, levels: others } }), `upgrade:${id}`);
			return !gains && !effect;
		});

		expect(silent.map(({ id }) => id)).toStrictEqual([]);
	});

	it("shows a rumour only once the thing it speaks of is known", () => {
		expect.hasAssertions();

		expect(getGameView(buildGame()).rumour).toBeUndefined();
		expect(getGameView(buildGame({ run: { unlocks: { "material:paper": 0 } } })).rumour).toContain("a little more paper");
	});
});
