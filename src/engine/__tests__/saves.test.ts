import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { advanceGame, getGameView, performAction, restoreGame, serializeGame } from "#/engine/game.ts";
import { UNLOCKS } from "#/content/unlocks.ts";
import { buildGame } from "./buildGame.ts";

const readSave = (name: string) => readFile(new URL(`./saves/${name}`, import.meta.url), "utf8");

describe("serializeGame", () => {
	it("returns text that restores the same game", () => {
		expect.hasAssertions();

		const game = advanceGame(buildGame({ run: { stock: { soldiers: 3 }, officers: { omu: "present" } } }), 10);

		expect(restoreGame(serializeGame(game))).toStrictEqual(game);
	});
});

describe("restoreGame", () => {
	it("returns a playable game for a version 1 save made before time away and scenes were recorded", async () => {
		expect.hasAssertions();

		const game = advanceGame(restoreGame(await readSave("version-1.json")), 60);

		expect(game).toMatchObject({ version: 3, awaySeconds: 0, run: { trained: 42 }, legacy: { scenes: {} } });
		expect(getGameView(game).panels.map(({ id }) => id)).toStrictEqual(["throne", "barracks", "roads", "workshop", "stair"]);
	});

	it("returns a version 2 save with its names, soldiers and gifts brought up to date", async () => {
		expect.hasAssertions();

		const saved = JSON.parse(await readSave("version-2.json")).game;
		const game = restoreGame(await readSave("version-2.json"));

		expect(saved.run.visitor.gifts).toHaveLength(3);
		expect(new Set(game.run.visitor!.gifts).size).toBe(game.run.visitor!.gifts.length);
		expect(game.run.stock.soldiers).toBe(saved.run.stock.soldiers + 6);
		expect(game.run.levels).toStrictEqual(saved.run.levels);
		expect(getGameView(game).panels.map(({ id }) => id)).toStrictEqual(["throne", "barracks", "roads", "workshop", "stair", "court"]);
		expect(getGameView(game).panels[0]!.actions.some(({ id }) => id.startsWith("sabotage:"))).toBe(true);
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

	it("returns a version 2 save's spare gifts to the stock", () => {
		expect.hasAssertions();

		const save = JSON.parse(serializeGame(buildGame({ version: 2, run: { stock: { blade: 1, map: 4 } } })));
		save.game.run.visitor = { familyId: "varo", generation: 0, gifts: ["blade", "blade", "blade", "tonic"], remaining: 90, duration: 300 };
		const { stock, visitor } = restoreGame(JSON.stringify(save)).run;

		expect(visitor!.gifts).toStrictEqual(["blade", "tonic"]);
		expect(stock).toMatchObject({ blade: 3, tonic: 0, map: 4 });
	});

	it("sheds the power held in a version 2 save's brazier", () => {
		expect.hasAssertions();

		const save = JSON.parse(
			serializeGame(buildGame({ version: 2, run: { shed: 100, peakShed: 100, levels: { sleepIn: 1 }, stock: { embers: 50 } } })),
		);

		expect(restoreGame(JSON.stringify(save)).run).toMatchObject({ shed: 165, peakShed: 165, stock: { embers: 50 } });
	});

	it("counts every part and family of a version 2 save as told", async () => {
		expect.hasAssertions();

		const { announced } = restoreGame(await readSave("version-2.json")).legacy;

		expect(announced).toMatchObject({ sabotage: 1, "material:paper": 1, "family:bell": 1, "family:sanni": 1 });
	});

	it("counts every story as told in a version 2 save made after a reset", async () => {
		expect.hasAssertions();

		const game = restoreGame(await readSave("version-2-reset.json"));
		let played = game;
		for (let second = 0; second < 300; second++) played = advanceGame(played, 1);

		expect(game.legacy.resets).toBe(1);
		expect(Object.values(game.legacy.announced).every((told) => told === 1)).toBe(true);
		expect(UNLOCKS.filter(({ id, story }) => story && !game.legacy.announced[id])).toStrictEqual([]);
		expect(played.moments.filter(({ kind }) => kind === "unlock")).toStrictEqual([]);
	});

	it("returns the new answers for a version 2 save made with a visitor at the door", async () => {
		expect.hasAssertions();

		const game = restoreGame(await readSave("version-2-arrival.json"));

		expect(getGameView(game).moment!.choices.map(({ id }) => id)).toStrictEqual(["stance:terrible", "stance:gentle", "stance:mercy"]);
		expect(performAction(game, "stance:mercy").run.fights).toBe(3);
	});

	it("returns the open scene of a version 2 save", async () => {
		expect.hasAssertions();

		const game = restoreGame(await readSave("version-2-scene.json"));

		expect(getGameView(game).moment!.id).toBe("scene:wedding");
		expect(performAction(game, "scene:wedding:present").moments).toStrictEqual([]);
	});

	it("refuses an older save whose parts are the wrong kind", () => {
		expect.hasAssertions();

		const save = JSON.parse(serializeGame(buildGame({ version: 2 })));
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

		const game = buildGame({ run: { journey: { roadId: "quarry", remaining: 0, duration: 0 } } });

		expect(() => restoreGame(serializeGame(game))).toThrow("damaged (journey)");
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

	it("drops a road, a gift and a scene the game no longer knows", () => {
		expect.hasAssertions();

		const timing = { remaining: 5, duration: 10 };
		const run = { journey: { roadId: "retired", ...timing }, craft: { giftId: "retired", ...timing } };

		expect(restoreGame(serializeGame(buildGame({ run, moments: [{ kind: "scene", sceneId: "retired" }] })))).toStrictEqual(buildGame());
	});

	it("drops an arrival with nobody at the door", () => {
		expect.hasAssertions();

		expect(restoreGame(serializeGame(buildGame({ moments: [{ kind: "arrival" }] }))).moments).toStrictEqual([]);
	});

	it("adds the arrival missing for a visitor at the door", () => {
		expect.hasAssertions();

		const visitor = { familyId: "varo" as const, generation: 0, gifts: [], remaining: 0, duration: 200 };

		expect(restoreGame(serializeGame(buildGame({ run: { visitor } }))).moments).toStrictEqual([{ kind: "arrival" }]);
	});

	it("returns a version 2 save that counts its last window from the moment it was made", async () => {
		expect.hasAssertions();

		const game = restoreGame(await readSave("version-2-arrival.json"));

		expect(game.momentTimes).toStrictEqual([game.legacy.seconds]);
	});
});
