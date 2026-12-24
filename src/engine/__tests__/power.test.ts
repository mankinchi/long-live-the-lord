import { describe, expect, it } from "vitest";
import { MILESTONES } from "#/content/power.ts";
import { getEmberIncome, getEmberValue, getFullPower, getMilestoneLoss, getPower, getReach } from "#/engine/formulas.ts";
import { advanceGame, creditTimeAway, getGameView, performAction } from "#/engine/game.ts";
import type { Game } from "#/engine/state.ts";
import { buildGame } from "./buildGame.ts";

const FULL = 1_000_000_000_000;

const describeNext = (unlocks: Record<string, number>) =>
	getGameView(buildGame({ run: { lost: 150_000, unlocks } })).power.milestone!.detail;

const describeAt = (lost: number) => getGameView(buildGame({ run: { lost, unlocks: { stair: 0 } } })).power.milestone!.detail;

describe("getEmberValue", () => {
	it("returns 10 however much power is gone", () => {
		expect.hasAssertions();

		expect(getEmberValue(buildGame())).toBe(10);
		expect(getEmberValue(buildGame({ run: { lost: 10_000_000_000 } }))).toBe(10);
	});

	it("returns 1.4 times as much once the crown is left in its box", () => {
		expect.hasAssertions();

		expect(getEmberValue(buildGame({ run: { levels: { crown: 1 } } }))).toBe(14);
	});
});

describe("getPower", () => {
	it("returns a whole number, never less than is left", () => {
		expect.hasAssertions();

		expect(getPower(buildGame({ run: { lost: 0.4 } }))).toBe(FULL);
		expect(getPower(buildGame({ run: { lost: FULL - 0.4 } }))).toBe(1);
	});
});

describe("performAction", () => {
	it("takes 10 power for the first sigh and 10 for the last", () => {
		expect.hasAssertions();

		expect(getPower(performAction(buildGame(), "sigh"))).toBe(FULL - 10);
		expect(getPower(performAction(buildGame({ run: { lost: FULL - 10 } }), "sigh"))).toBe(0);
	});

	it("takes the same power for an ember that doesn't fit the brazier", () => {
		expect.hasAssertions();

		const { run } = performAction(buildGame({ run: { stock: { embers: 98 } } }), "sigh", 5);

		expect(run).toMatchObject({ lost: 50, gathered: 5, stock: { embers: 100 } });
	});

	it("takes no power for embers spent", () => {
		expect.hasAssertions();

		expect(performAction(buildGame({ run: { unlocks: { barracks: 0 }, stock: { embers: 10 } } }), "train").run.lost).toBe(0);
	});

	it("piles up embers that are knocked out of him all at once", () => {
		expect.hasAssertions();

		const run = { stock: { embers: 90, soldiers: 20 } };
		const game = performAction(buildGame({ run, moments: [{ kind: "scene", sceneId: "wedding" }] }), "scene:wedding:present");

		expect(game.run).toMatchObject({ gathered: 600, stock: { embers: 690 } });
	});

	it("leaves no less than nothing", () => {
		expect.hasAssertions();

		expect(getPower(performAction(buildGame({ run: { lost: FULL - 1 } }), "sigh", 50))).toBe(0);
	});
});

// checks that ten seconds of play take exactly what the view says ten seconds take
const assertLossFollowsEmbers = (game: Game) => {
	const { amount, perSecond } = getGameView(game).power;
	const income = getEmberIncome(game);

	expect(perSecond.toNumber()).toBeCloseTo(-income * getEmberValue(game));
	expect(getGameView(advanceGame(game, 10)).power.amount.toNumber()).toBeCloseTo(amount.toNumber() + perSecond.toNumber() * 10, -1);
};

