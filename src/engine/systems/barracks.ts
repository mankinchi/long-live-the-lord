import { OFFICERS, RUDA_TRAINS_EVERY_SECONDS } from "#/content/court.ts";
import { UPGRADES } from "#/content/upgrades.ts";
import type { Action, Panel } from "#/engine/action.ts";
import {
	MOST_SOLDIERS,
	addSoldiers,
	countSoldiersAtHome,
	getEmberIncome,
	getLimit,
	getSoldierCost,
	getSoldierWorth,
	getVeteranCost,
	getVeteranWorth,
	hasUnlocked,
} from "#/engine/formulas.ts";
import { EMBERS_A_SECOND } from "#/engine/measures.ts";
import type { Game } from "#/engine/state.ts";
import { getHelpMeasures } from "#/engine/systems/fights.ts";
import { getUpgradeActions } from "#/engine/systems/upgrades.ts";
import { formatNumber } from "#/engine/text.ts";

const PEOPLE = "People and beds";

const trainSoldier = ({ run }: Game) => {
	run.stock.soldiers += 1;
	run.trained += 1;
};

export const advanceRecruiting = (game: Game, seconds: number) => {
	const { run } = game;
	if (run.officers.ruda !== 0 || run.stock.soldiers >= getLimit(game, "soldiers")) {
		run.recruitWait = RUDA_TRAINS_EVERY_SECONDS;
		return;
	}
	run.recruitWait -= seconds;
	if (run.recruitWait > 0) return;

	addSoldiers(game, 1);
	run.trained += 1;
	run.recruitWait += RUDA_TRAINS_EVERY_SECONDS;
};

// the remedy is named only while there is one left
const describeFull = ({ run }: Game, reason: string, { upgradeId, remedy }: { upgradeId: string; remedy: string }) =>
	(run.levels[upgradeId] ?? 0) < UPGRADES.find(({ id }) => id === upgradeId)!.limit ? `${reason}. ${remedy}` : reason;

const getTraining = (game: Game): Action => {
	const { soldiers } = game.run.stock;
	const limit = getLimit(game, "soldiers");
	const isFull = soldiers >= limit;
	return {
		id: "train",
		icon: "soldier",
		title: "Train a soldier",
		detail: "Show them where to stand. Try not to win.",
		group: PEOPLE,
		owned: soldiers,
		ownedLabel: "Soldiers",
		limit,
		room: limit - soldiers,
		blockedReason: isFull ? describeFull(game, "Every bed is taken", { upgradeId: "bunks", remedy: "Build another bunkhouse" }) : undefined,
		getNextCosts: isFull ? undefined : (draft) => [{ resourceId: "embers", amount: getSoldierCost(draft) }],
		measures: isFull ? [] : [EMBERS_A_SECOND],
		perform: trainSoldier,
	};
};

const getVeteranAction = (game: Game): Action => {
	const { veterans } = game.run.stock;
	const limit = getLimit(game, "veterans");
	const isFull = veterans >= limit;
	const atHome = countSoldiersAtHome(game);
	return {
		id: "veteran",
		icon: "veteran",
		title: "Make a soldier a veteran",
		detail: "Teach one of them everything you do, and what to do about it.",
		effect: `Uses up one soldier. A veteran is worth ${Math.round(getVeteranWorth(game) / getSoldierWorth(game))} of them, and never goes out on the roads`,
		group: PEOPLE,
		owned: veterans,
		ownedLabel: "Veterans",
		limit,
		room: Math.min(limit - veterans, atHome),
		blockedReason: isFull
			? describeFull(game, "There is no room for more veterans", { upgradeId: "mess", remedy: "Give them another house" })
			: atHome === 0
				? "Nobody is at home to promote"
				: undefined,
		getNextCosts: isFull
			? undefined
			: (draft) => [
					{ resourceId: "embers", amount: getVeteranCost(draft) },
					{ resourceId: "soldiers", amount: 1 },
				],
		measures: isFull ? [] : [EMBERS_A_SECOND],
		perform: ({ run }) => {
			run.stock.veterans += 1;
		},
	};
};

const getRest = (game: Game): Action => {
	const { visitor, isResting } = game.run;
	const isMonkClimbing = visitor?.familyId === "bell" && visitor.remaining > 0;
	const restingIncome = getEmberIncome({ ...game, run: { ...game.run, isResting: true } });
	const lostEmbers = isMonkClimbing ? (getEmberIncome(game) - restingIncome) * visitor.remaining : 0;
	return {
		id: "rest",
		icon: isResting ? "drum" : "hammock",
		title: isResting ? "Call the soldiers back to work" : "Give the soldiers the day off",
		detail: isResting ? "They are lying on the grass. One of them is flying a kite." : "They'll want to know what they've done wrong.",
		effect: isResting
			? "They go back to knocking all their embers loose, and to stopping the monk"
			: `A monk loses no more breath to them, so the sooner the better. A fifth of them go home${isMonkClimbing ? `, which costs you ${formatNumber(lostEmbers)} embers by the fight` : ""}${hasUnlocked(game, "horn") ? ". Blowing the horn undoes it" : ""}`,
		group: "When a monk climbs",
		blockedReason: isMonkClimbing ? undefined : "There is no monk on the stair",
		measures: isMonkClimbing ? [...getHelpMeasures(game), EMBERS_A_SECOND] : [],
		perform: ({ run }) => {
			run.isResting = !isResting;
		},
	};
};

export const getBarracksPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "barracks")) return undefined;

	const { soldiers, veterans } = game.run.stock;
	const upgrades = getUpgradeActions(game, "barracks");
	const isRudaHere = game.run.officers.ruda === 0;
	return {
		id: "barracks",
		title: "The Barracks",
		intro: `${game.run.isResting ? "The soldiers have the day off." : "Your soldiers practise on you, all day. Every one of them knocks embers loose from you."}${isRudaHere ? ` ${OFFICERS.find(({ id }) => id === "ruda")!.effect}.` : ""}`,
		place: "barracks",
		activity:
			soldiers + veterans > 0
				? { kind: "drill", intensity: Math.min(1, (soldiers / MOST_SOLDIERS) * (game.run.isResting ? 0.5 : 1)) }
				: undefined,
		actions: [
			getTraining(game),
			...(hasUnlocked(game, "veterans") ? [getVeteranAction(game)] : []),
			...upgrades.filter(({ group }) => group === PEOPLE),
			...(hasUnlocked(game, "family:bell") ? [getRest(game)] : []),
			...upgrades.filter(({ group }) => group !== PEOPLE),
		],
	};
};
