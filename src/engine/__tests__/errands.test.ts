import { describe, expect, it } from "vitest";
import { RECIPES } from "#/content/recipes.ts";
import { UPGRADES } from "#/content/upgrades.ts";
import { getLevelCost, getLimit } from "#/engine/formulas.ts";
import { advanceGame, getGameView, performAction } from "#/engine/game.ts";
import type { Game } from "#/engine/state.ts";
import { drawLosses } from "#/engine/systems/roads.ts";
import { buildGame } from "./buildGame.ts";

const WORKSHOP = { workshop: 0, "material:iron": 0 };

const getPanel = (game: Game, panelId: string) => getGameView(game).panels.find(({ id }) => id === panelId)!;

const getAction = (game: Game, actionId: string) =>
	getGameView(game)
		.panels.flatMap(({ actions }) => actions)
		.find(({ id }) => id === actionId)!;

const describeFire = (levels: Record<string, number>) => getAction(buildGame({ run: { unlocks: WORKSHOP, levels } }), "bonfire").detail;

describe("drawLosses", () => {
	it("returns the share lost on average", () => {
		expect.hasAssertions();

		const game = buildGame();
		let losses = 0;
		for (let trip = 0; trip < 4000; trip++) losses += drawLosses(game, { soldiers: 10, lost: 0.25 });

		expect(losses / 4000).toBeCloseTo(2.5, 1);
	});

	it("returns fewer than the whole party whatever the share", () => {
		expect.hasAssertions();

		expect(drawLosses(buildGame(), { soldiers: 1, lost: 0.9 })).toBe(0);
		expect(drawLosses(buildGame(), { soldiers: 6, lost: 1 })).toBe(5);
	});
});

describe("performAction", () => {
	it("keeps counting the soldiers it sends down a road", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { roads: 0 }, stock: { soldiers: 10 } } }), "road:quarry");

		expect(game.run.stock.soldiers).toBe(10);
	});

	it("refuses a road that needs more soldiers than there are at home", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { roads: 0 }, stock: { soldiers: 3 } } });

		expect(performAction(game, "road:quarry")).toBe(game);
	});

	it("refuses a second party while only one can be out", () => {
		expect.hasAssertions();

		const run = { unlocks: { roads: 0, workshop: 0, "family:bell": 0 }, stock: { soldiers: 20 } };
		const game = performAction(buildGame({ run }), "road:quarry");

		expect(performAction(game, "road:monastery")).toBe(game);
	});

	it("sends a second party once the back gate is open", () => {
		expect.hasAssertions();

		const run = { unlocks: { roads: 0, workshop: 0, "family:bell": 0 }, levels: { secondParty: 1 }, stock: { soldiers: 20 } };
		const game = performAction(performAction(buildGame({ run }), "road:quarry"), "road:monastery");

		expect(game.run.journeys.map(({ id }) => id)).toStrictEqual(["quarry", "monastery"]);
	});

	it("refuses to fetch iron while there is no room for it", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { roads: 0 }, stock: { soldiers: 10, iron: 40 } } });

		expect(performAction(game, "road:quarry")).toBe(game);
	});

	it("refuses a second job while the bench is in use", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: WORKSHOP, stock: { iron: 40 } } }), "make:arms");

		expect(performAction(game, "make:wheels")).toBe(game);
	});

	it("starts a second job at the second bench", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: WORKSHOP, levels: { secondBench: 1 }, stock: { iron: 40 } } }), "make:arms");

		expect(performAction(game, "make:wheels").run.crafts).toHaveLength(2);
	});

	it("burns half a store for embers once nothing in the castle can use the material", () => {
		expect.hasAssertions();

		const run = { unlocks: WORKSHOP, levels: { arms: 11, wheels: 8 }, stock: { iron: 25, embers: 95 } };
		const game = performAction(buildGame({ run }), "bonfire");

		expect(getAction(buildGame({ run: { ...run, levels: {} } }), "bonfire")).toBeUndefined();
		expect(game.run.stock).toMatchObject({ iron: 5, embers: 115 });
	});

	it("refuses a present that can't be finished before the visitor is at the door", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 0, remaining: 13, duration: 100, breath: 100, moodId: null };
		const game = buildGame({ run: { lost: 1e10, unlocks: { ...WORKSHOP, stair: 0 }, visitor, stock: { iron: 40 } } });

		expect(getAction(game, "make:blade").blockedReason).toBe("There isn't time to finish it before they're at your door");
		expect(performAction(game, "make:blade")).toBe(game);
	});

	it("refuses a present that his power would keep from helping", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 2, remaining: 90, duration: 100, breath: 100, moodId: null };
		const game = buildGame({ run: { lost: 150_000, unlocks: { ...WORKSHOP, stair: 0 }, visitor, stock: { iron: 40 } } });

		expect(getAction(game, "make:blade").blockedReason).toBe(
			"It wouldn't help. Nobody can get past 40% until you've lost more power. The next milestone lets them get to 45%.",
		);
	});

	it("promotes nobody who is out on the roads", () => {
		expect.hasAssertions();

		const run = { unlocks: { barracks: 0, veterans: 0 }, stock: { soldiers: 5, embers: 1e6 }, levels: { brazier: 20 } };
		const journeys = [{ id: "quarry", remaining: 12, duration: 30 }];

		expect(performAction(buildGame({ run: { ...run, journeys } }), "veteran", 5).run.stock).toMatchObject({ soldiers: 4, veterans: 1 });
	});

	it("sends a march along the border while every party is out", () => {
		expect.hasAssertions();

		const run = {
			unlocks: { roads: 0, border: 0 },
			suspicion: 0.4,
			journeys: [{ id: "quarry", remaining: 9, duration: 30 }],
			stock: { soldiers: 20 },
		};

		expect(performAction(buildGame({ run }), "road:border").run.journeys).toHaveLength(2);
	});
});

