import { describe, expect, it } from "vitest";
import { advanceGame, getGameView, performAction } from "#/engine/game.ts";
import type { Visitor } from "#/engine/state.ts";
import { getCloseness } from "#/engine/systems/visitors.ts";
import { buildGame } from "./buildGame.ts";

const VISITOR: Visitor = { familyId: "varo", generation: 0, gifts: [], remaining: 100, duration: 200 };
const ARRIVED: Visitor = { ...VISITOR, remaining: 0 };

describe("getCloseness", () => {
	it("returns more for a favourite gift than for another", () => {
		expect.hasAssertions();

		const favourite = getCloseness(buildGame(), { ...VISITOR, gifts: ["blade"] }, 1);

		expect(favourite).toBeGreaterThan(getCloseness(buildGame(), { ...VISITOR, gifts: ["tonic"] }, 1));
	});

	it("returns more when the habit the family tests is neglected", () => {
		expect.hasAssertions();

		const neglected = getCloseness(buildGame({ run: { levels: { swordArm: 3 } } }), VISITOR, 1);

		expect(neglected).toBeGreaterThan(getCloseness(buildGame(), VISITOR, 1));
	});

	it("returns the same when a habit the family doesn't test is neglected", () => {
		expect.hasAssertions();

		expect(getCloseness(buildGame({ run: { levels: { sharpEye: 3 } } }), VISITOR, 1)).toBe(getCloseness(buildGame(), VISITOR, 1));
	});

	it("returns at most 0.75 before the first reset", () => {
		expect.hasAssertions();

		expect(getCloseness(buildGame({ run: { shed: 1e20 } }), VISITOR, 1)).toBe(0.75);
	});
});

describe("performAction", () => {
	it("uses up the gift it leaves on the stair", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { stair: 0 }, visitor: VISITOR, stock: { blade: 2 } } }), "leave:blade");

		expect(game.run).toMatchObject({ stock: { blade: 1 }, visitor: { gifts: ["blade"] }, suspicion: 0.012 });
	});

	it("refuses a fourth gift", () => {
		expect.hasAssertions();

		const visitor = { ...VISITOR, gifts: ["blade", "blade", "blade"] };
		const game = buildGame({ run: { unlocks: { stair: 0 }, visitor, stock: { blade: 1 } } });

		expect(performAction(game, "leave:blade")).toBe(game);
	});

	it("accepts a fourth gift under the Edict of Open Gates", () => {
		expect.hasAssertions();

		const visitor = { ...VISITOR, gifts: ["blade", "blade", "blade"] };
		const game = buildGame({ run: { unlocks: { stair: 0 }, visitor, law: "openGates", stock: { blade: 1 } } });

		expect(performAction(game, "leave:blade").run.visitor?.gifts).toHaveLength(4);
	});

	it("wrecks no room when the visitor barely scratches him", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { visitor: ARRIVED }, moments: [{ kind: "arrival" }] }), "stance:terrible");

		expect(game.run.rooms).toStrictEqual({});
	});

	it("wrecks four different rooms when the visitor nearly wins", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { shed: 1e20, visitor: ARRIVED }, moments: [{ kind: "arrival" }] }), "stance:gentle");

		expect(Object.values(game.run.rooms)).toStrictEqual([1, 1, 1, 1]);
	});

	it("wrecks the last undamaged room once in one fight", () => {
		expect.hasAssertions();

		const rooms = { gatehouse: 3, barracks: 3, armoury: 3, treasury: 3, library: 3, greatHall: 3, kitchens: 1 };
		const game = buildGame({ run: { shed: 1e20, visitor: ARRIVED, rooms }, moments: [{ kind: "arrival" }] });

		expect(performAction(game, "stance:gentle").run.rooms.kitchens).toBe(2);
	});

	it("leaves an heir after a fight", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { visitor: ARRIVED }, moments: [{ kind: "arrival" }] }), "stance:gentle");

		expect(game.legacy.families.varo.generation).toBe(1);
	});

	it("refuses to trip before the third fight of the first run", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { visitor: ARRIVED, fights: 1 }, moments: [{ kind: "arrival" }] });

		expect(performAction(game, "stance:clumsy")).toBe(game);
	});

	it("lowers suspicion when he fights as expected", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { visitor: ARRIVED, suspicion: 0.5 }, moments: [{ kind: "arrival" }] });

		expect(performAction(game, "stance:terrible").run.suspicion).toBeCloseTo(0.45);
	});

	it("raises suspicion when he holds back", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { visitor: ARRIVED, suspicion: 0.5 }, moments: [{ kind: "arrival" }] });

		expect(performAction(game, "stance:gentle").run.suspicion).toBeCloseTo(0.52);
	});
});

describe("advanceGame", () => {
	it("opens the arrival when the visitor reaches the door", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { unlocks: { stair: 0 }, visitor: { ...VISITOR, remaining: 1 } } }), 1.5);

		expect(getGameView(game).moment?.kind).toBe("arrival");
	});

	it("shows the climber's activity at the share of the stair climbed", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { stair: 0 }, visitor: { ...VISITOR, remaining: 50 } } });

		expect(getGameView(game).panels.find(({ id }) => id === "stair")?.activity).toStrictEqual({ kind: "climb", intensity: 0.75 });
	});

	it("holds the visitor still while a moment waits", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { stair: 0 }, visitor: VISITOR }, moments: [{ kind: "opening" }] });

		expect(advanceGame(game, 10).run.visitor?.remaining).toBe(100);
	});
});
