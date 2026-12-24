import { LAWS, LEAST_CALM, OFFICERS, OMU_SIGHS_PER_SECOND } from "#/content/court.ts";
import { LESSONS, TERRORS } from "#/content/lessons.ts";
import { MEMORIES, MEMORY_EFFECTS } from "#/content/memories.ts";
import {
	FIRST_POWER,
	FIRST_REACH,
	MILESTONES,
	MOST_REACH,
	type Milestone,
	POWER_AFTER_TERROR,
	POWER_IN_AN_EMBER,
	REACH_PER_MILESTONE,
} from "#/content/power.ts";
import { RECIPES } from "#/content/recipes.ts";
import type { MaterialId, ResourceId } from "#/content/resources.ts";
import { type Road, ROADS } from "#/content/roads.ts";
import { MAX_ROOM_DAMAGE, ROOMS } from "#/content/rooms.ts";
import { SCENES } from "#/content/scenes.ts";
import { UPGRADES } from "#/content/upgrades.ts";
import type { CountStat, Effect, RateStat } from "#/engine/effects.ts";
import type { Game } from "#/engine/state.ts";

const SIGH_YIELD = 1;
const SOLDIER_YIELD = 0.5;
const VETERAN_WORTH = 6;
// most of them turn up on their day off
const RESTING_SHARE = 0.8;
const BRUISE_WORTH = 0.01;
const HOLE_WORTH = 0.01;
const SOLDIER_COST = { base: 10, growth: 1.06 };
const VETERAN_COST = { base: 4000, growth: 1.32 };
const BRAZIER_SIZE = 100;
const STORE_SIZE = 40;
const BASE_COUNTS: Record<CountStat, number> = { soldierLimit: 20, veteranLimit: 10, partyLimit: 1, benchLimit: 1, arrowsCaught: 4 };

// past this, more bruises and holes do nothing
export const MOST_MARKS = 60;

const getRank = (count: number) => Math.min(MOST_MARKS, count);

export const getFullPower = ({ legacy }: Game) => FIRST_POWER * POWER_AFTER_TERROR ** legacy.resets;

export const getMilestoneLoss = (game: Game, { at }: Milestone) => ("lost" in at ? at.lost : at.share * getFullPower(game));

const hasPassed = (game: Game, milestone: Milestone) => game.run.lost >= getMilestoneLoss(game, milestone);

type Source = { effects: Effect[]; getLevel: (game: Game) => number };

const SOURCES: Source[] = [
	...UPGRADES.map(({ id, effects }) => ({ effects, getLevel: ({ run }: Game) => run.levels[id] ?? 0 })),
	...RECIPES.map(({ id, effects }) => ({ effects, getLevel: ({ run }: Game) => run.levels[id] ?? 0 })),
	...MILESTONES.map((milestone) => ({ effects: milestone.effects, getLevel: (game: Game) => (hasPassed(game, milestone) ? 1 : 0) })),
	...OFFICERS.map(({ id, effects }) => ({ effects, getLevel: ({ run }: Game) => (run.officers[id] === 0 ? 1 : 0) })),
	...LAWS.map(({ id, effects }) => ({ effects, getLevel: ({ run }: Game) => (run.law === id ? 1 : 0) })),
	...SCENES.flatMap(({ id, choices }) =>
		choices.map((choice) => ({
			effects: choice.effects ?? [],
			getLevel: ({ run }: Game) => run.levels[`scene:${id}:${choice.id}`] ?? 0,
		})),
	),
	...MEMORIES.map(({ id }) => ({ effects: MEMORY_EFFECTS, getLevel: ({ legacy }: Game) => legacy.memories[id] ?? 0 })),
	...LESSONS.map(({ id, effects }) => ({ effects, getLevel: ({ legacy }: Game) => legacy.levels[id] ?? 0 })),
	...TERRORS.map(({ id, effects }) => ({ effects, getLevel: ({ legacy }: Game) => (legacy.terror === id ? 1 : 0) })),
	...ROOMS.map(({ id, effects }) => ({
		effects,
		getLevel: (game: Game) => (game.run.rooms[id] ? game.run.rooms[id] * getMultiplier(game, "roomStrength") : 0),
	})),
];

