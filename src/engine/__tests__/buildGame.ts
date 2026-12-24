import { createGame } from "#/engine/game.ts";
import type { Game, Legacy, Run } from "#/engine/state.ts";

type Overrides = Partial<Omit<Game, "run" | "legacy">> & {
	run?: Partial<Omit<Run, "stock">> & { stock?: Partial<Run["stock"]> };
	legacy?: Partial<Legacy>;
};

// a new game with the opening scene already closed and nothing owned
export const buildGame = ({ run = {}, legacy = {}, ...rest }: Overrides = {}): Game => {
	const game = createGame(1);
	return {
		...game,
		moments: [],
		...rest,
		run: { ...game.run, ...run, stock: { ...game.run.stock, ...run.stock } },
		legacy: { ...game.legacy, ...legacy },
	};
};
