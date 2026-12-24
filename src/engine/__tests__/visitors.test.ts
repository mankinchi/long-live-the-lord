import { describe, expect, it } from "vitest";
import { advanceGame, getGameView, performAction } from "#/engine/game.ts";
import type { Game, Run, Visitor } from "#/engine/state.ts";
import { countRoomsWrecked, getCloseness } from "#/engine/systems/visitors.ts";
import { buildGame } from "./buildGame.ts";

const VISITOR: Visitor = { familyId: "varo", generation: 0, gifts: [], remaining: 100, duration: 200 };
const ARRIVED: Visitor = { ...VISITOR, remaining: 0 };
const KNOWN = { stair: 0, barracks: 0, workshop: 0, "material:iron": 0 };

const buildArrival = (run: Partial<Omit<Run, "stock">> & { stock?: Partial<Run["stock"]> } = {}) =>
	buildGame({ run: { unlocks: KNOWN, visitor: ARRIVED, ...run }, moments: [{ kind: "arrival" }] });

describe("getCloseness", () => {
	it("returns more for a favourite gift than for another of the same strength", () => {
		expect.hasAssertions();

		const bell: Visitor = { ...VISITOR, familyId: "bell" };

		expect(getCloseness(buildGame(), { ...bell, gifts: ["tonic"] })).toBeGreaterThan(
			getCloseness(buildGame(), { ...bell, gifts: ["map"] }),
		);
	});

	it("returns more when the habit the family tests is neglected", () => {
		expect.hasAssertions();

		const neglected = getCloseness(buildGame({ run: { levels: { swordArm: 3 } } }), VISITOR);

		expect(neglected).toBeGreaterThan(getCloseness(buildGame(), VISITOR));
	});

	it("returns the same when a habit the family doesn't test is neglected", () => {
		expect.hasAssertions();

		expect(getCloseness(buildGame({ run: { levels: { sharpEye: 3 } } }), VISITOR)).toBe(getCloseness(buildGame(), VISITOR));
	});

	it("returns at most 0.75 before the first reset", () => {
		expect.hasAssertions();

		expect(getCloseness(buildGame({ run: { shed: 1e20 } }), VISITOR)).toBe(0.75);
	});
});

describe("countRoomsWrecked", () => {
	it("returns no room for a visitor who gets nowhere near", () => {
		expect.hasAssertions();

		expect(countRoomsWrecked(buildGame(), VISITOR)).toBe(0);
	});

	it("returns no room for a tonic alone when the visitor gets nowhere near", () => {
		expect.hasAssertions();

		const game = buildGame({
			run: { levels: {} },
			legacy: { families: { ...buildGame().legacy.families, varo: { generation: 0, experience: -8, spared: 0 } } },
		});

		expect(countRoomsWrecked(game, { ...VISITOR, gifts: ["tonic"] })).toBe(0);
	});

	it("returns four rooms at a closeness of 0.75", () => {
		expect.hasAssertions();

		expect(countRoomsWrecked(buildGame({ run: { shed: 1e20 } }), VISITOR)).toBe(4);
	});

	it("returns one more room with a tonic", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { shed: 1e20, unlocks: KNOWN } });

		expect(countRoomsWrecked(game, { ...VISITOR, gifts: ["tonic"] })).toBe(5);
	});
});