const RATES = Map.groupBy(
	SOURCES.flatMap(({ effects, getLevel }) => effects.map((effect) => ({ effect, getLevel }))).filter(({ effect }) => "multiply" in effect),
	({ effect }) => effect.stat,
);
const COUNTS = Map.groupBy(
	SOURCES.flatMap(({ effects, getLevel }) => effects.map((effect) => ({ effect, getLevel }))).filter(({ effect }) => "add" in effect),
	({ effect }) => effect.stat,
);

export const getMultiplier = (game: Game, stat: RateStat): number => {
	let total = 1;
	for (const { effect, getLevel } of RATES.get(stat) ?? []) {
		const level = getLevel(game);
		if (level > 0 && "multiply" in effect) total *= effect.multiply ** level;
	}
	return total;
};

export const getCount = (game: Game, stat: CountStat) => {
	let total = BASE_COUNTS[stat];
	for (const { effect, getLevel } of COUNTS.get(stat) ?? []) if ("add" in effect) total += effect.add * getLevel(game);
	return Math.max(0, Math.floor(total));
};

// two figures are enough for a price
const roundCost = (cost: number) => {
	if (cost < 100) return Math.ceil(cost);
	const unit = 10 ** (Math.floor(Math.log10(cost)) - 1);
	return Math.ceil(cost / unit) * unit;
};

export const getLevelCost = ({ base, growth }: { base: number; growth: number }, level: number) => roundCost(base * growth ** level);

export const isSighingForbidden = ({ run }: Game) => LAWS.some(({ id, forbidsSighing }) => id === run.law && forbidsSighing);

export const getEmberValue = (game: Game) => Math.round(POWER_IN_AN_EMBER * getMultiplier(game, "emberValue"));

// the last part of a power counts as a whole one
export const getPower = (game: Game) => Math.ceil(getFullPower(game) - game.run.lost);

export const getSighYield = (game: Game) => SIGH_YIELD * getMultiplier(game, "sighYield") * (1 + getRank(game.run.holes) * HOLE_WORTH);

export const getSoldierWorth = (game: Game) =>
	SOLDIER_YIELD * getMultiplier(game, "soldierYield") * (1 + getRank(game.run.bruises) * BRUISE_WORTH);

export const getVeteranWorth = (game: Game) => getSoldierWorth(game) * VETERAN_WORTH * getMultiplier(game, "veteranYield");

const getDrillIncome = (game: Game) => game.run.stock.soldiers * getSoldierWorth(game) + game.run.stock.veterans * getVeteranWorth(game);

const getStewardIncome = (game: Game) =>
	game.run.officers.omu === 0 && !isSighingForbidden(game) ? OMU_SIGHS_PER_SECOND * getSighYield(game) : 0;

export const getEmberIncome = (game: Game) => getDrillIncome(game) * (game.run.isResting ? RESTING_SHARE : 1) + getStewardIncome(game);

// what a stretch of time is worth on an ordinary day
export const getEmbersForSeconds = (game: Game, seconds: number, least: number) =>
	Math.ceil(Math.max(least, (getDrillIncome(game) + getStewardIncome(game)) * seconds));

export const getBrazierSize = (game: Game) => Math.floor(BRAZIER_SIZE * getMultiplier(game, "brazierSize"));

const getStoreSize = (game: Game) => Math.floor(STORE_SIZE * getMultiplier(game, "storeSize"));

export const getLimit = (game: Game, resourceId: ResourceId) => {
	switch (resourceId) {
		case "embers":
			return getBrazierSize(game);
		case "soldiers":
			return getCount(game, "soldierLimit");
		case "veterans":
			return getCount(game, "veteranLimit");
		case "iron":
		case "moonwort":
		case "paper":
			return getStoreSize(game);
	}
};

