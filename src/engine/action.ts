import Decimal from "break_infinity.js";
import type { Cost } from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";
import type { ActivityView, BuyAmount, GainView, IconId, PlaceId, VisitorView } from "#/engine/view.ts";

export const MOST_TIMES = 1000;

// a number on the screen that an action may change; percent runs from 0 to 100
export type Measure = { label: string; unit: GainView["unit"]; getValue: (game: Game) => number };

export type Action = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	effect?: string;
	group?: string;
	costs?: Cost[];
	// present on things bought in amounts; the price of the next one
	getNextCost?: (game: Game) => Cost;
	// present on clicking actions, which may be sent several clicks at once
	isClick?: boolean;
	// embers paid here return to the lord instead of leaving him
	isReclaimed?: boolean;
	owned?: number;
	limit?: number;
	blockedReason?: string;
	progress?: number;
	measures?: Measure[];
	perform: (game: Game) => void;
};

export type Panel = {
	id: string;
	title: string;
	intro?: string;
	place: PlaceId;
	activity?: ActivityView;
	visitor?: VisitorView;
	actions: Action[];
};

export type Purchase = { times: number; costs: Cost[]; result: Game };

export const canAfford = ({ run }: Game, { resourceId, amount }: Cost) => run.stock[resourceId] >= amount;

const cloneForPreview = (game: Game): Game => structuredClone({ ...game, moments: [], messages: [] });

const planBulk = (game: Game, getNextCost: (game: Game) => Cost, perform: Action["perform"], amount: BuyAmount | number): Purchase => {
	const result = cloneForPreview(game);
	const { resourceId } = getNextCost(result);
	let total = 0;
	let times = 0;

	while (times < (amount === "max" ? MOST_TIMES : amount)) {
		const next = getNextCost(result).amount;
		if (amount === "max" && times > 0 && total + next > game.run.stock[resourceId]) break;

		total += next;
		perform(result);
		times += 1;
	}
	return { times, costs: [{ resourceId, amount: total }], result };
};

// what taking the action comes to, whether or not the player can pay for it
export const planAction = (game: Game, action: Action, amount: BuyAmount | number): Purchase => {
	const { costs = [], getNextCost, isReclaimed, perform } = action;
	if (getNextCost) return planBulk(game, getNextCost, perform, amount);

	const result = cloneForPreview(game);
	payCosts(result, costs, isReclaimed);
	perform(result);
	return { times: 1, costs, result };
};

export const payCosts = ({ run }: Game, costs: Cost[], isReclaimed = false) => {
	for (const { resourceId, amount } of costs) {
		run.stock[resourceId] -= amount;
		if (isReclaimed && resourceId === "embers") run.shed = Math.max(0, run.shed - amount);
	}
};

export const isAvailable = (game: Game, { blockedReason, progress }: Action, costs: Cost[]) =>
	blockedReason === undefined && progress === undefined && costs.every((cost) => canAfford(game, cost));

export const getGains = (before: Game, after: Game, measures: Measure[]): GainView[] =>
	measures
		.map(({ label, unit, getValue }) => ({ label, unit, from: getValue(before), to: getValue(after) }))
		.filter(({ from, to }) => Math.abs(to - from) > Math.abs(from) * 1e-9)
		.map(({ label, unit, from, to }) => ({ label, unit, from: new Decimal(from), to: new Decimal(to) }));
