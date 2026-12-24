import { type Road, ROADS } from "#/content/roads.ts";
import type { Panel } from "#/engine/action.ts";
import {
	addMessage,
	addSuspicion,
	addToCount,
	getBrazierSize,
	getMultiplier,
	getSoldierCost,
	hasUnlocked,
	isForbidden,
	shedPower,
} from "#/engine/formulas.ts";
import { drawWhole } from "#/engine/random.ts";
import type { Game } from "#/engine/state.ts";

const RUDA_SECONDS_PER_RECRUIT = 1;
const RUDA_BRAZIER_SHARE = 0.99;
const WEN_TAL_KEEPS = 25;
const FULL_YARD = 40;

const canSend = ({ run }: Game, { soldiers }: Road) => run.journey === null && run.stock.soldiers >= soldiers;

const sendParty = (game: Game, { id, seconds }: Road) => {
	const duration = seconds * getMultiplier(game, "roadTime");
	game.run.journey = { roadId: id, remaining: duration, duration };
	game.run.lastRoadId = id;
};

const receiveParty = (game: Game, { id, yields, calm, returnText }: Road) => {
	if (yields) {
		game.run.stock[yields.resourceId] += Math.round(drawWhole(game, yields.least, yields.most) * getMultiplier(game, "roadYield"));
	}
	if (calm) addSuspicion(game, -calm.amount * calm.fade ** (game.run.uses[`road:${id}`] ?? 0));
	addToCount(game.run.uses, `road:${id}`);
	game.run.journey = null;
	if (game.run.uses[`road:${id}`] === 1 || calm) addMessage(game, returnText);
};

export const advanceRoads = (game: Game, seconds: number) => {
	const { run } = game;
	if (run.journey) {
		run.journey.remaining -= seconds;
		const road = ROADS.find(({ id }) => id === run.journey?.roadId);
		if (run.journey.remaining <= 0 && road) receiveParty(game, road);
	}

	const lastRoad = ROADS.find(({ id }) => id === run.lastRoadId);
	if (run.officers.wenTal === "present" && lastRoad && canSend(game, lastRoad) && run.stock.soldiers >= lastRoad.soldiers + WEN_TAL_KEEPS) {
		run.stock.soldiers -= lastRoad.soldiers;
		sendParty(game, lastRoad);
	}
};

const trainSoldier = ({ run }: Game) => {
	run.stock.soldiers += 1;
	run.trained += 1;
};

export const advanceRecruiting = (game: Game, seconds: number) => {
	const { run } = game;
	if (run.officers.ruda !== "present" || isForbidden(game, "recruiting")) return;

	run.sinceRecruit += seconds;
	if (run.sinceRecruit < RUDA_SECONDS_PER_RECRUIT) return;

	run.sinceRecruit = 0;
	const cost = getSoldierCost(game);
	if (run.stock.embers < cost || run.stock.embers < getBrazierSize(game) * RUDA_BRAZIER_SHARE) return;

	run.stock.embers -= cost;
	shedPower(game, cost);
	trainSoldier(game);
};

export const getBarracksPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "barracks")) return undefined;

	const { soldiers } = game.run.stock;
	return {
		id: "barracks",
		title: "The Barracks",
		intro: "They drill against you every morning. Each one takes a little of you home on their boots.",
		place: "barracks",
		activity: soldiers > 0 ? { kind: "drill", intensity: Math.min(1, soldiers / FULL_YARD) } : undefined,
		actions: [
			{
				id: "train",
				icon: "soldier",
				title: "Train a soldier",
				detail: "Show them where to stand. Try not to win.",
				effect: "Wears embers out of you, all day long",
				owned: soldiers,
				canRepeat: true,
				costs: [{ resourceId: "embers", amount: getSoldierCost(game) }],
				perform: trainSoldier,
			},
		],
	};
};

export const getRoadsPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "roads")) return undefined;

	const { journey } = game.run;
	return {
		id: "roads",
		title: "The Roads",
		intro: "They go out in step. They come back as letters.",
		place: "border",
		activity: journey ? { kind: "march", intensity: 1 } : undefined,
		actions: ROADS.filter(({ unlockId }) => hasUnlocked(game, unlockId)).map((road) => ({
			id: `road:${road.id}`,
			icon: road.icon,
			title: road.title,
			detail: road.detail,
			effect: road.effect,
			costs: [{ resourceId: "soldiers", amount: road.soldiers }],
			progress: journey?.roadId === road.id ? 1 - journey.remaining / journey.duration : undefined,
			blockedReason: journey && journey.roadId !== road.id ? "Another party is on the road" : undefined,
			perform: (draft) => sendParty(draft, road),
		})),
	};
};
