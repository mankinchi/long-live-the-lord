import { describe, expect, it } from "vitest";
import { getGameView, performAction } from "#/engine/game.ts";
import type { Game, Run, Visitor } from "#/engine/state.ts";
import { countRoomsWrecked } from "#/engine/systems/arrivals.ts";
import { buildGame } from "./buildGame.ts";

const VARO: Visitor = { familyId: "varo", generation: 0, gifts: 0, remaining: 0, duration: 200, breath: 100, moodId: null };
const BELL: Visitor = { ...VARO, familyId: "bell" };
const SANNI: Visitor = { ...VARO, familyId: "sanni" };
const KNOWN = { stair: 0, barracks: 0, workshop: 0, "material:iron": 0 };
// weak enough for anyone to get 90% of the way
const WEAK = { lost: 40_000_000_000 };
const EVERY_ROOM = { gatehouse: 3, barracks: 3, armoury: 3, treasury: 3, library: 3, greatHall: 3, kitchens: 3 };

const buildArrival = (visitor: Visitor, run: Partial<Omit<Run, "stock">> & { stock?: Partial<Run["stock"]> } = {}) =>
	buildGame({ run: { ...WEAK, unlocks: KNOWN, visitor, ...run }, moments: [{ kind: "arrival" }] });

const tellEnding = (told: number) => {
	const game = buildArrival(VARO);
	game.legacy.scenes["ending:varo:0"] = told;
	return getGameView(performAction(game, "stance:gentle")).moment!.text.split("\n\n")[0]!;
};

const tellArrival = (told: number) => {
	const game = buildArrival({ ...VARO, generation: told });
	game.legacy.scenes["arrival:varo"] = told;
	return getGameView(game).moment!.text;
};

const getDetail = (game: Game, choiceId: string) => getGameView(game).moment!.choices.find(({ id }) => id === choiceId)!.detail!;

const describeReceiving = (iron: number) =>
	getGameView(performAction(buildArrival({ ...VARO, moodId: "guest" }, { stock: { iron } }), "stance:terrible")).moment!.text;

const wreckLibrary = (library: number) =>
	getGameView(performAction(buildArrival(VARO, { rooms: { ...EVERY_ROOM, library } }), "stance:gentle")).moment!.text;

const describeLesson = (experience: number) => {
	const game = buildArrival(VARO, { officers: { ishe: 60 } });
	game.legacy.families.varo.experience = experience;
	return getDetail(game, "stance:mercy");
};

describe("countRoomsWrecked", () => {
	it("returns one room from a fifth of the way, two from two fifths and three from three fifths", () => {
		expect.hasAssertions();

		expect(countRoomsWrecked(buildGame({ run: { ...WEAK, met: { varo: 1 } } }), VARO)).toBe(0);
		expect(countRoomsWrecked(buildGame({ run: WEAK }), VARO)).toBe(1);
		expect(countRoomsWrecked(buildGame({ run: WEAK }), { ...VARO, gifts: 2 })).toBe(2);
		expect(countRoomsWrecked(buildGame({ run: WEAK }), { ...VARO, gifts: 3 })).toBe(3);
	});

	it("returns twice the rooms for a visitor in a hurry", () => {
		expect.hasAssertions();

		expect(countRoomsWrecked(buildGame({ run: { ...WEAK, unlocks: KNOWN } }), { ...VARO, gifts: 2, moodId: "hurried" })).toBe(4);
	});

	it("returns no room for a monk or an archer", () => {
		expect.hasAssertions();

		expect(countRoomsWrecked(buildGame({ run: WEAK }), BELL)).toBe(0);
		expect(countRoomsWrecked(buildGame({ run: WEAK }), { ...SANNI, gifts: 3 })).toBe(0);
	});
});

