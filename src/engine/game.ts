import Decimal from "break_infinity.js";
import { MEMORIES } from "#/content/memories.ts";
import { MILESTONES, MOST_REACH, REACH_PER_MILESTONE } from "#/content/power.ts";
import { FULL_BRAZIER_HINT, type ResourceId, RESOURCE_IDS, RESOURCES } from "#/content/resources.ts";
import { OPENING, RECKONING, YEAR_LATER } from "#/content/story.ts";
import { UNLOCKS } from "#/content/unlocks.ts";
import { type Action, type Panel, MOST_TIMES, canAfford, carryOut, getGains, isAvailable, planAction } from "#/engine/action.ts";
import { UPGRADES } from "#/content/upgrades.ts";
import {
	addEmbers,
	addMessage,
	getBrazierSize,
	getEmberIncome,
	getEmberValue,
	getFullPower,
	getLimit,
	getMilestoneLoss,
	getPower,
	getReach,
	getSuspicionGrowth,
	hasUnlocked,
} from "#/engine/formulas.ts";
import { copyGame, createLegacy, createRun, type Game, type Moment, SAVE_VERSION, TICK_SECONDS } from "#/engine/state.ts";
import { advanceRecruiting, getBarracksPanel } from "#/engine/systems/barracks.ts";
import { advanceCourt, getCourtPanel, getLawsPanel } from "#/engine/systems/court.ts";
import { getLessonsPanel, getReckoningChoices } from "#/engine/systems/lessons.ts";
import { advanceRoads, getRoadsPanel } from "#/engine/systems/roads.ts";
import { advanceScenes, hasHadBreather, getScene, getSceneChoices } from "#/engine/systems/scenes.ts";
import { advanceThrone, getThronePanel } from "#/engine/systems/throne.ts";
import { getArrivalChoices, getArrivalText } from "#/engine/systems/arrivals.ts";
import { inviteVisitor, writeLetters } from "#/engine/systems/letters.ts";
import { advanceVisitor, getStairPanel } from "#/engine/systems/visitors.ts";
import { advanceWorkshop, getWorkshopPanel } from "#/engine/systems/workshop.ts";
import { formatPercent, formatWholePower } from "#/engine/text.ts";
import type { ActionView, BuyAmount, GameView, MomentView } from "#/engine/view.ts";

export type { Game } from "#/engine/state.ts";
export { restoreGame, serializeGame } from "#/engine/save.ts";

// longer stretches belong to creditTimeAway
const LONGEST_ADVANCE_SECONDS = 60 * 60;
const AWAY_SHARE = 0.25;
const AWAY_CAP_SECONDS = 2 * 60 * 60;
// between two stories that nothing he did brought on
const STORY_GAP_SECONDS = 40;
const NAP_SECONDS = 5 * 60;

// each one simply says nothing while its part of the game is unknown
const PANELS: ((game: Game) => Panel | undefined)[] = [
	getThronePanel,
	getBarracksPanel,
	getRoadsPanel,
	getWorkshopPanel,
	getStairPanel,
	getCourtPanel,
	getLawsPanel,
	getLessonsPanel,
];

export const createGame = (seed: number): Game => ({
	version: SAVE_VERSION,
	random: seed >>> 0,
	pending: 0,
	run: createRun(),
	legacy: createLegacy(),
	moments: [{ kind: "opening" }],
	messages: [],
	nextMessageId: 1,
	awaySeconds: 0,
});

// one story at a time: the next waits until this one is answered, and nothing moves meanwhile
const revealUnlocks = (game: Game) => {
	for (const { id, isReached, story, canWait } of UNLOCKS) {
		if (game.moments.length > 0) return;
		if (hasUnlocked(game, id) || !isReached(game)) continue;
		if (canWait && !hasHadBreather(game, STORY_GAP_SECONDS)) continue;

		game.run.unlocks[id] = game.run.seconds;
		if (id === "stair" && !game.run.visitor) inviteVisitor(game);
		if (id === "letters") writeLetters(game);
		if (MEMORIES.some((memory) => memory.id === id)) game.legacy.memories[id] = 1;
		if (story && !game.legacy.announced[id]) {
			game.legacy.announced[id] = 1;
			game.moments.push({ kind: "unlock", unlockId: id });
		}
	}
};

