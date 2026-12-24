import { LAWS } from "#/content/court.ts";
import { PAPER_FOR_A_REPLY } from "#/content/moods.ts";
import { BONFIRE_SECONDS, type Gift, GIFT_LIMIT, GIFTS, type Recipe, RECIPES } from "#/content/recipes.ts";
import { MATERIAL_IDS, type MaterialId, RESOURCES } from "#/content/resources.ts";
import { type Action, type Panel, carryOut, isAvailable } from "#/engine/action.ts";
import { formatDuration } from "#/engine/format.ts";
import {
	addEmbers,
	addFirstMessage,
	addToCount,
	getCount,
	getCraftSeconds,
	getEmbersForSeconds,
	getLevelCost,
	getLimit,
	hasUnlocked,
} from "#/engine/formulas.ts";
import { getMeasuresForEffects } from "#/engine/measures.ts";
import type { Game } from "#/engine/state.ts";
import { advanceErrands, getErrandProgress, getRepeat, listRepeating, startErrand } from "#/engine/systems/errands.ts";
import { describeReach, getHelpMeasures, getName, isHeldBackByPower } from "#/engine/systems/fights.ts";
import { getUpgradeActions } from "#/engine/systems/upgrades.ts";
import { formatNumber } from "#/engine/text.ts";

const MOST_BENCHES = 2;

const countMaking = ({ run }: Game, id: string) => run.crafts.filter((craft) => craft.id === id).length;

const isMaking = (game: Game, id: string) => countMaking(game, id) > 0;

const isRecipeKnown = (game: Game, { material, needs }: Recipe) =>
	hasUnlocked(game, `material:${material}`) && (needs === undefined || hasUnlocked(game, needs));

const isRecipeDone = ({ run }: Game, { id, limit }: Recipe) => (run.levels[id] ?? 0) >= limit;

const isTooDear = (game: Game, { id, material, cost }: Recipe) => getLevelCost(cost, game.run.levels[id] ?? 0) > getLimit(game, material);

const getBenchBlock = (game: Game) => {
	const benches = getCount(game, "benchLimit");
	return game.run.crafts.length >= benches ? `${benches === 1 ? "Your bench is" : "Both benches are"} in use` : undefined;
};

const startMaking = (game: Game, item: Recipe | Gift) => {
	startErrand(game.run.crafts, item.id, getCraftSeconds(game, item));
	game.run.starts[`make:${item.id}`] = game.run.seconds;
};

const getRecipeAction = (game: Game, recipe: Recipe): Action | undefined => {
	if (!isRecipeKnown(game, recipe) || isRecipeDone(game, recipe)) return undefined;

	const { id, icon, title, detail, counts, material, cost, limit, effects } = recipe;
	const level = game.run.levels[id] ?? 0;
	const isUnderWay = isMaking(game, id);
	// a job under way is paid for, so the price is that of the next one
	const next = level + (isUnderWay ? 1 : 0);
	const started = countMaking(game, id);
	// what the one under way will change once it is done, or the next one while none is
	const measures = getMeasuresForEffects(game, effects).map((measure) => ({
		...measure,
		getValue: (draft: Game) =>
			measure.getValue(
				countMaking(draft, id) > started ? { ...draft, run: { ...draft.run, levels: { ...draft.run.levels, [id]: level + 1 } } } : draft,
			),
	}));
	return {
		id: `make:${id}`,
		icon,
		title,
		detail,
		effect: `Takes ${formatDuration(getCraftSeconds(game, recipe))}`,
		group: "For the castle",
		owned: level,
		ownedLabel: counts,
		limit,
		costs: next < limit ? [{ resourceId: material, amount: getLevelCost(cost, next) }] : [],
		blockedReason: isUnderWay ? undefined : getBenchBlock(game),
		measures,
		perform: (draft) => startMaking(draft, recipe),
	};
};

// why one more would be no use to whoever is climbing
const getUselessReason = (game: Game, gift: Gift) => {
	const visitor = game.run.visitor!;
	if (visitor.gifts >= GIFT_LIMIT) return "They can't carry any more";
	if (isHeldBackByPower(game, visitor)) return `It wouldn't help. ${describeReach(game)}`;
	if (getCraftSeconds(game, gift) > visitor.remaining) return "There isn't time to finish it before they're at your door";
	return undefined;
};

const getGiftBlock = (game: Game, gift: Gift) =>
	isMaking(game, gift.id) ? undefined : (getUselessReason(game, gift) ?? getBenchBlock(game));