describe("performAction", () => {
	it("wrecks rooms and knocks out embers when a Varo does their worst", () => {
		expect.hasAssertions();

		const { run } = performAction(buildArrival({ ...VARO, gifts: 3 }), "stance:gentle");

		expect(Object.values(run.rooms)).toStrictEqual([1, 1, 1]);
		expect(run).toMatchObject({ gathered: 25, bruises: 0, holes: 0, fights: 1, met: { varo: 1 }, visitor: null });
	});

	it("leaves a bruise for each round a monk lasts, and wrecks nothing", () => {
		expect.hasAssertions();

		const { run } = performAction(buildArrival({ ...BELL, breath: 70 }), "stance:gentle");

		expect(run).toMatchObject({ rooms: {}, bruises: 7, holes: 0 });
	});

	it("leaves a hole for each arrow that lands, and wrecks nothing", () => {
		expect.hasAssertions();

		const { run } = performAction(buildArrival({ ...SANNI, gifts: 3 }), "stance:gentle");

		expect(run).toMatchObject({ rooms: {}, bruises: 0, holes: 8 });
	});

	it("gives the rooms and embers that the answer promised", () => {
		expect.hasAssertions();

		const game = buildArrival({ ...VARO, gifts: 2 }, { stock: { soldiers: 100 } });

		expect(getDetail(game, "stance:gentle")).toBe(
			"They wreck 2 rooms, and each one makes something better for you from now on. 2.92K embers are knocked out of you.",
		);
		expect(performAction(game, "stance:gentle").run.gathered).toBe(2925);
	});

	it("wastes none of the embers a fight knocks out", () => {
		expect.hasAssertions();

		const { stock } = performAction(buildArrival({ ...VARO, gifts: 2 }, { stock: { soldiers: 100, embers: 95 } }), "stance:gentle").run;

		expect(stock.embers).toBe(3020);
	});

	it("knocks out twice the embers when no room is left to break", () => {
		expect.hasAssertions();

		const run = { stock: { soldiers: 1000 } };
		const spared = performAction(buildArrival(VARO, { ...run, rooms: { ...EVERY_ROOM, armoury: 2 } }), "stance:gentle").run.gathered;

		expect(performAction(buildArrival(VARO, { ...run, rooms: EVERY_ROOM }), "stance:gentle").run.gathered).toBe(spared * 2);
	});

	it("breaks no room that belongs to a part of the castle still unknown", () => {
		expect.hasAssertions();

		const rooms = { gatehouse: 3, treasury: 3, library: 3, greatHall: 3 };
		const game = performAction(buildArrival({ ...VARO, gifts: 3 }, { unlocks: { stair: 0 }, rooms }), "stance:gentle");

		expect(game.run.rooms).toStrictEqual(rooms);
	});

	it("remembers the closest anyone has come, through every run", () => {
		expect.hasAssertions();

		const { run, legacy } = performAction(buildArrival({ ...BELL, breath: 70 }), "stance:gentle");

		expect(run.bestCloseness).toBeCloseTo(0.35);
		expect(legacy.closest).toBeCloseTo(0.35);
	});

	it("wrecks nothing, teaches nothing and calms the court when he ends it quickly", () => {
		expect.hasAssertions();

		const { run, legacy } = performAction(buildArrival({ ...VARO, gifts: 3 }, { suspicion: 0.5 }), "stance:terrible");

		expect(run).toMatchObject({ rooms: {}, gathered: 0, suspicion: 0.4 });
		expect(legacy.families.varo).toStrictEqual({ generation: 1, experience: 0, spared: 0 });
	});

	it("calms the court more, the more suspicious it is, when he ends it quickly", () => {
		expect.hasAssertions();

		expect(performAction(buildArrival(VARO, { suspicion: 0.8 }), "stance:terrible").run.suspicion).toBeCloseTo(0.544);
		expect(performAction(buildArrival(VARO, { suspicion: 0.2 }), "stance:terrible").run.suspicion).toBeCloseTo(0.184);
	});

	it("calms the court less each time he ends it quickly, down to a twentieth", () => {
		expect.hasAssertions();

		const once = performAction(buildArrival(VARO, { suspicion: 0.5, uses: { "stance:terrible": 1 } }), "stance:terrible");
		const often = performAction(buildArrival(VARO, { suspicion: 0.5, uses: { "stance:terrible": 40 } }), "stance:terrible");

		expect(once.run.suspicion).toBeCloseTo(0.425, 4);
		expect(often.run.suspicion).toBeCloseTo(0.495, 4);
	});

	it("calms the court twice as much when he scares off a frightened visitor", () => {
		expect.hasAssertions();

		const { run } = performAction(buildArrival({ ...VARO, moodId: "frightened" }, { suspicion: 0.5 }), "stance:terrible");

		expect(run.suspicion).toBeCloseTo(0.3);
	});

	it("teaches the family and brings the same visitor back after showing them how to beat him", () => {
		expect.hasAssertions();

		const { run, legacy } = performAction(buildArrival(VARO), "stance:mercy");

		expect(run).toMatchObject({ rooms: {}, gathered: 0, suspicion: 0.05 });
		expect(legacy.families.varo).toStrictEqual({ generation: 0, experience: 10, spared: 1 });
	});

	it("teaches the family twice as much while the chronicler is present", () => {
		expect.hasAssertions();

		expect(performAction(buildArrival(VARO, { officers: { ishe: 0 } }), "stance:mercy").legacy.families.varo.experience).toBe(20);
	});

	it("teaches the family twice as much, unnoticed, when the visitor came to learn", () => {
		expect.hasAssertions();

		const { run, legacy } = performAction(buildArrival({ ...VARO, moodId: "student" }), "stance:mercy");

		expect(getDetail(buildArrival({ ...VARO, moodId: "student" }, { unlocks: { ...KNOWN, suspicion: 0 } }), "stance:mercy")).toContain(
			"Nobody gets suspicious.",
		);
		expect(run.suspicion).toBe(0);
		expect(legacy.families.varo.experience).toBe(20);
	});

	it("teaches no family more than 40 points", () => {
		expect.hasAssertions();

		const game = buildArrival(VARO);
		game.legacy.families.varo.experience = 35;

		expect(performAction(game, "stance:mercy").legacy.families.varo.experience).toBe(40);
	});

	it("takes half a store of iron from a Varo who has brought a present, whatever he answers", () => {
		expect.hasAssertions();

		const visitor = { ...VARO, moodId: "guest" };

		expect(performAction(buildArrival(visitor), "stance:gentle").run.stock.iron).toBe(20);
		expect(performAction(buildArrival(visitor), "stance:terrible").run.stock.iron).toBe(20);
	});

	it("gives back the material for a present that wasn't finished in time", () => {
		expect.hasAssertions();

		const crafts = [{ id: "blade", remaining: 5, duration: 14 }];
		const { run } = performAction(buildArrival({ ...VARO, gifts: 1 }, { crafts }), "stance:terrible");

		expect(run).toMatchObject({ crafts: [], stock: { iron: 12 } });
	});

	it("says how much of a present there was room for", () => {
		expect.hasAssertions();

		expect(describeReceiving(0)).toContain("They had brought you 20 iron, wrapped in a cloth.");
		expect(describeReceiving(30)).toContain("You only had room for 10.");
		expect(describeReceiving(40)).toContain("Your store is full, so you gave it back.");
	});

	it("leaves twice the bruises and holes when the visitor is in a hurry", () => {
		expect.hasAssertions();

		expect(performAction(buildArrival({ ...BELL, breath: 70, moodId: "hurried" }), "stance:gentle").run.bruises).toBe(14);
		expect(performAction(buildArrival({ ...SANNI, gifts: 3, moodId: "hurried" }), "stance:gentle").run.holes).toBe(16);
	});

	it("raises suspicion by 6% for a visitor with an audience, and by 2% for any other", () => {
		expect.hasAssertions();

		expect(performAction(buildArrival({ ...VARO, moodId: "audience" }), "stance:gentle").run.suspicion).toBeCloseTo(0.06);
		expect(performAction(buildArrival(VARO), "stance:gentle").run.suspicion).toBeCloseTo(0.02);
	});

	it("counts only a fight he has let run as the closest anyone has come", () => {
		expect.hasAssertions();

		expect(performAction(buildArrival({ ...VARO, gifts: 3 }), "stance:mercy").legacy.closest).toBe(0);
		expect(performAction(buildArrival({ ...VARO, gifts: 3 }), "stance:terrible").legacy.closest).toBe(0);
	});

	it("brings everyone back from leave once an archer has gone", () => {
		expect.hasAssertions();

		expect(performAction(buildArrival(SANNI, { officers: { omu: 90 } }), "stance:gentle").run.officers).toStrictEqual({ omu: 0 });
		expect(performAction(buildArrival(VARO, { officers: { omu: 90 } }), "stance:gentle").run.officers).toStrictEqual({ omu: 90 });
	});

	it("lets one blow through from a family that has been shown how, when all else would miss", () => {
		expect.hasAssertions();

		const game = buildArrival(SANNI, { officers: { omu: 0, ruda: 0 } });
		game.legacy.families.sanni.experience = 20;

		expect(performAction(game, "stance:gentle").run.holes).toBe(1);
	});

	it("writes three more letters after a fight, once people write", () => {
		expect.hasAssertions();

		const { run } = performAction(buildArrival(VARO, { unlocks: { ...KNOWN, letters: 0 } }), "stance:gentle");

		expect(run.letters).toHaveLength(3);
	});

	it("credits what a bruise is worth to the bruise, and not to a milestone the fight has passed", () => {
		expect.hasAssertions();

		const run = { lost: 39_999_990, stock: { soldiers: 100 } };
		const game = performAction(buildArrival({ ...BELL, breath: 100 }, run), "stance:gentle");

		expect(game.run.lost).toBeGreaterThan(40_000_000);
		expect(getGameView(game).moment!.text).toContain("Embers a second from each soldier: from 0.5 to 0.55.");
	});

	it("ends the soldiers' day off with the fight", () => {
		expect.hasAssertions();

		expect(performAction(buildArrival(BELL, { isResting: true }), "stance:gentle").run.isResting).toBe(false);
	});
});

