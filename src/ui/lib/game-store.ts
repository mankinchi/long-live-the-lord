import {
	type Game,
	advanceGame,
	createGame,
	creditTimeAway,
	getGameView,
	performAction,
	restoreGame,
	serializeGame,
} from "#/engine/game.ts";
import type { BuyAmount, GameView } from "#/engine/view.ts";
import { type SaveStorage, createMemoryStorage, decodeCode, encodeCode, keepSave, listKeptSaves } from "#/ui/lib/saves.ts";

export const SAVE_KEY = "long-live-the-lord/save";
export const REFUSED_SAVES_KEY = "long-live-the-lord/refused-saves";
export const REPLACED_SAVES_KEY = "long-live-the-lord/replaced-saves";

const LONGEST_PLAY_GAP_SECONDS = 90;

type RefusedSave = { reason: string; code: string };
type Snapshot = { view: GameView; buyAmount: BuyAmount; refusedSave?: RefusedSave; saveProblem?: string };
type StoreOptions = {
	// left out when the browser blocks storage
	storage?: SaveStorage;
	getTime: () => number;
	getSeed: () => number;
};

const getMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

const decodeSave = (text: string): { game: Game; savedAt: number } => {
	let save: unknown;
	try {
		save = JSON.parse(text);
	} catch {
		throw new Error("This save isn't readable. It may have been cut short.");
	}
	if (typeof save !== "object" || save === null || !("game" in save) || typeof save.game !== "string") {
		throw new Error("This isn't a Long Live the Lord save.");
	}
	if (!("savedAt" in save) || typeof save.savedAt !== "number") throw new Error("This save doesn't say when it was made.");

	return { game: restoreGame(save.game), savedAt: save.savedAt };
};

export const createGameStore = ({ storage: browserStorage, getTime, getSeed }: StoreOptions) => {
	const storage = browserStorage ?? createMemoryStorage();
	const listeners = new Set<() => void>();
	let lastTick = getTime();
	let buyAmount: BuyAmount = 1;
	let refusedSave: RefusedSave | undefined;
	let saveProblem = browserStorage
		? undefined
		: "This browser is blocking storage, so the game can't save. Copy your save code before you leave.";

	const loadSave = (text: string) => {
		const save = decodeSave(text);
		return creditTimeAway(save.game, Math.max(0, (getTime() - save.savedAt) / 1000));
	};

	const loadStoredGame = () => {
		const text = storage.getItem(SAVE_KEY);
		if (text === null) return createGame(getSeed());

		try {
			return loadSave(text);
		} catch (error) {
			refusedSave = { reason: getMessage(error), code: encodeCode(text) };
			return createGame(getSeed());
		}
	};

	let game = loadStoredGame();
	let snapshot: Snapshot = { view: getGameView(game, buyAmount), buyAmount, refusedSave, saveProblem };

	const update = (nextGame: Game) => {
		game = nextGame;
		snapshot = { view: getGameView(game, buyAmount), buyAmount, refusedSave, saveProblem };
		for (const listener of listeners) listener();
	};

	const encodeGame = () => JSON.stringify({ savedAt: lastTick, game: serializeGame(game) });

	const save = () => {
		if (refusedSave) return;

		const previousProblem = saveProblem;
		try {
			storage.setItem(SAVE_KEY, encodeGame());
			if (browserStorage) saveProblem = undefined;
		} catch {
			saveProblem = "The browser refused to save, perhaps because its storage is full. Copy your save code before you leave.";
		}
		if (saveProblem !== previousProblem) update(game);
	};

	const replaceGame = (nextGame: Game) => {
		try {
			keepSave(storage, REPLACED_SAVES_KEY, { keptAt: getTime(), code: encodeCode(encodeGame()) });
		} catch {
			throw new Error("The current game couldn't be kept safe first, so nothing was changed. The browser's storage may be full.");
		}
		refusedSave = undefined;
		lastTick = getTime();
		update(nextGame);
		save();
	};

	return {
		subscribe: (listener: () => void) => {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		getSnapshot: () => snapshot,
		tick: () => {
			const now = getTime();
			const seconds = (now - lastTick) / 1000;
			lastTick = now;
			if (seconds <= 0 || snapshot.view.isOver) return;

			update(seconds > LONGEST_PLAY_GAP_SECONDS ? creditTimeAway(game, seconds) : advanceGame(game, seconds));
		},
		act: (actionId: string, times = 1) => update(performAction(game, actionId, times)),
		setBuyAmount: (nextAmount: BuyAmount) => {
			buyAmount = nextAmount;
			update(game);
		},
		save,
		exportCode: () => encodeCode(encodeGame()),
		importCode: (code: string) => replaceGame(loadSave(decodeCode(code))),
		startOver: () => replaceGame(createGame(getSeed())),
		listReplacedGames: () => listKeptSaves(storage, REPLACED_SAVES_KEY),
		listRefusedSaves: () => listKeptSaves(storage, REFUSED_SAVES_KEY),
		giveUpRefusedSave: () => {
			if (!refusedSave) return;

			try {
				keepSave(storage, REFUSED_SAVES_KEY, { keptAt: getTime(), code: refusedSave.code });
			} catch {
				throw new Error("The old save couldn't be kept, so it stays where it is. Copy it, then clear some of this browser's storage.");
			}
			refusedSave = undefined;
			update(game);
			save();
		},
	};
};

export type GameStore = ReturnType<typeof createGameStore>;
