import { describe, expect, it } from "vitest";
import { UNLOCKS } from "#/content/unlocks.ts";
import { advanceGame, getGameView, performAction } from "#/engine/game.ts";
import type { Run, Visitor } from "#/engine/state.ts";
import { buildGame } from "./buildGame.ts";

type Known = Partial<Omit<Run, "stock">> & { stock?: Partial<Run["stock"]> };

const isReached = (id: string, run: Known, resets = 0) =>
	UNLOCKS.find((unlock) => unlock.id === id)!.isReached(buildGame({ run, legacy: { resets } }));

const BELL_VISITOR: Visitor = { familyId: "bell", generation: 0, gifts: 0, remaining: 100, duration: 200, breath: 100, moodId: null };

describe("isReached", () => {
	it.each<[string, Known, Known]>([
		["barracks", { lost: 299 }, { lost: 300 }],
		["sabotage", { lost: 2499 }, { lost: 2500 }],
		["roads", { lost: 24_999 }, { lost: 25_000 }],
		["workshop", {}, { uses: { "road:quarry": 1 } }],
		["material:iron", {}, { uses: { "road:quarry": 1 } }],
		["stair", { lost: 149_999 }, { lost: 150_000 }],
		["suspicion", {}, { fights: 1 }],
		["suspicion", { visitor: { ...BELL_VISITOR, remaining: 121 } }, { visitor: { ...BELL_VISITOR, remaining: 119 } }],
		["horn", { unlocks: { stair: 0 }, fights: 2 }, { unlocks: { stair: 0 }, fights: 3 }],
		["letters", { unlocks: { stair: 0, "material:paper": 0 }, fights: 4 }, { unlocks: { stair: 0, "material:paper": 0 }, fights: 5 }],
		["letters", { unlocks: { stair: 0 }, fights: 5 }, { unlocks: { stair: 0, "material:paper": 0 }, fights: 5 }],
		[
			"letters",
			{ unlocks: { stair: 0, "material:paper": 0 }, fights: 5, visitor: BELL_VISITOR },
			{ unlocks: { stair: 0, "material:paper": 0 }, fights: 5 },
		],
		["ceiling", { unlocks: { slip: 0 }, lost: 39_999_999_999 }, { unlocks: { slip: 0 }, lost: 100_000_000_000 }],
		["name", {}, { levels: { firstName: 1 } }],
		["memory:road", { bestCloseness: 0.49 }, { bestCloseness: 0.5 }],
		["family:bell", {}, { visitor: BELL_VISITOR }],
		["family:sanni", { visitor: BELL_VISITOR }, { visitor: { ...BELL_VISITOR, familyId: "sanni" } }],
		["habits", { unlocks: { stair: 0 }, fights: 1 }, { unlocks: { stair: 0 }, fights: 2 }],
		["court", { lost: 449_999 }, { lost: 450_000 }],
		["veterans", { lost: 2_499_999 }, { lost: 2_500_000 }],
		["material:moonwort", { unlocks: { workshop: 0 } }, { unlocks: { workshop: 0 }, uses: { "road:monastery": 1 } }],
		["material:moonwort", { uses: { "road:monastery": 1 } }, { unlocks: { workshop: 0 }, uses: { "road:monastery": 1 } }],
		["material:paper", { unlocks: { workshop: 0 } }, { unlocks: { workshop: 0 }, uses: { "road:village": 1 } }],
		["appearances", { unlocks: { court: 0, suspicion: 0 }, suspicion: 0.14 }, { unlocks: { court: 0, suspicion: 0 }, suspicion: 0.15 }],
		["appearances", { suspicion: 0.15 }, { unlocks: { court: 0, suspicion: 0 }, suspicion: 0.15 }],
		[
			"laws",
			{ unlocks: { "material:paper": 0 }, uses: { "road:village": 2 } },
			{ unlocks: { "material:paper": 0 }, uses: { "road:village": 3 } },
		],
		["border", { unlocks: { roads: 0 }, suspicion: 0.29 }, { unlocks: { roads: 0 }, suspicion: 0.3 }],
		["slip", { unlocks: { court: 0 }, suspicion: 0.54 }, { unlocks: { court: 0 }, suspicion: 0.55 }],
	])("returns false for %s at %o and true at %o", (id, before, after) => {
		expect.hasAssertions();

		expect(isReached(id, before)).toBe(false);
		expect(isReached(id, after)).toBe(true);
	});

	it("returns true for the barracks from the start after a reset", () => {
		expect.hasAssertions();

		expect(isReached("barracks", {}, 1)).toBe(true);
	});
});