describe("getGameView", () => {
	it("shows a loss each second of the embers gained times the power in an ember", () => {
		expect.hasAssertions();

		assertLossFollowsEmbers(buildGame({ run: { stock: { soldiers: 16 } } }));
		assertLossFollowsEmbers(buildGame({ run: { stock: { soldiers: 16 }, levels: { crown: 1 }, officers: { omu: 0 } } }));
	});

	it("shows the same loss each second while the brazier is full", () => {
		expect.hasAssertions();

		assertLossFollowsEmbers(buildGame({ run: { stock: { soldiers: 16, embers: 100 } } }));
	});

	it("shows a full brazier in the hint and the throne", () => {
		expect.hasAssertions();

		const { resources, panels } = getGameView(buildGame({ run: { stock: { embers: 100 } } }));

		expect(resources[0]!.hint).toContain("blow out of the window");
		expect(panels[0]!.intro).toContain("blow out of the window");
	});

	it("promises nothing more at the throne once his power is 0", () => {
		expect.hasAssertions();

		const { intro } = getGameView(buildGame({ run: { lost: FULL } })).panels[0]!;

		expect(intro).toContain("It isn't time yet.");
		expect(intro).not.toContain("Once your power is 0");
	});

	it("shows whole power, never less than is left", () => {
		expect.hasAssertions();

		expect(getGameView(buildGame({ run: { lost: 0.4 } })).power.amount.toNumber()).toBe(FULL);
	});

	it("shows how much closer the next milestone lets visitors get, once there are any", () => {
		expect.hasAssertions();

		expect(describeNext({})).not.toContain("Visitors");
		expect(describeNext({ stair: 0 })).toContain("Visitors will be able to get 45% of the way to killing you.");
	});

	it("says nothing about how near visitors can get at the last milestone", () => {
		expect.hasAssertions();

		expect(describeAt(FULL * 0.3)).toContain("the last step needs your power to be 0");
		expect(describeAt(FULL * 0.6)).toBe("At 0 power, there will be nothing left to protect you.");
	});

	it("shows what the game is about, and how near he has come to it", () => {
		expect.hasAssertions();

		expect(getGameView(buildGame()).goal).toStrictEqual({ text: "Lose a fight, to somebody who deserves to win it", progress: 0 });
		expect(getGameView(buildGame({ legacy: { closest: 0.47 } })).goal).toStrictEqual({
			text: "Lose a fight. The closest anyone has come is 47%",
			progress: 0.47,
		});
	});

	it("shows the way from the last milestone to the next", () => {
		expect.hasAssertions();

		const { milestone } = getGameView(buildGame({ run: { lost: 1400 } })).power;

		expect(milestone).toMatchObject({ title: "A bad back", progress: 0.5 });
		expect(milestone!.detail).toContain("At 999,999,997,500 power,");
	});
});

describe("advanceGame", () => {
	it("says once that a full brazier wastes embers", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { stock: { soldiers: 4, embers: 100 } } }), 5);

		expect(game.messages.filter(({ text }) => text.startsWith("The brazier is full"))).toHaveLength(1);
	});

	it("tells the news of a milestone when it is passed", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { lost: 9_999_999, stock: { soldiers: 4 } }, legacy: { scenes: { mirror: 1 } } }), 1);

		expect(game.messages.map(({ text }) => text)).toContain(
			"You found a grey hair and showed it to everyone. Every sigh gives 1.5 times as many embers.",
		);
	});
});

describe("creditTimeAway", () => {
	it("takes power for exactly the embers it credits", () => {
		expect.hasAssertions();

		const { run } = creditTimeAway(buildGame({ run: { stock: { soldiers: 4 } } }), 60);

		expect(run).toMatchObject({ lost: 300, stock: { embers: 30 } });
	});
});

describe("getReach", () => {
	it("returns 20% from the start, and 5% more for every milestone passed", () => {
		expect.hasAssertions();

		expect(getReach(buildGame())).toBeCloseTo(0.2);
		expect(getReach(buildGame({ run: { lost: 150_000 } }))).toBeCloseTo(0.4);
	});

	it("returns no more than 95% while he can't lose", () => {
		expect.hasAssertions();

		expect(getReach(buildGame({ run: { lost: FULL } }))).toBe(0.95);
	});
});

describe("getFullPower", () => {
	it("returns five times as much after each reset", () => {
		expect.hasAssertions();

		expect(getFullPower(buildGame())).toBe(1_000_000_000_000);
		expect(getFullPower(buildGame({ legacy: { resets: 2 } }))).toBe(25_000_000_000_000);
	});
});

describe("MILESTONES", () => {
	it("stands in the order he passes them, in any run", () => {
		expect.hasAssertions();

		for (const resets of [0, 1, 5]) {
			const losses = MILESTONES.map((milestone) => getMilestoneLoss(buildGame({ legacy: { resets } }), milestone));
			expect(losses).toStrictEqual(losses.toSorted((first, second) => first - second));
		}
	});

	it("gives every milestone a short title and either news or a story of its own", () => {
		expect.hasAssertions();

		expect(MILESTONES.filter(({ title }) => title.length > 28)).toStrictEqual([]);
		expect(MILESTONES.filter(({ news }) => !news).map(({ id }) => id)).toStrictEqual([
			"bruise",
			"badHabits",
			"stillGround",
			"rumour",
			"tired",
			"unafraid",
		]);
	});
});
