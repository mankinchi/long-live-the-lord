import { describe, expect, it } from "vitest";
import { getSuspicionGrowth } from "#/engine/formulas.ts";
import { advanceGame, getGameView, performAction } from "#/engine/game.ts";
import { getLessonsEarned } from "#/engine/systems/lessons.ts";
import { buildGame } from "./buildGame.ts";

describe("getSuspicionGrowth", () => {
	it("returns nothing before the first fight", () => {
		expect.hasAssertions();

		expect(getSuspicionGrowth(buildGame())).toBe(0);
	});

	it("returns more while an officer is present than on leave", () => {
		expect.hasAssertions();

		const present = getSuspicionGrowth(buildGame({ run: { unlocks: { suspicion: 0 }, officers: { ishe: "present" } } }));

		expect(present).toBeGreaterThan(getSuspicionGrowth(buildGame({ run: { unlocks: { suspicion: 0 }, officers: { ishe: "away" } } })));
	});

	it("returns more as the lord weakens", () => {
		expect.hasAssertions();

		const weak = getSuspicionGrowth(buildGame({ run: { unlocks: { suspicion: 0 }, shed: 1e6 } }));

		expect(weak).toBeGreaterThan(getSuspicionGrowth(buildGame({ run: { unlocks: { suspicion: 0 } } })));
	});
});

describe("getLessonsEarned", () => {
	it("returns three lessons for a run in which nothing happened", () => {
		expect.hasAssertions();

		expect(getLessonsEarned(buildGame())).toBe(3);
	});

	it("returns one more for each different room wrecked", () => {
		expect.hasAssertions();

		expect(getLessonsEarned(buildGame({ run: { rooms: { library: 3, kitchens: 1 } } }))).toBe(5);
	});
});

describe("performAction", () => {
	it("calls an officer back for nothing", () => {
		expect.hasAssertions();

		expect(performAction(buildGame({ run: { unlocks: { court: 0 }, officers: { omu: "away" } } }), "officer:omu").run).toMatchObject({
			officers: { omu: "present" },
			stock: { embers: 0 },
		});
	});

	it("replaces the standing law", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { laws: 0 }, law: "silence", stock: { paper: 5 } } });

		expect(performAction(game, "law:gleaning").run).toMatchObject({ law: "gleaning", stock: { paper: 0 } });
	});

	it("takes back shed power for a roar", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { court: 0, appearances: 0 }, shed: 100, stock: { embers: 60 } } });

		expect(performAction(game, "appear:roar").run.shed).toBe(40);
	});

	it("refuses a second roar while the court still trembles", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { court: 0, appearances: 0 }, rests: { "appear:roar": 5 }, stock: { embers: 1000 } } });

		expect(performAction(game, "appear:roar")).toBe(game);
	});

	it("starts a new run with the lessons kept", () => {
		expect.hasAssertions();

		const game = buildGame({
			run: { shed: 1e6, stock: { embers: 40, soldiers: 9 }, levels: { slouch: 1 } },
			moments: [{ kind: "reckoning" }],
		});

		const next = performAction(game, "terror:weather");

		expect(next.run).toStrictEqual(buildGame().run);
		expect(next.legacy).toMatchObject({ resets: 1, lessons: 11, terror: "weather" });
	});

	it("keeps half as many lessons again after a year of poetry", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { shed: 1e6 }, moments: [{ kind: "reckoning" }] });

		expect(performAction(game, "terror:poetry").legacy.lessons).toBe(17);
	});

	it("keeps the heirs through a reset", () => {
		expect.hasAssertions();

		const families = {
			varo: { generation: 4, experience: 2 },
			sanni: { generation: 0, experience: 0 },
			bell: { generation: 0, experience: 0 },
		};
		const game = buildGame({ legacy: { families }, moments: [{ kind: "reckoning" }] });

		expect(performAction(game, "terror:weather").legacy.families).toStrictEqual(families);
	});

	it("spends lessons on a lesson", () => {
		expect.hasAssertions();

		const game = buildGame({ legacy: { resets: 1, lessons: 5 } });

		expect(performAction(game, "lesson:oldFaces")).toMatchObject({
			legacy: { lessons: 2, levels: { oldFaces: 1 } },
			run: { stock: { soldiers: 10 } },
		});
	});

	it("refuses a lesson that costs more than the lessons held", () => {
		expect.hasAssertions();

		const game = buildGame({ legacy: { resets: 1, lessons: 2 } });

		expect(performAction(game, "lesson:oldFaces")).toBe(game);
	});

	it("applies the answer given in a scene", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { suspicion: 0.5 }, moments: [{ kind: "scene", sceneId: "wedding" }] });

		expect(performAction(game, "scene:wedding:attend")).toMatchObject({ run: { stock: { soldiers: 8 }, suspicion: 0.54 }, moments: [] });
	});
});

describe("advanceGame", () => {
	it("opens the reckoning at full suspicion", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { unlocks: { suspicion: 0 }, suspicion: 1 } }), 0.3);

		expect(getGameView(game).moment?.kind).toBe("reckoning");
	});

	it("holds suspicion still while a moment waits", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { suspicion: 0 }, suspicion: 0.4 }, moments: [{ kind: "opening" }] });

		expect(advanceGame(game, 100).run.suspicion).toBe(0.4);
	});

	it("opens a scene once its time has come", () => {
		expect.hasAssertions();

		expect(advanceGame(buildGame({ run: { peakShed: 60_000 } }), 1).moments).toStrictEqual([{ kind: "scene", sceneId: "mirror" }]);
	});

	it("plays a scene only once", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { peakShed: 60_000 }, legacy: { scenes: { mirror: 1 } } });

		expect(advanceGame(game, 1).moments).toStrictEqual([]);
	});
});