describe("advanceGame", () => {
	it("opens the workshop, with its story, the moment the first party is home", () => {
		expect.hasAssertions();

		const run = {
			seconds: 100,
			unlocks: { barracks: 0, sabotage: 0, roads: 90 },
			journeys: [{ id: "quarry", remaining: 0.3, duration: 30 }],
			stock: { soldiers: 5 },
		};
		const game = advanceGame(buildGame({ run, legacy: { announced: { barracks: 1, sabotage: 1, roads: 1 }, seconds: 100 } }), 5);

		expect(game.run.seconds).toBeLessThan(101);
		expect(getGameView(game).moment).toMatchObject({
			id: "unlock:workshop",
			introduces: { panelId: "workshop", actionId: "make:arms" },
		});
		expect(performAction(performAction(game, "moment:carryOn"), "make:arms").run.crafts).toHaveLength(1);
	});

	it("leaves 40 seconds before a story that nothing he did brought on, and none before one that he earned", () => {
		expect.hasAssertions();

		const run = {
			seconds: 100,
			unlocks: { barracks: 0, stair: 0, roads: 0, suspicion: 0, habits: 0 },
			fights: 3,
			starts: { breather: 90 },
		};
		const buildUntold = (id: string, extra: Known = {}) => {
			const { [id]: _, ...announced } = buildGame().legacy.announced;
			return buildGame({ run: { ...run, ...extra }, legacy: { announced, scenes: { goose: 1 } } });
		};

		expect(advanceGame(buildUntold("horn"), 29).moments).toStrictEqual([]);
		expect(advanceGame(buildUntold("horn"), 31).moments).toStrictEqual([{ kind: "unlock", unlockId: "horn" }]);
		expect(advanceGame(buildUntold("workshop", { uses: { "road:quarry": 1 } }), 1).moments).toStrictEqual([
			{ kind: "unlock", unlockId: "workshop" },
		]);
	});

	it("leaves the visitor on the stair alone, and their presents with them, whenever letters begin", () => {
		expect.hasAssertions();

		const visitor = { ...BELL_VISITOR, gifts: 2 };
		const run = { fights: 5, visitor, unlocks: { stair: 0, "material:paper": 0, "family:bell": 0 } };
		const game = advanceGame(buildGame({ run, legacy: { resets: 1 } }), 5);

		expect(game.run.letters).toStrictEqual([]);
		expect(game.run.visitor).toMatchObject({ familyId: "bell", gifts: 2 });
	});

	it("puts three letters on the stair with the story that brings them", () => {
		expect.hasAssertions();

		const { letters: _, ...announced } = buildGame().legacy.announced;
		const run = { fights: 5, visitorWait: 20, unlocks: { stair: 0, "material:paper": 0 } };
		const game = advanceGame(buildGame({ run, legacy: { announced, scenes: { goose: 1 } } }), 0.2);

		expect(getGameView(game).moment?.id).toBe("unlock:letters");
		expect(game.run.letters.map(({ moodId }) => moodId).toSorted()).toStrictEqual(["audience", "frightened", "student"]);
	});

	it("tells no story again after a reset", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ legacy: { resets: 1 } }), 0.3);

		expect(game.moments).toStrictEqual([]);
		expect(game.run.unlocks).toHaveProperty("barracks");
	});

	it("puts a visitor on the stair with the story that opens it", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { lost: 150_000 }, legacy: { announced: {} } }), 0.2);
		let told = game;
		while (told.moments[0]?.kind === "unlock" && told.moments[0].unlockId !== "stair") told = performAction(told, "moment:carryOn");

		expect(getGameView(told).moment?.id).toBe("unlock:stair");
		expect(getGameView(told).panels.find(({ id }) => id === "stair")!.visitor!.name).toBe("Kesh Varo");
	});
});

// everything a story could point at, one story short of being told
const EVERYTHING: Known = {
	lost: 2e6,
	fights: 3,
	suspicion: 0.6,
	stock: { soldiers: 30, iron: 20, moonwort: 20, paper: 20, embers: 500 },
	uses: { "road:quarry": 1, "road:monastery": 1, "road:village": 3 },
};

describe("UNLOCKS", () => {
	it("gives a story to everything but the iron, which the workshop's story covers", () => {
		expect.hasAssertions();

		expect(UNLOCKS.filter(({ story }) => !story).map(({ id }) => id)).toStrictEqual(["material:iron"]);
	});

	it("points every story at something, except those that open nothing", () => {
		expect.hasAssertions();

		expect(UNLOCKS.filter(({ story }) => story && !story.introduces).map(({ id }) => id)).toStrictEqual([
			"suspicion",
			"memory:road",
			"memory:lunch",
			"memory:steps",
			"name",
		]);
	});

	it.each(UNLOCKS.filter(({ story }) => story?.introduces).map(({ id }) => id))(
		"points the story of %s at something that is already on screen",
		(id) => {
			expect.hasAssertions();

			const familyId = id === "family:sanni" ? "sanni" : "bell";
			const unlocks = Object.fromEntries(UNLOCKS.map((unlock) => [unlock.id, 0]));
			const game = buildGame({
				run: {
					...EVERYTHING,
					unlocks,
					visitor: id === "letters" ? null : { ...BELL_VISITOR, familyId },
					letters: id === "letters" ? [{ familyId: "varo", moodId: "guest" }] : [],
				},
				moments: [{ kind: "unlock", unlockId: id }],
			});
			const { panels, moment } = getGameView(game);
			const { introduces } = UNLOCKS.find((unlock) => unlock.id === id)!.story!;

			expect(moment!.introduces).toStrictEqual(introduces);
			expect(panels.find((panel) => panel.id === introduces!.panelId)).toBeDefined();
		},
	);

	it("points at the area alone when the action isn't there yet", () => {
		expect.hasAssertions();

		const run = { unlocks: { roads: 0, stair: 0, "family:sanni": 0 }, visitor: { ...BELL_VISITOR, familyId: "sanni" as const } };
		const game = buildGame({ run, moments: [{ kind: "unlock", unlockId: "family:sanni" }] });

		expect(getGameView(game).moment!.introduces).toStrictEqual({ panelId: "roads" });
	});
});
