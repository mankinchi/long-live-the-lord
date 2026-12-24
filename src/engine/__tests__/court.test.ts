import { describe, expect, it } from "vitest";
import { getLessonsEarned, getSuspicionGrowth } from "#/engine/formulas.ts";
import { advanceGame, getGameView, performAction } from "#/engine/game.ts";
import { buildGame } from "./buildGame.ts";

const KNOWN = { suspicion: 0 };

const isCourtIdle = (embers: number) =>
	getGameView(buildGame({ run: { unlocks: { court: 0 }, stock: { embers } } })).panels.find(({ id }) => id === "court")!.isIdle;

const getEffect = (terror: string | null) =>
	getGameView(buildGame({ run: { lost: 1e8, unlocks: { court: 0, slip: 0 } }, legacy: { terror } }))
		.panels.find(({ id }) => id === "court")!
		.actions.find(({ id }) => id === "slip")!.effect;

const isLawIdle = (law: string | null, paper: number) =>
	getGameView(buildGame({ run: { unlocks: { laws: 0 }, law, stock: { paper } } })).panels.find(({ id }) => id === "laws")!.isIdle;

const getEffectAfter = (bestCloseness: number) =>
	getGameView(buildGame({ run: { lost: 1e8, bestCloseness, unlocks: { court: 0, slip: 0 } } }))
		.panels.find(({ id }) => id === "court")!
		.actions.find(({ id }) => id === "slip")!.effect;

const getLeave = (unlocks: Record<string, number>) =>
	getGameView(buildGame({ run: { unlocks: { court: 0, ...unlocks }, officers: { omu: 0 } } }))
		.panels.find(({ id }) => id === "court")!
		.actions.find(({ id }) => id === "officer:omu")!;

describe("getSuspicionGrowth", () => {
	it("returns nothing before suspicion is known", () => {
		expect.hasAssertions();

		expect(getSuspicionGrowth(buildGame())).toBe(0);
	});

	it("returns more while an officer is present than on leave", () => {
		expect.hasAssertions();

		const present = getSuspicionGrowth(buildGame({ run: { unlocks: KNOWN, officers: { ishe: 0 } } }));

		expect(present).toBeGreaterThan(getSuspicionGrowth(buildGame({ run: { unlocks: KNOWN, officers: { ishe: 90 } } })));
	});

	it("returns more with every milestone he passes", () => {
		expect.hasAssertions();

		const weak = getSuspicionGrowth(buildGame({ run: { unlocks: KNOWN, lost: 3000 } }));

		expect(weak).toBeGreaterThan(getSuspicionGrowth(buildGame({ run: { unlocks: KNOWN } })));
	});
});

describe("getLessonsEarned", () => {
	it("returns two lessons for a run in which nothing happened", () => {
		expect.hasAssertions();

		expect(getLessonsEarned(buildGame())).toBe(2);
	});

	it("returns one more for each different room wrecked", () => {
		expect.hasAssertions();

		expect(getLessonsEarned(buildGame({ run: { rooms: { library: 3, kitchens: 1 } } }))).toBe(4);
	});
});

