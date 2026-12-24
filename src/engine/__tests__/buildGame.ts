import { UNLOCKS } from "#/content/unlocks.ts";
import { createGame } from "#/engine/game.ts";
import type { Game, Legacy, Run } from "#/engine/state.ts";

type Overrides = Partial<Omit<Game, "run" | "legacy">> & {
	run?: Partial<Omit<Run, "stock">> & { stock?: Partial<Run["stock"]> };
	legacy?: Partial<Legacy>;
};

const TOLD = Object.fromEntries(UNLOCKS.filter(({ story }) => story).map(({ id }) => [id, 1]));

// a new game with the opening scene already closed, nothing owned and every story already told
export const buildGame = ({ run = {}, legacy = {}, ...rest }: Overrides = {}): Game => {
	const game = createGame(1);
	return {
		...game,
		moments: [],
		momentTimes: [],
		...rest,
		run: { ...game.run, ...run, stock: { ...game.run.stock, ...run.stock } },
		legacy: { ...game.legacy, announced: TOLD, ...legacy },
	};
};
