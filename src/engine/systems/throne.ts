import { NOTHING_LEFT } from "#/content/power.ts";
import { FULL_BRAZIER_HINT } from "#/content/resources.ts";
import type { Action, Panel } from "#/engine/action.ts";
import {
	addEmbers,
	getBrazierSize,
	getEmberIncome,
	getEmberValue,
	getPower,
	getSighYield,
	hasUnlocked,
	isSighingForbidden,
} from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";
import { getUpgradeActions } from "#/engine/systems/upgrades.ts";
import { formatNumber, formatWholePower } from "#/engine/text.ts";

export const advanceThrone = (game: Game, seconds: number) => {
	const income = getEmberIncome(game);
	if (income > 0) addEmbers(game, income * seconds);
};

export const getThronePanel = (game: Game): Panel => {
	const yielded = formatNumber(getSighYield(game));
	const sigh: Action = {
		id: "sigh",
		icon: "breath",
		title: "Sigh",
		detail: "All the way out.",
		effect: `Each sigh gives ${yielded} ${yielded === "1" ? "ember" : "embers"}`,
		isClick: true,
		blockedReason: isSighingForbidden(game) ? "You have made this illegal" : undefined,
		perform: (draft) => addEmbers(draft, getSighYield(draft)),
	};
	const isFull = game.run.stock.embers >= getBrazierSize(game);

	return {
		id: "throne",
		title: "The Throne",
		place: "keep",
		activity: { kind: "pace", intensity: 0.4 },
		intro: `${getPower(game) === 0 ? NOTHING_LEFT : `${hasUnlocked(game, "slip") ? "Once your power is 0, somebody can beat you. It will take more than one life, and each goes faster than the last." : "Once your power is 0, somebody can beat you."} Every ember takes ${formatWholePower(getEmberValue(game))} power with it as it leaves you.`}${isFull ? ` ${FULL_BRAZIER_HINT}` : ""}`,
		actions: [sigh, ...getUpgradeActions(game, "throne")],
	};
};