describe("performAction", () => {
	it("appoints an officer for embers", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { court: 0 }, stock: { embers: 3500 } } });

		expect(performAction(game, "officer:omu").run).toMatchObject({ officers: { omu: 0 }, stock: { embers: 0 } });
	});

	it("refuses the second officer before the first", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { court: 0 }, stock: { embers: 1e6 } } });

		expect(performAction(game, "officer:ruda")).toBe(game);
	});

	it("sends an officer on leave for four minutes", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { court: 0 }, officers: { omu: 0 } } }), "officer:omu");

		expect(advanceGame(game, 239).run.officers.omu).toBeGreaterThan(0);
		expect(advanceGame(game, 241).run.officers.omu).toBe(0);
	});

	it("replaces the standing law", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { laws: 0 }, law: "silence", stock: { paper: 8 } } });

		expect(performAction(game, "law:gleaning").run).toMatchObject({ law: "gleaning", stock: { paper: 0 } });
	});

	it("takes embers and gives back no power for a roar", () => {
		expect.hasAssertions();

		const run = { unlocks: { court: 0, appearances: 0 }, lost: 9000, suspicion: 0.5, stock: { embers: 60 } };

		expect(performAction(buildGame({ run }), "appear:roar").run).toMatchObject({ lost: 9000, suspicion: 0.44, stock: { embers: 0 } });
	});

	it("calms the court less with each roar", () => {
		expect.hasAssertions();

		const run = { unlocks: { court: 0, appearances: 0 }, suspicion: 0.5, uses: { "appear:roar": 1 }, stock: { embers: 60 } };

		expect(performAction(buildGame({ run }), "appear:roar").run.suspicion).toBeCloseTo(0.455);
	});

	it("refuses a second roar too soon after the first", () => {
		expect.hasAssertions();

		const run = { unlocks: { court: 0, appearances: 0 }, suspicion: 0.5, rests: { "appear:roar": 5 }, stock: { embers: 60 } };
		const game = buildGame({ run });

		expect(performAction(game, "appear:roar")).toBe(game);
	});

	it("refuses to calm a court with no suspicion", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { court: 0, appearances: 0 }, stock: { embers: 1000 } } });

		expect(performAction(game, "appear:roar")).toBe(game);
	});

	it("starts a new run with the lessons kept", () => {
		expect.hasAssertions();

		const game = buildGame({
			run: { lost: 1e8, stock: { embers: 40, soldiers: 9 }, levels: { slouch: 1 } },
			moments: [{ kind: "reckoning" }],
		});

		const next = performAction(game, "terror:weather");

		expect(next.run).toStrictEqual({ ...buildGame().run, starts: { breather: 0 } });
		expect(next.legacy).toMatchObject({ resets: 1, lessons: 8, terror: "weather" });
	});

	it("keeps what came back to him, and the closest anyone has come, through a reset", () => {
		expect.hasAssertions();

		const game = buildGame({ legacy: { closest: 0.7, memories: { "memory:road": 1 } }, moments: [{ kind: "reckoning" }] });

		expect(performAction(game, "terror:weather").legacy).toMatchObject({ closest: 0.7, memories: { "memory:road": 1 } });
	});

	it("brings the wedding guests home even when every bed is taken", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { stock: { soldiers: 20 } }, moments: [{ kind: "scene", sceneId: "wedding" }] });

		expect(performAction(game, "scene:wedding:attend").run.stock.soldiers).toBe(30);
	});

	it("keeps the road warden and the workshop helper through a reset", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { levels: { roadRepeat: 1, workshopRepeat: 1, mules: 3 } }, moments: [{ kind: "reckoning" }] });

		expect(performAction(game, "terror:weather").run.levels).toStrictEqual({ roadRepeat: 1, workshopRepeat: 1 });
	});

	it("keeps 1.2 times as many lessons after a year of poetry", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { lost: 1e8 }, moments: [{ kind: "reckoning" }] });

		expect(performAction(game, "terror:poetry").legacy.lessons).toBe(9);
	});

	it("tells after a reset how many lessons there are in all", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { lost: 1e8 }, legacy: { lessons: 3 }, moments: [{ kind: "reckoning" }] });

		expect(getGameView(performAction(game, "terror:weather")).moment!.text).toContain(
			"You kept 8 lessons, which makes 11 with the ones you hadn't spent.",
		);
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

		expect(performAction(game, "scene:wedding:attend")).toMatchObject({ run: { stock: { soldiers: 10 }, suspicion: 0.52 }, moments: [] });
	});
});