const getGiftAction = (game: Game, gift: Gift): Action | undefined => {
	const { visitor } = game.run;
	if (!visitor || visitor.familyId !== gift.familyId || visitor.remaining <= 0 || !hasUnlocked(game, `material:${gift.material}`))
		return undefined;

	const { id, icon, getTitle, detail, counts, material, cost } = gift;
	const isUnderWay = isMaking(game, id);
	const next = visitor.gifts + (isUnderWay ? 1 : 0);
	const started = countMaking(game, id);
	const measures = getHelpMeasures(game).map((measure) => ({
		...measure,
		getValue: (draft: Game) =>
			measure.getValue(
				countMaking(draft, id) > started ? { ...draft, run: { ...draft.run, visitor: { ...visitor, gifts: visitor.gifts + 1 } } } : draft,
			),
	}));
	return {
		id: `make:${id}`,
		icon,
		title: getTitle(getName(visitor), visitor.gifts),
		detail,
		effect: next < GIFT_LIMIT ? `Takes ${formatDuration(getCraftSeconds(game, gift))}` : undefined,
		group: "For the visitor on the stair",
		owned: visitor.gifts,
		ownedLabel: counts,
		limit: GIFT_LIMIT,
		costs: next < GIFT_LIMIT ? [{ resourceId: material, amount: getLevelCost(cost, next) }] : [],
		blockedReason: getGiftBlock(game, gift),
		measures: visitor.gifts >= GIFT_LIMIT ? [] : measures,
		perform: (draft) => startMaking(draft, gift),
	};
};

const addErrand = (game: Game, id: string, action: Action | undefined): Action | undefined =>
	action && {
		...action,
		...getErrandProgress(game.run.crafts, id),
		repeat: game.run.levels.workshopRepeat ? getRepeat(game, action.id) : undefined,
	};

const listMaking = (game: Game) =>
	[
		...GIFTS.map((gift) => addErrand(game, gift.id, getGiftAction(game, gift))),
		...RECIPES.map((recipe) => addErrand(game, recipe.id, getRecipeAction(game, recipe))),
	].filter((action) => action !== undefined);

const finishMaking = (game: Game, id: string) => {
	const { run } = game;
	const gift = GIFTS.find((item) => item.id === id);
	if (!gift) {
		addToCount(run.levels, id);
		return;
	}
	if (run.visitor?.familyId !== gift.familyId) return;

	run.visitor.gifts += 1;
	addFirstMessage(game, `make:${id}`, gift.message);
};

// the next present for whoever is climbing, while one more would still help them
const getNextPresent = (game: Game, material: MaterialId) => {
	const { visitor } = game.run;
	const gift = GIFTS.find((item) => item.material === material)!;
	if (!visitor || visitor.familyId !== gift.familyId || visitor.remaining <= 0) return undefined;

	const gifts = visitor.gifts + countMaking(game, gift.id);
	if (getUselessReason({ ...game, run: { ...game.run, visitor: { ...visitor, gifts } } }, gift)) return undefined;
	return { gift, amount: getLevelCost(gift.cost, gifts) };
};

type Reserve = { amount: number; purpose: string };

const listPaperwork = (game: Game, material: MaterialId): Reserve[] => {
	if (material !== "paper") return [];
	return [
		{ amount: PAPER_FOR_A_REPLY, purpose: "a letter", isNeeded: hasUnlocked(game, "letters") },
		{ amount: Math.min(...LAWS.map(({ paper }) => paper)), purpose: "a law", isNeeded: hasUnlocked(game, "laws") && !game.run.law },
	].filter(({ isNeeded }) => isNeeded);
};

// what the helper keeps back from the other jobs, the most urgent first
const listReserves = (game: Game, material: MaterialId): Reserve[] => {
	const present = getNextPresent(game, material);
	const isForHelper = present && getRepeat(game, `make:${present.gift.id}`).isOn;
	return [...(isForHelper ? [{ amount: present.amount, purpose: getName(game.run.visitor!) }] : []), ...listPaperwork(game, material)];
};

const addUp = (reserves: Reserve[]) => reserves.reduce((total, { amount }) => total + amount, 0);

// with no room for both, keeping something back would stop the work for good
const isKeptBack = (game: Game, material: MaterialId, price: number, reserve: number) =>
	price + reserve <= getLimit(game, material) && game.run.stock[material] - price < reserve;

const startByItself = (game: Game, action: Action | undefined, material: MaterialId, reserve: number) => {
	if (!action || !isAvailable(game, action, action.costs ?? [])) return;
	if (!isKeptBack(game, material, action.costs?.[0]?.amount ?? 0, reserve)) carryOut(game, action, 1);
};

const getPrice = ({ run }: Game, { id, cost }: Recipe) => getLevelCost(cost, run.levels[id] ?? 0);

// jobs the helper has the material for
const listPayable = (game: Game) =>
	listRepeating(game, "make:", RECIPES).filter(
		(recipe) =>
			isRecipeKnown(game, recipe) &&
			!isRecipeDone(game, recipe) &&
			!isMaking(game, recipe.id) &&
			game.run.stock[recipe.material] >= getPrice(game, recipe),
	);

