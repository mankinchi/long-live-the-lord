import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAVE_KEY, createGameStore } from "#/ui/lib/game-store.ts";
import { decodeCode } from "#/ui/lib/saves.ts";

vi.mock("#/engine/game.ts", () => ({
	createGame: (seed: number) => `new ${seed}`,
	advanceGame: (game: string, seconds: number) => `${game}, played ${seconds}`,
	creditTimeAway: (game: string, seconds: number) => `${game}, away ${seconds}`,
	performAction: (game: string, actionId: string, times: number) => `${game}, ${actionId} x${times}`,
	getGameView: (game: string, buyAmount: number) => ({ game, buyAmount, isOver: game.includes("ending") }),
	serializeGame: (game: string) => game,
	restoreGame: (game: string) => {
		if (game.startsWith("damaged")) throw new Error("The game inside is damaged.");
		return game;
	},
}));

let saved: Map<string, string>;
let now: number;
let isStorageFull: boolean;

const storage = {
	getItem: (key: string) => saved.get(key) ?? null,
	setItem: (key: string, value: string) => {
		if (isStorageFull) throw new Error("QuotaExceededError");
		saved.set(key, value);
	},
};
const getTime = () => now;
const getSeed = () => 1;

beforeEach(() => {
	saved = new Map();
	now = 100_000;
	isStorageFull = false;
});

describe("createGameStore", () => {
	it("starts a new game when nothing is saved", () => {
		expect.hasAssertions();

		expect(createGameStore({ storage, getTime, getSeed }).getSnapshot().view).toMatchObject({ game: "new 1" });
	});

	it("credits the time since the save when a game is saved", () => {
		expect.hasAssertions();
		saved.set(SAVE_KEY, JSON.stringify({ savedAt: 40_000, game: "old" }));

		expect(createGameStore({ storage, getTime, getSeed }).getSnapshot().view).toMatchObject({ game: "old, away 60" });
	});

	it("credits no time when the clock is behind the save", () => {
		expect.hasAssertions();
		saved.set(SAVE_KEY, JSON.stringify({ savedAt: 500_000, game: "old" }));

		expect(createGameStore({ storage, getTime, getSeed }).getSnapshot().view).toMatchObject({ game: "old, away 0" });
	});

	it("reports a problem when the browser blocks storage", () => {
		expect.hasAssertions();

		expect(createGameStore({ getTime, getSeed }).getSnapshot().saveProblem).toContain("blocking storage");
	});
});

describe("tick", () => {
	it("advances the game by the seconds since the last tick", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		now += 250;
		store.tick();

		expect(store.getSnapshot().view).toMatchObject({ game: "new 1, played 0.25" });
	});

	it("counts a gap of 90 seconds as play", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		now += 90_000;
		store.tick();

		expect(store.getSnapshot().view).toMatchObject({ game: "new 1, played 90" });
	});

	it("counts a gap of more than 90 seconds as time away", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		now += 91_000;
		store.tick();

		expect(store.getSnapshot().view).toMatchObject({ game: "new 1, away 91" });
	});

	it("ignores a clock that goes backwards", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		now -= 5000;
		store.tick();

		expect(store.getSnapshot().view).toMatchObject({ game: "new 1" });
	});

	it("leaves a finished game unchanged", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		store.act("ending");
		now += 1000;
		store.tick();

		expect(store.getSnapshot().view).toMatchObject({ game: "new 1, ending x1" });
	});
});

describe("setBuyAmount", () => {
	it("keeps the amount through an action, a tick, a loaded code and starting over", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		store.setBuyAmount(10);
		store.act("action-1");
		now += 200;
		store.tick();
		store.importCode(store.exportCode());
		store.startOver();

		expect(store.getSnapshot()).toMatchObject({ buyAmount: 10, view: { buyAmount: 10 } });
	});
});