describe("performAction", () => {
	it("uses up the gift it leaves on the stair", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: KNOWN, visitor: VISITOR, stock: { blade: 2 } } }), "leave:blade");

		expect(game.run).toMatchObject({ stock: { blade: 1 }, visitor: { gifts: ["blade"] }, suspicion: 0.012 });
	});

	it("refuses a second blade for the same visitor", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: KNOWN, visitor: { ...VISITOR, gifts: ["blade"] }, stock: { blade: 1 } } });

		expect(performAction(game, "leave:blade")).toBe(game);
	});

	it("accepts a second blade under the Edict of Open Gates", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: KNOWN, visitor: { ...VISITOR, gifts: ["blade"] }, law: "openGates", stock: { blade: 1 } } });

		expect(performAction(game, "leave:blade").run.visitor?.gifts).toHaveLength(2);
	});

	it("breaks nothing and teaches nothing when he ends it quickly", () => {
		expect.hasAssertions();

		const game = performAction(buildArrival({ shed: 1e20, suspicion: 0.5 }), "stance:terrible");

		expect(game.run).toMatchObject({ rooms: {}, suspicion: 0.45, shed: 1e20 });
		expect(game.legacy.families.varo).toStrictEqual({ generation: 1, experience: 0, spared: 0 });
	});

	it("calms the court less each time he ends it quickly", () => {
		expect.hasAssertions();

		const game = performAction(buildArrival({ suspicion: 0.5, uses: { "stance:terrible": 1 } }), "stance:terrible");

		expect(game.run.suspicion).toBeCloseTo(0.46);
	});

	it("breaks four different rooms when he lets a strong visitor wreck the place", () => {
		expect.hasAssertions();

		expect(Object.values(performAction(buildArrival({ shed: 1e20 }), "stance:gentle").run.rooms)).toStrictEqual([1, 1, 1, 1]);
	});

	it("breaks as many rooms as the answer promised, though the blow itself weakens him", () => {
		expect.hasAssertions();

		const visitor = { ...ARRIVED, gifts: ["blade"] };
		const game = buildArrival({ shed: 1000, stock: { soldiers: 120 }, visitor });
		const promise = getGameView(game).moment!.choices.find(({ id }) => id === "stance:gentle")!.detail;
		const next = performAction(game, "stance:gentle");

		expect(promise).toContain("They break one room");
		expect(countRoomsWrecked(next, visitor)).toBe(2);
		expect(Object.values(next.run.rooms)).toStrictEqual([1]);
	});

	it("breaks the library and the great hall first for a visitor with a map", () => {
		expect.hasAssertions();

		const game = performAction(buildArrival({ shed: 1e10, visitor: { ...ARRIVED, gifts: ["map"] } }), "stance:gentle");

		expect(Object.keys(game.run.rooms).toSorted()).toStrictEqual(["greatHall", "library"]);
	});

	it("breaks the library and the great hall again for a visitor with a map, whatever the luck", () => {
		expect.hasAssertions();

		const run = { shed: 1e10, visitor: { ...ARRIVED, gifts: ["map"] }, rooms: { library: 2, greatHall: 2 } };
		const results = Array.from({ length: 20 }, (_, random) => performAction({ ...buildArrival(run), random }, "stance:gentle").run.rooms);

		expect(results).toStrictEqual(Array.from({ length: 20 }, () => ({ library: 3, greatHall: 3 })));
	});

	it("knocks three times the embers out of him when no room is left to break", () => {
		expect.hasAssertions();

		const rooms = { gatehouse: 3, barracks: 3, armoury: 3, treasury: 3, library: 3, greatHall: 3 };
		const spared = performAction(buildArrival({ rooms: { ...rooms, kitchens: 2 } }), "stance:gentle").run.shed;

		expect(performAction(buildArrival({ rooms: { ...rooms, kitchens: 3 } }), "stance:gentle").run.shed).toBeCloseTo(spared * 3);
	});

	it("breaks no room that belongs to a part of the castle still unknown", () => {
		expect.hasAssertions();

		const rooms = { gatehouse: 3, treasury: 3, library: 3, greatHall: 3 };
		const game = performAction(buildArrival({ shed: 1e20, unlocks: { stair: 0 }, rooms }), "stance:gentle");

		expect(game.run.rooms).toStrictEqual(rooms);
	});

	it("breaks the last undamaged room once in one fight", () => {
		expect.hasAssertions();

		const rooms = { gatehouse: 3, barracks: 3, armoury: 3, treasury: 3, library: 3, greatHall: 3, kitchens: 1 };

		expect(performAction(buildArrival({ shed: 1e20, rooms }), "stance:gentle").run.rooms.kitchens).toBe(2);
	});

	it("tells what a broken room changed in real totals", () => {
		expect.hasAssertions();

		const rooms = { gatehouse: 3, armoury: 3, treasury: 3, library: 3, greatHall: 3, kitchens: 3 };
		const game = performAction(buildArrival({ shed: 1e20, rooms }), "stance:gentle");

		expect(getGameView(game).moment!.text).toContain("Embers a second from each soldier: from 0.2 to 0.3");
	});

	it("sends the same visitor home alive, to come back stronger", () => {
		expect.hasAssertions();

		const game = performAction(buildArrival({ suspicion: 0.5 }), "stance:mercy");

		expect(game.run).toMatchObject({ rooms: {}, suspicion: 0.56 });
		expect(game.legacy.families.varo).toStrictEqual({ generation: 0, experience: 6, spared: 1 });
	});

	it("teaches the family twice as much while the chronicler is present", () => {
		expect.hasAssertions();

		const game = performAction(buildArrival({ officers: { ishe: "present" } }), "stance:mercy");

		expect(game.legacy.families.varo.experience).toBe(12);
	});
});