describe("getGameView", () => {
	it("says how many lessons each reset answer keeps and what it changes afterwards", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { lost: 1e8, unlocks: KNOWN }, moments: [{ kind: "reckoning" }] });
		const [weather, poetry, renovation] = getGameView(game).moment!.choices.map(({ detail }) => detail);

		expect(weather).toContain("You keep 8 lessons. On a day like today, suspicion gained a minute: from");
		expect(poetry).toContain("You keep 9 lessons instead of 8.");
		expect(renovation).toContain("embers a second from each soldier, once the barracks are broken: from");
	});

	it("shows what every lesson does at the start of a run", () => {
		expect.hasAssertions();

		const { panels } = getGameView(buildGame({ legacy: { resets: 1, lessons: 50 } }));
		const lessons = panels.find(({ id }) => id === "lessons")!.actions;

		expect(lessons.filter(({ gains, effect }) => !gains && !effect?.includes("soldiers join")).map(({ id }) => id)).toStrictEqual([]);
	});

	it("promises only as many old soldiers as there are beds for", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { stock: { soldiers: 17 } }, legacy: { resets: 1, lessons: 9 } });
		const { effect } = getGameView(game)
			.panels.find(({ id }) => id === "lessons")!
			.actions.find(({ id }) => id === "lesson:oldFaces")!;

		expect(effect).toContain("3 soldiers join you now");
		expect(performAction(game, "lesson:oldFaces").run.stock.soldiers).toBe(20);
	});

	it("shows what ending a law gives back, on the law that would replace it", () => {
		expect.hasAssertions();

		const run = { unlocks: { laws: 0, roads: 0 }, officers: { omu: 0 } };
		const findLaw = (law: string | null, actionId: string) =>
			getGameView(buildGame({ run: { ...run, law } }))
				.panels.find(({ id }) => id === "laws")!
				.actions.find(({ id }) => id === actionId)!
				.gains?.find(({ label }) => label === "Embers a second, in all");

		expect(findLaw(null, "law:silence")!.to.toNumber()).toBe(0);
		expect(findLaw("silence", "law:gleaning")!.from.toNumber()).toBe(0);
	});

	it("shows how many lessons starting over would keep", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { lost: 1e8, unlocks: { court: 0, slip: 0 } } });
		const court = getGameView(game).panels.find(({ id }) => id === "court")!;

		expect(court.actions.find(({ id }) => id === "slip")!.effect).toContain(
			"If you started over today, you would keep 8 lessons: enough to learn 2 things, and each makes every life after this one faster.",
		);
	});

	it("shows how many lessons the closest fight there can be for now would make it", () => {
		expect.hasAssertions();

		expect(getEffectAfter(0)).toContain("one that got 60% of the way would make it 12");
		expect(getEffectAfter(0.6)).not.toContain("would make it");
	});

	it("counts nothing he has already learned among what the lessons would buy", () => {
		expect.hasAssertions();

		const levels = { deepBreath: 2, oldFaces: 2, forms: 1 };
		const game = buildGame({ run: { lost: 1e8, unlocks: { court: 0, slip: 0 } }, legacy: { levels } });

		expect(
			getGameView(game)
				.panels.find(({ id }) => id === "court")!
				.actions.find(({ id }) => id === "slip")!.effect,
		).toContain("enough to learn 1 thing,");
	});

	it("speaks of archers on an officer's leave only once there are any", () => {
		expect.hasAssertions();

		expect(getLeave({}).detail).not.toContain("archer");
		expect(getLeave({ "family:sanni": 0 }).detail).toContain("until an archer has gone");
	});

	it("shows the court as idle while an officer can be appointed", () => {
		expect.hasAssertions();

		expect(isCourtIdle(3500)).toBe(true);
		expect(isCourtIdle(3499)).toBe(false);
	});

	it("says what a scene's answer changes from then on", () => {
		expect.hasAssertions();

		const run = { unlocks: { barracks: 0 }, stock: { soldiers: 10 } };
		const game = buildGame({ run, moments: [{ kind: "scene", sceneId: "goose" }] });

		expect(getGameView(game).moment!.choices[0]!.detail).toContain("Embers a second from each soldier: from 0.5 to 0.55.");
		expect(performAction(game, "scene:goose:stay").run.levels).toStrictEqual({ "scene:goose:stay": 1 });
	});

	it("says that suspicion can't fall when there is none", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: KNOWN }, moments: [{ kind: "scene", sceneId: "goose" }] });

		expect(getGameView(game).moment!.choices[1]!.detail).toContain("Suspicion can't fall any lower.");
	});

	it("leaves the last choice of terror out of the lessons that starting over would keep", () => {
		expect.hasAssertions();

		expect(getEffect("poetry")).toBe(getEffect(null));
	});

	it("shows the law as idle while none stands and one can be paid for", () => {
		expect.hasAssertions();

		expect(isLawIdle(null, 8)).toBe(true);
		expect(isLawIdle(null, 7)).toBe(false);
		expect(isLawIdle("silence", 8)).toBe(false);
	});
});

describe("advanceGame", () => {
	it("opens the reckoning at full suspicion", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { unlocks: KNOWN, suspicion: 1 } }), 0.3);

		expect(getGameView(game).moment?.kind).toBe("reckoning");
	});

	it("opens a scene once its time has come", () => {
		expect.hasAssertions();

		expect(advanceGame(buildGame({ run: { lost: 40_000_000 } }), 1).moments).toStrictEqual([{ kind: "scene", sceneId: "mirror" }]);
	});

	it("opens a scene no sooner than 20 seconds after another moment", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { seconds: 100, lost: 40_000_000, starts: { breather: 85 } } });

		expect(advanceGame(game, 4).moments).toStrictEqual([]);
		expect(advanceGame(game, 6).moments).toStrictEqual([{ kind: "scene", sceneId: "mirror" }]);
	});

	it("plays a scene only once", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { lost: 40_000_000 }, legacy: { scenes: { mirror: 1 } } });

		expect(advanceGame(game, 1).moments).toStrictEqual([]);
	});
});