describe("getGameView", () => {
	it("promises the next visitor what they will really get with no help", () => {
		expect.hasAssertions();

		const game = buildArrival({ ...BELL, breath: 90, gifts: 1 });
		const promised = getDetail(game, "stance:mercy").match(/the next would get (\d+)%/)![1];
		const { run, legacy } = performAction(game, "stance:mercy");
		const next = { ...BELL, remaining: 200 };
		const stair = getGameView({ ...game, moments: [], run: { ...run, visitor: next }, legacy }).panels.find(({ id }) => id === "stair")!;

		expect(Math.round(stair.visitor!.closeness * 100)).toBe(Number(promised));
	});

	it("promises the next archer no more than they get with every officer back from leave", () => {
		expect.hasAssertions();

		const game = buildArrival({ ...SANNI, duration: 180 }, { officers: { omu: 239 } });
		const promised = getDetail(game, "stance:mercy").match(/the next would get (\d+)%/)![1];
		const { run, legacy } = performAction(game, "stance:mercy");
		const next = { ...SANNI, remaining: 180, duration: 180 };
		const stair = getGameView({ ...game, moments: [], run: { ...run, visitor: next }, legacy }).panels.find(({ id }) => id === "stair")!;

		expect(Number(promised)).toBe(Math.round(stair.visitor!.closeness * 100));
	});

	it("says that Ishe would double what a family learns only while that is so", () => {
		expect.hasAssertions();

		expect(describeLesson(20)).toContain("It would be twice as much if Ishe weren't on leave.");
		expect(describeLesson(25)).not.toContain("twice as much");
	});

	it("says at the door when a family has been shown everything", () => {
		expect.hasAssertions();

		const game = buildArrival(VARO);
		game.legacy.families.varo.experience = 40;

		expect(getGameView(game).moment!.text).toContain("You have shown the Varo everything there is to show.");
	});

	it("offers no answer that teaches a family what it already knows", () => {
		expect.hasAssertions();

		const game = buildArrival(VARO);
		game.legacy.families.varo.experience = 40;

		expect(getGameView(game).moment!.choices.map(({ id }) => id)).toStrictEqual(["stance:terrible", "stance:gentle"]);
	});

	it("tells a different line each time the same kind of fight ends, and then none", () => {
		expect.hasAssertions();

		expect(tellEnding(0)).toContain("They went home to practise.");
		expect(tellEnding(1)).toContain("You had a word with your arm afterwards.");
		expect(tellEnding(2)).toMatch(/^The \w+ (is|are) wrecked\./);
	});

	it("tells a different line for each visitor of a family, and then none", () => {
		expect.hasAssertions();

		expect(tellArrival(0)).toContain("Kesh Varo kicked the door, which was open");
		expect(tellArrival(1)).toContain("Odai Varo knocked, waited to be let in");
		expect(tellArrival(5).startsWith("The Varo get one good swing")).toBe(true);
	});

	it("says in the first fight that nobody can win it", () => {
		expect.hasAssertions();

		expect(getGameView(buildArrival(VARO)).moment!.text).toContain("They can't win this one");
	});

	it("says at the door what a visitor who wrote first wants", () => {
		expect.hasAssertions();

		expect(getGameView(buildArrival({ ...BELL, moodId: "guest" })).moment!.text).toContain(
			"Brings half a store of moonwort for you, however you answer the door.",
		);
	});

	it("says that a quick end makes no difference to a calm court, and by how much it calms a worried one", () => {
		expect.hasAssertions();

		const unlocks = { ...KNOWN, suspicion: 0 };

		expect(getDetail(buildArrival(VARO, { unlocks, suspicion: 0.05 }), "stance:terrible")).toContain("The court is too calm already");
		expect(getDetail(buildArrival(VARO, { unlocks, suspicion: 0.5 }), "stance:terrible")).toContain("Suspicion falls from 50% to 40%.");
	});

	it("says that a quick end has been seen too often, and not that the court is calm, once it has worn out", () => {
		expect.hasAssertions();

		const run = { unlocks: { ...KNOWN, suspicion: 0 }, suspicion: 0.4, uses: { "stance:terrible": 12 } };
		const detail = getDetail(buildArrival(VARO, run), "stance:terrible");

		expect(detail).toContain("The court has seen it too often by now for it to help much.");
		expect(detail).not.toContain("too calm");
	});

	it("leaves suspicion out of the answers before it is known", () => {
		expect.hasAssertions();

		const details = getGameView(buildArrival(VARO)).moment!.choices.map(({ detail }) => detail);

		expect(details.join(" ")).not.toContain("uspicion");
	});

	it("tells a room that was already broken apart from a whole one", () => {
		expect.hasAssertions();

		expect(wreckLibrary(0)).toContain("The library is wrecked.");
		expect(wreckLibrary(1)).toContain("The library is wrecked even further.");
	});

	it("tells what a broken room changed in real totals", () => {
		expect.hasAssertions();

		const game = performAction(buildArrival(VARO, { lost: 0, rooms: { ...EVERY_ROOM, barracks: 0 } }), "stance:gentle");

		expect(getGameView(game).moment!.text).toContain("Embers a second from each soldier: from 0.5 to 0.57.");
	});
});
