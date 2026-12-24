import { type Upgrade, UPGRADES } from "#/content/upgrades.ts";
import type { Action, Measure } from "#/engine/action.ts";
import { addFirstMessage, addToCount, getLevelCost, hasUnlocked } from "#/engine/formulas.ts";
import { getMeasuresForEffects } from "#/engine/measures.ts";
import type { Game } from "#/engine/state.ts";

const SHOWN_AHEAD = 2;

const getLevel = ({ run }: Game, { id }: Upgrade) => run.levels[id] ?? 0;

// the next steps of its chain that are still to be bought, in order
const getStepsAhead = (game: Game, { chain }: Upgrade) =>
	UPGRADES.filter((step) => step.chain === chain && hasUnlocked(game, step.needs) && getLevel(game, step) === 0);

const isShown = (game: Game, upgrade: Upgrade) => {
	if (!hasUnlocked(game, upgrade.needs)) return false;
	if (getLevel(game, upgrade) >= upgrade.limit) return false;
	return !upgrade.chain || getStepsAhead(game, upgrade).slice(0, SHOWN_AHEAD).includes(upgrade);
};

const getBlockedReason = (game: Game, upgrade: Upgrade) => {
	const [next] = upgrade.chain ? getStepsAhead(game, upgrade) : [upgrade];
	return next === upgrade ? undefined : `Comes after "${next!.title}"`;
};

const buyLevel = (game: Game, { id, news }: Upgrade) => {
	addToCount(game.run.levels, id);
	if (news) addFirstMessage(game, `upgrade:${id}`, news);
};

export const getUpgradeActions = (game: Game, panel: Upgrade["panel"], extraMeasures: Measure[] = []): Action[] =>
	UPGRADES.filter((upgrade) => upgrade.panel === panel && isShown(game, upgrade)).map((upgrade) => {
		const { id, icon, title, detail, effect, group, counts, cost, limit, effects } = upgrade;
		const level = getLevel(game, upgrade);
		const shared = {
			id: `upgrade:${id}`,
			icon,
			title,
			detail,
			effect,
			group,
			blockedReason: getBlockedReason(game, upgrade),
			// a later step builds on the one before it, so its numbers wait until it is next
			measures: getBlockedReason(game, upgrade) ? [] : [...getMeasuresForEffects(game, effects), ...extraMeasures],
			perform: (draft: Game) => buyLevel(draft, upgrade),
		};
		if (limit === 1) return { ...shared, costs: [{ resourceId: "embers" as const, amount: cost.base }] };

		return {
			...shared,
			owned: level,
			ownedLabel: counts,
			limit,
			room: limit - level,
			getNextCosts: (draft: Game) => [{ resourceId: "embers" as const, amount: getLevelCost(cost, getLevel(draft, upgrade)) }],
		};
	});