const advanceTick = (game: Game) => {
	game.run.seconds += TICK_SECONDS;
	game.legacy.seconds += TICK_SECONDS;
	advanceThrone(game, TICK_SECONDS);
	advanceRecruiting(game, TICK_SECONDS);
	advanceRoads(game, TICK_SECONDS);
	advanceWorkshop(game, TICK_SECONDS);
	advanceVisitor(game, TICK_SECONDS);
	advanceCourt(game, TICK_SECONDS);
	revealUnlocks(game);
	advanceScenes(game);
};

export const advanceGame = (game: Game, seconds: number): Game => {
	if (!Number.isFinite(seconds) || seconds <= 0 || game.moments.length > 0) return game;

	const draft = copyGame(game);
	const elapsed = draft.pending + Math.min(seconds, LONGEST_ADVANCE_SECONDS);
	// the tolerance keeps three steps of 0.2 equal to one of 0.6
	const ticks = Math.floor(elapsed / TICK_SECONDS + 1e-6);
	draft.pending = Math.max(0, elapsed - ticks * TICK_SECONDS);
	for (let tick = 0; tick < ticks; tick++) {
		advanceTick(draft);
		if (draft.moments.length > 0) {
			draft.pending = 0;
			break;
		}
	}
	return draft;
};

const closeMoment = (game: Game) => {
	game.moments = game.moments.slice(1);
};

const getStory = (unlockId: string) => UNLOCKS.find(({ id }) => id === unlockId)!.story!;

const getMomentChoices = (game: Game, moment: Moment): Action[] => {
	switch (moment.kind) {
		case "opening":
			return [
				{
					id: "moment:begin",
					icon: "breath",
					title: OPENING.choice,
					detail: "",
					perform: (draft) => {
						closeMoment(draft);
						addEmbers(draft, 1);
						addMessage(draft, OPENING.after);
					},
				},
			];
		case "arrival":
			return getArrivalChoices(game);
		case "aftermath":
		case "notice":
			return [{ id: "moment:rise", icon: "throne", title: "Carry on", detail: "", perform: closeMoment }];
		case "reckoning":
			return getReckoningChoices(game);
		case "scene":
			return getSceneChoices(game, moment.sceneId);
		case "unlock":
			return [{ id: "moment:carryOn", icon: getStory(moment.unlockId).icon, title: "Carry on", detail: "", perform: closeMoment }];
		case "yearLater":
			return [{ id: "moment:sit", icon: "throne", title: YEAR_LATER.choice, detail: "", perform: closeMoment }];
	}
};

const getPanels = (game: Game) => PANELS.map((getPanel) => getPanel(game)).filter((panel) => panel !== undefined);

const getRepeatId = (actionId: string) => `repeat:${actionId}`;

const getRepeatAction = ({ id, icon, title, detail, repeat }: Action): Action => ({
	id: getRepeatId(id),
	icon,
	title,
	detail,
	perform: repeat!.perform,
});

// a waiting moment has to be answered before anything else
const getActions = (game: Game) =>
	game.moments[0]
		? getMomentChoices(game, game.moments[0])
		: getPanels(game).flatMap(({ actions }) => [...actions, ...actions.filter(({ repeat }) => repeat).map(getRepeatAction)]);

export const performAction = (game: Game, actionId: string, times = 1): Game => {
	if (!Number.isInteger(times) || times < 1) return game;

	const action = getActions(game).find(({ id }) => id === actionId);
	if (!action) return game;

	const count = Math.min(times, MOST_TIMES);
	const { costs } = planAction(game, action, action.isClick ? 1 : count);
	if (!isAvailable(game, action, costs)) return game;

	const draft = copyGame(game);
	carryOut(draft, action, count);
	draft.awaySeconds = 0;
	if (game.moments.length > 0) draft.run.starts.breather = draft.run.seconds;
	revealUnlocks(draft);
	return draft;
};

export const creditTimeAway = (game: Game, seconds: number): Game => {
	const counted = Math.min(seconds, AWAY_CAP_SECONDS - game.awaySeconds);
	const income = getEmberIncome(game);
	if (!(counted > 0) || income === 0 || game.moments.length > 0) return game;

	const draft = copyGame(game);
	const room = Math.max(0, getBrazierSize(draft) - draft.run.stock.embers);
	const credited = Math.min(income * counted * AWAY_SHARE, room);
	addEmbers(draft, credited);
	draft.awaySeconds += counted;
	if (credited >= 1 && game.awaySeconds < NAP_SECONDS && draft.awaySeconds >= NAP_SECONDS) {
		addMessage(draft, "You nodded off. A few embers have collected in the brazier. Nobody liked to wake you.");
	}
	return draft;
};

