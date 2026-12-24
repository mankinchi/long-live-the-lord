import { describe, expect, it } from "vitest";
import { getGameView, performAction } from "#/engine/game.ts";
import type { Visitor } from "#/engine/state.ts";
import { getBlow, getCloseness } from "#/engine/systems/fights.ts";
import { buildGame } from "./buildGame.ts";

const VARO: Visitor = { familyId: "varo", generation: 0, gifts: 0, remaining: 0, duration: 200, breath: 100, moodId: null };
const BELL: Visitor = { ...VARO, familyId: "bell" };
const SANNI: Visitor = { ...VARO, familyId: "sanni" };
// weak enough for anyone to get 90% of the way
const WEAK = { lost: 40_000_000_000 };

const EVERY_ROOM = { gatehouse: 3, barracks: 3, armoury: 3, treasury: 3, library: 3, greatHall: 3, kitchens: 3 };

const getDetail = (visitor: Visitor, unlocks = {}) => {
	const game = buildGame({ run: { unlocks: { stair: 0, ...unlocks }, visitor } });
	return getGameView(game).panels.find(({ id }) => id === "stair")!.visitor!.detail;
};

describe("getCloseness", () => {
	it("returns a Varo's sword over his arm, and more for each present", () => {
		expect.hasAssertions();

		expect(getCloseness(buildGame({ run: WEAK }), VARO)).toBeCloseTo(6 / 30);
		expect(getCloseness(buildGame({ run: WEAK }), { ...VARO, gifts: 2 })).toBeCloseTo(14 / 30);
	});

	it("returns less for a Varo after each fight with one", () => {
		expect.hasAssertions();

		expect(getCloseness(buildGame({ run: { ...WEAK, met: { varo: 1 } } }), VARO)).toBeCloseTo(6 / 36);
	});

	it("returns 5% for every ten breath a monk has left at the door", () => {
		expect.hasAssertions();

		expect(getCloseness(buildGame({ run: WEAK }), { ...BELL, breath: 100 })).toBeCloseTo(0.5);
		expect(getCloseness(buildGame({ run: WEAK }), { ...BELL, breath: 39 })).toBeCloseTo(0.15);
		expect(getCloseness(buildGame({ run: WEAK }), { ...BELL, breath: 9 })).toBe(0);
	});

	it("counts the breath a monk will still lose on the climb while the soldiers work", () => {
		expect.hasAssertions();

		const halfway = { ...BELL, remaining: 100, duration: 200, breath: 60 };

		expect(getCloseness(buildGame({ run: WEAK }), halfway)).toBeCloseTo(0.1);
		expect(getCloseness(buildGame({ run: { ...WEAK, isResting: true } }), halfway)).toBeCloseTo(0.3);
	});

	it("returns more for each tonic, even for a monk with all their breath", () => {
		expect.hasAssertions();

		expect(getCloseness(buildGame({ run: WEAK }), { ...BELL, breath: 20, gifts: 2 })).toBeCloseTo(0.2);
		expect(getCloseness(buildGame({ run: WEAK }), { ...BELL, breath: 100, gifts: 3 })).toBeCloseTo(0.65);
	});

	it("returns a twelfth for each of an archer's arrows that is neither lost, caught nor blocked", () => {
		expect.hasAssertions();

		expect(getCloseness(buildGame({ run: WEAK }), SANNI)).toBeCloseTo(2 / 12);
		expect(getCloseness(buildGame({ run: WEAK }), { ...SANNI, gifts: 3 })).toBeCloseTo(8 / 12);
		expect(getCloseness(buildGame({ run: { ...WEAK, levels: { badLight: 1 } } }), { ...SANNI, gifts: 3 })).toBeCloseTo(9 / 12);
	});

	it("returns two arrows fewer for each officer who isn't on leave", () => {
		expect.hasAssertions();

		const archer = { ...SANNI, gifts: 3 };

		expect(getCloseness(buildGame({ run: { ...WEAK, officers: { omu: 0, ruda: 0 } } }), archer)).toBeCloseTo(4 / 12);
		expect(getCloseness(buildGame({ run: { ...WEAK, officers: { omu: 60, ruda: 60 } } }), archer)).toBeCloseTo(8 / 12);
	});

	it("counts an officer whose leave will be over before the archer is at the door", () => {
		expect.hasAssertions();

		const archer = { ...SANNI, gifts: 3, remaining: 60 };

		expect(getCloseness(buildGame({ run: { ...WEAK, officers: { omu: 60 } } }), archer)).toBeCloseTo(6 / 12);
		expect(getCloseness(buildGame({ run: { ...WEAK, officers: { omu: 61 } } }), archer)).toBeCloseTo(8 / 12);
	});

	it("returns more for a family that has been shown how to beat him, whether or not an arrow hits", () => {
		expect.hasAssertions();

		const record = { generation: 0, experience: 20, spared: 1 };
		const game = buildGame({ run: { ...WEAK, officers: { omu: 0 } }, legacy: { families: { varo: record, bell: record, sanni: record } } });

		expect(getCloseness(game, VARO)).toBeCloseTo(0.4);
		expect(getCloseness(game, SANNI)).toBeCloseTo(0.2);
	});

	it("returns no more than his power lets anyone get", () => {
		expect.hasAssertions();

		const swordsman = { ...VARO, gifts: 3 };

		expect(getCloseness(buildGame({ run: { lost: 150_000 } }), swordsman)).toBeCloseTo(0.4);
		expect(getCloseness(buildGame({ run: { lost: 700_000 } }), swordsman)).toBeCloseTo(0.45);
	});
});