describe("getGameView", () => {
	it("says in the first fight that he can't lose it", () => {
		expect.hasAssertions();

		expect(getGameView(buildArrival()).moment!.text).toContain("You can't lose this one");
	});

	it("leaves suspicion out of the answers before it is known", () => {
		expect.hasAssertions();

		const details = getGameView(buildArrival()).moment!.choices.map(({ detail }) => detail);

		expect(details.join(" ")).not.toContain("uspicion");
	});

	it("says that every blow lands on him when no room is left to break", () => {
		expect.hasAssertions();

		const rooms = { gatehouse: 3, barracks: 3, armoury: 3, treasury: 3, library: 3, greatHall: 3, kitchens: 3 };
		const { detail } = getGameView(buildArrival({ rooms })).moment!.choices[1]!;

		expect(detail).toContain("There is nothing left to break, so every blow lands on you.");
	});

	it("says what a family keeps when nobody can get any closer this year", () => {
		expect.hasAssertions();

		const { detail } = getGameView(buildArrival({ shed: 1e20 })).moment!.choices[2]!;

		expect(detail).toContain("Nobody can get past 75% of the way to killing you this year");
	});

	it("shows one blade wanted and none left on the path", () => {
		expect.hasAssertions();

		const { panels } = getGameView(buildGame({ run: { unlocks: KNOWN, visitor: VISITOR, stock: { blade: 3 } } }));

		expect(panels.find(({ id }) => id === "stair")!.actions[0]).toMatchObject({ id: "leave:blade", owned: 0, limit: 1 });
	});

	it("shows the climber's activity at the share of the stair climbed", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: KNOWN, visitor: { ...VISITOR, remaining: 50 } } });

		expect(getGameView(game).panels.find(({ id }) => id === "stair")?.activity).toStrictEqual({ kind: "climb", intensity: 0.75 });
	});
});

describe("advanceGame", () => {
	it("opens the arrival when the visitor reaches the door", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { unlocks: KNOWN, visitor: { ...VISITOR, remaining: 1 } } }), 1.5);

		expect(getGameView(game).moment?.kind).toBe("arrival");
	});

	it("holds the visitor still while a moment waits", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: KNOWN, visitor: VISITOR }, moments: [{ kind: "opening" }] });

		expect(advanceGame(game, 10).run.visitor?.remaining).toBe(100);
	});
});

const readVisitId = (game: Game) => getGameView(game).panels.find(({ visitor }) => visitor)?.visitor?.id;

describe("getGameView", () => {
	it("returns a different visitor id after a fight", () => {
		expect.hasAssertions();

		expect(readVisitId(buildGame({ run: { unlocks: KNOWN, visitor: VISITOR, fights: 1 } }))).not.toBe(
			readVisitId(buildGame({ run: { unlocks: KNOWN, visitor: VISITOR, fights: 0 } })),
		);
	});

	it("returns a different visitor id after a reset", () => {
		expect.hasAssertions();

		expect(readVisitId(buildGame({ run: { unlocks: KNOWN, visitor: VISITOR }, legacy: { resets: 1 } }))).not.toBe(
			readVisitId(buildGame({ run: { unlocks: KNOWN, visitor: VISITOR }, legacy: { resets: 0 } })),
		);
	});
});
