import { LAWS, OFFICERS } from "#/content/court.ts";
import type { Gift } from "#/content/gifts.ts";
import { HABITS } from "#/content/habits.ts";
import { LESSONS, TERRORS } from "#/content/lessons.ts";
import type { ResourceId } from "#/content/resources.ts";
import type { Road } from "#/content/roads.ts";
import { ROOMS } from "#/content/rooms.ts";
import { BRAZIER, SABOTAGE } from "#/content/sabotage.ts";
import type { Effect, Stat } from "#/engine/effects.ts";
import type { Game } from "#/engine/state.ts";

const FULL_POWER_ORDERS = 24;
const SOLDIER_BASE_COST = 10;
const SOLDIER_COST_GROWTH = 1.13;
const SOLDIER_BASE_YIELD = 0.25;
const HABIT_BASE_COST = 220;
const HABIT_COST_GROWTH = 2.4;
const OMU_SIGHS_PER_SECOND = 2;

type Source = { level: number; effects: Effect[] };

const getSources = ({ run, legacy }: Game): Source[] => [
	...[...SABOTAGE, ...HABITS, BRAZIER].map(({ id, effects }) => ({ level: run.levels[id] ?? 0, effects })),
	...OFFICERS.map(({ id, effects }) => ({ level: run.officers[id] === "present" ? 1 : 0, effects })),
	...LAWS.map(({ id, effects }) => ({ level: run.law === id ? 1 : 0, effects })),
	...LESSONS.map(({ id, effects }) => ({ level: legacy.levels[id] ?? 0, effects })),
	...TERRORS.map(({ id, effects }) => ({ level: legacy.terror === id ? 1 : 0, effects })),
];

const applyEffects = (sources: Source[], stat: Stat) => {
	let total = 1;
	for (const { level, effects } of sources) {
		if (level === 0) continue;
		for (const effect of effects) if (effect.stat === stat) total *= effect.multiply ** level;
	}
	return total;
};

export const getMultiplier = (game: Game, stat: Stat) => {
	const total = applyEffects(getSources(game), stat);
	const damagedRooms = ROOMS.filter(({ id, effects }) => game.run.rooms[id] && effects.some((effect) => effect.stat === stat));
	if (damagedRooms.length === 0) return total;

	const roomStrength = applyEffects(getSources(game), "roomStrength");
	return (
		total *
		applyEffects(
			damagedRooms.map(({ id, effects }) => ({ level: game.run.rooms[id]! * roomStrength, effects })),
			stat,
		)
	);
};

export const isForbidden = ({ run }: Game, deed: "sighing" | "recruiting") =>
	LAWS.some(({ id, forbids }) => id === run.law && forbids === deed);

export const getWeakness = ({ run }: Game) => Math.min(1, Math.log10(1 + run.shed) / FULL_POWER_ORDERS);

const getPowerAtShed = (shed: number) => 10 ** FULL_POWER_ORDERS / (1 + shed);

export const getPower = ({ run }: Game) => getPowerAtShed(run.shed);

// what he would lose if this many embers came loose now
export const getPowerLost = (game: Game, embers: number) =>
	getPower(game) - getPowerAtShed(game.run.shed + embers * getMultiplier(game, "shedValue"));

export const getSighYield = (game: Game) => getMultiplier(game, "sighYield");

export const getSoldierIncome = (game: Game) => game.run.stock.soldiers * SOLDIER_BASE_YIELD * getMultiplier(game, "soldierYield");

export const getStewardIncome = (game: Game) =>
	game.run.officers.omu === "present" && !isForbidden(game, "sighing") ? OMU_SIGHS_PER_SECOND * getSighYield(game) : 0;

export const getEmberIncome = (game: Game) => getSoldierIncome(game) + getStewardIncome(game);

export const getBrazierSize = (game: Game) => BRAZIER.baseSize * getMultiplier(game, "brazierSize");

export const getSoldierCost = (game: Game) =>
	Math.ceil(SOLDIER_BASE_COST * SOLDIER_COST_GROWTH ** game.run.stock.soldiers * getMultiplier(game, "soldierCost"));

