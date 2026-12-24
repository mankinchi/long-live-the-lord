import Decimal from "break_infinity.js";
import { RESOURCE_IDS, RESOURCES } from "#/content/resources.ts";
import { OPENING, RECKONING, YEAR_LATER } from "#/content/story.ts";
import { UNLOCKS } from "#/content/unlocks.ts";
import { type Action, type Panel, canAfford, isAvailable, takeAction } from "#/engine/action.ts";
import {
	addEmbers,
	addMessage,
	getBrazierSize,
	getEmberIncome,
	getPower,
	getSuspicionGrowth,
	getWeakness,
	hasUnlocked,
	settleShedRate,
} from "#/engine/formulas.ts";
import { createLegacy, createRun, type Game, type Moment, SAVE_VERSION, TICK_SECONDS } from "#/engine/state.ts";
import { advanceRecruiting, advanceRoads, getBarracksPanel, getRoadsPanel } from "#/engine/systems/barracks.ts";
import { advanceCourt, getCourtPanel, getLawsPanel } from "#/engine/systems/court.ts";
import { getLessonsPanel, getReckoningChoices } from "#/engine/systems/lessons.ts";
import { advanceScenes, getScene, getSceneChoices } from "#/engine/systems/scenes.ts";
import { advanceThrone, getThronePanel } from "#/engine/systems/throne.ts";
import {
	advanceVisitor,
	getArrivalChoices,
	getArrivalText,
	getStairPanel,
	getVisitorView,
	inviteVisitor,
} from "#/engine/systems/visitors.ts";
import { advanceWorkshop, getWorkshopPanel } from "#/engine/systems/workshop.ts";
import type { ActionView, GameView, MomentView } from "#/engine/view.ts";

export type { Game } from "#/engine/state.ts";
export { restoreGame, serializeGame } from "#/engine/save.ts";

// longer stretches belong to creditTimeAway
const LONGEST_ADVANCE_SECONDS = 60 * 60;
const MOST_TIMES = 1000;
const AWAY_SHARE = 0.25;
const AWAY_CAP_SECONDS = 2 * 60 * 60;
const AWAY_BRAZIER_SHARE = 2;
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

const revealUnlocks = (game: Game) => {
	if (game.moments.length > 0) return;

	for (const { id, isReached, message } of UNLOCKS) {
		if (hasUnlocked(game, id) || !isReached(game)) continue;
		game.run.unlocks[id] = game.run.seconds;
		if (!message || game.legacy.announced[id]) continue;
		game.legacy.announced[id] = 1;
		addMessage(game, message);
	}
	if (hasUnlocked(game, "stair") && !game.run.visitor) inviteVisitor(game);
};

const advanceTick = (game: Game) => {
	if (game.moments.length > 0) {
		advanceThrone(game, TICK_SECONDS);
		return;
	}

	game.run.seconds += TICK_SECONDS;
	game.legacy.seconds += TICK_SECONDS;
	settleShedRate(game, TICK_SECONDS);
	advanceThrone(game, TICK_SECONDS);
	advanceRecruiting(game, TICK_SECONDS);
	advanceRoads(game, TICK_SECONDS);
	advanceWorkshop(game, TICK_SECONDS);
	advanceVisitor(game, TICK_SECONDS);
	advanceCourt(game, TICK_SECONDS);
	advanceScenes(game);
	revealUnlocks(game);
};

export const advanceGame = (game: Game, seconds: number): Game => {
	if (!Number.isFinite(seconds) || seconds <= 0) return game;

	const draft = structuredClone(game);
	const elapsed = draft.pending + Math.min(seconds, LONGEST_ADVANCE_SECONDS);
	// the tolerance keeps three steps of 0.2 equal to one of 0.6
	const ticks = Math.floor(elapsed / TICK_SECONDS + 1e-6);
	draft.pending = Math.max(0, elapsed - ticks * TICK_SECONDS);
	for (let tick = 0; tick < ticks; tick++) advanceTick(draft);
	return draft;
};

const closeMoment = (game: Game) => {
	game.moments = game.moments.slice(1);
};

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
					},
				},
			];
		case "arrival":
			return getArrivalChoices(game);
		case "aftermath":
			return [{ id: "moment:rise", icon: "throne", title: "Go back to the chair", detail: "", perform: closeMoment }];
		case "reckoning":
			return getReckoningChoices();
		case "scene":
			return getSceneChoices(moment.sceneId);
		case "yearLater":
			return [{ id: "moment:sit", icon: "throne", title: YEAR_LATER.choice, detail: "", perform: closeMoment }];
	}
};

const getPanels = (game: Game) => PANELS.map((getPanel) => getPanel(game)).filter((panel) => panel !== undefined);

// a waiting moment has to be answered before anything else
const getActions = (game: Game) =>
	game.moments[0] ? getMomentChoices(game, game.moments[0]) : getPanels(game).flatMap(({ actions }) => actions);