describe("getGameView", () => {
	it("offers no repeat on a road before the warden is appointed", () => {
		expect.hasAssertions();

		const run = { unlocks: { roads: 0, workshop: 0 }, stock: { soldiers: 10 } };

		expect(getAction(buildGame({ run }), "road:quarry").repeat).toBeUndefined();
		expect(getAction(buildGame({ run: { ...run, levels: { roadRepeat: 1 } } }), "road:quarry").repeat).toStrictEqual({
			actionId: "repeat:road:quarry",
			isOn: true,
		});
	});

	it("offers no repeat in the workshop before the helper is taken on", () => {
		expect.hasAssertions();

		expect(getAction(buildGame({ run: { unlocks: WORKSHOP } }), "make:arms").repeat).toBeUndefined();
		expect(getAction(buildGame({ run: { unlocks: WORKSHOP, levels: { workshopRepeat: 1 } } }), "make:arms").repeat).toStrictEqual({
			actionId: "repeat:make:arms",
			isOn: true,
		});
	});

	it("shows the seconds left on a road and at the bench", () => {
		expect.hasAssertions();

		const run = {
			unlocks: { ...WORKSHOP, roads: 0 },
			journeys: [{ id: "quarry", remaining: 12, duration: 30 }],
			crafts: [{ id: "arms", remaining: 7, duration: 14 }],
		};

		expect(getAction(buildGame({ run }), "road:quarry")).toMatchObject({ progress: 0.6, secondsLeft: 12 });
		expect(getAction(buildGame({ run }), "make:arms")).toMatchObject({ progress: 0.5, secondsLeft: 7 });
	});

	it("shows the roads as idle only while a party could go and none is out", () => {
		expect.hasAssertions();

		const run = { unlocks: { roads: 0 }, stock: { soldiers: 10 } };
		const journeys = [{ id: "quarry", remaining: 12, duration: 30 }];

		expect(getPanel(buildGame({ run }), "roads").isIdle).toBe(true);
		expect(getPanel(buildGame({ run: { ...run, journeys } }), "roads").isIdle).toBe(false);
		expect(getPanel(buildGame({ run: { ...run, stock: { soldiers: 1 } } }), "roads").isIdle).toBe(false);
	});

	it("shows the workshop as idle only while something could be made and nothing is", () => {
		expect.hasAssertions();

		const run = { unlocks: WORKSHOP, stock: { iron: 10 } };
		const crafts = [{ id: "arms", remaining: 7, duration: 14 }];

		expect(getPanel(buildGame({ run }), "workshop").isIdle).toBe(true);
		expect(getPanel(buildGame({ run: { ...run, crafts } }), "workshop").isIdle).toBe(false);
		expect(getPanel(buildGame({ run: { ...run, stock: { iron: 1 } } }), "workshop").isIdle).toBe(false);
	});

	it("shows the price of the next one while a job is under way", () => {
		expect.hasAssertions();

		const run = { unlocks: WORKSHOP, crafts: [{ id: "arms", remaining: 7, duration: 14 }] };

		expect(getAction(buildGame({ run: { unlocks: WORKSHOP } }), "make:arms").costs[0]!.amount.toNumber()).toBe(8);
		expect(getAction(buildGame({ run }), "make:arms").costs[0]!.amount.toNumber()).toBe(14);
	});

	it("says when a price is more than there is room to keep", () => {
		expect.hasAssertions();

		const run = { unlocks: { ...WORKSHOP, sabotage: 0 }, levels: { arms: 5, slouch: 1 } };

		expect(getAction(buildGame({ run }), "make:arms").blockedReason).toBe("More than you can store. Clear out a cellar in the Workshop");
		expect(getAction(buildGame({ run }), "upgrade:sighAloud").blockedReason).toBe(
			"More than the brazier holds. Build a bigger one at the Throne",
		);
	});

	it("asks no price that the biggest brazier or store there can be wouldn't hold", () => {
		expect.hasAssertions();

		const biggest = buildGame({ run: { levels: { brazier: 24, cellar: 10 } } });

		expect(
			UPGRADES.filter(({ cost, limit }) => getLevelCost(cost, limit - 1) > getLimit(biggest, "embers")).map(({ id }) => id),
		).toStrictEqual([]);
		expect(
			RECIPES.filter(({ cost, limit }) => getLevelCost(cost, limit - 1) > getLimit(biggest, "iron")).map(({ id }) => id),
		).toStrictEqual([]);
	});

	it("shows the workshop as busy enough while a helper is holding something back on purpose", () => {
		expect.hasAssertions();

		const run = { unlocks: { workshop: 0, "material:paper": 0 }, stock: { paper: 8 } };

		expect(getPanel(buildGame({ run }), "workshop").isIdle).toBe(true);
		expect(getPanel(buildGame({ run: { ...run, levels: { workshopRepeat: 1 } } }), "workshop").isIdle).toBe(false);
	});

	it("offers nothing for the fire that the visitor on the stair could use", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 0, remaining: 90, duration: 100, breath: 100, moodId: null };
		const run = { lost: 1e10, unlocks: { ...WORKSHOP, stair: 0 }, levels: { arms: 11, wheels: 8 } };

		expect(getAction(buildGame({ run }), "bonfire")).toBeDefined();
		expect(getAction(buildGame({ run: { ...run, visitor } }), "bonfire")).toBeUndefined();
	});

	it("says what the helper is keeping back and for whom, while that is what keeps a job from starting", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 1, remaining: 90, duration: 100, breath: 100, moodId: null };
		const run = { lost: 1e10, unlocks: { ...WORKSHOP, stair: 0 }, levels: { workshopRepeat: 1 }, visitor };

		expect(getPanel(buildGame({ run: { ...run, stock: { iron: 19 } } }), "workshop").intro).toContain(
			"Nima is keeping back 12 iron for Kesh Varo.",
		);
		expect(getPanel(buildGame({ run: { ...run, stock: { iron: 24 } } }), "workshop").intro).not.toContain("keeping back");
		expect(getPanel(buildGame({ run: { ...run, stock: { iron: 7 } } }), "workshop").intro).not.toContain("keeping back");
	});

	it("says why a material can go on the fire", () => {
		expect.hasAssertions();

		expect(describeFire({ arms: 11, wheels: 8 })).toContain("Nothing in the castle needs it any more.");
		expect(describeFire({ arms: 5, wheels: 3 })).toContain("Every job that needs it costs more than you can store.");
	});

	it("shows the workshop as idle when every job is too big for the store and a cellar can be paid for", () => {
		expect.hasAssertions();

		const run = { unlocks: WORKSHOP, levels: { arms: 5, wheels: 3 }, stock: { iron: 40, embers: 500 } };

		expect(getPanel(buildGame({ run }), "workshop").isIdle).toBe(true);
		expect(getPanel(buildGame({ run: { ...run, stock: { iron: 40 } } }), "workshop").isIdle).toBe(false);
	});

	it("shows no job once every one of its levels is done", () => {
		expect.hasAssertions();

		expect(getAction(buildGame({ run: { unlocks: WORKSHOP, levels: { arms: 11 } } }), "make:arms")).toBeUndefined();
	});

	it("says no more is kept back than there is in the store, for the visitor first", () => {
		expect.hasAssertions();

		const visitor = { familyId: "sanni" as const, generation: 0, gifts: 0, remaining: 90, duration: 100, breath: 100, moodId: null };
		const run = {
			lost: 1e10,
			unlocks: { workshop: 0, stair: 0, "material:paper": 0, letters: 0 },
			levels: { workshopRepeat: 1 },
			visitor,
			crafts: [{ id: "map", remaining: 7, duration: 14 }],
		};

		expect(getPanel(buildGame({ run: { ...run, stock: { paper: 12 } } }), "workshop").intro).toContain(
			"Nima is keeping back 8 paper for Ilo Sanni and 4 paper for a letter.",
		);
		expect(getPanel(buildGame({ run: { ...run, stock: { paper: 6 } } }), "workshop").intro).toContain(
			"Nima is keeping back 6 paper for Ilo Sanni.",
		);
	});

	it("shows what a job under way will change", () => {
		expect.hasAssertions();

		const run = { unlocks: { ...WORKSHOP, barracks: 0 }, crafts: [{ id: "arms", remaining: 7, duration: 14 }] };
		const [gain] = getAction(buildGame({ run }), "make:arms").gains!;

		expect([gain!.from.toNumber(), gain!.to.toNumber()]).toStrictEqual([0.5, 0.54]);
	});

	it("shows how much closer a present under way will get the visitor", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 0, remaining: 90, duration: 100, breath: 100, moodId: null };
		const crafts = [{ id: "blade", remaining: 7, duration: 14 }];
		const run = { lost: 1e10, unlocks: { ...WORKSHOP, stair: 0 }, visitor, crafts };
		const [gain] = getAction(buildGame({ run }), "make:blade").gains!;

		expect(gain!.from.toNumber()).toBeCloseTo(20);
		expect(gain!.to.toNumber()).toBeCloseTo(33.33);
	});

	it("shows what a job will have changed once it is done", () => {
		expect.hasAssertions();

		const [gain] = getAction(buildGame({ run: { unlocks: { ...WORKSHOP, barracks: 0 }, stock: { iron: 10 } } }), "make:arms").gains!;

		expect({ label: gain!.label, from: gain!.from.toNumber(), to: gain!.to.toNumber() }).toStrictEqual({
			label: "Embers a second from each soldier",
			from: 0.5,
			to: 0.54,
		});
	});
});