// an area the player can't see yet is never pointed at
const getIntroduced = (game: Game, introduces: MomentView["introduces"]) => {
	const panel = getPanels(game).find(({ id }) => id === introduces?.panelId);
	if (!introduces || !panel) return undefined;

	const isThere = panel.actions.some(({ id }) => id === introduces.actionId);
	return isThere ? introduces : { panelId: panel.id };
};

const getMomentView = (game: Game, moment: Moment): MomentView => {
	const choices = getMomentChoices(game, moment).map(({ id, icon, title, detail }) => ({ id, icon, title, detail: detail || undefined }));
	switch (moment.kind) {
		case "opening":
			return {
				id: "opening",
				kind: "story",
				title: OPENING.title,
				text: OPENING.text,
				introduces: { panelId: "throne", actionId: "sigh" },
				choices,
			};
		case "arrival":
			return { id: `arrival:${game.legacy.resets}-${game.run.fights}`, kind: "arrival", ...getArrivalText(game), choices };
		case "aftermath":
			return {
				id: `aftermath:${game.legacy.resets}-${game.run.fights}`,
				kind: "aftermath",
				title: moment.title,
				text: moment.text,
				choices,
			};
		case "notice":
			return { id: `notice:${game.legacy.seconds}`, kind: "story", title: moment.title, text: moment.text, choices };
		case "reckoning":
			return { id: `reckoning:${game.legacy.resets}`, kind: "reckoning", ...RECKONING, choices };
		case "scene": {
			const { title, text } = getScene(moment.sceneId);
			return { id: `scene:${moment.sceneId}`, kind: "story", title, text, choices };
		}
		case "unlock": {
			const { title, text, introduces } = getStory(moment.unlockId);
			return {
				id: `unlock:${moment.unlockId}`,
				kind: "story",
				title,
				text: typeof text === "string" ? text : text(game),
				introduces: getIntroduced(game, introduces),
				choices,
			};
		}
		case "yearLater":
			return {
				id: `yearLater:${game.legacy.resets}`,
				kind: "story",
				title: YEAR_LATER.title,
				text: moment.text,
				introduces: { panelId: "lessons" },
				choices,
			};
	}
};

const getActionView = (game: Game, action: Action, buyAmount: BuyAmount): ActionView => {
	const { times, costs, result } = planAction(game, action, action.isClick ? 1 : buyAmount);
	const tooDear = costs.find((cost) => !canAfford(game, cost) && cost.amount > getLimit(game, cost.resourceId));
	const gains = getGains(game, result, action.measures ?? []);

	return {
		id: action.id,
		icon: action.icon,
		title: action.title,
		detail: action.detail,
		effect: action.effect,
		gains: gains.length > 0 ? gains : undefined,
		group: action.group,
		costs: costs.map((cost) => ({
			resourceId: cost.resourceId,
			name: cost.amount === 1 ? RESOURCES[cost.resourceId].singular : RESOURCES[cost.resourceId].name,
			amount: new Decimal(cost.amount),
			isAffordable: canAfford(game, cost),
		})),
		owned: action.owned,
		ownedLabel: action.ownedLabel,
		limit: action.limit,
		isAvailable: game.moments.length === 0 && isAvailable(game, action, costs),
		blockedReason: action.blockedReason ?? (tooDear && describeTooDear(game, tooDear.resourceId)),
		progress: action.progress,
		secondsLeft: action.secondsLeft,
		repeat: action.repeat && { actionId: getRepeatId(action.id), isOn: action.repeat.isOn },
		buyTimes: action.getNextCosts && times,
	};
};

// what to do about a price that is more than there is room to keep
const describeTooDear = ({ run }: Game, resourceId: ResourceId) => {
	const hasRoomToGrow = (upgradeId: string) => (run.levels[upgradeId] ?? 0) < UPGRADES.find(({ id }) => id === upgradeId)!.limit;
	if (resourceId === "embers") {
		return hasRoomToGrow("brazier")
			? "More than the brazier holds. Build a bigger one at the Throne"
			: "More than the brazier holds. Embers knocked out in a fight pile up around it";
	}
	return hasRoomToGrow("cellar") ? "More than you can store. Clear out a cellar in the Workshop" : "More than you can store";
};

