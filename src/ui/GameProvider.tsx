import { type ReactNode, createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { type GameStore, createGameStore } from "#/ui/lib/game-store.ts";

const TICK_MS = 200;
const SAVE_MS = 10_000;

const GameContext = createContext<GameStore | undefined>(undefined);

const getStorage = () => {
	try {
		return localStorage;
	} catch {
		return undefined;
	}
};

export const GameProvider = ({ children }: { children: ReactNode }) => {
	const [store] = useState(() =>
		createGameStore({
			storage: getStorage(),
			getTime: Date.now,
			getSeed: () => crypto.getRandomValues(new Uint32Array(1))[0]!,
		}),
	);

	useEffect(() => {
		const stopper = new AbortController();
		const { signal } = stopper;
		const tickTimer = setInterval(() => {
			if (!document.hidden) store.tick();
		}, TICK_MS);
		const saveTimer = setInterval(store.save, SAVE_MS);

		document.addEventListener(
			"visibilitychange",
			() => {
				store.tick();
				if (document.hidden) store.save();
			},
			{ signal },
		);
		addEventListener("pagehide", store.save, { signal });

		return () => {
			clearInterval(tickTimer);
			clearInterval(saveTimer);
			stopper.abort();
		};
	}, [store]);

	return <GameContext value={store}>{children}</GameContext>;
};

export const useGameStore = () => {
	const store = useContext(GameContext);
	if (!store) throw new Error("useGameStore must be used inside GameProvider");
	return store;
};

export const useGame = () => {
	const store = useGameStore();
	return useSyncExternalStore(store.subscribe, store.getSnapshot);
};