export const getBrazierCost = (game: Game) => Math.ceil(getBrazierSize(game) * BRAZIER.costShare);

export const getRoadSeconds = (game: Game, { seconds }: Road) => seconds * getMultiplier(game, "roadTime");

export const getRoadYield = (game: Game, found: number) => Math.round(found * getMultiplier(game, "roadYield"));

export const getCraftSeconds = (game: Game, { make }: Gift) => make.seconds * getMultiplier(game, "craftTime");

const VISIT_SECONDS = 380;
// leaves room for two stories between fights
const LEAST_VISIT_SECONDS = 270;

export const getVisitSeconds = (game: Game) => Math.max(LEAST_VISIT_SECONDS, VISIT_SECONDS * getMultiplier(game, "visitorTime"));

export const getHabitCost = ({ run }: Game, habitId: string) =>
	Math.ceil(HABIT_BASE_COST * HABIT_COST_GROWTH ** (run.levels[habitId] ?? 0));

// the court compares notes, so no run lasts forever
const WORRY_PER_SECOND = 0.000_000_095;

export const getSuspicionGrowth = (game: Game) => {
	if (game.run.unlocks.suspicion === undefined) return 0;

	const present = OFFICERS.filter(({ id }) => game.run.officers[id] === "present");
	const noticed = present.reduce((total, { notices }) => total + notices, 0);
	return (0.000_02 + getWeakness(game) * 0.000_28 + game.run.seconds * WORRY_PER_SECOND + noticed) * getMultiplier(game, "suspicionGrowth");
};

export const shedPower = (game: Game, embers: number) => {
	game.run.shed += embers * getMultiplier(game, "shedValue");
	game.run.peakShed = Math.max(game.run.peakShed, game.run.shed);
};

export const isRecruiting = (game: Game) => game.run.officers.ruda === "present" && !isForbidden(game, "recruiting");

// an ember that doesn't fit the brazier goes to Ruda's purse, or back to him, and then his power doesn't fall
export const addEmbers = (game: Game, amount: number) => {
	const { run } = game;
	const kept = Math.min(amount, Math.max(0, getBrazierSize(game) - run.stock.embers));
	const saved = isRecruiting(game) ? Math.min(amount - kept, Math.max(0, getSoldierCost(game) - run.purse)) : 0;
	run.gathered += amount;
	run.stock.embers += kept;
	run.purse += saved;
	shedPower(game, kept + saved);
};

export const addSuspicion = ({ run }: Game, amount: number) => {
	run.suspicion = Math.min(1, Math.max(0, run.suspicion + amount));
};

export const addMessage = (game: Game, text: string, tone: "calm" | "warning" | "grave" = "calm") => {
	game.messages = [...game.messages, { id: game.nextMessageId, text, tone }].slice(-40);
	game.nextMessageId += 1;
};

export const hasUnlocked = ({ run }: Game, unlockId: string) => run.unlocks[unlockId] !== undefined;

// needs names an unlock, or an officer as "officer:ruda"
export const isKnown = (game: Game, needs?: string) =>
	needs === undefined ||
	(needs.startsWith("officer:") ? game.run.officers[needs.slice("officer:".length)] !== undefined : hasUnlocked(game, needs));

export const addToCount = (counts: Record<string, number>, id: string, amount = 1) => {
	counts[id] = (counts[id] ?? 0) + amount;
};

export type Cost = { resourceId: ResourceId; amount: number };

const BASE_LESSONS = 3;
const LESSONS_PER_ORDER_SHED = 1.4;
const LESSONS_PER_ROOM = 1;
const LESSONS_FOR_CLOSENESS = 10;

export const getLessonsEarned = (game: Game) => {
	const { shed, rooms, bestCloseness } = game.run;
	const earned =
		BASE_LESSONS +
		Math.log10(1 + shed) * LESSONS_PER_ORDER_SHED +
		Object.keys(rooms).length * LESSONS_PER_ROOM +
		bestCloseness * LESSONS_FOR_CLOSENESS;
	return Math.floor(earned * getMultiplier(game, "lessonsKept"));
};