const RESOURCE_UNLOCKS: Record<Exclude<ResourceId, "embers">, string> = {
	soldiers: "barracks",
	veterans: "veterans",
	iron: "material:iron",
	moonwort: "material:moonwort",
	paper: "material:paper",
};

const isResourceKnown = (game: Game, id: ResourceId) => id === "embers" || hasUnlocked(game, RESOURCE_UNLOCKS[id]);

const describeNearer = (game: Game, lost: number) => {
	if (!hasUnlocked(game, "stair") || lost >= getFullPower(game)) return "";
	if (getReach(game) >= MOST_REACH)
		return ` It won't let visitors any nearer than ${formatPercent(MOST_REACH)}: the last step needs your power to be 0.`;
	return ` Visitors will be able to get ${formatPercent(getReach(game) + REACH_PER_MILESTONE)} of the way to killing you.`;
};

// the price of passing it
const describeNotice = (game: Game, lost: number) => {
	if (!hasUnlocked(game, "suspicion")) return "";

	const rate = (run: Game["run"]) => formatPercent(getSuspicionGrowth({ ...game, run }) * 60);
	return ` It shows, too: suspicion will rise by ${rate({ ...game.run, lost })} a minute, not ${rate(game.run)}.`;
};

const getMilestoneView = (game: Game): GameView["power"]["milestone"] => {
	const { lost } = game.run;
	const index = MILESTONES.findIndex((milestone) => lost < getMilestoneLoss(game, milestone));
	const next = MILESTONES[index];
	if (!next) return undefined;

	const previous = MILESTONES[index - 1];
	const from = previous ? getMilestoneLoss(game, previous) : 0;
	const to = getMilestoneLoss(game, next);
	return {
		title: next.title,
		detail: `At ${formatWholePower(getFullPower(game) - to)} power, ${next.ahead}${describeNearer(game, to)}${describeNotice(game, to)}`,
		progress: (lost - from) / (to - from),
	};
};

const getHint = ({ run }: Game, id: ResourceId, limit: number) => {
	if (run.stock[id] < limit || id === "soldiers" || id === "veterans") return RESOURCES[id].hint;
	return id === "embers" ? FULL_BRAZIER_HINT : `${RESOURCES[id].hint} Your store is full. Use some, or clear out a cellar.`;
};

export const getGameView = (game: Game, buyAmount: BuyAmount = 1): GameView => {
	const { run, legacy, moments, messages } = game;
	const income = getEmberIncome(game);
	const power = getPower(game);

	return {
		goal: {
			text:
				legacy.closest > 0
					? `Lose a fight. The closest anyone has come is ${formatPercent(legacy.closest)}`
					: "Lose a fight, to somebody who deserves to win it",
			progress: legacy.closest,
		},
		power: {
			amount: new Decimal(power),
			perSecond: new Decimal(power > 0 && income > 0 ? -income * getEmberValue(game) : 0),
			milestone: getMilestoneView(game),
		},
		suspicion: hasUnlocked(game, "suspicion") ? { level: run.suspicion, perSecond: getSuspicionGrowth(game) } : undefined,
		resources: RESOURCE_IDS.filter((id) => isResourceKnown(game, id)).map((id) => ({
			id,
			...RESOURCES[id],
			hint: getHint(game, id, getLimit(game, id)),
			amount: new Decimal(run.stock[id]),
			perSecond: new Decimal(id === "embers" ? income : 0),
			limit: new Decimal(getLimit(game, id)),
		})),
		panels: getPanels(game).map(({ actions, ...panel }) => ({
			...panel,
			actions: actions.map((action) => getActionView(game, action, buyAmount)),
		})),
		messages,
		moment: moments[0] && getMomentView(game, moments[0]),
		rumour: UNLOCKS.find(
			({ id, rumour, isRumoured, isReached }) => rumour && !hasUnlocked(game, id) && !isReached(game) && (isRumoured?.(game) ?? true),
		)?.rumour,
		isOver: false,
	};
};