describe("advanceGame", () => {
	it("brings back 8 to 11 iron and all but one soldier from the quarry after 30 seconds", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { roads: 0 }, stock: { soldiers: 10 } } }), "road:quarry");

		expect(advanceGame(game, 29).run.stock).toMatchObject({ iron: 0, soldiers: 10 });
		expect([8, 9, 10, 11]).toContain(advanceGame(game, 31).run.stock.iron);
		expect(advanceGame(game, 31).run.stock.soldiers).toBe(9);
	});

	it("keeps no more iron than there is room for", () => {
		expect.hasAssertions();

		const run = { journeys: [{ id: "quarry", remaining: 0.1, duration: 30 }], stock: { iron: 38 } };

		expect(advanceGame(buildGame({ run }), 0.3).run.stock.iron).toBe(40);
	});

	it("sends the next party as soon as the last is home once there is a warden", () => {
		expect.hasAssertions();

		const run = { unlocks: { roads: 0 }, levels: { roadRepeat: 1 }, stock: { soldiers: 10 } };

		expect(advanceGame(buildGame({ run }), 31).run.journeys).toHaveLength(1);
		expect(advanceGame(buildGame({ run: { ...run, repeats: { "road:quarry": false } } }), 31).run.journeys).toStrictEqual([]);
	});

	it("takes turns between two roads that repeat", () => {
		expect.hasAssertions();

		const run = { unlocks: { roads: 0, workshop: 0, "family:bell": 0 }, levels: { roadRepeat: 1 }, stock: { soldiers: 20 } };
		const { uses } = advanceGame(buildGame({ run }), 72).run;

		expect(uses).toMatchObject({ "road:quarry": 1, "road:monastery": 1 });
	});

	it("stops repeating a road while there is no room for what it brings", () => {
		expect.hasAssertions();

		const run = { unlocks: { roads: 0 }, levels: { roadRepeat: 1 }, stock: { soldiers: 10, iron: 40 } };

		expect(advanceGame(buildGame({ run }), 5).run.journeys).toStrictEqual([]);
	});

	it("makes the same thing again once there is a helper, and pays for each one", () => {
		expect.hasAssertions();

		const run = { unlocks: WORKSHOP, levels: { workshopRepeat: 1 }, repeats: { "make:wheels": false }, stock: { iron: 25 } };
		const { levels, stock, crafts } = advanceGame(buildGame({ run }), 29).run;

		expect(levels.arms).toBe(2);
		expect(stock.iron).toBe(3);
		expect(crafts).toStrictEqual([]);
	});

	it("has the helper see to the visitor first, and keep enough back for their next present", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 1, remaining: 90, duration: 100, breath: 100, moodId: null };
		const run = { lost: 1e10, unlocks: { ...WORKSHOP, stair: 0 }, levels: { workshopRepeat: 1 }, visitor };

		expect(advanceGame(buildGame({ run: { ...run, stock: { iron: 12 } } }), 1).run.crafts.map(({ id }) => id)).toStrictEqual(["blade"]);
		expect(advanceGame(buildGame({ run: { ...run, stock: { iron: 11 } } }), 1).run.crafts).toStrictEqual([]);
	});

	it("has the helper keep back paper for a letter, and for a law while none stands", () => {
		expect.hasAssertions();

		const run = { unlocks: { workshop: 0, "material:paper": 0, laws: 0, letters: 0 }, levels: { workshopRepeat: 1 } };
		const startWith = (paper: number, law: string | null) =>
			advanceGame(buildGame({ run: { ...run, law, stock: { paper } } }), 1).run.crafts.map(({ id }) => id);

		expect(startWith(19, null)).toStrictEqual([]);
		expect(startWith(20, null)).toStrictEqual(["roadMaps"]);
		expect(startWith(11, "silence")).toStrictEqual([]);
		expect(startWith(12, "silence")).toStrictEqual(["roadMaps"]);
	});

	it("has the helper keep back the paper for a letter and for the archer's next map together", () => {
		expect.hasAssertions();

		const visitor = { familyId: "sanni" as const, generation: 0, gifts: 0, remaining: 90, duration: 100, breath: 100, moodId: null };
		const run = {
			lost: 1e10,
			unlocks: { workshop: 0, stair: 0, "material:paper": 0, letters: 0 },
			levels: { workshopRepeat: 1, secondBench: 1 },
			visitor,
			crafts: [{ id: "map", remaining: 7, duration: 14 }],
		};
		const startWith = (paper: number) => advanceGame(buildGame({ run: { ...run, stock: { paper } } }), 1).run.crafts.map(({ id }) => id);

		expect(startWith(19)).toStrictEqual(["map"]);
		expect(startWith(20)).toStrictEqual(["map", "roadMaps"]);
	});

	it("has the helper start a present with the paper kept for letters and laws", () => {
		expect.hasAssertions();

		const visitor = { familyId: "sanni" as const, generation: 0, gifts: 0, remaining: 90, duration: 100, breath: 100, moodId: null };
		const unlocks = { workshop: 0, stair: 0, "material:paper": 0, letters: 0, laws: 0 };
		const run = { lost: 1e10, unlocks, levels: { workshopRepeat: 1 }, visitor, stock: { paper: 5 } };

		expect(advanceGame(buildGame({ run }), 1).run.crafts.map(({ id }) => id)).toStrictEqual(["map"]);
	});

	it("has the helper keep back no paper for letters or laws before there are any", () => {
		expect.hasAssertions();

		const run = { unlocks: { workshop: 0, "material:paper": 0 }, levels: { workshopRepeat: 1 }, stock: { paper: 4 } };

		expect(advanceGame(buildGame({ run }), 1).run.crafts.map(({ id }) => id)).toStrictEqual(["roadMaps"]);
	});

	it("has the helper keep nothing back for a visitor whom one more present wouldn't help", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 0, remaining: 90, duration: 100, breath: 100, moodId: null };
		const run = { unlocks: { ...WORKSHOP, stair: 0 }, levels: { workshopRepeat: 1 }, stock: { iron: 9 } };
		const startFor = (lost: number, overrides: Partial<typeof visitor>) =>
			advanceGame(buildGame({ run: { ...run, lost, visitor: { ...visitor, ...overrides } } }), 1).run.crafts.map(({ id }) => id);

		expect(startFor(0, {})).toStrictEqual(["arms"]);
		expect(startFor(1e10, { remaining: 10 })).toStrictEqual(["arms"]);
		expect(startFor(1e10, { gifts: 3 })).toStrictEqual(["arms"]);
	});

	it("has the helper keep nothing back for a present the player has switched off", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 0, remaining: 90, duration: 100, breath: 100, moodId: null };
		const run = { lost: 1e10, unlocks: { ...WORKSHOP, stair: 0 }, levels: { workshopRepeat: 1 }, visitor, stock: { iron: 9 } };

		expect(advanceGame(buildGame({ run: { ...run, repeats: { "make:blade": false } } }), 1).run.crafts.map(({ id }) => id)).toStrictEqual([
			"arms",
		]);
	});

	it("has the helper keep nothing back when the store has no room for both", () => {
		expect.hasAssertions();

		const run = {
			unlocks: { workshop: 0, "material:paper": 0, laws: 0 },
			levels: { workshopRepeat: 1, roadMaps: 8, screens: 2 },
			stock: { paper: 40 },
		};

		expect(advanceGame(buildGame({ run }), 1).run.crafts.map(({ id }) => id)).toStrictEqual(["screens"]);
	});

	it("has the helper make no fourth present, with two benches free", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 2, remaining: 90, duration: 100, breath: 100, moodId: null };
		const run = {
			lost: 1e10,
			unlocks: { ...WORKSHOP, stair: 0 },
			levels: { workshopRepeat: 1, secondBench: 1 },
			visitor,
			stock: { iron: 40 },
		};
		const scenes = { mirror: 1, ambassador: 1, stairs: 1, gloves: 1, portrait: 1 };
		const game = buildGame({ run: { ...run, repeats: { "make:arms": false, "make:wheels": false } }, legacy: { scenes } });

		expect(advanceGame(game, 1).run.crafts.map(({ id }) => id)).toStrictEqual(["blade"]);
		expect(advanceGame(game, 60).run.visitor!.gifts).toBe(3);
	});

	it("has the helper start the cheapest job first", () => {
		expect.hasAssertions();

		const run = { unlocks: WORKSHOP, levels: { workshopRepeat: 1, wheels: 1 }, starts: { "make:arms": 50 }, stock: { iron: 40 } };

		expect(advanceGame(buildGame({ run: { ...run, seconds: 60 } }), 1).run.crafts.map(({ id }) => id)).toStrictEqual(["arms"]);
	});

	it("calms the court less after each border march", () => {
		expect.hasAssertions();

		const journeys = [{ id: "border", remaining: 0.1, duration: 60 }];

		expect(advanceGame(buildGame({ run: { suspicion: 0.5, journeys } }), 0.3).run.suspicion).toBeCloseTo(0.44);
		expect(advanceGame(buildGame({ run: { suspicion: 0.5, journeys, uses: { "road:border": 1 } } }), 0.3).run.suspicion).toBeCloseTo(0.455);
		expect(advanceGame(buildGame({ run: { suspicion: 0.5, journeys, uses: { "road:border": 50 } } }), 0.3).run.suspicion).toBeCloseTo(
			0.494,
		);
	});
});