export const performAction = (game: Game, actionId: string, times = 1): Game => {
	if (!Number.isInteger(times) || times < 1) return game;

	const draft = structuredClone(game);
	let taken = 0;

	for (let time = 0; time < Math.min(times, MOST_TIMES); time++) {
		const action = getActions(draft).find(({ id }) => id === actionId);
		if (!action || !isAvailable(draft, action)) break;

		takeAction(draft, action);
		taken += 1;
		if (!action.canRepeat) break;
	}
	if (taken === 0) return game;

	draft.awaySeconds = 0;
	revealUnlocks(draft);
	return draft;
};

export const creditTimeAway = (game: Game, seconds: number): Game => {
	const counted = Math.min(seconds, AWAY_CAP_SECONDS - game.awaySeconds);
	const income = getEmberIncome(game);
	if (!(counted > 0) || income === 0) return game;

	const draft = structuredClone(game);
	const { stock } = draft.run;
	const room = Math.max(0, getBrazierSize(draft) * AWAY_BRAZIER_SHARE - stock.embers);
	const credited = Math.min(income * counted * AWAY_SHARE, room);
	stock.embers += credited;
	draft.run.gathered += credited;
	draft.awaySeconds += counted;
	if (game.awaySeconds < NAP_SECONDS && draft.awaySeconds >= NAP_SECONDS) {
		addMessage(draft, "You nodded off. Embers have collected in the folds of your robe. Nobody liked to wake you.");
	}
	return draft;
};

const getMomentView = (game: Game, moment: Moment): MomentView => {
	const choices = getMomentChoices(game, moment).map(({ id, icon, title, detail }) => ({ id, icon, title, detail: detail || undefined }));
	switch (moment.kind) {
		case "opening":
			return { id: "opening", kind: "story", title: OPENING.title, text: OPENING.text, choices };
		case "arrival":
			return { id: `arrival:${game.run.fights}`, kind: "arrival", ...getArrivalText(game), choices };
		case "aftermath":
			return { id: `aftermath:${game.run.fights}`, kind: "aftermath", title: moment.title, text: moment.text, choices };
		case "reckoning":
			return { id: `reckoning:${game.legacy.resets}`, kind: "reckoning", ...RECKONING, choices };
		case "scene": {
			const { title, text } = getScene(moment.sceneId);
			return { id: `scene:${moment.sceneId}`, kind: "story", title, text, choices };
		}
		case "yearLater":
			return { id: `yearLater:${game.legacy.resets}`, kind: "story", title: YEAR_LATER.title, text: moment.text, choices };
	}
};

const getActionView = (game: Game, action: Action): ActionView => ({
	id: action.id,
	icon: action.icon,
	title: action.title,
	detail: action.detail,
	effect: action.effect,
	group: action.group,
	costs: (action.costs ?? []).map((cost) => ({
		resourceId: cost.resourceId,
		name: RESOURCES[cost.resourceId].name,
		amount: new Decimal(cost.amount),
		isAffordable: canAfford(game, cost),
	})),
	owned: action.owned,
	isAvailable: game.moments.length === 0 && isAvailable(game, action),
	blockedReason: action.blockedReason,
	progress: action.progress,
	canRepeat: action.canRepeat ?? false,
});

const isResourceKnown = ({ run }: Game, id: (typeof RESOURCE_IDS)[number]) =>
	id === "embers" ||
	run.stock[id] > 0 ||
	(id === "soldiers" && run.trained > 0) ||
	run.unlocks[`material:${id}`] !== undefined ||
	run.uses[`make:${id}`] !== undefined;

export const getGameView = (game: Game): GameView => {
	const { run, moments, messages } = game;
	const power = getPower(game);
	const income = getEmberIncome(game);

	return {
		power: {
			amount: new Decimal(power),
			perSecond: new Decimal((-power * run.shedRate) / (1 + run.shed)),
			weakness: getWeakness(game),
		},
		suspicion: hasUnlocked(game, "suspicion") ? { level: run.suspicion, perSecond: getSuspicionGrowth(game) } : undefined,
		resources: RESOURCE_IDS.filter((id) => isResourceKnown(game, id)).map((id) => ({
			id,
			...RESOURCES[id],
			amount: new Decimal(run.stock[id]),
			perSecond: new Decimal(id === "embers" ? income : 0),
			limit: id === "embers" ? new Decimal(getBrazierSize(game)) : undefined,
		})),
		panels: getPanels(game).map(({ actions, ...panel }) => ({ ...panel, actions: actions.map((action) => getActionView(game, action)) })),
		messages,
		moment: moments[0] && getMomentView(game, moments[0]),
		visitor: getVisitorView(game),
		rumour: UNLOCKS.find(({ id, rumour }) => rumour && !hasUnlocked(game, id))?.rumour,
		isOver: false,
	};
};