export const advanceWorkshop = (game: Game, seconds: number) => {
	const { run } = game;
	const finished = advanceErrands(run.crafts, seconds);
	run.crafts = run.crafts.filter((craft) => !finished.includes(craft));
	for (const { id } of finished) finishMaking(game, id);

	if (!run.levels.workshopRepeat) return;
	for (const gift of listRepeating(game, "make:", GIFTS)) {
		if (getBenchBlock(game)) return;
		if (gift.familyId === run.visitor?.familyId && !isMaking(game, gift.id))
			startByItself(game, getGiftAction(game, gift), gift.material, 0);
	}
	for (const recipe of listPayable(game).toSorted((first, second) => getPrice(game, first) - getPrice(game, second))) {
		if (getBenchBlock(game)) return;
		startByItself(game, getRecipeAction(game, recipe), recipe.material, addUp(listReserves(game, recipe.material)));
	}
};

// as much of each reserve as there is in the store
const listKeptBack = (game: Game, material: MaterialId): Reserve[] => {
	let left = game.run.stock[material];
	return listReserves(game, material)
		.map(({ amount, purpose }) => {
			const kept = Math.min(left, amount);
			left -= kept;
			return { amount: kept, purpose };
		})
		.filter(({ amount }) => amount > 0);
};

// told only while it is what keeps a job from starting
const describeReserves = (game: Game) =>
	MATERIAL_IDS.filter((material) =>
		listPayable(game).some(
			(recipe) => recipe.material === material && isKeptBack(game, material, getPrice(game, recipe), addUp(listReserves(game, material))),
		),
	)
		.map(
			(material) =>
				` Nima is keeping back ${listKeptBack(game, material)
					.map(({ amount, purpose }) => `${amount} ${RESOURCES[material].name.toLowerCase()} for ${purpose}`)
					.join(" and ")}.`,
		)
		.join("");

// offered for a material that nothing in the castle can use for now
const getBonfire = (game: Game): Action[] => {
	const { stock } = game.run;
	const [material] = MATERIAL_IDS.filter((id) => !getNextPresent(game, id))
		.filter((id) => {
			const recipes = RECIPES.filter((recipe) => recipe.material === id && isRecipeKnown(game, recipe));
			return recipes.length > 0 && recipes.every((recipe) => isRecipeDone(game, recipe) || isTooDear(game, recipe));
		})
		.toSorted((first, second) => stock[second] - stock[first]);
	if (!material) return [];

	const isEveryJobDone = RECIPES.filter((recipe) => recipe.material === material && isRecipeKnown(game, recipe)).every((recipe) =>
		isRecipeDone(game, recipe),
	);
	const amount = Math.floor(getLimit(game, material) / 2);
	const embers = getEmbersForSeconds(game, BONFIRE_SECONDS, amount);
	return [
		{
			id: "bonfire",
			icon: "flame",
			title: `Throw ${amount} ${RESOURCES[material].name.toLowerCase()} on the fire`,
			detail: `${isEveryJobDone ? "Nothing in the castle needs it any more." : "Every job that needs it costs more than you can store."} You stand close, and sweat.`,
			effect: `${formatNumber(embers)} embers come out of you at once`,
			group: "With what is left over",
			costs: [{ resourceId: material, amount }],
			perform: (draft) => addEmbers(draft, embers, true),
		},
	];
};

const getPriceNow = (game: Game, { costs = [], getNextCosts }: Action) => getNextCosts?.(game) ?? costs;

export const getWorkshopPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "workshop")) return undefined;

	const { crafts } = game.run;
	const making = listMaking(game);
	// the helper starts whatever is worth starting, and holds back on purpose
	const isLookedAfter = game.run.levels.workshopRepeat !== undefined;
	const upgrades = getUpgradeActions(game, "workshop");
	const recipesLeft = RECIPES.filter((recipe) => isRecipeKnown(game, recipe) && !isRecipeDone(game, recipe));
	// with every job too big for the store, the thing to do here is a cellar
	const remedies = recipesLeft.every((recipe) => isTooDear(game, recipe)) ? upgrades.filter(({ id }) => id === "upgrade:cellar") : [];
	return {
		id: "workshop",
		title: "The Workshop",
		place: "workshop",
		activity: crafts.length > 0 ? { kind: "craft", intensity: crafts.length / MOST_BENCHES } : undefined,
		isIdle:
			crafts.length === 0 &&
			[...(isLookedAfter ? [] : making), ...remedies].some((action) => isAvailable(game, action, getPriceNow(game, action))),
		intro: `A small room with one window. Everyone thinks that you come here to plot.${game.run.levels.workshopRepeat && hasUnlocked(game, "stair") ? " Nima sees to the visitor on the stair before anything else." : ""}${isLookedAfter ? describeReserves(game) : ""}`,
		actions: [...making, ...upgrades, ...getBonfire(game)],
	};
};
