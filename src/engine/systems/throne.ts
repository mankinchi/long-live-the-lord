import { HABITS } from "#/content/habits.ts";
import { BRAZIER, SABOTAGE } from "#/content/sabotage.ts";
import type { Action, Panel } from "#/engine/action.ts";
import {
	addEmbers,
	addToCount,
	getBrazierCost,
	getEmberIncome,
	getHabitCost,
	getSighYield,
	hasUnlocked,
	isForbidden,
	isKnown,
} from "#/engine/formulas.ts";
import { BRAZIER_HOLDS, getMeasuresForEffects } from "#/engine/measures.ts";
import type { Game } from "#/engine/state.ts";
import { getClosenessMeasure, getGuard } from "#/engine/systems/visitors.ts";
import { formatNumber } from "#/engine/text.ts";

const MOST_SABOTAGE_SHOWN = 3;

export const advanceThrone = (game: Game, seconds: number) => addEmbers(game, getEmberIncome(game) * seconds);

const getSabotage = (game: Game): Action[] =>
	SABOTAGE.filter(({ id, needs, appearsAtShed }) => !game.run.levels[id] && isKnown(game, needs) && game.run.peakShed >= appearsAtShed)
		.slice(0, MOST_SABOTAGE_SHOWN)
		.map(({ id, icon, title, detail, cost, effects }) => ({
			id: `sabotage:${id}`,
			icon,
			title,
			detail,
			group: "Sabotage",
			costs: [{ resourceId: "embers", amount: cost }],
			measures: getMeasuresForEffects(game, effects),
			perform: ({ run }) => addToCount(run.levels, id),
		}));

const getHabits = (game: Game): Action[] =>
	HABITS.map(({ id, icon, title, detail, weapon, effects }) => ({
		id: `habit:${id}`,
		icon,
		title,
		detail,
		group: "Sabotage: bad habits",
		owned: game.run.levels[id] ?? 0,
		getNextCost: (draft) => ({ resourceId: "embers", amount: getHabitCost(draft, id) }),
		measures: [
			{ label: `Your guard against ${weapon}`, unit: "amount", getValue: (draft) => getGuard(draft, id) },
			...getClosenessMeasure(game),
			...getMeasuresForEffects(game, effects),
		],
		perform: ({ run }) => addToCount(run.levels, id),
	}));

export const getThronePanel = (game: Game): Panel => {
	const yielded = formatNumber(getSighYield(game));
	const sigh: Action = {
		id: "sigh",
		icon: "breath",
		title: "Sigh",
		detail: "All the way out. Something comes loose and glows on the rug.",
		effect: `Works loose ${yielded} ${yielded === "1" ? "ember" : "embers"}`,
		isClick: true,
		blockedReason: isForbidden(game, "sighing") ? "You have made this illegal" : undefined,
		perform: (draft) => addEmbers(draft, getSighYield(draft)),
	};
	const brazier: Action = {
		id: "brazier",
		icon: BRAZIER.icon,
		title: BRAZIER.title,
		detail: BRAZIER.detail,
		owned: game.run.levels.brazier ?? 0,
		getNextCost: (draft) => ({ resourceId: "embers", amount: getBrazierCost(draft) }),
		measures: [BRAZIER_HOLDS],
		perform: ({ run }) => addToCount(run.levels, BRAZIER.id),
	};

	return {
		id: "throne",
		title: "The Throne",
		place: "keep",
		activity: { kind: "pace", intensity: 0.4 },
		intro:
			"Every ember that comes loose takes some of your power with it, and each takes a little less than the last, because there is less of you. When the brazier is full, the rest drift home and your power stays where it is.",
		actions: [
			sigh,
			...(hasUnlocked(game, "barracks") ? [brazier] : []),
			...(hasUnlocked(game, "sabotage") ? getSabotage(game) : []),
			...(hasUnlocked(game, "habits") ? getHabits(game) : []),
		],
	};
};
