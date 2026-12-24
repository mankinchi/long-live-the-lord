import { LEAVE_SECONDS } from "#/content/court.ts";
import { POWER_IN_AN_EMBER } from "#/content/power.ts";
import { GIFT_LIMIT, RECIPES } from "#/content/recipes.ts";
import { MATERIAL_IDS } from "#/content/resources.ts";
import { CHANGED_RULES } from "#/content/story.ts";
import { UPGRADES } from "#/content/upgrades.ts";

type Counts = Record<string, number>;

type Version3Run = {
	seconds: number;
	stock: Counts;
	gathered: number;
	levels: Counts;
	rooms: Counts;
	officers: Record<string, "present" | "away">;
	journey: { roadId: string; remaining: number; duration: number } | null;
	craft: { giftId: string } | null;
	visitor: { familyId: string; generation: number; gifts: string[]; remaining: number; duration: number } | null;
	unlocks: Counts;
	uses: Counts;
};
type Version3Family = { generation: number; experience: number; spared: number };
type Version3Legacy = { resets: number; announced: Counts; families: Record<string, Version3Family> };

// what each piece of sabotage has become
const RENAMED_SABOTAGE: Record<string, string> = {
	slouch: "slouch",
	stance: "stance",
	whetstone: "armour",
	secondForm: "secondForm",
	thirdForm: "thirdForm",
	morningDuel: "morningDuel",
	fourthForm: "fourthForm",
	drums: "drums",
	cards: "sergeant",
	sleepIn: "crown",
	smallChair: "smallChair",
	firstName: "firstName",
	directions: "directions",
	lunch: "mules",
	workshopDoor: "workshopDoor",
};
const HABIT_CHAINS: Record<string, string> = { swordArm: "arm", thickHide: "hide", sharpEye: "eye" };
const GIFT_USES: Record<string, { familyId: string; recipeId: string; material: string; cost: number }> = {
	blade: { familyId: "varo", recipeId: "arms", material: "iron", cost: 10 },
	tonic: { familyId: "bell", recipeId: "tea", material: "moonwort", cost: 10 },
	map: { familyId: "sanni", recipeId: "roadMaps", material: "paper", cost: 8 },
};
// the power that opens each part of the castle now
const LOST_BY_UNLOCK: Counts = { barracks: 300, sabotage: 2500, roads: 25_000, stair: 150_000, court: 450_000 };
const MOST_CARRIED_EXPERIENCE = 20;
const MOST_SPARE_GIFTS_USED = 5;

const VERSION_3_BRAZIER = { size: 50, growth: 1.8, growthPerWreckedTreasury: 1.3 };

// the fewest levels that hold what the save already has
const getLevelsFor = (id: string, size: number, needed: number) => {
	const { effects, limit } = UPGRADES.find((upgrade) => upgrade.id === id)!;
	const [effect] = effects;
	const levels = "multiply" in effect! ? Math.log(needed / size) / Math.log(effect.multiply) : (needed - size) / effect!.add;
	return Math.min(limit, Math.max(0, Math.ceil(levels - 1e-9)));
};

const upgradeLevels = ({ levels, rooms, stock, officers }: Version3Run): Counts => {
	const { size, growth, growthPerWreckedTreasury } = VERSION_3_BRAZIER;
	const held = size * growth ** (levels.brazier ?? 0) * growthPerWreckedTreasury ** (rooms.treasury ?? 0);
	const sabotage = Object.entries(RENAMED_SABOTAGE).filter(([id]) => levels[id]);
	const habits = Object.entries(HABIT_CHAINS).flatMap(([id, chain]) =>
		UPGRADES.filter((step) => step.chain === chain).slice(0, levels[id] ?? 0),
	);
	const spareGifts = Object.entries(GIFT_USES)
		.filter(([id]) => stock[id])
		.map(([id, { recipeId }]) => [
			recipeId,
			Math.min(MOST_SPARE_GIFTS_USED, RECIPES.find((recipe) => recipe.id === recipeId)!.limit, stock[id]!),
		]);
	return Object.fromEntries([
		...sabotage.map(([, id]) => [id, 1]),
		...habits.map(({ id }) => [id, 1]),
		...spareGifts,
		...(officers.wenTal ? [["roadRepeat", 1]] : []),
		["brazier", getLevelsFor("brazier", 100, Math.max(held, stock.embers ?? 0))],
		["bunks", getLevelsFor("bunks", 20, stock.soldiers ?? 0)],
		["cellar", getLevelsFor("cellar", 40, Math.max(...MATERIAL_IDS.map((id) => stock[id] ?? 0)))],
	]);
};

// strength against a guard of 165 became points of closeness, and there is always something left to show
const convertExperience = ({ experience }: Version3Family) => Math.min(MOST_CARRIED_EXPERIENCE, Math.round(experience / 2));

const upgradeRun = (run: Version3Run) => {
	const { stock, visitor, craft, journey, officers, gathered, unlocks } = run;
	const refund = GIFT_USES[craft?.giftId ?? ""];
	const passed = Object.keys(unlocks).map((id) => LOST_BY_UNLOCK[id] ?? 0);
	return {
		...run,
		lost: Math.max(gathered * POWER_IN_AN_EMBER, ...passed),
		levels: upgradeLevels(run),
		stock: { ...stock, ...(refund ? { [refund.material]: (stock[refund.material] ?? 0) + refund.cost } : {}) },
		officers: Object.fromEntries(Object.entries(officers).map(([id, post]) => [id, post === "present" ? 0 : LEAVE_SECONDS])),
		recruitWait: 0,
		journeys: journey ? [{ id: journey.roadId, remaining: journey.remaining, duration: journey.duration }] : [],
		crafts: [],
		repeats: {},
		starts: {},
		visitor: visitor && {
			...visitor,
			gifts: Math.min(GIFT_LIMIT, visitor.gifts.filter((id) => GIFT_USES[id]?.familyId === visitor.familyId).length),
			breath: 100,
			moodId: null,
		},
		visitorWait: 0,
		letters: [],
		// how near anyone gets is worked out in another way now
		bestCloseness: 0,
		isResting: false,
		met: {},
		bruises: 0,
		holes: 0,
	};
};

// power became one number that counts down, gifts went out of the stock, and each family got a fight of its own
export const upgradeToVersion4 = (game: Record<string, unknown>) => {
	const run = game.run as Version3Run;
	const legacy = game.legacy as Version3Legacy;
	const isUnderWay = run.unlocks.stair !== undefined || legacy.resets > 0;
	return {
		...game,
		run: upgradeRun(run),
		legacy: {
			...legacy,
			families: Object.fromEntries(
				Object.entries(legacy.families).map(([id, family]) => [id, { ...family, experience: convertExperience(family) }]),
			),
			closest: 0,
			memories: {},
		},
		moments: [...(isUnderWay ? [{ kind: "notice", ...CHANGED_RULES }] : []), ...(game.moments as unknown[])],
	};
};
