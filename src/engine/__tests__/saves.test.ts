import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { advanceGame, getGameView, performAction, restoreGame, serializeGame } from "#/engine/game.ts";
import { UNLOCKS } from "#/content/unlocks.ts";
import { buildGame } from "./buildGame.ts";

const VERSION_3_SAVES = ["version-3.json", "version-3-arrival.json", "version-3-reset.json"];

// the least a version 3 save can hold
const VERSION_3_GAME = {
	...buildGame(),
	version: 3,
	run: {
		...buildGame().run,
		shed: 0,
		peakShed: 0,
		purse: 0,
		journey: null,
		craft: null,
		lastRoadId: null,
	},
};

const readSave = (name: string) => readFile(new URL(`./saves/${name}`, import.meta.url), "utf8");

const convertExperience = (experience: number) => {
	const families = { ...VERSION_3_GAME.legacy.families, varo: { generation: 3, experience, spared: 0 } };
	const save = { ...VERSION_3_GAME, legacy: { ...VERSION_3_GAME.legacy, families } };
	return restoreGame(JSON.stringify({ format: "long-live-the-lord", game: save })).legacy.families.varo.experience;
};

describe("serializeGame", () => {
	it("returns text that restores the same game", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { stock: { soldiers: 3 }, officers: { omu: 0 } } }), 10);

		expect(restoreGame(serializeGame(game))).toStrictEqual(game);
	});
});

