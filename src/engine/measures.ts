import { RECIPES } from "#/content/recipes.ts";
import { ROADS } from "#/content/roads.ts";
import type { Measure } from "#/engine/action.ts";
import type { Effect, Stat } from "#/engine/effects.ts";
import {
	countLessonsToday,
	getArrowsCaught,
	getBrazierSize,
	getCount,
	getCraftSeconds,
	getEmberIncome,
	getEmberValue,
	getLimit,
	getRoadSeconds,
	getRoadYield,
	getRoundForce,
	getSighYield,
	getSoldierWorth,
	getSuspicionGrowth,
	getSwordArm,
	getSwordFold,
	getVeteranWorth,
	getVisitSeconds,
	hasUnlocked,
} from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";

const SWORDS = RECIPES.find(({ id }) => id === "arms")!;
const QUARRY = ROADS.find(({ id }) => id === "quarry")!;

export const EMBERS_A_SECOND: Measure = { label: "Embers a second, in all", unit: "perSecond", getValue: getEmberIncome };
export const SUSPICION: Measure = { label: "Suspicion", unit: "percent", getValue: ({ run }) => run.suspicion * 100 };
export const SUSPICION_A_MINUTE: Measure = {
	label: "Suspicion gained a minute",
	unit: "percent",
	getValue: (game) => getSuspicionGrowth({ ...game, run: { ...game.run, unlocks: { ...game.run.unlocks, suspicion: 0 } } }) * 60 * 100,
};
export const EACH_SOLDIER: Measure = { label: "Embers a second from each soldier", unit: "perSecond", getValue: getSoldierWorth };
export const EACH_VETERAN: Measure = { label: "Embers a second from each veteran", unit: "perSecond", getValue: getVeteranWorth };
export const EACH_SIGH: Measure = { label: "Embers from each sigh", unit: "amount", getValue: getSighYield };

const BROKEN_BARRACKS: Measure = {
	label: "Embers a second from each soldier, once the barracks are broken",
	unit: "perSecond",
	getValue: (game) => getSoldierWorth({ ...game, run: { ...game.run, rooms: { barracks: 1 } } }),
};

type ShownMeasure = Measure & { needs?: string };

// what each stat looks like to the player, once they know the part of the game it belongs to
const STAT_MEASURES: Record<Stat, ShownMeasure[]> = {
	sighYield: [EACH_SIGH, EMBERS_A_SECOND],
	soldierYield: [{ ...EACH_SOLDIER, needs: "barracks" }, EMBERS_A_SECOND],
	veteranYield: [{ ...EACH_VETERAN, needs: "veterans" }, EMBERS_A_SECOND],
	emberValue: [{ label: "Power that every ember takes with it", unit: "power", getValue: getEmberValue }],
	brazierSize: [{ label: "Embers the brazier can hold", unit: "amount", getValue: getBrazierSize }],
	storeSize: [
		{ label: "The most you can store of each material", unit: "amount", getValue: (game) => getLimit(game, "iron"), needs: "workshop" },
	],
	soldierLimit: [
		{ label: "The most soldiers you can have", unit: "amount", getValue: (game) => getLimit(game, "soldiers"), needs: "barracks" },
	],
	veteranLimit: [
		{ label: "The most veterans you can have", unit: "amount", getValue: (game) => getLimit(game, "veterans"), needs: "veterans" },
	],
	roadTime: [{ label: "Time to the quarry and back", unit: "seconds", getValue: (game) => getRoadSeconds(game, QUARRY), needs: "roads" }],
	roadYield: [
		{
			label: "Most iron one party can bring",
			unit: "amount",
			getValue: (game) => getRoadYield(game, QUARRY.yields!.most),
			needs: "roads",
		},
	],
	partyLimit: [{ label: "Parties out at once", unit: "amount", getValue: (game) => getCount(game, "partyLimit"), needs: "roads" }],
	craftTime: [
		{
			label: "Time to forge a rack of swords",
			unit: "seconds",
			getValue: (game) => getCraftSeconds(game, SWORDS),
			needs: "workshop",
		},
	],
	benchLimit: [{ label: "Workshop jobs at once", unit: "amount", getValue: (game) => getCount(game, "benchLimit"), needs: "workshop" }],
	visitorTime: [{ label: "Time a visitor takes to climb the stair", unit: "seconds", getValue: getVisitSeconds, needs: "stair" }],
	suspicionGrowth: [{ ...SUSPICION_A_MINUTE, needs: "suspicion" }],
	swordArm: [{ label: "Your sword arm", unit: "amount", getValue: getSwordArm, needs: "stair" }],
	swordFold: [
		{ label: "What each forging adds to a visitor's sword", unit: "amount", getValue: (game) => getSwordFold(game), needs: "stair" },
	],
	roundForce: [
		{
			label: "How much closer each round of fists gets",
			unit: "percent",
			getValue: (game) => getRoundForce(game) * 100,
			needs: "stair",
		},
	],
	arrowsCaught: [{ label: "Arrows you catch", unit: "amount", getValue: getArrowsCaught, needs: "stair" }],
	roomStrength: [BROKEN_BARRACKS],
	lessonsKept: [{ label: "Lessons you would keep today", unit: "amount", getValue: countLessonsToday }],
	familyMemory: [],
};

// what was unlocked in an earlier run needs no introduction
const hasMet = (game: Game, unlockId?: string) =>
	unlockId === undefined || hasUnlocked(game, unlockId) || game.legacy.announced[unlockId] !== undefined;

export const getMeasuresForEffects = (game: Game, effects: Effect[]): Measure[] => {
	const measures = effects.flatMap(({ stat }) => STAT_MEASURES[stat]).filter(({ needs }) => hasMet(game, needs));
	return measures.filter(({ label }, index) => measures.findIndex((measure) => measure.label === label) === index);
};
