import { GIFTS } from "#/content/gifts.ts";
import { ROADS } from "#/content/roads.ts";
import type { Measure } from "#/engine/action.ts";
import type { Effect, Stat } from "#/engine/effects.ts";
import {
	getBrazierSize,
	getCraftSeconds,
	getEmberIncome,
	getLessonsEarned,
	getPower,
	getPowerLost,
	getRoadSeconds,
	getRoadYield,
	getSighYield,
	getSoldierCost,
	getSuspicionGrowth,
	getVisitSeconds,
	hasUnlocked,
} from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";

const QUARRY = ROADS.find(({ id }) => id === "quarry")!;
const BLADE = GIFTS.find(({ id }) => id === "blade")!;

export const EMBERS_A_SECOND: Measure = { label: "Embers a second", unit: "perSecond", getValue: getEmberIncome };
export const BRAZIER_HOLDS: Measure = { label: "Embers the brazier holds", unit: "amount", getValue: getBrazierSize };
export const SUSPICION: Measure = { label: "Suspicion", unit: "percent", getValue: ({ run }) => run.suspicion * 100 };
export const SUSPICION_A_MINUTE: Measure = {
	label: "Suspicion gained a minute",
	unit: "percent",
	getValue: (game) => getSuspicionGrowth({ ...game, run: { ...game.run, unlocks: { ...game.run.unlocks, suspicion: 0 } } }) * 60 * 100,
};

export const YOUR_POWER: Measure = { label: "Your power", unit: "amount", getValue: getPower };

const NEXT_SOLDIER: Measure = { label: "Embers to train the next soldier", unit: "amount", getValue: getSoldierCost };
const EACH_SOLDIER: Measure = {
	label: "Embers a second from each soldier",
	unit: "perSecond",
	getValue: (game) => getEmberIncome({ ...game, run: { ...game.run, officers: {}, stock: { ...game.run.stock, soldiers: 1 } } }),
};

const BROKEN_BARRACKS: Measure = {
	label: "Embers a second from each soldier, once the barracks break",
	unit: "perSecond",
	getValue: (game) => EACH_SOLDIER.getValue({ ...game, run: { ...game.run, rooms: { barracks: 1 } } }),
};

// what was unlocked in an earlier year needs no introduction
const hasMet = (game: Game, unlockId: string) => hasUnlocked(game, unlockId) || game.legacy.announced[unlockId] !== undefined;

type ShownMeasure = Measure & { isShown?: (game: Game) => boolean };

// what each stat looks like to the player, once they know the part of the game it belongs to
const STAT_MEASURES: Record<Stat, ShownMeasure | undefined> = {
	sighYield: { label: "Embers from each sigh", unit: "amount", getValue: getSighYield },
	soldierYield: EMBERS_A_SECOND,
	soldierCost: { ...NEXT_SOLDIER, isShown: (game) => hasMet(game, "barracks") },
	brazierSize: BRAZIER_HOLDS,
	shedValue: { label: "Power the next ember takes with it", unit: "amount", getValue: (game) => getPowerLost(game, 1) },
	roadTime: {
		label: "Time to the quarry and back",
		unit: "seconds",
		getValue: (game) => getRoadSeconds(game, QUARRY),
		isShown: (game) => hasMet(game, "roads"),
	},
	roadYield: {
		label: "Most iron a party can bring",
		unit: "amount",
		getValue: (game) => getRoadYield(game, QUARRY.yields!.most),
		isShown: (game) => hasMet(game, "workshop"),
	},
	craftTime: {
		label: "Time to forge a blade",
		unit: "seconds",
		getValue: (game) => getCraftSeconds(game, BLADE),
		isShown: (game) => hasMet(game, "workshop"),
	},
	visitorTime: {
		label: "Time between visitors",
		unit: "seconds",
		getValue: getVisitSeconds,
		isShown: (game) => hasMet(game, "stair"),
	},
	suspicionGrowth: { ...SUSPICION_A_MINUTE, isShown: (game) => hasMet(game, "suspicion") },
	roomStrength: BROKEN_BARRACKS,
	lessonsKept: {
		label: "Lessons you would keep today",
		unit: "amount",
		getValue: getLessonsEarned,
		isShown: ({ legacy }) => legacy.resets > 0,
	},
	familyMemory: undefined,
};

export const getMeasuresForEffects = (game: Game, effects: Effect[]): Measure[] =>
	effects
		.map(({ stat }) => (stat === "soldierYield" && game.run.stock.soldiers === 0 ? EACH_SOLDIER : STAT_MEASURES[stat]))
		.filter((measure) => measure !== undefined)
		.filter((measure: ShownMeasure) => measure.isShown?.(game) ?? true);