describe("save", () => {
	it("keeps the seconds since the last tick for the next load", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		now += 50_000;
		store.save();

		expect(createGameStore({ storage, getTime, getSeed }).getSnapshot().view).toMatchObject({ game: "new 1, away 50" });
	});

	it("reports a problem when storage is full", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		isStorageFull = true;
		store.save();

		expect(store.getSnapshot().saveProblem).toContain("refused to save");
	});

	it("clears the problem once saving works again", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		isStorageFull = true;
		store.save();
		isStorageFull = false;
		store.save();

		expect(store.getSnapshot().saveProblem).toBeUndefined();
	});

	it("leaves a refused save in place until the player gives it up", () => {
		expect.hasAssertions();
		saved.set(SAVE_KEY, "{cut sho");
		createGameStore({ storage, getTime, getSeed }).save();

		expect(saved.get(SAVE_KEY)).toBe("{cut sho");
	});
});

describe("importCode", () => {
	it("loads the game exported from another store", () => {
		expect.hasAssertions();
		const firstStore = createGameStore({ storage, getTime, getSeed });
		firstStore.act("action-1", 10);
		const secondStore = createGameStore({ storage, getTime, getSeed });
		secondStore.importCode(firstStore.exportCode());

		expect(secondStore.getSnapshot().view).toMatchObject({ game: "new 1, action-1 x10, away 0" });
	});

	it("keeps the current game when the code is incomplete", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });

		expect(() => store.importCode("%%%")).toThrow("This code is incomplete");
		expect(store.getSnapshot().view).toMatchObject({ game: "new 1" });
	});

	it("keeps the current game when storage is too full to back it up", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		store.act("action-1");
		isStorageFull = true;

		expect(() => store.importCode(store.exportCode())).toThrow("nothing was changed");
		expect(store.getSnapshot().view).toMatchObject({ game: "new 1, action-1 x1" });
	});
});

describe("startOver", () => {
	it("saves the new game", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		store.act("action-1");
		store.startOver();

		expect(saved.get(SAVE_KEY)).toBe(JSON.stringify({ savedAt: 100_000, game: "new 1" }));
	});

	it("keeps the replaced game", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		store.act("action-1");
		store.startOver();
		store.importCode(store.listReplacedGames()[0]!.code);

		expect(store.getSnapshot().view).toMatchObject({ game: "new 1, action-1 x1, away 0" });
	});

	it("keeps an earlier replaced game when starting over twice", () => {
		expect.hasAssertions();
		const store = createGameStore({ storage, getTime, getSeed });
		store.act("action-1");
		store.startOver();
		store.startOver();
		store.importCode(store.listReplacedGames()[1]!.code);

		expect(store.getSnapshot().view).toMatchObject({ game: "new 1, action-1 x1, away 0" });
	});

	it("keeps the replaced game when the browser blocks storage", () => {
		expect.hasAssertions();
		const store = createGameStore({ getTime, getSeed });
		store.act("action-1");
		store.startOver();

		expect(store.listReplacedGames()).toHaveLength(1);
	});
});

describe("giveUpRefusedSave", () => {
	it("keeps a copy of every refused save, newest first", () => {
		expect.hasAssertions();
		saved.set(SAVE_KEY, "{first");
		createGameStore({ storage, getTime, getSeed }).giveUpRefusedSave();
		saved.set(SAVE_KEY, "{second");
		const store = createGameStore({ storage, getTime, getSeed });
		store.giveUpRefusedSave();

		expect(store.listRefusedSaves().map(({ code }) => decodeCode(code))).toStrictEqual(["{second", "{first"]);
	});

	it("leaves the refused save in place when storage is too full for a copy", () => {
		expect.hasAssertions();
		saved.set(SAVE_KEY, "{cut sho");
		const store = createGameStore({ storage, getTime, getSeed });
		isStorageFull = true;

		expect(() => store.giveUpRefusedSave()).toThrow("stays where it is");
		expect(store.getSnapshot().refusedSave).toBeDefined();
	});
});
