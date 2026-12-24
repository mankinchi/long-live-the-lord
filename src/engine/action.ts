import Decimal from "break_infinity.js";
import type { Cost } from "#/engine/formulas.ts";
import { copyForPreview, type Game } from "#/engine/state.ts";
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
	getNextCosts?: (game: Game) => Cost[];
	// how many more there can be, for things bought in amounts
	room?: number;
	// present on clicking actions, which may be sent several clicks at once
	isClick?: boolean;
	owned?: number;
	ownedLabel?: string;
	limit?: number;
	blockedReason?: string;
	progress?: number;
	secondsLeft?: number;
	repeat?: { isOn: boolean; perform: (game: Game) => void };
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
	isIdle?: boolean;
	actions: Action[];
};

export type Purchase = { times: number; costs: Cost[]; result: Game };

export const canAfford = ({ run }: Game, { resourceId, amount }: Cost) => run.stock[resourceId] >= amount;

const payCosts = ({ run }: Game, costs: Cost[]) => {
	for (const { resourceId, amount } of costs) run.stock[resourceId] -= amount;
};

// pays for the action and does it, once or for the amount asked; the price is worked out again for each one
export const carryOut = (
	game: Game,
	{ costs = [], getNextCosts, room = MOST_TIMES, isClick, perform }: Action,
	amount: BuyAmount | number,
) => {
	const most = getNextCosts ? Math.max(1, Math.min(room, amount === "max" ? MOST_TIMES : amount)) : 1;
	const paid = new Map<Cost["resourceId"], number>();
	let times = 0;

	while (times < most) {
		const next = getNextCosts ? getNextCosts(game) : costs;
		if (amount === "max" && times > 0 && !next.every((cost) => canAfford(game, cost))) break;

		payCosts(game, next);
		for (const cost of next) paid.set(cost.resourceId, (paid.get(cost.resourceId) ?? 0) + cost.amount);
		perform(game);
		times += 1;
	}
	if (isClick && amount !== "max") for (let click = 1; click < Math.min(amount, MOST_TIMES); click++) perform(game);
	return { times, costs: [...paid].map(([resourceId, total]): Cost => ({ resourceId, amount: total })) };
};

// what taking the action comes to, whether or not the player can pay for it
export const planAction = (game: Game, action: Action, amount: BuyAmount | number): Purchase => {
	const result = copyForPreview(game);
	return { ...carryOut(result, action, amount), result };
};

export const isAvailable = (game: Game, { blockedReason, progress }: Action, costs: Cost[]) =>
	blockedReason === undefined && progress === undefined && costs.every((cost) => canAfford(game, cost));

export const getGains = (before: Game, after: Game, measures: Measure[]): GainView[] =>
	measures
		.map(({ label, unit, getValue }) => ({ label, unit, from: getValue(before), to: getValue(after) }))
		.filter(({ from, to }) => Math.abs(to - from) > Math.abs(from) * 1e-9)
		.map(({ label, unit, from, to }) => ({ label, unit, from: new Decimal(from), to: new Decimal(to) }));
