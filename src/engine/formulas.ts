import { LAWS, OFFICERS } from "#/content/court.ts";
import { HABITS } from "#/content/habits.ts";
import { LESSONS, TERRORS } from "#/content/lessons.ts";
import type { ResourceId } from "#/content/resources.ts";
import { ROOMS } from "#/content/rooms.ts";
import { BRAZIER, SURRENDERS } from "#/content/surrenders.ts";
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
	...[...SURRENDERS, ...HABITS, BRAZIER].map(({ id, effects }) => ({ level: run.levels[id] ?? 0, effects })),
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

export const getPower = ({ run }: Game) => 10 ** FULL_POWER_ORDERS / (1 + run.shed);

export const getSighYield = (game: Game) => getMultiplier(game, "sighYield");

export const getSoldierIncome = (game: Game) => game.run.stock.soldiers * SOLDIER_BASE_YIELD * getMultiplier(game, "soldierYield");

export const getEmberIncome = (game: Game) =>
	getSoldierIncome(game) +
	(game.run.officers.omu === "present" && !isForbidden(game, "sighing") ? OMU_SIGHS_PER_SECOND * getSighYield(game) : 0);

export const getBrazierSize = (game: Game) => BRAZIER.baseSize * getMultiplier(game, "brazierSize");

export const getSoldierCost = (game: Game) =>
	Math.ceil(SOLDIER_BASE_COST * SOLDIER_COST_GROWTH ** game.run.stock.soldiers * getMultiplier(game, "soldierCost"));

export const getHabitCost = ({ run }: Game, habitId: string) =>
	Math.ceil(HABIT_BASE_COST * HABIT_COST_GROWTH ** (run.levels[habitId] ?? 0));

// the court compares notes, so no run lasts forever
const WORRY_PER_SECOND = 0.000_000_028;

export const getSuspicionGrowth = (game: Game) => {
	if (game.run.unlocks.suspicion === undefined) return 0;

	const present = OFFICERS.filter(({ id }) => game.run.officers[id] === "present");
	const noticed = present.reduce((total, { notices }) => total + notices, 0);
	return (0.000_02 + getWeakness(game) * 0.000_28 + game.run.seconds * WORRY_PER_SECOND + noticed) * getMultiplier(game, "suspicionGrowth");
};

export const addEmbers = (game: Game, amount: number) => {
	const { stock } = game.run;
	game.run.gathered += amount;
	stock.embers = Math.max(stock.embers, Math.min(getBrazierSize(game), stock.embers + amount));
};

const SHED_RATE_SECONDS = 20;

export const shedPower = (game: Game, embers: number) => {
	const amount = embers * getMultiplier(game, "shedValue");
	game.run.shed += amount;
	game.run.peakShed = Math.max(game.run.peakShed, game.run.shed);
	game.run.shedRate += amount / SHED_RATE_SECONDS;
};

export const settleShedRate = (game: Game, seconds: number) => {
	game.run.shedRate *= Math.exp(-seconds / SHED_RATE_SECONDS);
};

export const addSuspicion = ({ run }: Game, amount: number) => {
	run.suspicion = Math.min(1, Math.max(0, run.suspicion + amount));
};

export const addMessage = (game: Game, text: string, tone: "calm" | "warning" | "grave" = "calm") => {
	game.messages = [...game.messages, { id: game.nextMessageId, text, tone }].slice(-40);
	game.nextMessageId += 1;
};

export const hasUnlocked = ({ run }: Game, unlockId: string) => run.unlocks[unlockId] !== undefined;

export const addToCount = (counts: Record<string, number>, id: string, amount = 1) => {
	counts[id] = (counts[id] ?? 0) + amount;
};

export type Cost = { resourceId: ResourceId; amount: number };
