import { HABITS } from "#/content/habits.ts";
import { BRAZIER, SURRENDERS } from "#/content/surrenders.ts";
import type { Action, Panel } from "#/engine/action.ts";
import {
	addEmbers,
	addToCount,
	getBrazierSize,
	getEmberIncome,
	getHabitCost,
	getSighYield,
	hasUnlocked,
	isForbidden,
} from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";

const LONGEST_SHOWN_SURRENDERS = 3;

export const advanceThrone = (game: Game, seconds: number) => addEmbers(game, getEmberIncome(game) * seconds);

const getSurrenders = (game: Game): Action[] =>
	SURRENDERS.filter(({ id, appearsAtShed }) => !game.run.levels[id] && game.run.peakShed >= appearsAtShed)
		.slice(0, LONGEST_SHOWN_SURRENDERS)
		.map(({ id, icon, title, detail, effect, cost }) => ({
			id: `surrender:${id}`,
			icon,
			title,
			detail,
			effect,
			group: "Small surrenders",
			costs: [{ resourceId: "embers", amount: cost }],
			perform: ({ run }) => addToCount(run.levels, id),
		}));

const getHabits = (game: Game): Action[] =>
	HABITS.map(({ id, icon, title, detail, effect }) => ({
		id: `habit:${id}`,
		icon,
		title,
		detail,
		effect,
		group: "Bad habits",
		owned: game.run.levels[id] ?? 0,
		canRepeat: true,
		costs: [{ resourceId: "embers", amount: getHabitCost(game, id) }],
		perform: ({ run }) => addToCount(run.levels, id),
	}));

export const getThronePanel = (game: Game): Panel => {
	const sigh: Action = {
		id: "sigh",
		icon: "breath",
		title: "Sigh",
		detail: "Something comes loose and glows on the floor. You look at it. It looks like the start of something.",
		effect: `Works loose ${Math.round(getSighYield(game))} ${Math.round(getSighYield(game)) === 1 ? "ember" : "embers"}`,
		canRepeat: true,
		blockedReason: isForbidden(game, "sighing") ? "You have made this illegal" : undefined,
		perform: (draft) => addEmbers(draft, getSighYield(draft)),
	};
	const brazier: Action = {
		id: "brazier",
		icon: BRAZIER.icon,
		title: BRAZIER.title,
		detail: BRAZIER.detail,
		effect: BRAZIER.effect,
		owned: game.run.levels.brazier ?? 0,
		canRepeat: true,
		costs: [{ resourceId: "embers", amount: Math.ceil(getBrazierSize(game) * BRAZIER.costShare) }],
		perform: ({ run }) => addToCount(run.levels, BRAZIER.id),
	};

	return {
		id: "throne",
		title: "The Throne",
		place: "keep",
		activity: { kind: "pace", intensity: 0.4 },
		intro: "A large chair. You have been in it for some time.",
		actions: [
			sigh,
			...(hasUnlocked(game, "brazier") ? [brazier] : []),
			...(hasUnlocked(game, "surrenders") ? getSurrenders(game) : []),
			...(hasUnlocked(game, "habits") ? getHabits(game) : []),
		],
	};
};
