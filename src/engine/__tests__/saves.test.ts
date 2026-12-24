import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { advanceGame, getGameView, restoreGame, serializeGame } from "#/engine/game.ts";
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

		expect(game).toMatchObject({ version: 2, awaySeconds: 0, run: { trained: 42 }, legacy: { scenes: {} } });
		expect(getGameView(game).panels.map(({ id }) => id)).toStrictEqual(["throne", "barracks", "roads", "workshop", "stair"]);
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
});