describe("getBlow", () => {
	it("returns four times the embers for a visitor who gets twice as close", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { ...WEAK, stock: { soldiers: 1000 } } });

		expect(getBlow(game, { ...BELL, breath: 50 })).toBe(8393);
		expect(getBlow(game, { ...BELL, breath: 100 })).toBe(33_570);
	});

	it("returns twice the embers for a visitor who has brought an audience", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { ...WEAK, stock: { soldiers: 1000 } } });

		expect(getBlow(game, { ...BELL, breath: 100, moodId: "audience" })).toBe(67_139);
	});

	it("returns twice the embers for a Varo with no room left to break", () => {
		expect.hasAssertions();

		const run = { ...WEAK, stock: { soldiers: 1000 }, unlocks: { barracks: 0, workshop: 0 } };

		expect(getBlow(buildGame({ run: { ...run, rooms: EVERY_ROOM } }), VARO)).toBe(
			getBlow(buildGame({ run: { ...run, rooms: { ...EVERY_ROOM, armoury: 2 } } }), VARO) * 2,
		);
	});
});

describe("getGameView", () => {
	it("forecasts on a present's card the embers that the door then gives, with no room left to break", () => {
		expect.hasAssertions();

		const run = {
			...WEAK,
			stock: { soldiers: 1000 },
			unlocks: { stair: 0, barracks: 0, workshop: 0, "material:iron": 0 },
			rooms: EVERY_ROOM,
		};
		const forecast = getGameView(buildGame({ run: { ...run, visitor: { ...VARO, remaining: 100 } } }))
			.panels.flatMap(({ actions }) => actions)
			.find(({ id }) => id === "make:blade")!
			.gains!.find(({ label }) => label === "Embers they will knock out of you")!;
		const answered = performAction(
			buildGame({ run: { ...run, visitor: { ...VARO, gifts: 1 } }, moments: [{ kind: "arrival" }] }),
			"stance:gentle",
		);

		expect(answered.run.gathered).toBe(forecast.to.toNumber());
	});

	it("says at the stair that the time hasn't come, and what is left to do, once his power is 0", () => {
		expect.hasAssertions();

		const run = { lost: 1e12, unlocks: { stair: 0 }, visitor: { ...BELL, remaining: 0, gifts: 3 }, levels: { warmBaths: 1, softBed: 1 } };
		const stair = getGameView(buildGame({ run })).panels.find(({ id }) => id === "stair")!;

		expect(stair.visitor!.detail).toContain(
			"Your power is all gone, and your hand still moves by itself. It isn't time yet. You can still show the families how to beat you, or stop hiding it in the Court and start over with all that you've learned.",
		);
		expect(`${stair.intro} ${stair.visitor!.detail}`).not.toMatch(/any power left|once your power is 0/);
	});

	it("tells the rule of each family's fight in its own numbers", () => {
		expect.hasAssertions();

		expect(getDetail({ ...VARO, remaining: 100 })).toContain(
			"Their sword is 6. Your arm is 30, and every Varo you fight makes your arm 6 stronger.",
		);
		expect(getDetail({ ...BELL, remaining: 100 })).toContain(
			"The soldiers will stop them all the way up. They'll reach your door with 60 breath, enough for 6 rounds.",
		);
		expect(getDetail({ ...SANNI, remaining: 100 })).toContain("6 hit the wrong window. You catch 4");
	});

	it("promises nothing from the next milestone once only the last step is left", () => {
		expect.hasAssertions();

		const run = {
			lost: 1e11,
			unlocks: { stair: 0 },
			met: {},
			levels: { skipPractice: 1, carryTea: 1, ladle: 1 },
			visitor: { ...VARO, gifts: 3, remaining: 50 },
		};
		const { detail } = getGameView(buildGame({ run })).panels.find(({ id }) => id === "stair")!.visitor!;

		expect(detail).toContain("Nobody can get past 95% while you have any power left at all.");
		expect(detail).not.toContain("milestone");
	});

	it("names the officers who will be back before the archer is", () => {
		expect.hasAssertions();

		const visitor = { ...SANNI, gifts: 3, remaining: 100 };
		const getAccount = (omu: number) =>
			getGameView(buildGame({ run: { ...WEAK, unlocks: { stair: 0 }, officers: { omu, ruda: 200 }, visitor } })).panels.find(
				({ id }) => id === "stair",
			)!.visitor!.detail;

		expect(getAccount(90)).toContain("Omu will be back from leave before the archer is at your door.");
		expect(getAccount(110)).not.toContain("back from leave");
	});

	it("says what holds a visitor back when it is his power", () => {
		expect.hasAssertions();

		expect(getDetail({ ...VARO, gifts: 1, remaining: 100 })).toContain(
			"Nobody can get past 20% until you've lost more power. The next milestone lets them get to 25%.",
		);
		expect(getDetail({ ...BELL, breath: 5, remaining: 100 })).not.toContain("Nobody can get past");
	});
});
