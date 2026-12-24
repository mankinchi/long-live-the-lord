import { type Cost, shedPower } from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";
import type { ActivityView, IconId, PlaceId } from "#/engine/view.ts";

export type Action = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	effect?: string;
	group?: string;
	costs?: Cost[];
	// embers paid here return to the lord instead of leaving him
	isReclaimed?: boolean;
	owned?: number;
	blockedReason?: string;
	progress?: number;
	canRepeat?: boolean;
	perform: (game: Game) => void;
};

export type Panel = { id: string; title: string; intro?: string; place: PlaceId; activity?: ActivityView; actions: Action[] };

export const canAfford = ({ run }: Game, { resourceId, amount }: Cost) => run.stock[resourceId] >= amount;

export const isAvailable = (game: Game, { blockedReason, progress, costs = [] }: Action) =>
	blockedReason === undefined && progress === undefined && costs.every((cost) => canAfford(game, cost));

export const takeAction = (game: Game, action: Action) => {
	for (const { resourceId, amount } of action.costs ?? []) {
		game.run.stock[resourceId] -= amount;
		if (resourceId !== "embers") continue;
		if (action.isReclaimed) game.run.shed = Math.max(0, game.run.shed - amount);
		else shedPower(game, amount);
	}
	action.perform(game);
};