describe("restoreGame", () => {
	it("returns a playable game for a version 1 save made before time away and scenes were recorded", async () => {
		expect.hasAssertions();

		const game = advanceGame(restoreGame(await readSave("version-1.json")), 60);

		expect(game).toMatchObject({ version: 4, awaySeconds: 0, run: { trained: 42 }, legacy: { scenes: {} } });
		expect(getGameView(game).panels.map(({ id }) => id)).toStrictEqual(["throne", "barracks", "roads", "workshop", "stair"]);
	});

	it("returns a version 2 save with its names, soldiers and sabotage brought up to date", async () => {
		expect.hasAssertions();

		const saved = JSON.parse(await readSave("version-2.json")).game;
		const game = restoreGame(await readSave("version-2.json"));

		expect(game.run.stock.soldiers).toBe(saved.run.stock.soldiers + 6);
		expect(game.run.levels).toMatchObject({ slouch: 1, stance: 1, bunks: 1 });
		expect(getGameView(game).panels.map(({ id }) => id)).toStrictEqual(["throne", "barracks", "roads", "workshop", "stair", "court"]);
	});

	it("tells no story of a version 2 save's own parts again", async () => {
		expect.hasAssertions();

		const game = restoreGame(await readSave("version-2.json"));
		const known = Object.keys(game.run.unlocks).map((id) => `unlock:${id}`);
		let played = game;
		const told: string[] = [];
		for (let second = 0; second < 900; second++) {
			const { moment } = getGameView(played);
			if (moment) told.push(moment.id);
			played = advanceGame(moment ? performAction(played, moment.choices[0]!.id) : played, 1);
		}

		expect(told.length).toBeGreaterThan(0);
		expect(told.filter((id) => known.includes(id))).toStrictEqual([]);
	});

	it("counts every part and family of a version 2 save as told", async () => {
		expect.hasAssertions();

		const { announced } = restoreGame(await readSave("version-2.json")).legacy;

		expect(announced).toMatchObject({ sabotage: 1, "material:paper": 1, "family:bell": 1, "family:sanni": 1 });
	});

	it("counts only the stories there were as told in a version 2 save made after a reset", async () => {
		expect.hasAssertions();

		const { resets, announced } = restoreGame(await readSave("version-2-reset.json")).legacy;

		expect(resets).toBe(1);
		expect(UNLOCKS.filter(({ id, story }) => story && !announced[id]).map(({ id }) => id)).toStrictEqual([
			"veterans",
			"memory:road",
			"memory:lunch",
			"memory:steps",
			"horn",
			"letters",
			"name",
			"ceiling",
		]);
	});

	it("returns the new answers for a version 2 save made with a visitor at the door", async () => {
		expect.hasAssertions();

		const game = performAction(restoreGame(await readSave("version-2-arrival.json")), "moment:rise");

		expect(getGameView(game).moment!.choices.map(({ id }) => id)).toStrictEqual(["stance:terrible", "stance:gentle", "stance:mercy"]);
		expect(performAction(game, "stance:mercy").run.fights).toBe(3);
	});

	it("returns the open scene of a version 2 save", async () => {
		expect.hasAssertions();

		const game = performAction(restoreGame(await readSave("version-2-scene.json")), "moment:rise");

		expect(getGameView(game).moment!.id).toBe("scene:wedding");
		expect(performAction(game, "scene:wedding:present").moments).toStrictEqual([]);
	});

	it.each(VERSION_3_SAVES)("returns a playable game for %s, made by the version before", async (name) => {
		expect.hasAssertions();

		let game = restoreGame(await readSave(name));
		const { fights, seconds } = game.run;
		for (let second = 0; second < 400; second++) {
			const { moment } = getGameView(game);
			game = advanceGame(moment ? performAction(game, moment.choices[0]!.id) : game, 1);
		}

		expect(game.version).toBe(4);
		expect(game.run.fights).toBeGreaterThan(fights);
		expect(game.run.seconds).toBeGreaterThan(seconds);
	});

	it("takes 10 power from a version 3 save for every ember it had gathered", async () => {
		expect.hasAssertions();

		const saved = JSON.parse(await readSave("version-3-arrival.json")).game;

		expect(restoreGame(await readSave("version-3-arrival.json")).run.lost).toBeCloseTo(saved.run.gathered * 10);
	});

	it("takes at least the power that opened the parts a version 3 save had", async () => {
		expect.hasAssertions();

		expect(restoreGame(await readSave("version-3.json")).run.lost).toBeGreaterThanOrEqual(450_000);
	});

	it("keeps the room for embers that a version 3 save had paid for", () => {
		expect.hasAssertions();

		const save = { ...VERSION_3_GAME, run: { ...VERSION_3_GAME.run, levels: { brazier: 10 }, stock: { embers: 5 } } };
		const embers = getGameView(restoreGame(JSON.stringify({ format: "long-live-the-lord", game: save }))).resources[0]!;

		expect(embers.limit!.toNumber()).toBeGreaterThanOrEqual(50 * 1.8 ** 10);
	});

	it("tells the story of a family that a version 3 save had only opened the road for", () => {
		expect.hasAssertions();

		const unlocks = { stair: 0, roads: 0, monastery: 0 };
		const save = { ...VERSION_3_GAME, run: { ...VERSION_3_GAME.run, unlocks }, legacy: { ...VERSION_3_GAME.legacy, announced: unlocks } };
		const { run, legacy } = restoreGame(JSON.stringify({ format: "long-live-the-lord", game: save }));

		expect(run.unlocks).not.toHaveProperty("family:bell");
		expect(legacy.announced).not.toHaveProperty("family:bell");
	});

	it("turns what a family had learned into whole points, with some left to show them", () => {
		expect.hasAssertions();

		expect(convertExperience(13.371)).toBe(7);
		expect(convertExperience(900)).toBe(20);
	});

	it("keeps the soldiers, embers and iron of a version 3 save within their limits", async () => {
		expect.hasAssertions();

		const saved = JSON.parse(await readSave("version-3.json")).game;
		const { resources } = getGameView(restoreGame(await readSave("version-3.json")));
		const amounts = Object.fromEntries(resources.map(({ id, amount }) => [id, amount.toNumber()]));

		expect(amounts).toMatchObject({ embers: saved.run.stock.embers, soldiers: 41, iron: 10 });
		expect(resources.filter(({ amount, limit }) => amount.gt(limit!)).map(({ id }) => id)).toStrictEqual([]);
	});

	it("gives a version 3 save's spare blades and tonics to the soldiers and the lord", async () => {
		expect.hasAssertions();

		expect(restoreGame(await readSave("version-3-arrival.json")).run.levels).toMatchObject({ arms: 5, tea: 5 });
	});

	it("turns a version 3 save's habits into the first steps against each weapon", async () => {
		expect.hasAssertions();

		const { levels } = restoreGame(await readSave("version-3-arrival.json")).run;

		expect(levels).toMatchObject({ skipPractice: 1, carryTea: 1, ladle: 1, badLight: 1, lowHat: 1 });
		expect(levels).not.toHaveProperty("backToWindow");
	});

	it("tells what has changed first in a version 3 save, and only then who is at the door", async () => {
		expect.hasAssertions();

		const game = restoreGame(await readSave("version-3-arrival.json"));

		expect(getGameView(game).moment!.title).toBe("While you were asleep");
		expect(getGameView(performAction(game, "moment:rise")).moment!.kind).toBe("arrival");
	});

	it("gives the message about what has changed an id of its own", () => {
		expect.hasAssertions();

		const save = {
			...VERSION_3_GAME,
			run: { ...VERSION_3_GAME.run, unlocks: { stair: 0 } },
			moments: [{ kind: "aftermath", title: "title-1", text: "text-1" }],
		};
		const game = restoreGame(JSON.stringify({ format: "long-live-the-lord", game: save }));

		expect(getGameView(game).moment!.id).not.toBe(getGameView(performAction(game, "moment:rise")).moment!.id);
	});

	it("refuses an older save whose parts are the wrong kind", async () => {
		expect.hasAssertions();

		const save = JSON.parse(await readSave("version-2.json"));
		save.game.run.visitor = { familyId: "varo", gifts: 3 };

		expect(() => restoreGame(JSON.stringify(save))).toThrow("damaged");
	});

	it("refuses text that isn't JSON", () => {
		expect.hasAssertions();

		expect(() => restoreGame("{")).toThrow("can't be read");
	});

	it("refuses JSON from somewhere else", () => {
		expect.hasAssertions();

		expect(() => restoreGame('{"game":{}}')).toThrow("isn't a save from this game");
	});

	it("refuses a save from a newer version", () => {
		expect.hasAssertions();

		expect(() => restoreGame(serializeGame(buildGame({ version: 99 })))).toThrow("newer version");
	});

	it("refuses a save with something other than a number in the stock", () => {
		expect.hasAssertions();

		expect(() => restoreGame(serializeGame(buildGame({ run: { stock: { iron: Number.NaN } } })))).toThrow("damaged (iron)");
	});

	it("refuses a save with a journey of no length", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { journeys: [{ id: "quarry", remaining: 0, duration: 0 }] } });

		expect(() => restoreGame(serializeGame(game))).toThrow("damaged (duration)");
	});

	it("refuses a save with a whole tick or more pending", () => {
		expect.hasAssertions();

		expect(() => restoreGame(serializeGame(buildGame({ pending: 1e15 })))).toThrow("damaged (pending)");
	});

	it("starts a resource and a family missing from the save at nothing", () => {
		expect.hasAssertions();

		const save = JSON.parse(serializeGame(buildGame()));
		delete save.game.run.stock.paper;
		delete save.game.legacy.families.bell;

		expect(restoreGame(JSON.stringify(save))).toStrictEqual(buildGame());
	});

	it("refuses a save with a family missing its experience", () => {
		expect.hasAssertions();

		const save = JSON.parse(serializeGame(buildGame()));
		delete save.game.legacy.families.bell.experience;

		expect(() => restoreGame(JSON.stringify(save))).toThrow("damaged (experience)");
	});

	it("drops a field the game no longer knows", () => {
		expect.hasAssertions();

		const save = JSON.parse(serializeGame(buildGame()));
		save.game.run.retired = "anything";

		expect(restoreGame(JSON.stringify(save))).toStrictEqual(buildGame());
	});

	it("drops a road, a job and a scene the game no longer knows", () => {
		expect.hasAssertions();

		const timing = { remaining: 5, duration: 10 };
		const run = { journeys: [{ id: "retired", ...timing }], crafts: [{ id: "retired", ...timing }] };

		expect(restoreGame(serializeGame(buildGame({ run, moments: [{ kind: "scene", sceneId: "retired" }] })))).toStrictEqual(buildGame());
	});

	it("drops an arrival with nobody at the door", () => {
		expect.hasAssertions();

		expect(restoreGame(serializeGame(buildGame({ moments: [{ kind: "arrival" }] }))).moments).toStrictEqual([]);
	});

	it("adds the arrival missing for a visitor at the door", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: 0, remaining: 0, duration: 200, breath: 100, moodId: null };

		expect(restoreGame(serializeGame(buildGame({ run: { visitor } }))).moments).toStrictEqual([{ kind: "arrival" }]);
	});
});