// with every bed bought, folded and knocked together
export const MOST_SOLDIERS =
	BASE_COUNTS.soldierLimit +
	[
		...[...UPGRADES, ...RECIPES].map(({ limit, effects }) => ({ limit, effects })),
		...ROOMS.map(({ effects }) => ({ limit: MAX_ROOM_DAMAGE, effects })),
	]
		.flatMap(({ limit, effects }) => effects.map((effect) => ("add" in effect && effect.stat === "soldierLimit" ? effect.add * limit : 0)))
		.reduce((total, beds) => total + beds, 0);

export const getSoldierCost = ({ run }: Game) => getLevelCost(SOLDIER_COST, run.stock.soldiers);

export const getVeteranCost = ({ run }: Game) => getLevelCost(VETERAN_COST, run.stock.veterans);

export const getRoadSeconds = (game: Game, { seconds }: Road) => seconds * getMultiplier(game, "roadTime");

export const getRoadYield = (game: Game, found: number) => Math.round(found * getMultiplier(game, "roadYield"));

export const getCraftSeconds = (game: Game, { seconds }: { seconds: number }) => seconds * getMultiplier(game, "craftTime");

// what he fights each family with; every fight against a family is practice
const SWORD_ARM = 30;
const SWORD_FOLD = 4;
const ROUND_FORCE = 0.05;
const FORCE_LOST_PER_FIGHT = 0.88;
export const ARM_PER_FIGHT = 6;

export const getSwordArm = (game: Game) =>
	Math.round(SWORD_ARM * getMultiplier(game, "swordArm") + (game.run.met.varo ?? 0) * ARM_PER_FIGHT);

export const getSwordFold = (game: Game) => SWORD_FOLD * getMultiplier(game, "swordFold");

export const getRoundForce = (game: Game) =>
	ROUND_FORCE * getMultiplier(game, "roundForce") * FORCE_LOST_PER_FIGHT ** (game.run.met.bell ?? 0);

export const getArrowsCaught = (game: Game) => getCount(game, "arrowsCaught") + (game.run.met.sanni ?? 0);

const VISIT_SECONDS = 180;
const LEAST_VISIT_SECONDS = 90;

export const getVisitSeconds = (game: Game) => Math.max(LEAST_VISIT_SECONDS, VISIT_SECONDS * getMultiplier(game, "visitorTime"));

export const countMilestones = (game: Game) => MILESTONES.filter((milestone) => hasPassed(game, milestone)).length;

// how near anyone can get to killing him while he has this much power
export const getReach = (game: Game) => Math.min(MOST_REACH, FIRST_REACH + countMilestones(game) * REACH_PER_MILESTONE);

const SUSPICION_A_SECOND = 0.000_03;
// the weaker he is, the faster people see it, so a run lasts about as long as his progress does
const SUSPICION_PER_CUBED_MILESTONE = 0.000_000_6;
const WORRY_PER_SECOND = 0.000_000_004;

export const getSuspicionGrowth = (game: Game) => {
	const { run } = game;
	if (run.unlocks.suspicion === undefined) return 0;

	const noticed = OFFICERS.filter(({ id }) => run.officers[id] === 0).reduce((total, { notices }) => total + notices, 0);
	return (
		(SUSPICION_A_SECOND + countMilestones(game) ** 3 * SUSPICION_PER_CUBED_MILESTONE + run.seconds * WORRY_PER_SECOND + noticed) *
		getMultiplier(game, "suspicionGrowth")
	);
};

export const addMessage = (game: Game, text: string, tone: "calm" | "warning" | "grave" = "calm") => {
	game.messages = [...game.messages, { id: game.nextMessageId, text, tone }].slice(-40);
	game.nextMessageId += 1;
};

export const addToCount = (counts: Record<string, number>, id: string, amount = 1) => {
	counts[id] = (counts[id] ?? 0) + amount;
};

// the one way power is lost: every ember takes the same amount with it, whether or not the brazier has room for it
// embers knocked out all at once pile up around the brazier, so none of those are wasted
export const addEmbers = (game: Game, amount: number, isPiledUp = false) => {
	const { run } = game;
	const passed = countMilestones(game);
	const total = run.stock.embers + amount;
	const size = getBrazierSize(game);

	run.gathered += amount;
	run.lost = Math.min(getFullPower(game), run.lost + amount * getEmberValue(game));
	run.stock.embers = isPiledUp ? total : Math.max(run.stock.embers, Math.min(size, total));

	if (total > size && !isPiledUp && !run.uses.overflow) {
		addToCount(run.uses, "overflow");
		addMessage(game, "The brazier is full. Embers still leave you, but the ones that don't fit blow out of the window.", "warning");
	}
	for (const milestone of MILESTONES.slice(passed)) if (milestone.news && hasPassed(game, milestone)) addMessage(game, milestone.news);
};

export const addMaterial = (game: Game, materialId: MaterialId, amount: number) => {
	const { stock } = game.run;
	stock[materialId] = Math.max(stock[materialId], Math.min(getStoreSize(game), stock[materialId] + amount));
};

export const addSoldiers = (game: Game, amount: number) => {
	const { stock } = game.run;
	stock.soldiers = Math.max(stock.soldiers, Math.min(getLimit(game, "soldiers"), stock.soldiers + amount));
};

export const addSuspicion = ({ run }: Game, amount: number) => {
	run.suspicion = Math.min(1, Math.max(0, run.suspicion + amount));
};

export const hasUnlocked = ({ run }: Game, unlockId: string) => run.unlocks[unlockId] !== undefined;

export const countTrips = ({ run }: Game, roadId: string) => run.uses[`road:${roadId}`] ?? 0;

// works less well every time, down to a share it keeps
export const getCalm = ({ run }: Game, { id, calm, fade }: { id: string; calm: number; fade: number }) =>
	calm * Math.max(LEAST_CALM, fade ** (run.uses[id] ?? 0));

// soldiers on the roads count as his, but can't be sent out again or promoted
export const countSoldiersAtHome = ({ run }: Game) =>
	Math.max(0, run.stock.soldiers - run.journeys.reduce((total, { id }) => total + ROADS.find((road) => road.id === id)!.soldiers, 0));

// says something the first time in a whole game, and nothing after that
export const addFirstMessage = (game: Game, id: string, text: string, tone?: "calm" | "warning" | "grave") => {
	if (game.legacy.scenes[id]) return;

	game.legacy.scenes[id] = 1;
	addMessage(game, text, tone);
};

// the next line of a list, in order, and none once they have all been told
export const getUntoldLine = ({ legacy }: Game, id: string, lines: string[]) => lines[legacy.scenes[id] ?? 0];

export type Cost = { resourceId: ResourceId; amount: number };

const BASE_LESSONS = 2;
const LESSONS_PER_TENFOLD_LOST = 1.5;
const LESSONS_PER_ROOM = 1;
const LESSONS_FOR_CLOSENESS = 8;

export const getLessonsEarned = (game: Game) => {
	const { lost, rooms, bestCloseness } = game.run;
	const earned =
		BASE_LESSONS +
		Math.log10(1 + lost / 1e4) * LESSONS_PER_TENFOLD_LOST +
		Object.keys(rooms).length * LESSONS_PER_ROOM +
		bestCloseness * LESSONS_FOR_CLOSENESS;
	return Math.floor(earned * getMultiplier(game, "lessonsKept"));
};

// what starting over now would keep, before he has chosen how to be terrible
export const countLessonsToday = (game: Game) => getLessonsEarned({ ...game, legacy: { ...game.legacy, terror: null } });
